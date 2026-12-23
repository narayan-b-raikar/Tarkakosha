"""Turn an issue that the website filled in into a correction file.

    python tools/issue_to_correction.py --event "$GITHUB_EVENT_PATH" --out DIR

writes into DIR
    kind             correction, variant, status, passage, delete or report
    file             the name of the correction file
    correction.json  the correction, to be put into corrections/ under that name
    title, body.md   the text of the pull request
or, when the issue can't be used,
    problem.md       why, in words for the person who sent it (exit code 1).

The change is tried on a copy of the texts first, so a pull request is only made
for a change that fits the text as it is now. Everything in the issue comes from
strangers: here it is only data. Names of files are made from the issue's number,
and in the pull request it stands in fences, where nothing is read as Markdown,
as a link or as an @name.
"""
import argparse
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parent))
import apply_corrections as A  # noqa: E402
import content as C  # noqa: E402
import issue_to_content as I  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TITLES = {
    "correction": "संशोधनम्", "variant": "पाठभेदः", "status": "शोधनस्थितिः",
    "passage": "पाठयोगदानम्", "delete": "निष्कासनम्", "report": "दोषसूचना",
}
MAX_EDITS = 60
ADDRESS = re.compile(r"[^\s@<>()\[\],;:\"]+@[^\s@<>()\[\],;:\"]+\.[^\s@<>()\[\],;:\".]+")


def _text(v, limit):
    if v is None:
        return ""
    if not isinstance(v, str):
        raise C.ContentError("a field of the form has the wrong kind of value")
    if len(v) > limit:
        raise C.ContentError("a field of the form is too long")
    return C.nfc(v).replace("\r\n", "\n")


def _names(v, limit=C.MAX_LEVELS):
    if v is None:
        return []
    if not isinstance(v, list) or len(v) > limit:
        raise C.ContentError("a field of the form has the wrong kind of value")
    return [re.sub(r"\s+", " ", _text(x, 500)).strip() for x in v]


def clean(c):
    """Only known fields, of the right kind and length, go any further."""
    kind = c.get("kind")
    if kind not in TITLES:
        raise C.ContentError("unknown kind of change")
    out = {"kind": kind, "grantha_id": _text(c.get("grantha_id"), 64).strip()}
    if out["grantha_id"] and not C.ID_RE.match(out["grantha_id"]):
        raise C.ContentError("bad grantha id")
    out["path"] = _names(c.get("path"))
    if kind == "passage":
        out["category_id"] = _text(c.get("category_id"), 64).strip()
        out["grantha_name"] = _text(c.get("grantha_name"), 300).strip()
        for key, limit in (("original_path", C.MAX_LEVELS), ("levels", C.MAX_LEVELS), ("section_names", C.MAX_NAMES)):
            if c.get(key):
                out[key] = _names(c[key], limit)
        secs = c.get("sections") or []
        if not isinstance(secs, list) or len(secs) > 200 or not all(isinstance(s, dict) for s in secs):
            raise C.ContentError("a field of the form has the wrong kind of value")
        out["sections"] = [{"heading": _text(s.get("heading"), 300).strip(), "text": _text(s.get("text"), C.MAX_TEXT),
                            **({"also": _names(s["also"], C.MAX_ALSO)} if s.get("also") else {})} for s in secs]
    elif kind == "status":
        out["status"] = _text(c.get("status"), 20).strip()
    elif kind != "delete":
        part = c.get("part")
        if kind != "report" and (type(part) is not int or part < 1):
            raise C.ContentError("the part number must be a number")
        out["part"] = part if type(part) is int else 1
        out["heading"] = _text(c.get("heading"), 300).strip()
        if kind == "correction":
            edits = c.get("edits")
            if not isinstance(edits, list) or not edits or not all(isinstance(e, dict) for e in edits):
                raise C.ContentError("there is nothing to change")
            if len(edits) > MAX_EDITS:
                raise C.ContentError("these are too many changes for one correction")
            out["edits"] = [{"find": _text(e.get("find"), C.MAX_FIX), "replace": _text(e.get("replace"), C.MAX_FIX)}
                            for e in edits]
        else:
            out["find"] = _text(c.get("find"), C.MAX_FIX)
        if kind == "variant":
            out["reading"] = _text(c.get("reading"), C.MAX_FIX).strip()
            out["source"] = _text(c.get("source"), 500).strip()
    # An address that someone writes into a note must not stay in the repository.
    out["note"] = ADDRESS.sub("(…)", _text(c.get("note"), 5000)).strip()
    return out


def read_issue(issue):
    """The correction in an issue, with who sent it and when."""
    body = issue.get("body") or ""
    if I.is_packed(body):
        c = I.unpack(I.parse_issue_body(body, I.PACKED_FIELDS)["data"])
    elif I.is_fix(body):
        f = I.parse_issue_body(body, I.FIX_FIELDS)
        c = {**I.fix_from_fields(f), "note": f.get("note", "")}
        if not str(c["part"]).isdigit():
            raise C.ContentError("the part number must be a number")
        c["part"] = int(c["part"])
        if c["kind"] == "correction":
            c["edits"] = [{"find": c.pop("find"), "replace": c.pop("replace")}]
    else:
        f = I.parse_issue_body(body)
        c = {**I.change_from_fields(f), "note": f.get("note", "")}
        c["kind"] = "delete" if c.pop("action") == "delete_node" else "passage"
    c = clean(c)
    login = ((issue.get("user") or {}).get("login") or "")
    number = int(issue.get("number"))
    return {"issue": number, "date": (issue.get("created_at") or "")[:10],
            "login": login if C.LOGIN_RE.match(login) else "", **c}


