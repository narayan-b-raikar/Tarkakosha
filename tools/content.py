"""Read, check and change Tarkakosha content (standard library only).

Content lives in plain JSON files so that every change is a normal git
commit that can be reviewed, undone and kept forever:

    content/categories.json                 list of {id, name_sa}
    content/granthas/<category>/<id>.json   one file per grantha

A grantha file looks like this:

    {
      "id": "nyayasootrani",
      "name_sa": "न्यायसूत्राणि",
      "category_id": "pracheenagranthah",
      "description_sa": "",                  (optional)
      "levels": ["अध्यायः", "आह्निकम्", "सूत्रम्"],   (optional)
      "section_names": ["सूत्रम्", "भाष्यम्"],      (optional)
      "nodes": [
        {"path": ["प्रथमोऽध्यायः", "प्रथमाह्निकम्", "सूत्रम्–१"],
         "sections": [{"heading": "सूत्रम्", "text": "..."}]}
      ]
    }

"path" is the free hierarchy (any number of levels, any names) and
"sections" are the free content fields.  Both ideas come from the original
Tarkakosha editor and are kept unchanged.

Texts are divided in very different ways (only kārikās; adhyāya and sūtra;
mūla and vyākhyā; prakaraṇa and paricchedha ...), so nothing here assumes a
particular division.  A grantha may describe its own division with two
optional lists, which the editor shows as guidance:

    "levels"         names of the levels of "path", from the top down
    "section_names"  names of the parts that each passage usually has, in order
"""
import json
import os
import re
import unicodedata
from pathlib import Path

from translit import slugify

ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")
MAX_LEVELS = 12
MAX_TEXT = 200_000
MAX_NAMES = 20
STRUCTURE_KEYS = ("levels", "section_names")


class ContentError(ValueError):
    """A change or a file that breaks the content rules."""


def nfc(value):
    return unicodedata.normalize("NFC", str(value if value is not None else ""))


def read_json(path):
    # utf-8-sig also reads files saved with a byte-order mark by PowerShell.
    with open(path, encoding="utf-8-sig") as fh:
        return json.load(fh)


def write_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    os.replace(tmp, path)


# --------------------------------------------------------------------------
# Loading and checking
# --------------------------------------------------------------------------

def load(root):
    """Return {'categories': [...], 'granthas': {id: grantha}, 'files': {id: Path}}."""
    root = Path(root)
    cats_file = root / "categories.json"
    categories = read_json(cats_file) if cats_file.exists() else []
    granthas, files = {}, {}
    gdir = root / "granthas"
    if gdir.exists():
        for f in sorted(gdir.glob("*/*.json")):
            g = read_json(f)
            gid = g.get("id") if isinstance(g, dict) else None
            key = gid if gid not in granthas else f"{gid}@{f}"
            granthas[key] = g
            files[key] = f
    return {"categories": categories, "granthas": granthas, "files": files}


def clean_path(path):
    if isinstance(path, str):
        path = path.splitlines()
    if not isinstance(path, list):
        raise ContentError("path must be a list of level names")
    out = [nfc(p).strip() for p in path]
    out = [p for p in out if p]
    if len(out) > MAX_LEVELS:
        raise ContentError(f"path has more than {MAX_LEVELS} levels")
    return out


def clean_names(names, what="names", limit=MAX_NAMES):
    """A list of short names (one per line when given as text), blanks and repeats removed."""
    if names is None:
        return []
    if isinstance(names, str):
        names = names.splitlines()
    if not isinstance(names, list) or not all(isinstance(n, str) for n in names):
        raise ContentError(f"{what} must be a list of names")
    out = []
    for n in names:
        n = nfc(n).strip()
        if n and n not in out:
            if len(n) > 200:
                raise ContentError(f"a name in {what} is too long")
            out.append(n)
    if len(out) > limit:
        raise ContentError(f"{what} has more than {limit} names")
    return out


def clean_sections(sections):
    if not isinstance(sections, list):
        raise ContentError("sections must be a list")
    out = []
    for s in sections:
        if not isinstance(s, dict):
            raise ContentError("each section must be an object with heading and text")
        heading = nfc(s.get("heading", "")).strip()
        text = nfc(s.get("text", "")).replace("\r\n", "\n").rstrip()
        if len(text) > MAX_TEXT:
            raise ContentError("a section is too long")
        if heading or text:
            out.append({"heading": heading, "text": text})
    return out


