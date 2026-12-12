"""Check Claude Code lists the active project skills, not upgrade backups."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess

from codex_upgrade_discovery import require, run


def discover_claude(executable, base, env, project, sibling, names, expected):
    config = base / "Profile" / "claude"
    config.mkdir(exist_ok=True)
    env = {**env, "CLAUDE_CONFIG_DIR": str(config), "DISABLE_AUTOUPDATER": "1",
           "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_TELEMETRY": "1"}
    # Only initialize the local protocol. Never submit a user message or invoke a skill.
    request_id = "catalog"
    command = [executable, "--print", "--input-format", "stream-json", "--output-format",
               "stream-json", "--verbose", "--strict-mcp-config", "--setting-sources", "project"]
    request = {"type": "control_request", "request_id": request_id, "request": {"subtype": "initialize"}}
    for cwd, expected_names in ((project, expected), (sibling, set())):
        result = subprocess.run(command, input=json.dumps(request) + "\n", cwd=cwd,
                                env=env, capture_output=True, encoding="utf-8", timeout=25)
        require(result.returncode == 0, f"Claude diagnostic exited with status {result.returncode}.")
        rows = [json.loads(line) for line in result.stdout.splitlines() if line.strip()]
        require(len(rows) == 1 and rows[0].get("type") == "control_response",
                "Expected only an initialization response, with no conversation events.")
        response = rows[0].get("response", {})
        require(response.get("request_id") == request_id and response.get("subtype") == "success",
                "Claude failed to initialize the local command catalog.")
        commands = response.get("response", {}).get("commands")
        require(isinstance(commands, list), "Claude did not return a command catalog.")
        actual = sorted((row["name"], row.get("descriptionEnding"))
                        for row in commands if row.get("name") in names)
        # 2.1.337 reports source kind, not filesystem paths. The staged controls
        # distinguish active and backup locations independently of catalog deduplication.
        wanted = sorted((name, " (project)") for name in expected_names)
        require(actual == wanted,
                f"Unexpected Claude catalog in {cwd.name}: expected {len(wanted)} project entries, "
                f"observed {len(actual)} package entries.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--claude", default="claude", help="Path to a local Claude Code executable")
    parser.add_argument("--baseline", type=Path, help="Optional older extracted pack; otherwise use a local fixture")
    parser.add_argument("--skill", default="magpie-components", help="A skill known to differ from baseline")
    args = parser.parse_args()
    executable = shutil.which(args.claude)
    if not executable:
        parser.error("Claude Code executable not found")
    try:
        run(str(Path(executable).resolve()), args.baseline.resolve(strict=True) if args.baseline else None,
            args.skill, host="claude", catalog=discover_claude)
    except (ValueError, KeyError, OSError, subprocess.SubprocessError) as exc:
        parser.error(str(exc))
    print("PASS Claude Code: project catalog 7, sibling 0; moving active out leaves 6.")
    print("PASS An activated backup is visible again; final project catalog 7, sibling 0. No model call.")


if __name__ == "__main__":
    main()
