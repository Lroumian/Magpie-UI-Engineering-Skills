from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import check_skill_trace as trace


def event(skill, kind="read", phase="startup"):
    return {"kind": kind, "phase": phase, "skill": "magpie-" + skill}


def example(events, coverage="complete", helper=None, route="motion", source="fixture"):
    return {"schema": 1, "source": source, "route": route, "coverage": coverage,
            "helper": helper, "events": events}


class TraceTest(unittest.TestCase):
    def test_one_entry_then_one_primary(self):
        record = example([event("ui-engineering"), event("motion")])
        result = trace.audit(record)
        self.assertEqual(result["status"], "pass")
        self.assertEqual(result["source"], "fixture")
        self.assertEqual(result["startup_reads"], ["magpie-ui-engineering", "magpie-motion"])

    def test_catalog_is_never_a_read_or_a_pass(self):
        raw = {"id": 2, "result": {"data": [
            {"cwd": "sensitive", "skills": [{"name": "magpie-motion", "path": "/private/input"},
                                            {"name": "other-skill", "path": "/secret"}]},
        ]}}
        record = trace.codex_catalog(raw, "motion")
        self.assertEqual(record["coverage"], "catalog")
        self.assertEqual(trace.audit(record)["status"], "inconclusive")
        self.assertEqual(trace.audit(record)["startup_reads"], [])
        self.assertNotIn("private", str(record))
        self.assertNotIn("sensitive", str(record))
        self.assertNotIn("other-skill", str(record))

    def test_partial_evidence_cannot_prove_absence_of_other_reads(self):
        record = example([event("ui-engineering"), event("motion")], "partial")
        self.assertEqual(trace.audit(record)["status"], "inconclusive")
        self.assertEqual(trace.audit(example([event("ui-engineering")], "partial"))["status"], "inconclusive")
        self.assertEqual(trace.audit(example([event("ui-engineering")]))["status"], "fail")

    def test_overload_wrong_order_and_early_reference_fail(self):
        bad = [
            ([event("ui-engineering"), event("motion"), event("layout")], "unexpected-startup-skill"),
            ([event("motion"), event("ui-engineering")], "startup-order"),
            ([event("ui-engineering"), event("motion"), event("motion")], "duplicate-startup-read"),
            ([event("ui-engineering"), event("motion"), event("motion", kind="reference")], "early-reference"),
        ]
        for events, code in bad:
            with self.subTest(code=code):
                result = trace.audit(example(events, "partial"))
                self.assertEqual(result["status"], "fail")
                self.assertIn(code, {x["code"] for x in result["findings"]})

    def test_helper_requires_explicit_relevant_reason_and_follows_first_read(self):
        helper = {"skill": "magpie-interaction", "reason": "Closing loses keyboard focus."}
        events = [event("ui-engineering"), event("motion"), event("interaction", phase="followup")]
        self.assertEqual(trace.audit(example(events, helper=helper))["status"], "pass")
        self.assertEqual(trace.audit(example(events))["status"], "fail")
        out = trace.audit(example(events, helper=helper))
        self.assertNotIn("keyboard", str(out))
        with self.assertRaisesRegex(ValueError, "helper"):
            trace.audit(example(events, helper={"skill":"magpie-layout", "reason":"not the allowed helper"}))

    def test_review_can_choose_a_relevant_specialist(self):
        events = [event("ui-engineering"), event("ui-review"), event("motion", phase="followup")]
        helper = {"skill":"magpie-motion", "reason":"Reopening flickers."}
        self.assertEqual(trace.audit(example(events, helper=helper, route="review"))["status"], "pass")

    def test_metadata_and_copied_free_text_cannot_fake_a_read(self):
        ev = event("motion", kind="discover")
        with self.assertRaises(ValueError):
            trace.audit(example([ev], "complete", source="observed"))
        ev["command"] = "cat /raw/private/path"
        with self.assertRaisesRegex(ValueError, "event"):
            trace.audit(example([ev], "partial"))

    def test_optional_knowledge_access_is_not_a_mandatory_read(self):
        events = [event("ui-engineering"), event("motion"), event("motion", kind="reference", phase="followup")]
        self.assertEqual(trace.audit(example(events))["status"], "pass")
        self.assertEqual(trace.audit(example([event("ui-engineering"), event("motion")]))["status"], "pass")


if __name__ == "__main__":
    unittest.main()
