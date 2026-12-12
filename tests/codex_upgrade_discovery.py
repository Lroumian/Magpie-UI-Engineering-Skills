"""Check local Codex discovers one active copy, never an upgrade backup."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from codex_catalog_probe import exchange, isolated_env


def require(condition, message):
    if not condition:
        raise ValueError(message)


def versioned_names(root):
    return {p.parent.name for p in (root / "skills").glob("*/SKILL.md")}


def discover_codex(codex, base, env, project, sibling, names, expected):
    reply = exchange(codex, base, env, (project, sibling))
    listing = reply.get("result", {}).get("data", [])
    require({Path(row["cwd"]).resolve() for row in listing} == {project, sibling}
            and len(listing) == 2, "Codex did not return both project catalogs.")
    for row in listing:
        require(not row.get("errors"), "Codex reported skill discovery errors.")
        observed = [(item["name"], Path(item["path"]).resolve(), item.get("enabled", True))
                    for item in row["skills"] if item["name"] in names]
        wanted = [(name, project / ".agents/skills" / name / "SKILL.md", True) for name in expected]
        require(sorted(observed) == sorted(wanted) if Path(row["cwd"]).resolve() == project
                else not observed, "Unexpected duplicate, path, disabled entry or sibling package skill.")


def run(executable, baseline, skill, host="codex", catalog=discover_codex):
    names = versioned_names(ROOT)
    require(skill in names, "Unknown candidate skill.")
    with TemporaryDirectory(prefix=f"magpie-{host}-upgrade-") as tmp:
        base = Path(tmp).resolve()
        project, sibling, home = (base / name for name in ("Target project", "Sibling project", "Profile"))
        for folder in (project, sibling, home):
            folder.mkdir()
        env = isolated_env(home)
        if baseline is None:
            baseline = base / "baseline"
            baseline.mkdir()
            shutil.copytree(ROOT / "skills", baseline / "skills", ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
            marker = baseline / "skills" / skill / "SKILL.md"
            marker.write_bytes(marker.read_bytes() + b"\nOlder test fixture.\n")
        require(versioned_names(baseline) == names, "Baseline must contain the same set of package skills.")
        installer = ROOT / "scripts/install.py"
        host_root = project / {"codex": ".agents", "opencode": ".opencode", "claude": ".claude"}[host]

        def invoke(script, *args):
            r = subprocess.run([sys.executable, str(script), host, "--project", str(project), *map(str, args)],
                               cwd=base, env=env, capture_output=True, timeout=20)
            require(r.returncode == 0, "Isolated installer command failed.")

        def discover(expected):
            catalog(executable, base, env, project, sibling, names, expected)

        original_skills = baseline / "skills"
        require(not original_skills.is_symlink() and not any(p.is_symlink() for p in original_skills.rglob("*")),
                "Refusing a baseline containing symbolic links.")
        # Only staged package data is copied. Do not run scripts from the old pack.
        shutil.copytree(original_skills, host_root / "skills")
        discover(names)
        invoke(installer, "--baseline", baseline, "--upgrade", skill)
        backups = list(host_root.glob(f".magpie-upgrade-*/{skill}"))
        require(len(backups) == 1, "Expected an actual upgrade that produced one backup.")
        active = host_root / "skills" / skill
        require(active.is_dir() and (backups[0] / "SKILL.md").is_file(), "Active skill or backup missing.")
        require((active / "SKILL.md").read_bytes() == (ROOT / "skills" / skill / "SKILL.md").read_bytes(),
                "Active skill does not match the new pack.")
        discover(names)

        # Removing the active copy catches scanning even if the host deduplicates equal names.
        staged = base / "latest"
        active.rename(staged)
        discover(names - {skill})
        # Sensitivity: the old files are discoverable if intentionally activated in a recognized path.
        staged_old = backups[0]
        shutil.copytree(staged_old, active)
        discover(names)
        shutil.rmtree(active)
        staged.rename(active)
        discover(names)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--codex", default="codex", help="Path to a local Codex executable")
    parser.add_argument("--baseline", type=Path, help="Optional older extracted pack; otherwise use a local fixture")
    parser.add_argument("--skill", default="magpie-components", help="A skill known to differ from baseline")
    args = parser.parse_args()
    codex = shutil.which(args.codex)
    if not codex:
        parser.error("Codex executable not found")
    try:
        run(codex, args.baseline.resolve(strict=True) if args.baseline else None, args.skill)
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        parser.error(str(exc))
    print("PASS active catalog 7, sibling 0; hidden backup stays undiscovered even without the active copy.")
    print("PASS copying the backup into the active path makes it visible; final catalog 7, sibling 0. No model call.")


if __name__ == "__main__":
    main()
