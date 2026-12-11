"""Test Magpie project distribution and optional Codex discovery in disposable profiles."""
import argparse
import json
import os
from pathlib import Path
import queue
import subprocess
from tempfile import TemporaryDirectory
import threading
import time

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "skills"
NAMES = sorted(p.name for p in SOURCE.iterdir() if (p / "SKILL.md").is_file())


def files_at(folder):
    return {p.relative_to(folder): p.read_bytes()
            for p in folder.rglob("*") if p.is_file()
            and "__pycache__" not in p.parts and p.suffix != ".pyc"}


def catalog(codex, base, projects, env):
    sequence = [
        {"id": 1, "method": "initialize", "params": {
            "clientInfo": {"name": "magpie_bridge_smoke", "version": "0.2.52"}}},
        {"method": "initialized"},
        {"id": 2, "method": "skills/list", "params": {
            "cwds": [str(project) for project in projects], "forceReload": True}},
    ]
    with subprocess.Popen([codex, "app-server"], env=env, cwd=base, text=True,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL) as proc:
        events = queue.Queue()

        def collect():
            for line in proc.stdout:
                events.put(line)
            events.put(None)

        threading.Thread(target=collect, daemon=True).start()
        try:
            proc.stdin.write("".join(json.dumps(x) + "\n" for x in sequence))
            proc.stdin.flush()
            deadline = time.monotonic() + 12
            while (line := events.get(timeout=max(0, deadline - time.monotonic()))) is not None:
                reply = json.loads(line)
                if reply.get("id") == 2:
                    assert "result" in reply, reply
                    return {Path(entry["cwd"]).resolve(): [
                        x for x in entry["skills"] if x["name"] in NAMES
                    ] for entry in reply["result"]["data"]}
            raise RuntimeError("Codex exited before returning skills/list")
        finally:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    proc.kill()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--magpie", required=True, help="Path to installed Magpie CLI")
    parser.add_argument("--codex", help="Optionally check actual Codex discovery")
    args = parser.parse_args()
    magpie = Path(args.magpie).resolve(strict=True)
    codex = Path(args.codex).resolve(strict=True) if args.codex else None
    with TemporaryDirectory(prefix="magpie-bridge-") as tmp:
        base = Path(tmp).resolve()
        home = base / "home"
        project, sibling = base / "target project", base / "untargeted project"
        project.mkdir()
        sibling.mkdir()
        def profile(place):
            env = {key: os.environ[key] for key in ("PATH", "PATHEXT", "SystemRoot", "SYSTEMROOT",
                   "COMSPEC", "LANG", "LC_ALL", "TMPDIR", "TMP", "TEMP") if key in os.environ}
            env.update(GIT_CONFIG_NOSYSTEM="1", LC_ALL="C")
            for key, value in {"HOME": place, "USERPROFILE": place, "XDG_CONFIG_HOME": place/"config",
                               "XDG_CACHE_HOME": place/"cache", "XDG_DATA_HOME": place/"data",
                               "XDG_STATE_HOME": place/"state", "CODEX_HOME": place/"codex",
                               "APPDATA": place/"roaming", "LOCALAPPDATA": place/"local"}.items():
                value.mkdir(parents=True, exist_ok=True)
                env[key] = str(value)
            return env

        env = profile(home)

        def run(*command, cwd=project, process_env=env, want=0):
            result = subprocess.run(command, cwd=cwd, env=process_env, text=True,
                                    capture_output=True, timeout=25)
            assert result.returncode == want, (command[1:], result.stdout, result.stderr)
            return result.stdout + result.stderr

        def scoped(project_path):
            return sorted(p.parent.name for p in (project_path / ".agents/skills").glob("*/SKILL.md")
                          if p.parent.name in NAMES)

        def global_names():
            roots = (home / ".agents/skills", home / "codex/skills",
                     home / ".claude/skills", home / ".opencode/skills")
            return [name for folder in roots for name in NAMES if (folder / name / "SKILL.md").is_file()]

        for path in (project, sibling):
            run("git", "init", "-q", cwd=path)
            run(magpie, "library", "project", "add", path)
        own = project / ".agents/skills/project-marker/SKILL.md"
        own.parent.mkdir(parents=True)
        own_bytes = b"---\nname: project-marker\ndescription: An unrelated fixture for the install smoke.\n---\n"
        own.write_bytes(own_bytes)
        run(magpie, "library", "plugin", "import", ROOT, "magpie-ui-engineering", "agents=none")
        assert not scoped(project) and not scoped(sibling)
        assert not global_names(), "import must not install to global agent paths"
        run(magpie, "library", "project", "plugin", "on", project, "magpie-ui-engineering", "agents=codex")
        assert scoped(project) == NAMES
        assert not scoped(sibling) and not global_names(), "assignment must not reach sibling or global paths"
        assert not any((project / ".claude/skills" / name / "SKILL.md").exists() for name in NAMES)
        print("PASS project-only assignment; no matching skills in sibling, user scope or unselected Claude scope")

        skill_root = project / ".agents/skills"
        for name in NAMES:
            assert files_at(SOURCE / name) == files_at((skill_root / name).resolve(strict=True)), name
        print("PASS all seven skills and their supporting files match the source")

        if codex:
            entries = catalog(codex, base, (project, sibling), env)
            assert sorted(x["name"] for x in entries[project]) == NAMES, entries
            assert not entries[sibling], entries
            for item in entries[project]:
                expected = skill_root / item["name"] / "SKILL.md"
                assert Path(item["path"]).resolve(strict=True) == expected.resolve(strict=True), item
            print("PASS Codex discovers exactly seven entries from the selected project's files, none in the sibling")

        exported = base / "exported project.json"
        template = ROOT / "examples/magpie-project-codex.json"
        run(magpie, "library", "project", "export", project, exported)
        payload = json.loads(exported.read_text(encoding="utf-8"))
        assert Path(payload.pop("dir")) == project
        assert payload == json.loads(template.read_text(encoding="utf-8")), payload
        print("PASS portable template matches a real export minus the original private project path")

        other = profile(base / "fresh profile")
        transplant = base / "transplant project"
        transplant.mkdir()
        run("git", "init", "-q", cwd=transplant, process_env=other)
        theirs = transplant / ".agents/skills/project-marker/SKILL.md"
        theirs.parent.mkdir(parents=True)
        theirs.write_bytes(own_bytes)
        failed = run(magpie, "library", "project", "apply", template, transplant,
                     cwd=transplant, process_env=other, want=1)
        assert "plugin magpie-ui-engineering: not in this library" in failed, failed
        assert not scoped(transplant)
        assert theirs.read_bytes() == own_bytes
        run(magpie, "library", "plugin", "import", ROOT, "magpie-ui-engineering", "agents=none",
            cwd=transplant, process_env=other)
        assert not scoped(transplant), "import alone is not a project assignment"
        for _ in range(2):
            run(magpie, "library", "project", "apply", template, transplant,
                cwd=transplant, process_env=other)
            assert scoped(transplant) == NAMES
            assert theirs.read_bytes() == own_bytes
            installed = transplant / ".agents/skills"
            assert all(files_at(SOURCE / name) == files_at((installed / name).resolve(strict=True))
                       for name in NAMES)
        if codex:
            entries = catalog(codex, base, (transplant, sibling), other)
            assert sorted(x["name"] for x in entries[transplant]) == NAMES, entries
            assert not entries[sibling], entries
        print("PASS fresh profile requires prior import; two applies preserve all seven and a user-owned skill")

        run(magpie, "library", "project", "plugin", "off", project, "magpie-ui-engineering")
        assert not scoped(project) and not scoped(sibling) and not global_names()
        assert own.read_bytes() == own_bytes, "deactivation must preserve a user-owned skill"
        if codex:
            entries = catalog(codex, base, (project, sibling), env)
            assert not entries[project] and not entries[sibling], entries
        print("PASS project deactivation removes the seven entries without global installation")


if __name__ == "__main__":
    main()
