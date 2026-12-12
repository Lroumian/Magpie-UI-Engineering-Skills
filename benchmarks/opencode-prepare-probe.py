"""Stage a small synthetic probe. Does not install a runtime or run inference."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "benchmarks" / "tasks" / "opencode-drawer-route.txt"
OVERLAY = BASE.with_name("opencode-route-descriptions.json")
NAMES = (
    "magpie-ui-engineering", "magpie-motion", "magpie-interaction",
    "magpie-layout", "magpie-design-system", "magpie-components", "magpie-ui-review",
)
EXPECTED_BASE = "42ddaea1c11c541cd4102ad970e8d44f54c62d3d9a8a07693e6322edb105fa64"
HINT = b"First check the project's available skills and load a relevant one if it exists.\n"

# Fixed loopback URL and dummy token. A benchmark cannot point this config at a hosted provider.
CONFIG = """{
  "model": "loopback/qwen-local",
  "small_model": "loopback/qwen-local",
  "enabled_providers": ["loopback"],
  "autoupdate": false,
  "share": "disabled",
  "permission": { "*": "deny", "skill": "allow" },
  "provider": {
    "loopback": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "local test server",
      "options": { "baseURL": "http://127.0.0.1:19863/v1", "apiKey": "local-synthetic-only" },
      "models": { "qwen-local": { "name": "Qwen local", "tool_call": true, "limit": {"context": 8192, "output": 512} } }
    }
  }
}
"""


def sha(data):
    return hashlib.sha256(data).hexdigest()


def prepare(out, variant, installed, descriptions="stock", selection="all"):
    base = BASE.read_bytes()
    if sha(base) != EXPECTED_BASE:
        raise ValueError("Unexpected base task bytes; do not change a frozen probe")
    if selection not in ("all", "motion-only") or (selection == "motion-only" and not installed):
        raise ValueError("Motion-only requires an installed probe")
    if descriptions not in ("stock", "scoped") or (
        descriptions == "scoped" and (not installed or selection != "all")
    ):
        raise ValueError("Scoped descriptions require the seven installed skills")
    if variant not in ("plain", "generic-hint"):
        raise ValueError("Unexpected prompt variant")
    scope = {}
    if descriptions == "scoped":
        scope = json.loads(OVERLAY.read_text(encoding="utf-8"))
        if not isinstance(scope, dict) or set(scope) != {"magpie-motion", "magpie-interaction"}:
            raise ValueError("Unexpected scope experiment")
        if any(not isinstance(value, str) or not value.strip() or len(value.splitlines()) != 1
               for value in scope.values()):
            raise ValueError("Each candidate description must be one non-empty line")
    prompt = base + (HINT if variant == "generic-hint" else b"")
    out.mkdir()
    work = out / "project"
    work.mkdir()
    (out / "home").mkdir()
    (work / "opencode.json").write_bytes(CONFIG.encode("ascii"))
    (out / "prompt.txt").write_bytes(prompt)
    skill_hashes = {}
    if installed:
        target = work / ".opencode" / "skills"
        target.mkdir(parents=True)
        for name in (("magpie-motion",) if selection == "motion-only" else NAMES):
            shutil.copytree(ROOT / "skills" / name, target / name)
            skill = target / name / "SKILL.md"
            original = skill.read_bytes()
            if name in scope:
                replacement = ("description: " + json.dumps(scope[name])).encode("utf-8")
                changed, count = re.subn(rb"(?m)^description: [^\n]+$", lambda _: replacement, original)
                if count != 1 or original == changed:
                    raise ValueError(f"Unable to stage the scope experiment for {name}")
                skill.write_bytes(changed)
            skill_hashes[name] = sha(skill.read_bytes())
    return {
        "variant": variant, "installed": installed, "descriptions": descriptions,
        "selection": selection, "promptSha256": sha(prompt),
        "hostConfigBeforeOpenCodeSha256": sha(CONFIG.encode("ascii")), "skillSha256": skill_hashes,
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("output", type=Path, help="New directory whose parent already exists")
    p.add_argument("--variant", choices=["plain", "generic-hint"], required=True)
    p.add_argument("--installation", choices=["installed", "absent"], required=True)
    p.add_argument("--descriptions", choices=["stock", "scoped"], default="stock")
    p.add_argument("--selection", choices=["all", "motion-only"], default="all")
    args = p.parse_args()
    try:
        manifest = prepare(args.output, args.variant, args.installation == "installed", args.descriptions, args.selection)
    except (OSError, ValueError) as exc:
        p.error(str(exc))
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
