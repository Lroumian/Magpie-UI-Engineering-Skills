"""Read-only Codex discovery and Magpie CLI distribution in disposable Linux profiles."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "skills"
NAMES = {p.parent.name for p in SOURCE.glob("*/SKILL.md")}
ROUTER = "magpie-skills"
PLUGIN = "magpie-ui-engineering"
MARKER = "router-probe-marker"
MOTION = "magpie-motion"


def env_for(home):
    paths = {"HOME": home, "XDG_CONFIG_HOME": home / "config",
             "XDG_CACHE_HOME": home / "cache", "XDG_DATA_HOME": home / "data",
             "XDG_STATE_HOME": home / "state", "CODEX_HOME": home / ".codex"}
    for path in paths.values():
        path.mkdir(parents=True, exist_ok=True)
    return {"PATH": os.environ["PATH"], "LANG": "C.UTF-8", "GIT_CONFIG_NOSYSTEM": "1",
            **{k: str(v) for k, v in paths.items()}}


def catalog(command, folders, cwd, env):
    request = [
        {"id": 1, "method": "initialize",
         "params": {"clientInfo": {"name": "magpie_router_probe", "version": "1.0.0"}}},
        {"method": "initialized"},
        {"id": 2, "method": "skills/list",
         "params": {"cwds": list(map(str, folders)), "forceReload": True}},
    ]
    with subprocess.Popen(command + ["app-server"], cwd=cwd, env=env, text=True,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
        proc.stdin.write("".join(json.dumps(x) + "\n" for x in request))
        proc.stdin.flush()
        # The driver exits when it sees the response, not when the server closes.
        import queue
        import threading
        messages = queue.Queue()

        def collect():
            for line in proc.stdout:
                messages.put(line)
            messages.put(None)

        threading.Thread(target=collect, daemon=True).start()
        try:
            for line in iter(lambda: messages.get(timeout=12), None):
                reply = json.loads(line)
                if reply.get("id") != 2:
                    continue
                return {
                    Path(i["cwd"]).resolve(): {
                        s["name"]: s for s in i["skills"] if s["name"] in NAMES | {ROUTER, MARKER}
                    } for i in reply["result"]["data"]
                }
            raise RuntimeError("Codex exited before skills/list")
        finally:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    proc.kill()


def utf16_units(text):
    return len(text.encode("utf-16-le")) // 2


def opencode_probe(command, magpie, base, run):
    user, project_home = (env_for(base / name) for name in ("opencode-disposable", "oc-project-disposable"))
    for env in (user, project_home):
        env.update({"OPENCODE_DISABLE_AUTOUPDATE": "1", "OPENCODE_DISABLE_LSP_DOWNLOAD": "1",
                    "OPENCODE_DISABLE_MODELS_FETCH": "1", "OPENCODE_DISABLE_DEFAULT_PLUGINS": "1"})
    work, neighbor = base / "opencode-target", base / "opencode-other"
    for p in (work, neighbor):
        p.mkdir()
        run(["git"], "init", "-q", env=user, cwd=p)

    def listing(env=user, cwd=work):
        items = json.loads(run(command, "debug", "skill", env=env, cwd=cwd))
        return {i["name"]: i for i in items if i["name"] in NAMES | {ROUTER, MARKER}}

    def op_run(*params, env=user):
        return run(magpie, *params, env=env, cwd=work)

    skroot = Path(user["XDG_CONFIG_HOME"]) / "opencode" / "skills"
    own = skroot / MARKER / "SKILL.md"
    own.parent.mkdir(parents=True)
    own.write_text(f"---\nname: {MARKER}\ndescription: Fixture outside the Magpie library.\n---\n")
    own_bytes = own.read_bytes()
    assert set(listing()) == {MARKER}
    op_run("library", "plugin", "import", ROOT, PLUGIN, "agents=opencode")
    direct = listing()
    assert set(direct) == NAMES | {MARKER}
    assert all(Path(direct[n]["location"]).read_bytes() == (SOURCE / n / "SKILL.md").read_bytes()
               for n in NAMES)

    op_run("library", "skill", "router", "on")
    routed = listing()
    assert set(routed) == {ROUTER, MARKER}
    assert not any((skroot / n / "SKILL.md").exists() for n in NAMES)
    assert all((skroot / ROUTER / ".skills" / n / "SKILL.md").read_bytes() ==
               (SOURCE / n / "SKILL.md").read_bytes() for n in NAMES)

    op_run("library", "skill", "router", MOTION, "direct")
    mixed = listing()
    assert set(mixed) == {ROUTER, MOTION, MARKER}
    assert Path(mixed[MOTION]["location"]).read_bytes() == (SOURCE / MOTION / "SKILL.md").read_bytes()
    assert not (skroot / ROUTER / ".skills" / MOTION).exists()

    op_run("library", "skill", "router", "off")
    restored = listing()
    assert set(restored) == NAMES | {MARKER}
    assert own.read_bytes() == own_bytes
    assert all(Path(restored[n]["location"]).read_bytes() == (SOURCE / n / "SKILL.md").read_bytes()
               for n in NAMES)

    op_run("library", "plugin", "import", ROOT, PLUGIN, "agents=none", env=project_home)
    op_run("library", "project", "add", work, env=project_home)
    failure = run(magpie, "library", "project", "plugin", "on", work, PLUGIN,
                  "agents=opencode", env=project_home, cwd=work, want=1)
    assert "magpie knows of nowhere opencode reads a project's skills" in failure, failure
    assert not listing(env=project_home)
    op_run("library", "skill", "router", "on", env=project_home)
    run([sys.executable, str(ROOT / "scripts/install.py")], "opencode", "--project", work,
        "--apply", env=project_home, cwd=work)
    project = listing(env=project_home)
    adjacent = listing(env=project_home, cwd=neighbor)
    assert set(project) == NAMES and not adjacent

    shared_home = env_for(base / "oc-shared-disposable")
    shared_home.update({k: v for k, v in user.items() if k.startswith("OPENCODE_")})
    shared_project = base / "oc-shared-project"
    shared_project.mkdir()
    run(["git"], "init", "-q", env=shared_home, cwd=shared_project)
    def share(*params):
        return run(magpie, *params, env=shared_home, cwd=shared_project)
    share("library", "plugin", "import", ROOT, PLUGIN, "agents=none")
    share("library", "project", "add", shared_project)
    share("library", "project", "plugin", "on", shared_project, PLUGIN, "agents=codex")
    shared = listing(env=shared_home, cwd=shared_project)
    assert set(shared) == NAMES
    assert all(Path(shared[n]["location"]) == shared_project / ".agents" / "skills" / n / "SKILL.md"
               for n in NAMES)
    share("library", "project", "plugin", "off", shared_project, PLUGIN)
    assert not listing(env=shared_home, cwd=shared_project)
    return {"version": run(command, "--version", env=user, cwd=work),
            "directCatalog": len(direct.keys() & NAMES), "routedCatalog": sorted(routed.keys() - {MARKER}),
            "motionDirectCatalog": sorted(mixed.keys() - {MARKER}), "restoredCatalog": len(restored.keys() & NAMES),
            "magpieProjectAgentRejected": True, "localInstallerProjectCatalog": len(project),
            "neighborProject": len(adjacent), "userMarkerPreserved": True,
            "fromSharedProjectFolder": len(shared), "sharedProjectRemoval": 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--magpie", type=Path, required=True)
    parser.add_argument("--codex", type=Path, required=True)
    parser.add_argument("--opencode", type=Path, help="Check OpenCode skill catalog too")
    parser.add_argument("--offline-wrapper", type=Path, required=True,
                        help="Python exec wrapper that denies IPv4 and IPv6 socket creation")
    args = parser.parse_args()
    prefix = [sys.executable, str(args.offline_wrapper.resolve(strict=True))]
    magpie = prefix + [str(args.magpie.resolve(strict=True))]
    codex = prefix + [str(args.codex.resolve(strict=True))]

    with TemporaryDirectory(prefix="magpie-router-probe-") as empty:
        base = Path(empty).resolve()
        project, sibling = base / "target", base / "other"
        for path in (project, sibling):
            path.mkdir()
        active = env_for(base / "global-disposable")

        def run(command, *params, env=active, cwd=project, want=0):
            p = subprocess.run([*command, *map(str, params)], env=env, cwd=cwd,
                               text=True, capture_output=True, timeout=20)
            assert p.returncode == want, (params, p.stdout, p.stderr)
            return (p.stdout if want == 0 else p.stdout + p.stderr).strip()

        for folder in (project, sibling):
            run(["git"], "init", "-q", cwd=folder)
        # This global assignment is intentional, and exists only in a disposable home.
        skroot = Path(active["CODEX_HOME"]) / "skills"
        own = skroot / MARKER / "SKILL.md"
        own.parent.mkdir(parents=True)
        own.write_text(f"---\nname: {MARKER}\ndescription: Fixture outside the Magpie library.\n---\n")
        own_bytes = own.read_bytes()
        assert set(catalog(codex, (project,), project, active)[project]) == {MARKER}
        run(magpie, "library", "plugin", "import", ROOT, PLUGIN, "agents=codex")
        direct = catalog(codex, (project,), project, active)[project]
        assert set(direct) == NAMES | {MARKER}
        for name in NAMES:
            assert (skroot / name / "SKILL.md").read_bytes() == (SOURCE / name / "SKILL.md").read_bytes()
        direct_chars = sum(utf16_units(direct[n]["description"]) for n in NAMES)

        run(magpie, "library", "skill", "router", "on")
        routed = catalog(codex, (project,), project, active)[project]
        assert set(routed) == NAMES | {MARKER, ROUTER}
        router_file = skroot / ROUTER / "SKILL.md"
        description = routed[ROUTER]["description"]
        router_chars = utf16_units(description)
        assert router_chars <= 1024 and all(name in description for name in NAMES)
        for name in NAMES:
            actual = skroot / ROUTER / ".skills" / name / "SKILL.md"
            assert actual.read_bytes() == (SOURCE / name / "SKILL.md").read_bytes()
            assert str(actual) in router_file.read_text()
            stub = skroot / name
            assert str(actual) in (stub / "SKILL.md").read_text()
            assert "disable-model-invocation: true" in (stub / "SKILL.md").read_text()
            assert re.search(r"(?m)^\s*allow_implicit_invocation:\s*false\s*$",
                             (stub / "agents/openai.yaml").read_text())

        run(magpie, "library", "skill", "router", MOTION, "direct")
        mixed = catalog(codex, (project,), project, active)[project]
        assert set(mixed) == NAMES | {MARKER, ROUTER}
        assert MOTION not in mixed[ROUTER]["description"]
        assert not (skroot / ROUTER / ".skills" / MOTION).exists()
        assert (skroot / MOTION / "SKILL.md").read_bytes() == (SOURCE / MOTION / "SKILL.md").read_bytes()
        for name in NAMES - {MOTION}:
            assert (skroot / ROUTER / ".skills" / name / "SKILL.md").is_file()

        run(magpie, "library", "skill", "router", "off")
        restored = catalog(codex, (project,), project, active)[project]
        assert set(restored) == NAMES | {MARKER}
        assert not (skroot / ROUTER).exists()
        assert own.read_bytes() == own_bytes
        for name in NAMES:
            assert (skroot / name / "SKILL.md").read_bytes() == (SOURCE / name / "SKILL.md").read_bytes()

        scoped = env_for(base / "project-disposable")
        run(magpie, "library", "plugin", "import", ROOT, PLUGIN, "agents=none", env=scoped)
        run(magpie, "library", "project", "add", project, env=scoped)
        run(magpie, "library", "project", "plugin", "on", project, PLUGIN, "agents=codex", env=scoped)
        run(magpie, "library", "skill", "router", "on", env=scoped)
        pair = catalog(codex, (project, sibling), project, scoped)
        assert set(pair[project]) == NAMES and not pair[sibling]
        report = {"magpie": run(magpie, "--version"), "codex": run(codex, "--version"),
                          "directCatalog": len(NAMES), "routedCatalog": len(NAMES) + 1,
                          "generatedExplicitOnlyStubs": len(NAMES), "globalRestore": True,
                          "userMarkerPreserved": True, "projectOnlyWithRouterOn": len(NAMES),
                          "neighborProject": len(pair[sibling]),
                          "directDescriptionUtf16Sum": direct_chars,
                          "routerDescriptionUtf16Only": router_chars}
        if args.opencode:
            report["opencode"] = opencode_probe(
                prefix + [str(args.opencode.resolve(strict=True))], magpie, base, run)
        print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
