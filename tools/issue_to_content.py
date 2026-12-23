"""Read the GitHub issue forms that the website fills in.

.github/ISSUE_TEMPLATE/website.yml       changes made in the text on the website
.github/ISSUE_TEMPLATE/correction.yml    a correction, a variant reading, a
                                         proofreading status or a report
.github/ISSUE_TEMPLATE/contribution.yml  a whole passage

tools/issue_to_correction.py turns what is read here into a correction. The
issue text is treated purely as data: it is parsed field by field, never run or
pasted into a shell.
"""
import base64
import binascii
import json
import re
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import content as C  # noqa: E402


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
# These must match the labels in .github/ISSUE_TEMPLATE/website.yml.
PACKED_FIELDS = {
    "place": "स्थानम् (Place)",
    "changes": "परिवर्तनानि (Changes)",
    "data": "जालस्थानाय (For the website: please leave as it is)",
}
MAX_PACKED = 60_000        # letters in the field; GitHub allows 65,536 in an issue
MAX_UNPACKED = 2_000_000   # bytes, so that a small text can't unpack without end
KINDS = {"correction", "variant", "status", "report"}
NO_RESPONSE = "_No response_"


def is_fix(body):
    return f"### {FIX_FIELDS['kind']}" in (body or "")


def is_packed(body):
    return f"### {PACKED_FIELDS['data']}" in (body or "")


def unpack(text):
    """What site/assets/js/send.js packed: "z1." and the deflated JSON, or "j1."
    and the JSON as it is, both in the web form of base64."""
    text = re.sub(r"\s+", "", text or "").strip("`")
    m = re.fullmatch(r"([zj])1\.([A-Za-z0-9_-]+)", text)
    if not m or len(text) > MAX_PACKED:
        raise C.ContentError("the last field of the form is not complete; please send the change from the website again")
    try:
        raw = base64.urlsafe_b64decode(m[2] + "=" * (-len(m[2]) % 4))
        if m[1] == "z":
            z = zlib.decompressobj(-15)
            raw = z.decompress(raw, MAX_UNPACKED)
            if not z.eof:
                raise C.ContentError("the last field of the form is not complete; please send the change from the website again")
        value = json.loads(raw.decode("utf-8"))
    except (binascii.Error, zlib.error, ValueError, RecursionError) as exc:
        if isinstance(exc, C.ContentError):
            raise
        raise C.ContentError("the last field of the form can't be read; please send the change from the website again")
    if not isinstance(value, dict):
        raise C.ContentError("the last field of the form can't be read; please send the change from the website again")
    return value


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
