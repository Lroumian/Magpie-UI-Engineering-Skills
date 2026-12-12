"""Check OpenCode's local skill catalog after a one-skill upgrade (no model)."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess

from codex_upgrade_discovery import require, run


def discover_opencode(executable, _base, env, project, sibling, names, expected):
    env = {**env, "OPENCODE_DISABLE_MODELS_FETCH": "1", "OPENCODE_DISABLE_AUTOUPDATE": "1"}
    wanted = sorted((name, project / ".opencode/skills" / name / "SKILL.md") for name in expected)
    for cwd, expected_rows in ((project, wanted), (sibling, [])):
        result = subprocess.run([executable, "debug", "skill"], cwd=cwd, env=env,
                                capture_output=True, encoding="utf-8", timeout=25)
        require(result.returncode == 0, f"OpenCode skill diagnostic exited with status {result.returncode}.")
        rows = json.loads(result.stdout)
        require(isinstance(rows, list) and all(isinstance(row, dict) for row in rows),
                "Unexpected OpenCode skill diagnostic payload.")
        # Unrelated built-in skills are valid; count only the known package.
        actual = sorted((row["name"], Path(row["location"]).resolve())
                        for row in rows if row.get("name") in names)
        require(actual == expected_rows,
                f"Unexpected OpenCode catalog in {cwd.name}: expected {len(expected_rows)} package entries "
                f"at active paths, observed {len(actual)}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--opencode", default="opencode", help="Path to a local OpenCode executable")
    parser.add_argument("--baseline", type=Path, help="Optional older extracted pack; otherwise use a local fixture")
    parser.add_argument("--skill", default="magpie-components", help="A skill known to differ from baseline")
    args = parser.parse_args()
    executable = shutil.which(args.opencode)
    if not executable:
        parser.error("OpenCode executable not found")
    try:
        run(str(Path(executable).resolve()), args.baseline.resolve(strict=True) if args.baseline else None,
            args.skill, host="opencode", catalog=discover_opencode)
    except (ValueError, KeyError, OSError, subprocess.SubprocessError) as exc:
        parser.error(str(exc))
    print("PASS OpenCode: active catalog 7, sibling 0; moving active out leaves 6.")
    print("PASS An activated backup is visible again; final catalog 7, sibling 0. No model call.")


if __name__ == "__main__":
    main()
