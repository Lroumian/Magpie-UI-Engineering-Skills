import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import replay
import review


class ReviewTest(unittest.TestCase):
    def setUp(self):
        self.input = replay.plan("secret host", "secret model", "secret budget", "secret revision", 54, "operations")
        self.sheet = review.packet(self.input)
        self.case = self.sheet["cases"][0]
        self.evidence = {
            "context": "Chromium 140 · 320×660",
            "step": "Tab to the primary action.",
            "expected": "A visible focus ring remains inside the viewport.",
            "observed": "The full ring remains visible.",
            "attachment": "c01-focus.png",
        }

    def test_packet_uses_only_opaque_ids_and_public_checks(self):
        serialized = json.dumps(self.sheet)
        for forbidden in ("secret", '"group"', '"seed"', '"skills_revision"'):
            self.assertNotIn(forbidden, serialized)
        self.assertEqual(len(self.sheet["cases"]), 18)
        for case in self.sheet["cases"]:
            self.assertEqual(set(case), {"id", "task", "checks"})
            self.assertTrue(all(x["status"] == "not_run" for x in case["checks"]))
        summary = review.summarize(self.input, self.sheet)
        self.assertTrue(all(x["verdict"] == "incomplete" for x in summary["cases"]))

    def test_blocker_cannot_be_averaged_away_and_quality_is_separate(self):
        for item in self.case["checks"]:
            item.update(status="pass", evidence=self.evidence.copy())
        gate = next(x for x in self.case["checks"] if x["kind"] == "gate")
        taste = next(x for x in self.case["checks"] if x["kind"] == "quality")
        gate.update(status="fail")
        taste.update(status="fail")
        result = review.summarize(self.input, self.sheet)["cases"][0]
        self.assertEqual((result["verdict"], result["blocking"], result["quality_fails"]), ("blocked", [gate["key"]], [taste["key"]]))
        gate.update(status="pass")
        self.assertEqual(review.summarize(self.input, self.sheet)["cases"][0]["verdict"], "needs_revision")
        taste.update(status="pass")
        self.assertEqual(review.summarize(self.input, self.sheet)["cases"][0]["verdict"], "pass")
        self.case["checks"][0].update(status="not_run", evidence=None)
        self.assertEqual(review.summarize(self.input, self.sheet)["cases"][0]["verdict"], "incomplete")

    def test_missing_evidence_is_not_a_pass(self):
        check = self.case["checks"][0]
        check.update(status="pass")
        with self.assertRaisesRegex(ValueError, "evidence"):
            review.summarize(self.input, self.sheet)
        check.update(evidence={**self.evidence, "observed": " "})
        with self.assertRaisesRegex(ValueError, "observed"):
            review.summarize(self.input, self.sheet)

    def test_missing_or_rewritten_check_and_leaking_metadata_rejected(self):
        for variant in ("remove", "severity", "group"):
            new = copy.deepcopy(self.sheet)
            if variant == "remove":
                new["cases"][0]["checks"].pop()
            elif variant == "severity":
                new["cases"][0]["checks"][0]["kind"] = "quality"
            else:
                new["cases"][0]["group"] = "B"
            with self.assertRaises(ValueError):
                review.summarize(self.input, new)

    def test_tampered_plan_is_rejected_but_classic_still_works(self):
        self.input["cases"][0]["group"] = "X"
        with self.assertRaisesRegex(ValueError, "frozen"):
            review.packet(self.input)
        classic = replay.plan("h", "m", "b", "sha", 54)
        self.assertEqual(len(review.packet(classic)["cases"]), 12)

    def test_cli_generates_and_summarizes_a_blind_packet(self):
        script = Path(review.__file__).absolute()
        with tempfile.TemporaryDirectory() as tmp:
            plan_file = Path(tmp) / "assignment.json"
            plan_file.write_text(json.dumps(self.input), encoding="utf-8")
            payload = subprocess.check_output([sys.executable, script, "packet", plan_file], text=True)
            blind_file = Path(tmp) / "review-sheet.json"
            blind_file.write_text(payload, encoding="utf-8")
            result = json.loads(subprocess.check_output(
                [sys.executable, script, "summarize", plan_file, blind_file], text=True))
            self.assertEqual(result["verdict_counts"], {"incomplete": 18})
            self.assertNotIn('"group"', json.dumps(result))


if __name__ == "__main__":
    unittest.main()
