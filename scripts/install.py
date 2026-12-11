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


def skill_directory(path):
    if path.is_symlink() or (path.exists() and not path.is_dir()):
        raise ValueError(f"Unsafe skill directory: {path}")
    return path.is_dir()


def changed_paths(before, after):
    # Keys can contain spaces or control characters. Printed paths use repr.
    return sorted(p.as_posix() for p in before.keys() | after.keys()
                  if before.get(p) != after.get(p))


def compare_package(target, baseline):
    old_skills = baseline / "skills"
    if not skill_directory(old_skills) or not any(old_skills.glob("*/SKILL.md")):
        raise ValueError("Baseline must be the root of an extracted older package (with skills/).")

    rows = []
    for skill in sorted(SOURCE.iterdir()):
        if not (skill / "SKILL.md").is_file():
            continue
        dest = target / skill.name
        old = old_skills / skill.name
        if not skill_directory(dest):
            rows.append((skill.name, "missing", [], []))
            continue
        incoming, installed = content_map(skill), content_map(dest)
        if incoming == installed:
            rows.append((skill.name, "current", [], []))
            continue
        if not skill_directory(old) or not (old / "SKILL.md").is_file():
            rows.append((skill.name, "no-baseline", [], []))
            continue
        original = content_map(old)
        state = ("package-only" if installed == original else
                 "local-only" if incoming == original else "both-changed")
        rows.append((skill.name, state, changed_paths(original, installed),
                     changed_paths(original, incoming)))

    print(f"Upgrade preview (read-only): {len(rows)} skills → {target}")
    for name, state, local, incoming in rows:
        print(f"  {state}  {name}")
        for label, paths in (("project", local), ("package", incoming)):
            for path in paths:
                print(f"    {label}: {path!r}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=TARGETS)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--apply", action="store_true", help="Copy files (default is preview only)")
    parser.add_argument("--baseline", type=Path,
                        help="Compare against the extracted previous package, without writing")
    args = parser.parse_args()
    if args.baseline is not None and args.apply:
        parser.error("--baseline is read-only and cannot be combined with --apply")
    project = args.project.resolve(strict=True)
    host_dir = project / TARGETS[args.target]
    target = host_dir / "skills"
    if any(p.is_symlink() or (p.exists() and not p.is_dir()) for p in (host_dir, target)):
        raise ValueError(f"Unsafe target: {target}")
    if args.baseline is not None:
        compare_package(target, args.baseline.resolve(strict=True))
        return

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
