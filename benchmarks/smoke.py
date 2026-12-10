"""Validate the graders using known-good examples and intentionally broken copies."""
from pathlib import Path
import os
import re
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
motion = root / "skills/magpie-motion"
components = root / "skills/magpie-components"
review = root / "skills/magpie-ui-review"
cases = [
    ("archive focus successor", review/"examples/work-archive.html",
     ["node", str(root/"benchmarks/archive.test.cjs")], "ARCHIVE_FIXTURE",
     "successor.focus();", "document.body.focus();",
     r"after removal focus must land on the next item"),
    ("archive pending duplicate", review/"examples/work-archive.html",
     ["node", str(root/"benchmarks/archive.test.cjs")], "ARCHIVE_FIXTURE",
     "if (pending) return;\n    const target = current;",
     "const target = current;",
     r"pending duplicate must not send another write|pending write cannot remove the row"),
    ("overlay continuity", motion/"examples/anchored-overlay.html",
     ["node", str(motion/"tests/anchored-resize.cjs")], "OVERLAY_FIXTURE",
     "const held=snapshot(run), remaining=", "const held=plain(panel.getBoundingClientRect()), remaining=",
     r'"first":\[.+?"resized":\['),
    ("equal refresh", components/"examples/refresh-stable.html",
     ["node","--test",str(review/"examples/steady-refresh.test.cjs")], "REFRESH_FIXTURE",
     "if (next !== fingerprint) {", "if (true) {\n        list.replaceChildren();",
     r"replaced: 12"),
    ("stale response", components/"examples/refresh-stable.html",
     ["node","--test",str(review/"examples/steady-refresh.test.cjs")], "REFRESH_FIXTURE",
     "if (ticket !== version) return;", "// mutation: no stale-response guard",
     r"1 !== 0"),
]

with tempfile.TemporaryDirectory(prefix="magpie-benchmark-") as temp:
    for label, fixture, cmd, env, old, new, failure in cases:
        result = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=28)
        assert result.returncode == 0, (label, result.stdout, result.stderr)
        orig = fixture.read_text(encoding="utf-8")
        assert old in orig, f"Stale mutation for {label}"
        bad = Path(temp)/fixture.name
        bad.write_text(orig.replace(old, new), encoding="utf-8")
        result = subprocess.run(cmd, cwd=root, env={**os.environ, env:str(bad)},
                                capture_output=True, text=True, timeout=28)
        output = result.stdout + result.stderr
        assert result.returncode != 0 and re.search(failure, output, re.S), (label, output)
        print(f"PASS {label}: correct example accepted and intended defect rejected")
