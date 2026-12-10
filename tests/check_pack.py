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
    ev = (d / "references/evidence.md").read_text()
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
