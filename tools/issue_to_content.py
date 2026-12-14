"""Turn a contribution or correction issue into a content change.

GitHub Actions runs this for an issue made with
.github/ISSUE_TEMPLATE/contribution.yml (a whole passage) or
.github/ISSUE_TEMPLATE/correction.yml (a small correction, a variant reading
or a proofreading status), once the workflow has decided that the change may
be applied (a maintainer approved it, or its author is trusted).

    python tools/issue_to_content.py --event "$GITHUB_EVENT_PATH" --summary out.md

The issue text is treated purely as data: it is parsed field by field and
written with json.dump, never run or pasted into a shell.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import content as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent

# These must match the labels in .github/ISSUE_TEMPLATE/contribution.yml.
FIELDS = {
    "action": "क्रिया (Action: save or delete)",
    "category": "विभागः (Category id)",
    "grantha": "ग्रन्थः (Grantha name)",
    "grantha_id": "ग्रन्थसङ्केतः (Grantha id, for an existing grantha)",
    "levels": "स्तराणां नामानि (Names of the grantha's levels, optional)",
    "section_names": "अंशानां नामानि (Names of the parts of each passage, optional)",
    "original_path": "मूलस्थानम् (Original path, only when correcting an existing part)",
    "path": "स्थानम् (Path: one level per line)",
    "sections": "पाठांशाः (Sections)",
    "note": "टिप्पणी (Note for the editor)",
}
# These must match the labels in .github/ISSUE_TEMPLATE/correction.yml.
FIX_FIELDS = {
    "kind": "प्रकारः (Kind)",
    "grantha_id": "ग्रन्थसङ्केतः (Grantha id)",
    "path": "स्थानम् (Place: one level per line)",
    "part": "अंशसङ्ख्या (Part number)",
    "heading": "अंशनाम (Part name)",
    "find": "वर्तमानः पाठः (Words now in the text)",
    "replace": "शुद्धः पाठः (Corrected words)",
    "reading": "पाठभेदः (Other reading)",
    "source": "आकरः (Source of the other reading)",
    "status": "शोधनस्थितिः (Proofreading status)",
    "note": "टिप्पणी (Note)",
}
KINDS = {"correction", "variant", "status", "report"}
NO_RESPONSE = "_No response_"


def is_fix(body):
    return f"### {FIX_FIELDS['kind']}" in (body or "")


def parse_issue_body(body, fields=None):
    """Split an issue-form body into {field id: text}."""
    fields = fields or FIELDS
    by_heading = {f"### {label}": key for key, label in fields.items()}
    values, current, buf = {}, None, []
    for line in (body or "").replace("\r\n", "\n").split("\n"):
        key = by_heading.get(line.strip())
        if key:
            if current:
                values[current] = "\n".join(buf)
            current, buf = key, []
        elif current:
            buf.append(line)
    if current:
        values[current] = "\n".join(buf)
    out = {}
    for key in fields:
        v = values.get(key, "").strip("\n")
        # Keep the inner spacing of the words to find; trim only the ends.
        v = v.strip()
        out[key] = "" if v == NO_RESPONSE else v
    return out


def fix_from_fields(f):
    kind = f.get("kind", "").strip().lower()
    if kind not in KINDS:
        raise C.ContentError(f"unknown kind {kind!r}")
    return {
        "kind": kind,
        "grantha_id": f.get("grantha_id", "").strip(),
        "path": lines(f.get("path")),
        "part": f.get("part", "").strip() or "1",
        "heading": f.get("heading", "").strip(),
        "find": f.get("find", ""),
        "replace": f.get("replace", ""),
        "reading": f.get("reading", ""),
        "source": f.get("source", ""),
        "status": f.get("status", "").strip().lower(),
    }


def parse_sections(text):
    """'## heading' lines start a section; the lines after it are its text.

    Text before the first '## ' line is a section without a heading, so a
    passage that has only one undivided text needs no heading at all.

    Lines that start with '@' right after a heading (before any text) name the
    other passages that this section also explains (joint commentary): a
    name alone is a passage at the same level, 'a › b › c' is a full place.
    """
    sections = []
    heading, buf, also, started = "", [], [], False

    def close():
        if started or "\n".join(buf).strip():
            sec = {"heading": heading, "text": "\n".join(buf).strip("\n")}
            if also:
                sec["also"] = list(also)
            sections.append(sec)

    for line in (text or "").split("\n"):
        if line.startswith("## ") or line.rstrip() == "##":
            close()
            heading, buf, also, started = line[3:].strip(), [], [], True
        elif line.lstrip().startswith("@") and not "\n".join(buf).strip():
            name = line.lstrip()[1:].strip()
            if name:
                also.append(name)
        else:
            buf.append(line)
    close()
    return sections


def lines(text):
    return [x.strip() for x in (text or "").split("\n") if x.strip()]


def change_from_fields(f):
    action = (f.get("action") or "save").strip().lower()
    if "delete" in action:
        if not f.get("grantha_id"):
            raise C.ContentError("a deletion needs the grantha id")
        return {
            "action": "delete_node",
            "grantha_id": f["grantha_id"],
            "path": lines(f.get("original_path") or f.get("path")),
        }
    change = {
        "action": "save",
        "category_id": f.get("category", "").strip(),
        "grantha_name": f.get("grantha", "").strip(),
        "grantha_id": f.get("grantha_id", "").strip(),
        "path": lines(f.get("path")),
        "sections": parse_sections(f.get("sections")),
    }
    if f.get("original_path"):
        change["original_path"] = lines(f["original_path"])
    # Only a filled-in field changes the grantha's division.
    for key in ("levels", "section_names"):
        if lines(f.get(key)):
            change[key] = lines(f[key])
    return change


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--event", required=True, help="path to the GitHub event JSON")
    ap.add_argument("--content", default=str(ROOT / "content"))
    ap.add_argument("--summary", required=True, help="file to write a Markdown summary into")
    ap.add_argument("--kind-only", action="store_true", help="only print the kind of change (save, delete, correction, ...)")
    args = ap.parse_args(argv)

    event = json.loads(Path(args.event).read_text(encoding="utf-8"))
    issue = event.get("issue") or {}
    number = issue.get("number")
    body = issue.get("body") or ""
    login = ((issue.get("user") or {}).get("login") or "")
    if args.kind_only:
        if is_fix(body):
            print(parse_issue_body(body, FIX_FIELDS).get("kind", "").strip().lower() or "unknown")
        else:
            print("delete" if "delete" in parse_issue_body(body).get("action", "").lower() else "save")
        return 0
    try:
        if is_fix(body):
            fix = fix_from_fields(parse_issue_body(body, FIX_FIELDS))
            summary, _ = C.apply_fix(args.content, fix, login=login if C.LOGIN_RE.match(login) else "",
                                     issue=number, date=(issue.get("created_at") or "")[:10])
        else:
            change = change_from_fields(parse_issue_body(body))
            if change["action"] == "save" and C.LOGIN_RE.match(login):
                change["editor"] = login
            summary = C.apply_change(args.content, change)
        problems = C.validate(C.load(args.content))
        if problems:
            raise C.ContentError("; ".join(problems))
    except C.ContentError as exc:
        Path(args.summary).write_text(
            "This contribution could not be applied automatically.\n\n"
            f"Reason: {exc}\n\nPlease correct the issue text and add the `approved` label again.\n",
            encoding="utf-8")
        print(f"error: {exc}", file=sys.stderr)
        return 1
    Path(args.summary).write_text(
        f"Thank you. This contribution is now part of Tarkakosha.\n\n{summary}\n"
        f"\nThe website updates in a few minutes.\n",
        encoding="utf-8")
    print(f"issue #{number}: {summary}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
