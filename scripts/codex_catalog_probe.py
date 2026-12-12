"""Produce a sanitized Codex skills/list trace in a disposable project (no model calls)."""
import argparse
import json
import os
from pathlib import Path
from queue import Empty, Queue
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import threading
import time

from check_context import ROOT, ROUTES
from check_skill_trace import codex_catalog


def exchange(command, cwd, env, projects=None):
    events = Queue()
    messages = (
        {"id":1,"method":"initialize","params":{"clientInfo":{"name":"skill_catalog_probe","version":"1"}}},
        {"method":"initialized"},
        {"id":2,"method":"skills/list","params":{"cwds":[str(path) for path in (projects or (cwd,))],"forceReload":True}},
    )
    with subprocess.Popen([command, "app-server"], cwd=cwd, env=env, text=True, encoding="utf-8",
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
        def collect():
            for line in proc.stdout:
                events.put(line)
            events.put(None)

        threading.Thread(target=collect, daemon=True).start()
        try:
            proc.stdin.write("".join(json.dumps(x)+"\n" for x in messages))
            proc.stdin.flush()
            deadline = time.monotonic() + 20
            while (line := events.get(timeout=max(0, deadline-time.monotonic()))) is not None:
                message = json.loads(line)
                if isinstance(message, dict) and message.get("id") == 2:
                    return message
            raise ValueError("Codex app-server closed before reporting the catalog")
        except Empty as exc:
            raise ValueError("Codex skill discovery timed out") from exc
        finally:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    proc.kill()


def isolated_env(home):
    # Only the process/runtime settings necessary for a local diagnostic.
    env = {k: os.environ[k] for k in ("PATH","SystemRoot","COMSPEC","PATHEXT","TEMP","TMP","LANG","LC_ALL","TERM")
           if k in os.environ}
    for key, path in {"HOME":home,"USERPROFILE":home,"CODEX_HOME":home/"codex",
                      "XDG_CONFIG_HOME":home/"config","XDG_CACHE_HOME":home/"cache",
                      "XDG_DATA_HOME":home/"data","XDG_STATE_HOME":home/"state",
                      "APPDATA":home/"roaming","LOCALAPPDATA":home/"local"}.items():
        path.mkdir(exist_ok=True)
        env[key] = str(path)
    return env


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--codex", default="codex")
    p.add_argument("--route", choices=ROUTES, required=True)
    args = p.parse_args()
    codex = shutil.which(args.codex)
    if not codex:
        p.error("Codex executable not found")
    try:
        with TemporaryDirectory(prefix="magpie-codex-catalog-") as d:
            home, project = Path(d)/"home", Path(d)/"project"
            home.mkdir()
            project.mkdir()
            env = isolated_env(home)
            subprocess.run([sys.executable, str(ROOT/"scripts/install.py"), "codex", "--project", str(project), "--apply"],
                           env=env, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
            report = codex_catalog(exchange(codex, project, env), args.route)
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        # Do not echo raw app-server output, project paths, or host configuration.
        p.error(f"isolated catalog probe failed ({type(exc).__name__})")
    sys.stdout.buffer.write((json.dumps(report, ensure_ascii=False, indent=2)+"\n").encode("utf-8"))


if __name__ == "__main__":
    main()
