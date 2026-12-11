"""Audit sanitized Magpie skill-load evidence without reading chat histories."""
import argparse
import json
from pathlib import Path
import sys

from check_context import ENTRY, ROUTES

SKILLS = {ENTRY, *(p for p, _ in ROUTES.values())}
TRACE_FIELDS = {"schema","source","route","coverage","helper","events"}
EVENT_FIELDS = {"kind","phase","skill"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def known(value, choices):
    return isinstance(value, str) and value in choices


def codex_catalog(raw, route):
    """Accept one exported skills/list response only; a catalog is not a load."""
    require(known(route, ROUTES), "unknown route")
    result = raw.get("result", {}) if isinstance(raw, dict) else {}
    data = result.get("data") if isinstance(result, dict) else None
    require(isinstance(data, list) and len(data) == 1 and isinstance(data[0], dict),
            "need one successful Codex skills/list record for one project")
    require(not data[0].get("errors"), "Codex skill discovery reported errors")
    listing = data[0].get("skills")
    require(isinstance(listing, list), "Codex catalog has no skills list")
    names = {item["name"] for item in listing if isinstance(item, dict) and known(item.get("name"), SKILLS)}
    return {
        "schema":1, "source":"observed", "route":route, "coverage":"catalog", "helper":None,
        "events":[{"kind":"discover", "phase":"startup", "skill":skill} for skill in sorted(names)],
    }


def audit(record):
    require(isinstance(record, dict) and record.keys() == TRACE_FIELDS and record["schema"] == 1,
            "invalid trace envelope")
    source, route, coverage = (record[k] for k in ("source","route","coverage"))
    require(known(source, {"fixture","observed"}) and known(route, ROUTES) and
            known(coverage, {"catalog","partial","complete"}), "invalid source, route or coverage")
    events = record["events"]
    require(isinstance(events, list), "events must be a list")
    primary, recommended = ROUTES[route]
    expected = [ENTRY, primary]
    helper = record["helper"]
    if helper is not None:
        require(isinstance(helper, dict) and helper.keys()=={"skill","reason"} and
                isinstance(helper["reason"], str) and bool(helper["reason"].strip()), "helper requires a skill and reason")
        skill = helper["skill"]
        allowed = (SKILLS - set(expected)) if route == "review" else {recommended}
        require(known(skill, allowed), "helper is not permitted for this route")
    helper_skill = helper["skill"] if helper else None

    findings, startup, followup, catalog = [], [], [], set()
    seen_followup = False

    def flag(code, skill=None):
        finding = {"code":code}
        if skill:
            finding["skill"] = skill
        if finding not in findings:
            findings.append(finding)

    for e in events:
        require(isinstance(e, dict) and e.keys() == EVENT_FIELDS and
                known(e["kind"], {"discover","read","reference"}) and
                known(e["phase"], {"startup","followup"}) and known(e["skill"], SKILLS), "invalid event")
        kind, phase, skill = (e[k] for k in ("kind","phase","skill"))
        require(coverage != "catalog" or kind == "discover", "catalog must not contain read events")
        if kind == "discover":
            catalog.add(skill)
            continue
        if phase == "followup":
            seen_followup = True
            if kind == "read":
                followup.append(skill)
            if skill not in {*expected, helper_skill}:
                flag("unexpected-followup-skill", skill)
        else:
            if seen_followup:
                flag("phase-order")
            if kind == "reference":
                flag("early-reference", skill)
                continue
            if skill not in expected:
                flag("unexpected-startup-skill", skill)
            if skill in startup:
                flag("duplicate-startup-read", skill)
            startup.append(skill)
    if all(x in startup for x in expected) and startup.index(ENTRY) > startup.index(primary):
        flag("startup-order")
    if coverage == "complete":
        require(bool(startup or followup or findings) or not catalog,
                "discovery events alone cannot establish a complete load trace")
        for skill in expected:
            if skill not in startup:
                flag("missing-startup-read", skill)
    status = "fail" if findings else "pass" if coverage == "complete" else "inconclusive"
    return {
        "schema":1, "source":source, "route":route, "coverage":coverage, "status":status,
        "expected_startup":expected, "startup_reads":startup, "followup_reads":followup,
        "discovered":sorted(catalog), "findings":findings,
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    actions = cli.add_subparsers(dest="action", required=True)
    test = actions.add_parser("audit", help="check a sanitized load trace")
    test.add_argument("input", type=Path)
    scan = actions.add_parser("codex-catalog", help="normalize a user-exported skills/list result, not a session log")
    scan.add_argument("input", type=Path)
    scan.add_argument("--route", choices=ROUTES, required=True)
    args = cli.parse_args()
    try:
        data = json.loads(args.input.read_text(encoding="utf-8"))
        output = audit(data) if args.action == "audit" else codex_catalog(data, args.route)
    except (ValueError, OSError) as exc:
        cli.error(str(exc))
    sys.stdout.buffer.write((json.dumps(output, ensure_ascii=False, indent=2)+"\n").encode("utf-8"))
    if args.action == "audit":
        return {"pass":0, "fail":1, "inconclusive":3}[output["status"]]
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
