"""Install the seven Magpie-inspired skills into one explicitly chosen project."""
import argparse
import hashlib
import json
import re
from pathlib import Path
import shutil
import sys
import tempfile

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
    if old_skills == target:
        raise ValueError("Use the old package, not the installed skills directory, as the baseline.")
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


def fingerprints(files):
    return {path.as_posix(): hashlib.sha256(data).hexdigest()
            for path, data in files.items()}


def print_fingerprint_changes(label, expected, actual):
    for path in sorted(expected.keys() | actual.keys()):
        if expected.get(path) != actual.get(path):
            print(f"  {label}: {path!r}")


def inspect_backup(target, requested):
    backup = requested.absolute()
    work = backup.parent
    name = backup.name
    valid_name = (SOURCE / name / "SKILL.md").is_file()
    if (not valid_name or not work.name.startswith(".magpie-upgrade-")
            or work.parent != target.parent or not skill_directory(work)
            or not skill_directory(backup)):
        raise ValueError("Use a backup skill path printed by this installer's upgrade in the selected project.")
    dest = target / name
    installed = content_map(dest) if skill_directory(dest) else None
    stored = content_map(backup)
    record = work / "receipt.json"
    print(f"Backup preview (read-only): {name}")

    if record.is_symlink() or (record.exists() and not record.is_file()):
        raise ValueError(f"Unsafe receipt: {record}")
    if not record.exists():
        print("  legacy-unverified: no upgrade receipt; compare manually before restoring.")
        if installed is not None:
            for path in changed_paths(stored, installed):
                print(f"  difference from backup: {path!r}")
        return

    try:
        data = json.loads(record.read_text(encoding="utf-8"))
        valid = (isinstance(data, dict) and type(data.get("version")) is int
                 and data["version"] == 1 and data.get("skill") == name
                 and all(isinstance(data.get(part), dict) and data[part]
                         and all(isinstance(key, str) and isinstance(value, str)
                                 and re.fullmatch(r"[0-9a-f]{64}", value)
                                 for key, value in data[part].items())
                         for part in ("before", "after")))
    except (ValueError, UnicodeError):
        valid = False
    if not valid:
        raise ValueError("Cannot verify backup: invalid or unsupported upgrade receipt.")

    old_hashes = fingerprints(stored)
    if old_hashes != data["before"]:
        print("  backup-changed: backup files no longer match the receipt.")
        print_fingerprint_changes("backup changed", data["before"], old_hashes)
    else:
        print("  backup-matches: backup files match the receipt.")
    if installed is None:
        print("  missing-current: no active skill directory; inspect the backup before any manual recovery.")
        return
    current_hashes = fingerprints(installed)
    if current_hashes == data["after"]:
        print("  unchanged-since-upgrade: current files match the installed revision in the receipt.")
    else:
        print("  installed-changed: preserve these files before considering any restore.")
        print_fingerprint_changes("current changed", data["after"], current_hashes)


def upgrade_one(target, baseline, name):
    # Accept a package skill name, never an arbitrary destination path.
    available = {item.name: item for item in SOURCE.iterdir()
                 if (item / "SKILL.md").is_file()}
    if name not in available:
        raise ValueError(f"Unknown skill: {name}")
    source = available[name]
    old_root = baseline / "skills"
    if old_root == target:
        raise ValueError("Use the old package, not the installed skills directory, as the baseline.")
    original = old_root / name
    dest = target / name
    if not skill_directory(target.parent) or not skill_directory(target):
        raise ValueError("Upgrade requires an existing project installation.")
    if (not all(skill_directory(p) for p in (old_root, original, source, dest))
            or not (original / "SKILL.md").is_file()):
        raise ValueError("Upgrade requires the matching skill in your project and baseline package.")

    before, after = content_map(original), content_map(source)
    live = content_map(dest)
    if live == after:
        print(f"Already current: {name}")
        return
    if live != before:
        raise ValueError(f"Local content differs from the baseline; no changes made: {dest}")

    # A sibling of skills/, so hosts will not discover the backup as another skill.
    work = Path(tempfile.mkdtemp(prefix=".magpie-upgrade-", dir=target.parent))
    staged, backup = work / "incoming", work / name
    try:
        shutil.copytree(source, staged, symlinks=True,
                        ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        if content_map(staged) != after or not skill_directory(dest) or content_map(dest) != before:
            raise ValueError("Source or project changed during staging; no replacement made.")
        (work / "receipt.json").write_text(json.dumps(
            {"version": 1, "skill": name, "before": fingerprints(before), "after": fingerprints(after)},
            sort_keys=True, indent=2) + "\n", encoding="utf-8")
        dest.rename(backup)
        if content_map(backup) != before or dest.exists() or dest.is_symlink():
            raise ValueError("Project changed during replacement.")
        staged.rename(dest)
    except (OSError, ValueError, KeyboardInterrupt) as exc:
        if backup.exists() and not dest.exists() and not dest.is_symlink():
            try:
                backup.rename(dest)
            except OSError as restore:
                raise OSError(f"Upgrade failed; could not restore automatically. Original is at {backup}: {restore}") from exc
            raise OSError(f"Upgrade failed. Original restored: {exc}. Staging: {work}") from exc
        raise OSError(f"Upgrade stopped: {exc}. Check {work}; no backup was deleted.") from exc
    print(f"Upgraded: {name}")
    print(f"Previous copy: {backup}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=TARGETS)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--apply", action="store_true", help="Copy files (default is preview only)")
    parser.add_argument("--baseline", type=Path,
                        help="Root of the previous extracted package")
    parser.add_argument("--upgrade", metavar="SKILL",
                        help="Explicitly replace one unchanged installed skill and retain the original")
    parser.add_argument("--inspect-backup", type=Path,
                        help="Read-only check of a previous backup printed by --upgrade")
    args = parser.parse_args()
    if args.inspect_backup is not None and (args.apply or args.baseline is not None or args.upgrade is not None):
        parser.error("--inspect-backup is read-only and cannot be combined with other modes")
    if args.baseline is not None and args.apply:
        parser.error("--apply only installs missing skills; use --baseline alone to preview or with --upgrade SKILL")
    if args.upgrade is not None and args.baseline is None:
        parser.error("--upgrade requires --baseline")
    project = args.project.resolve(strict=True)
    host_dir = project / TARGETS[args.target]
    target = host_dir / "skills"
    if any(p.is_symlink() or (p.exists() and not p.is_dir()) for p in (host_dir, target)):
        raise ValueError(f"Unsafe target: {target}")
    if args.inspect_backup is not None:
        inspect_backup(target, args.inspect_backup)
        return
    if args.baseline is not None:
        baseline = args.baseline.resolve(strict=True)
        if args.upgrade is None:
            compare_package(target, baseline)
        else:
            upgrade_one(target, baseline, args.upgrade)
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