def validate(data):
    """Return a list of human-readable problems (empty when all is well)."""
    errors = []
    cats = data["categories"]
    if not isinstance(cats, list):
        return ["categories.json must be a list"]
    cat_ids = set()
    for c in cats:
        cid = c.get("id") if isinstance(c, dict) else None
        if not isinstance(cid, str) or not ID_RE.match(cid):
            errors.append(f"categories.json: bad category id {cid!r}")
            continue
        if cid in cat_ids:
            errors.append(f"categories.json: duplicate category id {cid}")
        cat_ids.add(cid)
        if not nfc(c.get("name_sa", "")).strip():
            errors.append(f"categories.json: category {cid} has no name_sa")

    for key, g in data["granthas"].items():
        f = data["files"][key]
        where = f"{f.parent.name}/{f.name}"
        if not isinstance(g, dict):
            errors.append(f"{where}: must be a JSON object")
            continue
        gid = g.get("id")
        if "@" in key:
            errors.append(f"{where}: grantha id {gid} is used by more than one file")
        if not isinstance(gid, str) or not ID_RE.match(gid):
            errors.append(f"{where}: bad grantha id {gid!r}")
        elif f.stem != gid:
            errors.append(f"{where}: file name must be {gid}.json")
        cid = g.get("category_id")
        if cid not in cat_ids:
            errors.append(f"{where}: unknown category_id {cid!r}")
        elif f.parent.name != cid:
            errors.append(f"{where}: file must be in folder granthas/{cid}/")
        if not nfc(g.get("name_sa", "")).strip():
            errors.append(f"{where}: name_sa is empty")
        for key in STRUCTURE_KEYS:
            try:
                clean_names(g.get(key), key, MAX_LEVELS if key == "levels" else MAX_NAMES)
            except ContentError as exc:
                errors.append(f"{where}: {exc}")
        nodes = g.get("nodes")
        if not isinstance(nodes, list):
            errors.append(f"{where}: nodes must be a list")
            continue
        seen = set()
        for i, n in enumerate(nodes):
            try:
                p = clean_path(n.get("path", []) if isinstance(n, dict) else None)
                clean_sections(n.get("sections", []))
            except (ContentError, AttributeError) as exc:
                errors.append(f"{where}: node {i + 1}: {exc}")
                continue
            k = tuple(p)
            if k in seen:
                errors.append(f"{where}: node {i + 1}: the path {' › '.join(p) or '(root)'} appears twice")
            seen.add(k)
    return errors


def normalized_grantha(g):
    out = {k: v for k, v in g.items() if k != "nodes" and k not in STRUCTURE_KEYS}
    for key in STRUCTURE_KEYS:
        names = clean_names(g.get(key), key, MAX_LEVELS if key == "levels" else MAX_NAMES)
        if names:
            out[key] = names
    out["nodes"] = [
        {"path": clean_path(n.get("path", [])), "sections": clean_sections(n.get("sections", []))}
        for n in g.get("nodes", [])
    ]
    return out


# --------------------------------------------------------------------------
# Changes (used by the local editor and by the GitHub contribution workflow)
# --------------------------------------------------------------------------

def _grantha_file(root, category_id, grantha_id):
    return Path(root) / "granthas" / category_id / f"{grantha_id}.json"


def _common_prefix(a, b):
    n = 0
    for x, y in zip(a, b):
        if x != y:
            break
        n += 1
    return n


def insert_position(nodes, path):
    """Index after the last node that shares the longest path prefix.

    This keeps a new passage next to its siblings instead of at the very end.
    """
    best, best_len = len(nodes), -1
    for i, n in enumerate(nodes):
        cp = _common_prefix(n.get("path", []), path)
        if cp >= best_len and cp > 0:
            best, best_len = i + 1, cp
    return best


def _find_category(data, category_id):
    for c in data["categories"]:
        if c.get("id") == category_id:
            return c
    return None


