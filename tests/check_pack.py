from pathlib import Path
import os
import re
import subprocess

root = Path(__file__).resolve().parents[1]
names = "design-system motion interaction components layout ui-review ui-engineering".split()
links = set()
for suffix in names:
    name = "magpie-" + suffix
    d = root / "skills" / name
    text = (d / "SKILL.md").read_text()
    header = text.split("---", 2)[1]
    assert re.search(rf"(?m)^name: [\"']?{name}[\"']?\s*$", header), name
    assert re.search(r"(?m)^description: .+\S", header), name
    assert (d / "references/evidence.md").is_file(), name
    ev = "\n".join(f.read_text() for f in sorted((d / "references").glob("*.md")))
    urls = re.findall(r"github\.com/yetone/magpie/blob/([a-f0-9]{40})/([^#)\s]+)#L(\d+)(?:-L(\d+))?", ev)
    assert urls or suffix == "ui-engineering", name
    links.update(urls)
    assert any((d / "examples").glob("*")) or (d / "references/example.md").exists(), name
    print(f"PASS {name}: metadata, evidence, example")

if repo := os.getenv("MAGPIE_SOURCE"):
    counts = {}
    for sha, path, start, end in sorted(links):
        k = sha, path
        if k not in counts:
            blob = subprocess.check_output(["git", "-C", repo, "show", f"{sha}:{path}"])
            counts[k] = len(blob.splitlines())
        assert 1 <= int(start) <= int(end or start) <= counts[k], (k, start, end, counts[k])
    print(f"PASS {len(links)} immutable ranges resolve in {len(counts)} pinned source files")
else:
    print(f"INFO {len(links)} pinned ranges found; set MAGPIE_SOURCE for offline path and bounds validation")

import json

market = json.loads((root / ".claude-plugin/marketplace.json").read_text())
manifest = json.loads((root / ".claude-plugin/plugin.json").read_text())
assert market["plugins"][0]["name"] == manifest["name"] == "magpie-ui-engineering"
assert market["plugins"][0]["source"] == "./"
assert (root / "skills" / manifest["name"] / "SKILL.md").is_file()
assert ".claude-plugin" not in {p.name for p in (root/"skills").iterdir()}
for name in ["cover.svg", "motion-demo.gif"]:
    assert (root / "docs/assets" / name).stat().st_size < 900_000, name
print("PASS Claude manifests agree; README assets present and within budget")

import sys
sys.path.insert(0, str(root / "scripts"))
import check_context

report = check_context.measure(root / "skills")
print(f'PASS first-read context budgets across {len(report["routes"])} defined routes')
