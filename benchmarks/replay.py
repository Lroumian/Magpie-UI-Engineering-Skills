"""Plan independent UI trials and replay reviewed artifacts. Does not call a model."""
import argparse
import json
import os
from pathlib import Path
import random
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
TASKS = {
    "overlay": ("OVERLAY_FIXTURE", ["skills/magpie-motion/tests/anchored-resize.cjs"]),
    "queue": ("REFRESH_FIXTURE", ["--test", "skills/magpie-ui-review/examples/steady-refresh.test.cjs"]),
    "archive": ("ARCHIVE_FIXTURE", ["benchmarks/archive.test.cjs", "chromium"]),
}


SUITES = {"classic": ("overlay", "queue"), "operations": ("overlay", "queue", "archive")}


def plan(host, model, budget, skills_revision, seed, suite="classic"):
    assignments = [(task, group) for task in SUITES[suite] for group in ("A", "B") for _ in range(3)]
    random.Random(seed).shuffle(assignments)
    return {
        **({} if suite == "classic" else {"suite": suite}),
        "schema": 1 if suite == "classic" else 2, "host": host, "model": model, "budget": budget,
        "skills_revision": skills_revision, "seed": seed,
        "cases": [{"id": f"c{i:02}", "task": task, "group": group}
                  for i, (task, group) in enumerate(assignments, 1)],
    }


def grade_case(folder, case):
    case_id, task = case["id"], case["task"]
    if not re.fullmatch(r"c(0[1-9]|1[0-8])", case_id) or task not in TASKS:
        raise ValueError("Unexpected trial ID or task")
    var, script = TASKS[task]
    result = {"id": case_id, "task": task}
    candidate = folder / case_id / "index.html"
    if not candidate.is_file():
        return {**result, "status": "missing"}
    if candidate.is_symlink() or candidate.parent.is_symlink():
        return {**result, "status": "runner_error", "detail": "candidate cannot be a symlink"}
    try:
        # Reuse the same engine and environment, never a stale fixture override.
        ignored = {fixture for fixture, _ in TASKS.values()} | {"MOTION_BROWSER", "NODE_OPTIONS"}
        env = {key: value for key, value in os.environ.items() if key not in ignored}
        env[var] = str(candidate.resolve())
        command = ["node", *script]
        run = subprocess.run(command, cwd=ROOT, env=env, timeout=30, capture_output=True,
                             encoding="utf-8", errors="replace", text=True)
    except (OSError, subprocess.TimeoutExpired) as exc:
        return {**result, "status": "runner_error", "detail": str(exc)}
    output = (run.stdout + run.stderr).replace(str(candidate.resolve()), "index.html")
    if run.returncode == 0:
        status = "pass"
    elif re.search(r"browserType\.launch|Cannot find module ['\"]playwright|Browser closed", output):
        status = "runner_error"
    else:
        status = "fail"
    return {**result, "status": status, "detail": output[-4000:]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("plan", help="freeze randomly interleaved assignments")
    create.add_argument("path", type=Path)
    for attr in ("host", "model", "budget", "skills-revision"):
        create.add_argument("--" + attr, required=True)
    create.add_argument("--seed", required=True, type=int)
    create.add_argument("--suite", choices=SUITES, default="classic", help="12 classic or 18 operations samples")
    grade = commands.add_parser("grade", help="score reviewed standalone HTML files")
    grade.add_argument("plan", type=Path)
    grade.add_argument("artifacts", type=Path)
    args = parser.parse_args()
    if args.command == "plan":
        with args.path.open("x", encoding="utf-8") as handle:
            json.dump(plan(args.host, args.model, args.budget, args.skills_revision, args.seed, args.suite), handle, indent=2)
            handle.write("\n")
        return 0
    experiment = json.loads(args.plan.read_text(encoding="utf-8"))
    keys = ("host", "model", "budget", "skills_revision", "seed")
    suite = experiment.get("suite", "classic")
    if suite not in SUITES or not all(k in experiment for k in keys) or experiment != plan(*(experiment[k] for k in keys), suite=suite):
        parser.error("assignment file was altered; use a frozen plan from this runner")
    results = [grade_case(args.artifacts.resolve(), case) for case in experiment["cases"]]
    print(json.dumps({"schema": experiment["schema"], "cases": results}, ensure_ascii=False, indent=2))
    return 0 if all(case["status"] == "pass" for case in results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
