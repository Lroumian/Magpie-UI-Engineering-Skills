"""Measure the intended first-read skill footprint, not model token use."""
import argparse
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
ENTRY = "magpie-ui-engineering"
ROUTES = {
    "visual": ("magpie-design-system", "magpie-layout"),
    "motion": ("magpie-motion", "magpie-interaction"),
    "interaction": ("magpie-interaction", "magpie-components"),
    "components": ("magpie-components", "magpie-interaction"),
    "layout": ("magpie-layout", "magpie-design-system"),
    "review": ("magpie-ui-review", None),
}
LIMITS = {"entry_bytes": 3500, "metadata_bytes": 1700, "primary_path_bytes": 9500, "optional_path_bytes": 14000}


def demand(condition, reason):
    if not condition:
        raise ValueError(reason)


def frontmatter(blob):
    text = blob.decode("utf-8")
    parts = text.split("---", 2)
    demand(len(parts) == 3 and not parts[0].strip(), "Missing skill frontmatter")
    fields = [line for line in parts[1].splitlines() if re.match(r"^(name|description): .+", line)]
    demand(len(fields) == 2 and {field.split(":")[0] for field in fields} == {"name", "description"},
           "Need one name and one description per skill")
    return ("\n".join(fields) + "\n").encode("utf-8")


def route_rows(entry):
    rows = {}
    for raw in entry.decode("utf-8").splitlines():
        match = re.match(r"^\|\s*`([a-z][a-z-]*)`\s*\|(.+)\|\s*$", raw)
        if not match:
            continue
        route, content = match.groups()
        demand(route in ROUTES and route not in rows, f"Unexpected or repeated route: {route}")
        cells = [cell.strip() for cell in content.split("|")]
        demand(len(cells) == 3 and cells[0], f"{route}: route must have problem, primary and helper")
        problem, primary, helper = cells
        demand(re.fullmatch(r"magpie-[a-z-]+", primary), f"{route}: one primary required")
        demand((primary, None if helper == "—" else helper) == ROUTES[route],
               f"{route}: primary or optional helper differs from its contract")
        rows[route] = (problem, primary, None if helper == "—" else helper)
    demand(rows.keys() == ROUTES.keys(), "Required route is missing")
    return rows


def measure(root):
    names = [ENTRY] + [p for p, _ in ROUTES.values()]
    files = {name:(root/name/"SKILL.md").read_bytes() for name in names}
    rows = route_rows(files[ENTRY])
    metadata = sum(len(frontmatter(blob)) for blob in files.values())
    entry = len(files[ENTRY])
    total = sum(map(len, files.values()))
    for key, size in {"entry_bytes":entry, "metadata_bytes":metadata}.items():
        demand(size <= LIMITS[key], f"{key} exceeds {LIMITS[key]} bytes")
    report = []
    for route, (problem, primary, helper) in rows.items():
        initial = entry + len(files[primary])
        review_helper_ceiling = (max(len(files[name]) for name in names if name not in {ENTRY, primary})
                                 if route == "review" else 0)
        optional = initial + (len(files[helper]) if helper else review_helper_ceiling)
        for key, size in {"primary_path_bytes":initial, "optional_path_bytes":optional}.items():
            demand(size <= LIMITS[key], f"{route}: {key} exceeds {LIMITS[key]} bytes")
        report.append({
            "route":route, "problem":problem, "primary":primary, "recommended_helper":helper,
            "initial_files":2, "initial_bytes":initial, "recommended_optional_bytes":optional,
            "initial_percent":round(100*initial/total,1),
        })
    return {
        "unit":"UTF-8 bytes", "entry_bytes":entry, "metadata_bytes":metadata,
        "full_skill_bytes":total, "reference_bytes_included":False,
        "limits":LIMITS, "routes":report,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skill-root", type=Path, default=ROOT/"skills")
    args = parser.parse_args()
    try:
        result = measure(args.skill_root)
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    sys.stdout.buffer.write((json.dumps(result, ensure_ascii=False, indent=2)+"\n").encode("utf-8"))


if __name__ == "__main__":
    main()
