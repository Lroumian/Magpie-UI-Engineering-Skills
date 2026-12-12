import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("probe", Path(__file__).with_name("opencode-prepare-probe.py"))
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)


class ProbeTest(unittest.TestCase):
    def test_same_setup_except_one_sentence_or_installation(self):
        with tempfile.TemporaryDirectory() as scratch:
            root = Path(scratch)
            a, b, c = (root / v for v in ("a", "b", "c"))
            plain = probe.prepare(a, "plain", True)
            absent = probe.prepare(b, "plain", False)
            hint = probe.prepare(c, "generic-hint", True)
            self.assertEqual(plain["promptSha256"], probe.EXPECTED_BASE)
            self.assertEqual(plain["hostConfigBeforeOpenCodeSha256"],
                             "4488eb2901c3c2225c24cf7ef0108b71bed4dfdd2c5b69b9b8cf96d416d5ed0c")
            self.assertEqual(plain["promptSha256"], absent["promptSha256"])
            self.assertEqual(plain["skillSha256"], hint["skillSha256"])
            self.assertEqual(len(plain["skillSha256"]), 7)
            self.assertFalse((b / "project/.opencode").exists())
            self.assertEqual((c / "prompt.txt").read_bytes(), (a / "prompt.txt").read_bytes() + probe.HINT)
            sets = [(x / "project/opencode.json").read_bytes() for x in (a, b, c)]
            self.assertEqual(sets[0], sets[1])
            self.assertEqual(sets[0], sets[2])
            config = json.loads(sets[0])
            self.assertEqual(config["provider"]["loopback"]["options"]["baseURL"], "http://127.0.0.1:19863/v1")
            self.assertEqual(config["enabled_providers"], ["loopback"])
            self.assertEqual(config["permission"], {"*": "deny", "skill": "allow"})
            with self.assertRaises(FileExistsError):
                probe.prepare(a, "plain", False)

    def test_scoped_changes_only_two_descriptions(self):
        with tempfile.TemporaryDirectory() as scratch:
            root = Path(scratch)
            stock = root / "stock"
            scoped = root / "scoped"
            baseline = probe.prepare(stock, "generic-hint", True)
            candidate = probe.prepare(scoped, "generic-hint", True, "scoped")
            self.assertEqual(baseline["promptSha256"], candidate["promptSha256"])
            self.assertEqual(baseline["hostConfigBeforeOpenCodeSha256"], candidate["hostConfigBeforeOpenCodeSha256"])
            before = stock / "project/.opencode/skills"
            after = scoped / "project/.opencode/skills"
            changed = []
            for p in sorted(before.rglob("*")):
                if p.is_file():
                    name = p.relative_to(before)
                    left = p.read_bytes()
                    right = (after / name).read_bytes()
                    if left != right:
                        changed.append(name.as_posix())
                        strip = lambda data: [l for l in data.splitlines(keepends=True) if not l.startswith(b"description: ")]
                        self.assertEqual(strip(left), strip(right))
            self.assertEqual(changed, ["magpie-interaction/SKILL.md", "magpie-motion/SKILL.md"])
            with self.assertRaises(ValueError):
                probe.prepare(root / "invalid", "generic-hint", False, "scoped")
            self.assertFalse((root / "invalid").exists())

    def test_motion_only_preserves_stock_body_and_rejects_unsupported_combos(self):
        with tempfile.TemporaryDirectory() as scratch:
            root = Path(scratch)
            motion = probe.prepare(root / "one", "generic-hint", True, selection="motion-only")
            full = probe.prepare(root / "all", "generic-hint", True)
            self.assertEqual(motion["skillSha256"], {"magpie-motion": full["skillSha256"]["magpie-motion"]})
            self.assertEqual(motion["promptSha256"], full["promptSha256"])
            self.assertEqual(motion["hostConfigBeforeOpenCodeSha256"], full["hostConfigBeforeOpenCodeSha256"])
            self.assertEqual([p.name for p in (root / "one/project/.opencode/skills").iterdir()],
                             ["magpie-motion"])
            for installed, descriptions in ((False, "stock"), (True, "scoped")):
                with self.assertRaises(ValueError):
                    probe.prepare(root / "invalid", "generic-hint", installed, descriptions, "motion-only")
            self.assertFalse((root / "invalid").exists())
