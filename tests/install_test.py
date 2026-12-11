import importlib.util
import shutil
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/install.py"

class InstallTest(unittest.TestCase):
    def test_install_and_refuse_conflicts(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp)
            target = project / ".agents/skills"
            call = lambda *args: subprocess.run([sys.executable, str(SCRIPT), "codex", "--project", tmp, *args], capture_output=True, text=True)
            self.assertEqual(0, call().returncode)
            self.assertFalse(target.exists())
            self.assertEqual(0, call("--apply").returncode)
            self.assertEqual(7, len(list(target.glob("*/SKILL.md"))))
            self.assertEqual(0, call("--apply").returncode)
            current = target / "magpie-motion/SKILL.md"
            current.write_text("User changes")
            (target / "magpie-interaction/SKILL.md").unlink()
            self.assertNotEqual(0, call("--apply").returncode)
            self.assertEqual("User changes", current.read_text())

    def test_upgrade_rename_failure_restores_original(self):
        spec = importlib.util.spec_from_file_location("installer", SCRIPT)
        installer = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(installer)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            old = root / "baseline"
            target = root / "project/.agents/skills"
            name = "magpie-motion"
            source = installer.SOURCE / name
            baseline_skill = old / "skills" / name
            shutil.copytree(source, baseline_skill)
            (baseline_skill / "SKILL.md").write_bytes(b"older installed skill")
            shutil.copytree(baseline_skill, target / name)
            expected = installer.content_map(target / name)
            filename = Path.rename

            def interrupted(path, next_path):
                if path.name == "incoming":
                    raise OSError("synthetic directory move failure")
                return filename(path, next_path)

            with patch.object(Path, "rename", interrupted):
                with self.assertRaisesRegex(OSError, "Original restored"):
                    installer.upgrade_one(target, old, name)
            self.assertEqual(expected, installer.content_map(target / name))
            self.assertEqual(["magpie-motion"], [path.name for path in target.iterdir()])

    def test_targets_are_documented(self):
        with tempfile.TemporaryDirectory() as tmp:
            for agent, name in [("claude", ".claude"), ("opencode", ".opencode"), ("shared", ".agents")]:
                r = subprocess.run([sys.executable, str(SCRIPT), agent, "--project", tmp], capture_output=True, text=True)
                self.assertEqual(0, r.returncode, r.stderr)
                self.assertIn(name, r.stdout)

if __name__ == "__main__":
    unittest.main()
