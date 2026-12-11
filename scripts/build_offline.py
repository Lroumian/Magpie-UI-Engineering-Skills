"""Write a portable Skills ZIP from the reviewed file manifest (no Git or network)."""
import argparse
import hashlib
import io
from pathlib import Path, PureWindowsPath
import re
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "magpie-ui-engineering"
SEGMENT = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_.-]*")


def build(root: Path) -> bytes:
    names = (root / "scripts/offline-files.txt").read_text(encoding="utf-8").splitlines()
    seen = set()
    if not names:
        raise ValueError("empty manifest")
    buffer = io.BytesIO()
    with ZipFile(buffer, "w", compression=ZIP_STORED) as archive:
        for name in sorted(names):
            parts = name.split("/")
            for index, part in enumerate(parts):
                if index == 0 and part == ".claude-plugin":
                    continue
                if not SEGMENT.fullmatch(part) or part.endswith(".") or PureWindowsPath(part).is_reserved():
                    raise ValueError(f"unsafe archive path: {name}")
            if name.casefold() in seen:
                raise ValueError(f"duplicate archive path: {name}")
            seen.add(name.casefold())
            path = root
            for part in parts:
                path = path / part
                if path.is_symlink():
                    raise ValueError(f"symlink is not allowed: {name}")
            if not path.is_file():
                raise ValueError(f"missing manifest file: {name}")
            info = ZipInfo(f"{PREFIX}/{name}", date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3  # fixed metadata even when building on Windows
            info.external_attr = 0o100644 << 16
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new ZIP path (refuses to overwrite)")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".zip":
        parser.error("output must end in .zip")
    try:
        data = build(ROOT)
        with args.output.open("xb") as out:
            out.write(data)
    except (OSError, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
    print(f"SHA256 {hashlib.sha256(data).hexdigest()}  {args.output.name}")


if __name__ == "__main__":
    main()
