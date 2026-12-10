import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from subprocess import CompletedProcess, TimeoutExpired

import replay


class ReplayTest(unittest.TestCase):
    def test_assignment_is_repeatable_and_balanced(self):
        plan = replay.plan("codex x.y", "model@revision", "3000 output tokens", "abc123", 47)
        self.assertEqual(plan, replay.plan("codex x.y", "model@revision", "3000 output tokens", "abc123", 47))
        cases = plan["cases"]
        self.assertEqual(len({case["id"] for case in cases}), 12)
        for task in ("overlay", "queue"):
            for group in ("A", "B"):
                self.assertEqual(sum(case["task"] == task and case["group"] == group for case in cases), 3)
        self.assertNotEqual(cases, replay.plan("codex x.y", "model@revision", "3000 output tokens", "abc123", 41)["cases"])

    def test_operations_suite_has_18_balanced_samples_and_keeps_classic(self):
        args = ("codex", "frozen model", "same budget", "abc123", 47)
        current = replay.plan(*args, suite="operations")
        classic = replay.plan(*args)
        self.assertEqual(classic["schema"], 1)
        self.assertNotIn("suite", classic)
        self.assertEqual(current["schema"], 2)
        self.assertEqual(current["suite"], "operations")
        self.assertEqual(len(current["cases"]), 18)
        self.assertEqual(len({case["id"] for case in current["cases"]}), 18)
        for group in ("A", "B"):
            self.assertEqual(sum(case["task"] == "archive" and case["group"] == group for case in current["cases"]), 3)
        self.assertEqual(replay.grade_case(Path("not-a-real-results-folder"), {"id": "c18", "task": "archive", "group": "B"})["status"], "missing")

    def test_missing_artifact_is_not_graded_or_counted_as_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            missing = {"id": "c01", "task": "queue", "group": "B"}
            with patch.object(replay.subprocess, "run") as launch:
                self.assertEqual(replay.grade_case(base, missing)["status"], "missing")
                launch.assert_not_called()

    def test_replay_passes_only_explicit_candidate_and_records_timeout(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            case = {"id": "c01", "task": "overlay", "group": "B"}
            artifact = base / "c01" / "index.html"
            artifact.parent.mkdir()
            artifact.write_text("<p>demo</p>", encoding="utf8")
            with patch.object(replay.subprocess, "run", return_value=CompletedProcess([], 0, "PASS", "")) as run:
                result = replay.grade_case(base, case)
                self.assertEqual(result["status"], "pass")
                self.assertNotIn("group", result)
                self.assertEqual(run.call_args.kwargs["env"]["OVERLAY_FIXTURE"], str(artifact))
            with patch.object(replay.subprocess, "run", side_effect=TimeoutExpired("node", 30)):
                self.assertEqual(replay.grade_case(base, case)["status"], "runner_error")

    def test_plan_with_nonopaque_id_cannot_escape_record_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):
                replay.grade_case(Path(tmp), {"id": "../elsewhere", "task": "overlay", "group": "A"})


if __name__ == "__main__":
    unittest.main()
