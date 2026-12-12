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
