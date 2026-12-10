from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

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

    def test_targets_are_documented(self):
        with tempfile.TemporaryDirectory() as tmp:
            for agent, name in [("claude", ".claude"), ("opencode", ".opencode"), ("shared", ".agents")]:
                r = subprocess.run([sys.executable, str(SCRIPT), agent, "--project", tmp], capture_output=True, text=True)
                self.assertEqual(0, r.returncode, r.stderr)
                self.assertIn(name, r.stdout)

if __name__ == "__main__":
    unittest.main()
