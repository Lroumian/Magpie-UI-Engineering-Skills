"""Build and extract a fresh archive before testing the public install entry point."""
import os
import shutil
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "magpie-ui-engineering"
BUILDER = ROOT / "scripts/build_offline.py"
TARGETS = {"codex": ".agents", "claude": ".claude", "opencode": ".opencode"}


def run(*args):
    return subprocess.run([sys.executable, *map(str, args)], capture_output=True,
                          text=True, encoding="utf-8", timeout=30,
                          env={**os.environ, "PYTHONUTF8": "1", "PYTHONDONTWRITEBYTECODE": "1"})


class OfflinePackTest(unittest.TestCase):
    def test_archive_and_project_install(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            one, two = base / "one.zip", base / "two.zip"
            for output in (one, two):
                result = run(BUILDER, output)
                self.assertEqual(0, result.returncode, result.stderr)
            self.assertEqual(one.read_bytes(), two.read_bytes())
            with ZipFile(one) as archive:
                self.assertIsNone(archive.testzip())
                self.assertTrue(all(p.startswith(PREFIX + "/") for p in archive.namelist()))
                self.assertFalse(any("__pycache__" in p or p.endswith(".pyc") for p in archive.namelist()))
                # Some executable entry points are only shown in fenced commands,
                # which the onboarding link checker intentionally does not parse.
                required_probes = (
                    "benchmarks/wait-cue/check.cjs",
                    "benchmarks/wait-cue/ax-check.cjs",
                    "skills/magpie-interaction/tests/manual-tab-ime.cjs",
                    "tests/magpie_router_probe.py",
                )
                for name in required_probes:
                    self.assertIn(f"{PREFIX}/{name}", archive.namelist())
                archive.extractall(base)
            unpacked = base / PREFIX
            for test in ("tests/check_pack.py", "tests/check_quickstart.py"):
                result = run(unpacked / test)
                self.assertEqual(0, result.returncode, result.stderr)
            skills = {p.relative_to(unpacked / "skills"): p.read_bytes()
                      for p in (unpacked / "skills").rglob("*") if p.is_file()}
            self.assertEqual(7, sum(p.name == "SKILL.md" for p in skills))
            for host, folder in TARGETS.items():
                with self.subTest(host=host):
                    project = base / ("new project " + host)
                    project.mkdir()
                    target = project / folder / "skills"
                    args = (unpacked / "scripts/install.py", host, "--project", project)
                    preview = run(*args)
                    self.assertEqual(0, preview.returncode, preview.stderr)
                    self.assertFalse(target.exists())
                    for _ in range(2):
                        installed = run(*args, "--apply")
                        self.assertEqual(0, installed.returncode, installed.stdout + installed.stderr)
                    self.assertEqual(skills, {p.relative_to(target): p.read_bytes()
                                             for p in target.rglob("*") if p.is_file()})
                    edited = target / "magpie-motion/SKILL.md"
                    edited.write_bytes(b"project edit")
                    self.assertNotEqual(0, run(*args, "--apply").returncode)
                    self.assertEqual(b"project edit", edited.read_bytes())

    def test_two_archive_upgrade_preview_never_replaces(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            current_zip, old_zip = base / "current.zip", base / "baseline.zip"
            current_dir, old_dir = base / "current", base / "baseline"
            current_dir.mkdir()
            old_dir.mkdir()
            current = current_dir / PREFIX
            old = old_dir / PREFIX
            self.assertEqual(0, run(BUILDER, current_zip).returncode)
            with ZipFile(current_zip) as archive:
                archive.extractall(current_dir)
            old_stage = base / "older-source"
            shutil.copytree(current, old_stage)
            for skill in ("magpie-motion", "magpie-components"):
                path = old_stage / "skills" / skill / "SKILL.md"
                path.write_bytes(path.read_bytes() + b"\nOld release fixture.\n")
            self.assertEqual(0, run(old_stage / "scripts/build_offline.py", old_zip).returncode)
            with ZipFile(old_zip) as archive:
                archive.extractall(old_dir)
            for host, folder in TARGETS.items():
                with self.subTest(host=host):
                    project = base / ("existing project " + host)
                    project.mkdir()
                    target = project / folder / "skills"
                    args = (host, "--project", project)
                    self.assertEqual(0, run(old / "scripts/install.py", *args, "--apply").returncode)
                    (target / "magpie-components" / "my-note.md").write_bytes(b"local note")
                    (target / "magpie-interaction" / "my-note.md").write_bytes(b"another local note")
                    shutil.rmtree(target / "magpie-layout")
                    before = {p.relative_to(project): p.read_bytes()
                              for p in project.rglob("*") if p.is_file()}
                    commands = (current / "scripts/install.py", *args)
                    report = run(*commands, "--baseline", old)
                    self.assertEqual(0, report.returncode, report.stderr)
                    for row in ("package-only  magpie-motion", "both-changed  magpie-components",
                                "local-only  magpie-interaction", "missing  magpie-layout",
                                "current  magpie-ui-engineering"):
                        self.assertIn(row, report.stdout)
                    self.assertIn("my-note.md", report.stdout)
                    self.assertNotEqual(0, run(*commands, "--baseline", old, "--apply").returncode)
                    self.assertNotEqual(0, run(*commands, "--apply").returncode)
                    self.assertNotEqual(0, run(*commands, "--baseline", base).returncode)
                    self.assertEqual(before, {p.relative_to(project): p.read_bytes()
                                              for p in project.rglob("*") if p.is_file()})
                    self.assertNotEqual(0, run(*commands, "--baseline", project / folder,
                                               "--upgrade", "magpie-components").returncode)
                    refused = run(*commands, "--baseline", old, "--upgrade", "magpie-components")
                    self.assertNotEqual(0, refused.returncode)
                    self.assertIn("Local content differs", refused.stderr)
                    self.assertEqual(list((project / folder).glob(".magpie-upgrade-*")), [])
                    self.assertNotEqual(0, run(*commands, "--baseline", old, "--upgrade", "../magpie-motion").returncode)
                    applied = run(*commands, "--baseline", old, "--upgrade", "magpie-motion")
                    self.assertEqual(0, applied.returncode, applied.stderr)
                    backups = list((project / folder).glob(".magpie-upgrade-*/magpie-motion"))
                    self.assertEqual(1, len(backups))
                    def snapshot(folder):
                        return {p.relative_to(folder): p.read_bytes()
                                for p in folder.rglob("*") if p.is_file()}
                    self.assertEqual(snapshot(old / "skills/magpie-motion"), snapshot(backups[0]))
                    self.assertEqual(snapshot(current / "skills/magpie-motion"), snapshot(target / "magpie-motion"))
                    self.assertEqual(b"local note", (target / "magpie-components/my-note.md").read_bytes())
                    self.assertEqual(b"another local note", (target / "magpie-interaction/my-note.md").read_bytes())
                    self.assertFalse((target / "magpie-layout").exists())
                    again = run(*commands, "--baseline", old, "--upgrade", "magpie-motion")
                    self.assertEqual(0, again.returncode, again.stderr)
                    self.assertEqual(backups, list((project / folder).glob(".magpie-upgrade-*/magpie-motion")))
                    backup = backups[0]
                    installed = target / "magpie-motion"
                    original_backup = snapshot(backup)
                    inspect = (*commands, "--inspect-backup", backup)
                    report = run(*inspect)
                    self.assertEqual(0, report.returncode, report.stderr)
                    self.assertIn("unchanged-since-upgrade", report.stdout)
                    self.assertNotEqual(0, run(*inspect, "--apply").returncode)
                    self.assertNotEqual(0, run(*commands, "--inspect-backup", installed).returncode)
                    (installed / "local-note.md").write_bytes(b"added after upgrade")
                    project_before = snapshot(project)
                    report = run(*inspect)
                    self.assertEqual(0, report.returncode, report.stderr)
                    self.assertIn("installed-changed", report.stdout)
                    self.assertIn("current changed: 'local-note.md'", report.stdout)
                    self.assertNotIn("added after upgrade", report.stdout)
                    self.assertEqual(project_before, snapshot(project))
                    self.assertEqual(original_backup, snapshot(backup))
                    with self.subTest(state="modified backup"):
                        (backup / "SKILL.md").write_bytes(b"edited backup")
                        self.assertIn("backup-changed", run(*inspect).stdout)
                    (backup / "SKILL.md").write_bytes(original_backup[Path("SKILL.md")])
                    shutil.rmtree(installed)
                    self.assertIn("missing-current", run(*inspect).stdout)
                    receipt = backup.parent / "receipt.json"
                    receipt.write_text("{broken", encoding="utf-8")
                    self.assertNotEqual(0, run(*inspect).returncode)
                    receipt.unlink()
                    self.assertIn("legacy-unverified", run(*inspect).stdout)

    def test_only_manifest_files_are_read(self):
        with tempfile.TemporaryDirectory() as tmp:
            sandbox = Path(tmp)
            scripts = sandbox / "scripts"
            scripts.mkdir()
            builder = scripts / BUILDER.name
            builder.write_bytes(BUILDER.read_bytes())
            (scripts / "offline-files.txt").write_text("README.md\n")
            tracked = sandbox / "README.md"
            tracked.write_bytes(b"document")
            (sandbox / "secret.py").write_bytes(b"not part of the archive")
            output = sandbox / "out.zip"
            result = run(builder, output)
            self.assertEqual(0, result.returncode, result.stderr)
            with ZipFile(output) as archive:
                self.assertEqual([PREFIX + "/README.md"], archive.namelist())
            original = output.read_bytes()
            self.assertNotEqual(0, run(builder, output).returncode)
            self.assertEqual(original, output.read_bytes())
            tracked.unlink()
            self.assertNotEqual(0, run(builder, sandbox / "missing.zip").returncode)
            if os.name != "nt":
                tracked.symlink_to("secret.py")
                self.assertNotEqual(0, run(builder, sandbox / "symlink.zip").returncode)
            for invalid in ("../README.md", "C:/README.md", "docs/../README.md", "docs/CON.txt"):
                (scripts / "offline-files.txt").write_text(invalid + "\n")
                result = run(builder, sandbox / "invalid.zip")
                self.assertNotEqual(0, result.returncode, invalid)
                self.assertIn("unsafe", result.stderr, invalid)


if __name__ == "__main__":
    unittest.main()
