"""Check local onboarding documentation links without making network requests."""
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


def validate(root):
    checked = 0
    sources = (
        "README.md", "README.en.md", "NOTICE.md", "docs/INSTALL.md", "docs/DEMO.md", "docs/STATUS.md",
        "benchmarks/SCREENSHOTS.md", "benchmarks/WAIT-CUE.md",
        "benchmarks/NEXUS-LOCAL-CONTEXT.md", "benchmarks/NEXUS-LAYOUT-PAIR.md",
        "skills/magpie-interaction/references/manual-tab-load.md",
    )
    for name in sources:
        source = root / name
        markdown = source.read_text(encoding="utf-8")
        body = re.sub(r"(?ms)^```[^\n]*\n.*?^```[^\n]*$", "", markdown)
        refs = re.findall(r"\[[^\]\n]*\]\(([^)\s]+)\)", body)
        refs += re.findall(r'<img\s+[^>]*?src="([^"]+)"', body)
        for ref in refs:
            url = urlsplit(ref)
            if url.scheme or url.netloc:
                continue
            file = (source.parent / unquote(url.path)).resolve() if url.path else source
            assert file.is_relative_to(root), f"{source.name}: link escapes repository: {ref}"
            assert file.exists(), f"{source.name}: missing target: {ref}"
            if url.fragment and file.suffix == ".md":
                headings = re.findall(r"(?m)^#{1,6}\s+(.+)$", file.read_text(encoding="utf-8"))
                anchors = {re.sub(r"[^\w -]", "", h.lower()).strip().replace(" ", "-") for h in headings}
                assert unquote(url.fragment) in anchors, f"{source.name}: missing heading: {ref}"
            checked += 1
    for asset in ("policy-preview.webp", "review-reference.webp"):
        assert 0 < (root / "docs/assets" / asset).stat().st_size < 100_000, f"{asset} exceeds 100 KB"
    assert checked >= 12, "quickstart links unexpectedly missing"
    return checked


if __name__ == "__main__":
    print(f"PASS {validate(ROOT)} local quickstart and gallery links")