def fenced(s):
    """Text shown as it is: the fence is longer than any row of backquotes in it."""
    longest = max([2, *(len(m) for m in re.findall(r"`+", s))])
    f = "`" * (longest + 1)
    return f"{f}text\n{s}\n{f}"


def inline(s):
    return re.sub(r"\s+", " ", re.sub(r"[\r\n`@<>\[\]\\*_|#~&]", " ", str(s))).strip()


def describe(c, name="", site=""):
    """Title and text of the pull request."""
    place = " › ".join([inline(name or c.get("grantha_name") or c["grantha_id"]), *map(inline, c["path"])])
    title = f"{TITLES[c['kind']]}: {place if len(place) <= 180 else place[:180] + '…'}"
    b = [f"**स्थानम् (Place):** {place}"]
    if c.get("heading"):
        b.append(f"**अंशः (Part):** {inline(c['heading'])}")
    if site and c["grantha_id"]:
        where = [c["grantha_id"], *(c.get("original_path") or c["path"])]
        b.append(f"[जालस्थाने दृश्यताम् (See it on the website)]({site}#/g/{'/'.join(quote(x, safe='') for x in where)})")
    if c["kind"] == "correction":
        many = len(c["edits"]) > 1
        for i, e in enumerate(c["edits"], 1):
            if many:
                b.append(f"### {i} / {len(c['edits'])}")
            b.append(f"**वर्तमानः पाठः (Now):**\n\n{fenced(e['find'])}\n\n"
                     f"**शुद्धः पाठः (Proposed):**\n\n{fenced(e['replace'] or '(—)')}")
    elif c["kind"] == "variant":
        b.append(f"**मूलपाठः (Text):**\n\n{fenced(c['find'])}\n\n**पाठभेदः (Variant):**\n\n{fenced(c['reading'])}"
                 f"\n\n**आकरः (Source):**\n\n{fenced(c['source'])}")
    elif c["kind"] == "status":
        b.append(f"**शोधनस्थितिः (Status):** {inline(c['status']) or 'not yet proofread'}")
    elif c["kind"] == "delete":
        b.append("**This removes the passage and every passage under it.**")
    elif c["kind"] == "passage":
        b.append("The whole text is in the file of this pull request.")
    if c["note"]:
        b.append(f"**टिप्पणी (Note):**\n\n{fenced(c['note'])}")
    who = f"@{c['login']}" if c["login"] else "a reader"
    b.append(f"**प्रेषकः (Sent by):** {who}, on the website.")
    b.append("**Merge** accepts the change: it is on the website a few minutes later. **Close** rejects it.")
    # GitHub takes 65,536 characters; the file of the pull request has everything.
    text = "\n\n".join(b)
    if len(text) > 60000:
        text = text[:60000] + "\n\n…"
    return title, f"{text}\n\nCloses #{c['issue']}\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--event", required=True, help="path to the GitHub event JSON")
    ap.add_argument("--out", required=True, help="folder to write into")
    ap.add_argument("--content", default=str(ROOT / "content"))
    ap.add_argument("--site", default="", help="address of the website, for the link in the pull request")
    args = ap.parse_args(argv)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    issue = json.loads(Path(args.event).read_text(encoding="utf-8")).get("issue") or {}
    try:
        c = read_issue(issue)
        name = f"{c['date'] or 'undated'}-issue-{c['issue']}.json"
        if not re.fullmatch(r"[0-9a-z-]+\.json", name):
            raise C.ContentError("the issue has no proper date")
        data = C.load(args.content)
        if c["kind"] != "report":
            with tempfile.TemporaryDirectory() as tmp:
                copy = Path(shutil.copytree(args.content, Path(tmp) / "content"))
                file = Path(tmp) / name
                C.write_json(file, c)
                A.apply_one(copy, file)
    except C.ContentError as exc:
        (out / "problem.md").write_text(
            "धन्यवादः। Thank you. This change could not be used as it is.\n\n"
            f"{fenced(str(exc))}\n\nIf the text was changed meanwhile, please open the passage on the website "
            "again and send the correction once more.\n", encoding="utf-8")
        print(f"error: {exc}", file=sys.stderr)
        return 1
    title, body = describe(c, (data["granthas"].get(c["grantha_id"]) or {}).get("name_sa", ""), args.site)
    C.write_json(out / "correction.json", c)
    for key, value in (("kind", c["kind"]), ("file", name), ("title", title), ("body.md", body)):
        (out / key).write_text(value, encoding="utf-8")
    print(f"issue #{c['issue']}: {c['kind']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
