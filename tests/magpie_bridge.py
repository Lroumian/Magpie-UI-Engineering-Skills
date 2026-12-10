"""Local Magpie integration smoke; no model call, installation, or user-profile changes."""
import argparse
import json
import os
import queue
import threading
import time
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
NAMES = sorted(p.name for p in (ROOT / "skills").iterdir() if (p / "SKILL.md").is_file())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--magpie", required=True, help="Path to installed Magpie CLI")
    parser.add_argument("--codex", help="Optionally check actual Codex discovery")
    args = parser.parse_args()
    magpie = Path(args.magpie).resolve(strict=True)
    codex = Path(args.codex).resolve(strict=True) if args.codex else None
    with TemporaryDirectory(prefix="magpie-bridge-") as tmp:
        home = Path(tmp) / "home"
        project = Path(tmp) / "project"
        project.mkdir()
        env = dict(os.environ)
        for key, value in {"HOME":home, "USERPROFILE":home, "XDG_CONFIG_HOME":home/"config",
            "XDG_CACHE_HOME":home/"cache", "XDG_DATA_HOME":home/"data",
            "XDG_STATE_HOME":home/"state", "CODEX_HOME":home/"codex",
            "APPDATA":home/"roaming", "LOCALAPPDATA":home/"local"}.items():
            value.mkdir(parents=True, exist_ok=True)
            env[key] = str(value)

        def run(*command):
            out = subprocess.run(command, cwd=project, env=env, text=True,
                                 capture_output=True, check=True, timeout=18)
            return out.stdout

        run("git", "init", "-q")
        run(magpie, "library", "plugin", "import", ROOT, "magpie-ui-engineering", "agents=none")
        run(magpie, "library", "project", "add", project)
        run(magpie, "library", "project", "plugin", "on", project, "magpie-ui-engineering", "agents=codex")
        skills = project / ".agents/skills"
        actual = sorted(p.parent.name for p in skills.glob("*/SKILL.md"))
        assert actual == NAMES, actual
        assert (skills / "magpie-motion/examples/scroll-handoff.html").is_file()
        print("PASS Magpie distributes all seven skills and supporting files into a clean project")
        if codex:
            sequence = [
                {"id":1,"method":"initialize","params":{"clientInfo":{"name":"magpie_bridge_smoke","version":"0.2.2"}}},
                {"method":"initialized"},
                {"id":2,"method":"skills/list","params":{"cwds":[str(project)],"forceReload":True}},
            ]
            reply = None
            with subprocess.Popen([codex,"app-server"],env=env,cwd=project,text=True,
                                  stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as proc:
                events = queue.Queue()

                def collect():
                    for line in proc.stdout:
                        events.put(line)
                    events.put(None)

                threading.Thread(target=collect,daemon=True).start()
                try:
                    proc.stdin.write("".join(json.dumps(x)+"\n" for x in sequence))
                    proc.stdin.flush()  # Keep stdin open while the app server discovers skills.
                    deadline = time.monotonic()+12
                    while (line := events.get(timeout=max(0,deadline-time.monotonic()))) is not None:
                        result = json.loads(line)
                        if result.get("id")==2:
                            reply = result
                            break
                finally:
                    if proc.poll() is None:
                        proc.terminate()
                        try:
                            proc.wait(timeout=2)
                        except subprocess.TimeoutExpired:
                            proc.kill()
            assert reply and "result" in reply, reply
            actual = sorted(x["name"] for x in reply["result"]["data"][0]["skills"] if x["name"].startswith("magpie-"))
            assert actual == NAMES, actual
            print("PASS Codex discovers the same seven uniquely named Magpie-distributed skills")


if __name__ == "__main__":
    main()