def apply_change(root, change):
    """Apply one change and return a short English summary.

    change["action"] is one of:
      save            add a new node or replace one (when original_path is given)
      delete_node     remove a node and every node under it
      delete_grantha  remove a whole grantha file
      add_category    add a category to categories.json
    """
    root = Path(root)
    data = load(root)
    problems = validate(data)
    if problems:
        raise ContentError("content is already invalid: " + "; ".join(problems[:3]))
    action = change.get("action", "save")

    if action == "add_category":
        name = nfc(change.get("category_name", "")).strip()
        if not name:
            raise ContentError("category name is required")
        cid = change.get("category_id") or slugify(name, "category")
        if not ID_RE.match(cid):
            raise ContentError(f"bad category id {cid!r}")
        if _find_category(data, cid) or any(nfc(c.get("name_sa")) == name for c in data["categories"]):
            raise ContentError("this category already exists")
        cats = data["categories"] + [{"id": cid, "name_sa": name}]
        write_json(root / "categories.json", cats)
        return f"Added category {cid}"

    grantha_id = change.get("grantha_id") or ""
    g = data["granthas"].get(grantha_id) if grantha_id else None
    gfile = data["files"].get(grantha_id) if grantha_id else None

    if action == "delete_grantha":
        if not g:
            raise ContentError("grantha not found")
        gfile.unlink()
        return f"Deleted grantha {grantha_id}"

    if action == "delete_node":
        if not g:
            raise ContentError("grantha not found")
        target = clean_path(change.get("path", []))
        before = len(g["nodes"])
        g["nodes"] = [n for n in g["nodes"] if clean_path(n.get("path", []))[: len(target)] != target]
        removed = before - len(g["nodes"])
        if not removed:
            raise ContentError("no part with that path was found")
        write_json(gfile, normalized_grantha(g))
        return f"Deleted {removed} part(s) from {grantha_id}"

    if action != "save":
        raise ContentError(f"unknown action {action!r}")

    category_id = change.get("category_id") or (g or {}).get("category_id")
    if not category_id or not _find_category(data, category_id):
        raise ContentError(f"unknown category {category_id!r}")
    name = nfc(change.get("grantha_name", "")).strip() or (g or {}).get("name_sa", "")
    if not name:
        raise ContentError("grantha name is required")
    path = clean_path(change.get("path", []))
    sections = clean_sections(change.get("sections", []))
    original = change.get("original_path")
    original = clean_path(original) if original is not None else None

    if g is None:
        # Reuse a grantha with the same name before making a new one.
        for key, cand in data["granthas"].items():
            if nfc(cand.get("name_sa", "")).strip() == name:
                g, gfile, grantha_id = cand, data["files"][key], key
                break
    if g is None:
        if original is not None:
            raise ContentError("grantha not found for this edit")
        base = slugify(name, "grantha")
        grantha_id, n = base, 2
        while grantha_id in data["granthas"]:
            grantha_id, n = f"{base}{n}", n + 1
        g = {"id": grantha_id, "name_sa": name, "category_id": category_id, "nodes": []}
        gfile = None

    nodes = g.setdefault("nodes", [])
    paths = [clean_path(n.get("path", [])) for n in nodes]
    if original is not None:
        if original not in paths:
            raise ContentError("the part being edited was not found; it may have been moved or deleted")
        idx = paths.index(original)
        if path != original and path in paths:
            raise ContentError("another part already uses this path")
        nodes[idx] = {"path": path, "sections": sections}
        verb = "Updated"
    else:
        if path in paths:
            raise ContentError("a part with this path already exists; edit it instead")
        nodes.insert(insert_position(nodes, path), {"path": path, "sections": sections})
        verb = "Added"

    # The grantha's own division, when the change gives one.  An empty list
    # removes it; a missing key leaves it as it is.
    for key in STRUCTURE_KEYS:
        if change.get(key) is not None:
            names = clean_names(change[key], key, MAX_LEVELS if key == "levels" else MAX_NAMES)
            if names:
                g[key] = names
            else:
                g.pop(key, None)

    g["name_sa"] = name
    old_file = gfile
    g["category_id"] = category_id
    new_file = _grantha_file(root, category_id, g["id"])
    write_json(new_file, normalized_grantha(g))
    if old_file and Path(old_file).resolve() != new_file.resolve() and Path(old_file).exists():
        Path(old_file).unlink()
    label = " › ".join(path) or "(root)"
    return f"{verb} {g['id']}: {label}"
