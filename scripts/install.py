"""Install the seven Magpie-inspired skills into one explicitly chosen project."""
import argparse
from pathlib import Path
import shutil
import sys

SOURCE = Path(__file__).resolve().parents[1] / "skills"
TARGETS = {"codex": ".agents", "claude": ".claude", "opencode": ".opencode", "shared": ".agents"}


def content_map(directory):
    files = {}
    for item in directory.rglob("*"):
        if item.is_symlink():
            raise ValueError(f"Refusing link: {item}")
        if item.is_file() and "__pycache__" not in item.parts and item.suffix != ".pyc":
            files[item.relative_to(directory)] = item.read_bytes()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=TARGETS)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--apply", action="store_true", help="Copy files (default is preview only)")
    args = parser.parse_args()
    project = args.project.resolve(strict=True)
    host_dir = project / TARGETS[args.target]
    target = host_dir / "skills"
    if any(p.is_symlink() or (p.exists() and not p.is_dir()) for p in (host_dir, target)):
        raise ValueError(f"Unsafe target: {target}")
    plan = []
    for skill in sorted(SOURCE.iterdir()):
        if not (skill / "SKILL.md").is_file():
            continue
        dest = target / skill.name
        if dest.is_symlink() or (dest.exists() and not dest.is_dir()):
            raise ValueError(f"Unsafe target: {dest}")
        if dest.is_dir():
            if content_map(skill) != content_map(dest):
                raise ValueError(f"Existing skill differs; no changes made: {dest}")
            continue
        plan.append((skill, dest))
    print(f"{'Install' if args.apply else 'Preview'}: {len(plan)} directories → {target}")
    for skill, dest in plan:
        print(f"  {skill.name}")
        if args.apply:
            shutil.copytree(skill, dest, ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as exc:
        sys.exit(str(exc))
