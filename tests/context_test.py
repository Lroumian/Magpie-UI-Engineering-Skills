from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import check_context

ENTRY = Path("magpie-ui-engineering/SKILL.md")


class ContextTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "skills"
        shutil.copytree(ROOT / "skills", self.root)

    def change(self, file, old, new):
        path = self.root / file
        s = path.read_text(encoding="utf-8")
        self.assertIn(old, s)
        path.write_text(s.replace(old, new, 1), encoding="utf-8")

    def test_all_six_domains_start_with_exactly_one_correct_specialist(self):
        report = check_context.measure(self.root)
        expected = {
            "visual": "magpie-design-system", "motion": "magpie-motion",
            "interaction": "magpie-interaction", "components": "magpie-components",
            "layout": "magpie-layout", "review": "magpie-ui-review",
        }
        self.assertEqual({r["route"]:r["primary"] for r in report["routes"]}, expected)
        self.assertTrue(all(r["initial_files"] == 2 for r in report["routes"]))
        self.assertTrue(all(r["initial_bytes"] < report["full_skill_bytes"] for r in report["routes"]))
        self.assertLess(report["metadata_bytes"], report["full_skill_bytes"])

    def test_router_cannot_force_a_second_specialist(self):
        self.change(ENTRY, "| magpie-motion |", "| magpie-motion, magpie-components |")
        with self.assertRaisesRegex(ValueError, "one primary"):
            check_context.measure(self.root)

    def test_wrong_primary_and_missing_route_are_rejected(self):
        self.change(ENTRY, "| magpie-motion |", "| magpie-layout |")
        with self.assertRaisesRegex(ValueError, "primary"):
            check_context.measure(self.root)
        self.change(ENTRY, "| `motion` |", "| `unknown` |")
        with self.assertRaisesRegex(ValueError, "route"):
            check_context.measure(self.root)

    def test_absolute_budget_detects_growth_even_if_unused_rules_grow_as_well(self):
        motion = self.root / "magpie-motion/SKILL.md"
        motion.write_bytes(motion.read_bytes() + b"a" * check_context.LIMITS["primary_path_bytes"])
        with self.assertRaisesRegex(ValueError, "primary_path_bytes"):
            check_context.measure(self.root)

    def test_no_external_reference_required_by_default(self):
        report = check_context.measure(self.root)
        self.assertFalse(report["reference_bytes_included"])
        self.assertTrue(all(r["recommended_optional_bytes"] >= r["initial_bytes"] for r in report["routes"]))

    def test_install_preserves_the_same_route_load_budget(self):
        target = Path(self.temp.name) / "work"
        target.mkdir()
        subprocess.run([sys.executable, str(ROOT/"scripts/install.py"), "codex", "--project",str(target),"--apply"],
                       check=True, capture_output=True, text=True)
        self.assertEqual(check_context.measure(target/".agents/skills"), check_context.measure(ROOT/"skills"))


if __name__ == "__main__":
    unittest.main()
