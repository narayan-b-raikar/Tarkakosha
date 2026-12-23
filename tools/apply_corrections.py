"""Put accepted corrections into the texts.

A correction sent with the website's own sign-in arrives as a pull request that
adds one file, corrections/<date>-<id>.json. Merging it accepts the correction;
the workflow "corrections.yml" then runs

    python tools/apply_corrections.py --report report.md

which changes content/, removes the file and says what was done. A file that no
longer fits the text (someone changed the same words meanwhile) is moved to
corrections/failed/ and named in the report, and the others are still applied.

    python tools/apply_corrections.py --check

only tries every waiting file on a copy; the check on a pull request uses it.
"""
import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import content as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def waiting(folder):
    return sorted(Path(folder).glob("*.json"))


def apply_one(content, file):
    """Apply one file. Either everything in it is applied or nothing is."""
    try:
        c = json.loads(file.read_text(encoding="utf-8"))
    except ValueError as exc:
        raise C.ContentError(f"not a JSON file: {exc}")
    if not isinstance(c, dict):
        raise C.ContentError("not a correction")
    gid = c.get("grantha_id") or ""
    if gid and not (isinstance(gid, str) and C.ID_RE.match(gid)):
        raise C.ContentError("bad grantha id")
    before = {}
    data = C.load(content)
    known = data["files"].get(gid)
    for f in [known, C.history_file(content, gid) if gid else None]:
        if f:
            before[Path(f)] = Path(f).read_bytes() if Path(f).exists() else None
    files_then = {str(f) for f in Path(content).rglob("*.json")}
    try:
        summary = C.apply_web_correction(content, c)
        problems = C.validate(C.load(content))
        if problems:
            raise C.ContentError("; ".join(problems[:5]))
        return summary
    except (C.ContentError, KeyError, TypeError, AttributeError, IndexError) as exc:
        for f, old in before.items():
            if old is None:
                f.unlink(missing_ok=True)
            else:
                f.write_bytes(old)
        for f in Path(content).rglob("*.json"):
            if str(f) not in files_then:
                f.unlink()
        raise C.ContentError(str(exc))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--content", default=str(ROOT / "content"))
    ap.add_argument("--corrections", default=str(ROOT / "corrections"))
    ap.add_argument("--report", default="", help="file to write what was done into")
    ap.add_argument("--check", action="store_true", help="only try, on a copy")
    args = ap.parse_args(argv)
    files = waiting(args.corrections)
    if not files:
        print("No corrections are waiting.")
        return 0

    content = Path(args.content)
    copy = None
    if args.check:
        copy = tempfile.TemporaryDirectory()
        content = Path(shutil.copytree(content, Path(copy.name) / "content"))
    lines, failed = [], 0
    for f in files:
        try:
            summary = apply_one(content, f)
            lines.append(f"- {f.stem}: {summary}")
            if not args.check:
                f.unlink()
        except C.ContentError as exc:
            failed += 1
            lines.append(f"- {f.stem}: NOT applied. {exc}")
            if not args.check:
                (f.parent / "failed").mkdir(exist_ok=True)
                f.replace(f.parent / "failed" / f.name)
    if copy:
        copy.cleanup()
    text = "\n".join(lines)
    print(text)
    if args.report:
        Path(args.report).write_text(text + "\n", encoding="utf-8")
    # For the check a correction that does not fit is a failure; when applying,
    # the workflow reports it and the rest goes on.
    return 1 if failed and args.check else 0


if __name__ == "__main__":
    sys.exit(main())
