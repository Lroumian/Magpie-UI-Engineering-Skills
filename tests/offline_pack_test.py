"""Build and extract a fresh archive before testing the public install entry point."""
import os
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
