"""Read, check and change Tarkakosha content (standard library only).

Content lives in plain JSON files so that every change is a normal git
commit that can be reviewed, undone and kept forever:

    content/categories.json                 list of {id, name_sa, order}
    content/granthas/<category>/<id>.json   one file per grantha

A category's optional "order" lists the ids of its texts in the order in
which they are shown, the oldest author first.  Texts that are not in the
list come after these, by name; an id that no longer exists is ignored.

A grantha file looks like this:

    {
      "id": "nyayasootrani",
      "name_sa": "न्यायसूत्राणि",
      "category_id": "pracheenagranthah",
      "work_sa": "",                         (optional) the main work, if this is
                                             one edition or commentary of it
      "description_sa": "",                  (optional) what the text is
      "source_sa": "",                       (optional) source and licence, shown at the end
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

Joint commentary.  A commentator sometimes explains two or more passages
together (for example "एतानि सूत्राणि व्याख्यातप्रायाणि").  Such a section is
written once, in the first of those passages, with an optional "also" list
of the other passages it covers:

    {"heading": "उपस्कारः", "text": "...",
     "also": [["सप्तमोऽध्यायः", "द्वितीयाह्निकम्", "सूत्रम्–२४"], ...]}

The site then shows that section under every passage in the list, with a
note that says which passages it explains together.  When a change gives
"also" as plain names, a name alone means a passage at the same level
(a sibling) and "a › b › c" means a full path.

Texts are divided in very different ways (only kārikās; adhyāya and sūtra;
mūla and vyākhyā; prakaraṇa and paricchedha ...), so nothing here assumes a
particular division.  A grantha may describe its own division with two
optional lists, which the editor shows as guidance:

    "levels"         names of the levels of "path", from the top down
    "section_names"  names of the parts that each passage usually has, in order

Proofreading and corrections.  A passage may also carry

    "status"   "proofread" (checked once) or "verified" (checked again);
               no key means it has not been proofread yet
    "editors"  GitHub user names of the people whose changes were applied

and a section may carry "variants", other readings of words in it with their
source: [{"anchor": "words in the text", "reading": "...", "source": "..."}].
History of applied corrections is kept in content/history/<grantha id>.json.

Footnotes.  A section may carry "notes", a list of footnote texts.  The text
marks where each note belongs with [^1], [^2], ... (ASCII digits, counted from
1 within that section); every marker must name a note in the list.  The site
shows each marker as a link to its note below the section, and a link back.

Reading pages.  By default every passage has a page of its own.  A text
without commentary, such as the bare sūtras, can instead be read like a book:

    "page_level"     2 shows every passage under an āhnika (level 2) on the
                     āhnika's page, one after another, without part headings
    "hidden_sections" names of parts kept in the data but not shown on a
                     page of passages (for example "विषयः", a note on each sūtra's
                     topic), so the reading is the passages alone

Old addresses.  When a text is divided anew, "moved" keeps the old links to its
passages working:

    "moved"          [{"from": ["old", "path"], "to": ["new", "path"]}]

Commentaries in groups.  A text with many commentaries can gather them:

    "section_groups" [{"name_sa": "दीपिकाव्याख्याः", "sections": ["प्रकाशिका", ...]}]
                     each group's parts stand under one heading on a passage's
                     page, and each of them can be shown or hidden by the reader
                     (hidden at first).  The other parts, except the first,
                     can be hidden too, but are shown at first.

Extracts.  content/views.json lists texts made from one part of another
text, for example the kārikās alone from a text with commentary:

    [{"id": "karikavali", "name_sa": "...", "category_id": "karikah",
      "of": "nyayasiddhantamuktavali", "section": "कारिका",
      "description_sa": "..."}]

They are built when the site is built and are not edited themselves: each
passage links to its place in the full text, where it is corrected.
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
MAX_ALSO = 50
PATH_SEP = "›"
STRUCTURE_KEYS = ("levels", "section_names")
# Proofreading status of a passage.  No "status" key means "not yet proofread".
STATUSES = ("proofread", "verified")
MAX_VARIANTS = 50
MAX_EDITORS = 100
MAX_FIX = 5000
MAX_NOTES = 2000
NOTE_RE = re.compile(r"\[\^([0-9]{1,4})\]")
LOGIN_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")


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
    views_file = root / "views.json"
    views = read_json(views_file) if views_file.exists() else []
    return {"categories": categories, "granthas": granthas, "files": files, "views": views}


def derived_granthas(data):
    """The extracts listed in views.json, built from their full texts."""
    out = []
    by_id = {g.get("id"): g for g in data["granthas"].values() if isinstance(g, dict)}
    for v in data.get("views") or []:
        src = by_id.get(v.get("of"))
        if not src:
            continue
        section = nfc(v.get("section", ""))
        levels = clean_names(src.get("levels"), "levels", MAX_LEVELS)
        nodes = []
        for n in normalized_grantha(src)["nodes"]:
            texts = [strip_note_marks(s["text"]) for s in n["sections"] if s["heading"] == section and s["text"].strip()]
            if texts:
                nodes.append({"path": n["path"], "sections": [{"heading": "", "text": "\n\n".join(texts)}]})
        depth = max((len(n["path"]) for n in nodes), default=1)
        g = {
            "id": v["id"],
            "name_sa": nfc(v.get("name_sa", "")),
            "category_id": v.get("category_id"),
            "description_sa": nfc(v.get("description_sa", "")),
            "source_sa": nfc(src.get("source_sa", "")),
            "view_of": src["id"],
            "page_level": max(depth - 1, 1),
            "nodes": nodes,
        }
        if levels:
            g["levels"] = levels
        out.append(g)
    return out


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


def clean_also(also, node_path=None):
    """The other passages a joint section covers, as full paths.

    Each item is a full path (a list), or text: a name alone is a sibling of
    node_path, "a › b › c" is a full path.  The node's own path and repeats
    are dropped.
    """
    if also is None or also == "":
        return []
    if isinstance(also, str):
        also = also.splitlines()
    if not isinstance(also, list):
        raise ContentError("also must be a list of places")
    own = list(node_path or [])
    out = []
    for item in also:
        if isinstance(item, str):
            item = nfc(item).strip()
            if not item:
                continue
            if PATH_SEP in item:
                path = clean_path([x for x in item.split(PATH_SEP)])
            else:
                if not own:
                    raise ContentError(f"also: {item!r} needs a full place (levels joined with {PATH_SEP})")
                path = own[:-1] + [item]
        else:
            path = clean_path(item)
        if path and path != own and path not in out:
            out.append(path)
    if len(out) > MAX_ALSO:
        raise ContentError(f"also has more than {MAX_ALSO} places")
    return out


def clean_variants(variants):
    """Other readings of words in a section: [{anchor, reading, source}]."""
    if not variants:
        return []
    if not isinstance(variants, list):
        raise ContentError("variants must be a list")
    out = []
    for v in variants:
        if not isinstance(v, dict):
            raise ContentError("each variant must be an object with anchor, reading and source")
        item = {k: nfc(v.get(k, "")).strip() for k in ("anchor", "reading", "source")}
        if not item["reading"]:
            raise ContentError("a variant has no reading")
        if any(len(x) > MAX_FIX for x in item.values()):
            raise ContentError("a variant is too long")
        if item not in out:
            out.append(item)
    if len(out) > MAX_VARIANTS:
        raise ContentError(f"more than {MAX_VARIANTS} variants in one part")
    return out


def clean_notes(notes, text, check=True):
    """Footnotes of a section: a list of strings, each named by [^N] in the text."""
    if notes is None or notes == "" or notes == []:
        notes = []
    if not isinstance(notes, list) or not all(isinstance(x, str) for x in notes):
        raise ContentError("notes must be a list of texts")
    out = [nfc(x).replace("\r\n", "\n").strip() for x in notes]
    if any(not x for x in out):
        raise ContentError("a note is empty")
    if any(len(x) > MAX_FIX for x in out):
        raise ContentError("a note is too long")
    if len(out) > MAX_NOTES:
        raise ContentError(f"more than {MAX_NOTES} notes in one part")
    for m in (NOTE_RE.finditer(text) if check else ()):
        k = int(m.group(1))
        if not 1 <= k <= len(out):
            raise ContentError(f"the text marks note [^{k}], but the part has {len(out)} note(s)")
    return out


def strip_note_marks(text):
    """The text without its footnote markers."""
    return NOTE_RE.sub("", text)


def clean_node_extras(n):
    """The optional "status" and "editors" of a passage, checked."""
    out = {}
    status = n.get("status")
    if status not in (None, ""):
        if status not in STATUSES:
            raise ContentError(f"unknown status {status!r}")
        out["status"] = status
    editors = n.get("editors")
    if editors:
        if not isinstance(editors, list) or not all(isinstance(e, str) and LOGIN_RE.match(e) for e in editors):
            raise ContentError("editors must be a list of GitHub user names")
        seen = []
        for e in editors:
            if e not in seen:
                seen.append(e)
        if len(seen) > MAX_EDITORS:
            raise ContentError("too many editors")
        out["editors"] = seen
    return out


def clean_sections(sections, node_path=None, check_notes=True):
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
            sec = {"heading": heading, "text": text}
            also = clean_also(s.get("also"), node_path)
            if also:
                sec["also"] = also
            variants = clean_variants(s.get("variants"))
            if variants:
                sec["variants"] = variants
            notes = clean_notes(s.get("notes"), text, check_notes)
            if notes:
                sec["notes"] = notes
            out.append(sec)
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
        order = c.get("order")
        if order is not None:
            if not isinstance(order, list) or not all(isinstance(x, str) for x in order):
                errors.append(f"categories.json: order of {cid} must be a list of ids")
            elif len(set(order)) != len(order):
                errors.append(f"categories.json: order of {cid} names a text twice")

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
        for key in ("work_sa", "description_sa", "source_sa"):
            if key in g and not isinstance(g[key], str):
                errors.append(f"{where}: {key} must be text")
        for key in STRUCTURE_KEYS:
            try:
                clean_names(g.get(key), key, MAX_LEVELS if key == "levels" else MAX_NAMES)
            except ContentError as exc:
                errors.append(f"{where}: {exc}")
        pl = g.get("page_level")
        if pl is not None and (not isinstance(pl, int) or isinstance(pl, bool) or not 1 <= pl <= MAX_LEVELS):
            errors.append(f"{where}: page_level must be a whole number from 1 to {MAX_LEVELS}")
        hs = g.get("hidden_sections", [])
        if not isinstance(hs, list) or not all(isinstance(x, str) and x for x in hs):
            errors.append(f"{where}: hidden_sections must be a list of names")
        errors.extend(f"{where}: {e}" for e in section_group_errors(g.get("section_groups")))
        nodes = g.get("nodes")
        if not isinstance(nodes, list):
            errors.append(f"{where}: nodes must be a list")
            continue
        seen = set()
        joint = []
        for i, n in enumerate(nodes):
            try:
                p = clean_path(n.get("path", []) if isinstance(n, dict) else None)
                secs = clean_sections(n.get("sections", []), p)
                clean_node_extras(n)
            except (ContentError, AttributeError) as exc:
                errors.append(f"{where}: node {i + 1}: {exc}")
                continue
            k = tuple(p)
            if k in seen:
                errors.append(f"{where}: node {i + 1}: the path {' › '.join(p) or '(root)'} appears twice")
            seen.add(k)
            for s in secs:
                for a in s.get("also", []):
                    joint.append((i, s["heading"], a))
        errors.extend(f"{where}: {e}" for e in moved_errors(g.get("moved"), seen))
        for i, heading, a in joint:
            if tuple(a) not in seen:
                errors.append(f"{where}: node {i + 1}: part {heading or '(no name)'} is shared with "
                              f"{' › '.join(a)}, which does not exist")
    gids = {g.get("id") for g in data["granthas"].values() if isinstance(g, dict)}
    views = data.get("views") or []
    if not isinstance(views, list):
        return errors + ["views.json must be a list"]
    for v in views:
        vid = v.get("id") if isinstance(v, dict) else None
        if not isinstance(vid, str) or not ID_RE.match(vid):
            errors.append(f"views.json: bad id {vid!r}")
            continue
        if vid in gids:
            errors.append(f"views.json: id {vid} is already used")
        gids.add(vid)
        if v.get("of") not in gids:
            errors.append(f"views.json: {vid}: unknown text {v.get('of')!r}")
        if v.get("category_id") not in cat_ids:
            errors.append(f"views.json: {vid}: unknown category_id {v.get('category_id')!r}")
        if not nfc(v.get("name_sa", "")).strip() or not nfc(v.get("section", "")).strip():
            errors.append(f"views.json: {vid}: name_sa and section are needed")
    return errors


def moved_errors(moved, paths):
    """Problems with a grantha's "moved" list of old addresses."""
    if moved is None:
        return []
    if not isinstance(moved, list):
        return ["moved must be a list"]
    errors, known = [], set()
    for i, m in enumerate(moved, 1):
        try:
            a, b = (tuple(clean_path(m[k])) for k in ("from", "to"))
        except (ContentError, KeyError, TypeError, AttributeError):
            errors.append(f"moved: entry {i} needs a from and a to path")
            continue
        if a in known:
            errors.append(f"moved: {' › '.join(a)} is listed twice")
        known.add(a)
        if a in paths:
            errors.append(f"moved: {' › '.join(a)} still exists")
        if b not in paths:
            errors.append(f"moved: {' › '.join(b)} does not exist")
    return errors


def section_group_errors(groups):
    """Problems with a grantha's "section_groups" (none when it has none)."""
    if groups is None:
        return []
    if not isinstance(groups, list):
        return ["section_groups must be a list"]
    errors, seen = [], set()
    for i, grp in enumerate(groups, 1):
        if not isinstance(grp, dict) or not isinstance(grp.get("name_sa"), str) or not grp["name_sa"].strip():
            errors.append(f"section_groups: group {i} needs a name_sa")
            continue
        names = grp.get("sections")
        if not isinstance(names, list) or not names or not all(isinstance(x, str) and x.strip() for x in names):
            errors.append(f"section_groups: group {i} needs a list of part names")
            continue
        for name in names:
            if name in seen:
                errors.append(f"section_groups: {name} is in more than one group")
            seen.add(name)
    return errors


def normalized_grantha(g):
    out = {k: v for k, v in g.items() if k != "nodes" and k not in STRUCTURE_KEYS}
    for key in STRUCTURE_KEYS:
        names = clean_names(g.get(key), key, MAX_LEVELS if key == "levels" else MAX_NAMES)
        if names:
            out[key] = names
    out["nodes"] = []
    for n in g.get("nodes", []):
        p = clean_path(n.get("path", []))
        out["nodes"].append({"path": p, "sections": clean_sections(n.get("sections", []), p), **clean_node_extras(n)})
    return out


def _retarget_also(nodes, old, new):
    """Point joint sections at a moved passage (new path) or drop it (new None).

    Passages under the old path move with it.
    """
    for n in nodes:
        for s in n.get("sections", []):
            if not s.get("also"):
                continue
            kept = []
            for a in s["also"]:
                a = list(a)
                if a[: len(old)] == old:
                    if new is None:
                        continue
                    a = new + a[len(old):]
                if a not in kept:
                    kept.append(a)
            if kept:
                s["also"] = kept
            else:
                s.pop("also", None)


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
        _retarget_also(g["nodes"], target, None)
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
    # Markers are checked after an edited part has taken back its old notes.
    sections = clean_sections(change.get("sections", []), path, check_notes=False)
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
        # Keep the passage's proofreading status, its editors and the variant
        # readings of parts whose text did not change.
        old = nodes[idx]
        old_secs = {(x.get("heading", ""), x.get("text", "")): x for x in old.get("sections", [])}
        old_by_heading = {}
        for x in old.get("sections", []):
            old_by_heading.setdefault(x.get("heading", ""), x)
        for sec in sections:
            prev = old_secs.get((sec["heading"], sec["text"]))
            if prev and prev.get("variants") and not sec.get("variants"):
                sec["variants"] = prev["variants"]
            # Footnotes stay with a part whose text was edited, as long as the
            # edited text still marks only notes that exist.
            same = old_by_heading.get(sec["heading"])
            if same and same.get("notes") and not sec.get("notes") and NOTE_RE.search(sec["text"]):
                sec["notes"] = same["notes"]
        for sec in sections:
            clean_notes(sec.get("notes"), sec["text"])
        nodes[idx] = {"path": path, "sections": sections, **clean_node_extras(old)}
        if path != original:
            _retarget_also(nodes, original, path)
        verb = "Updated"
    else:
        if path in paths:
            raise ContentError("a part with this path already exists; edit it instead")
        for sec in sections:
            clean_notes(sec.get("notes"), sec["text"])
        nodes.insert(insert_position(nodes, path), {"path": path, "sections": sections})
        verb = "Added"

    # A joint section may name passages that are not in the grantha yet:
    # add them as empty places, so the shared text is shown there now and
    # their own text can be added later.
    created = []
    for s in sections:
        for a in s.get("also", []):
            if a not in [clean_path(n.get("path", [])) for n in nodes]:
                nodes.insert(insert_position(nodes, a), {"path": a, "sections": []})
                created.append(" › ".join(a))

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
    if change.get("editor"):
        add_editor(nodes[[clean_path(n.get("path", [])) for n in nodes].index(path)], change["editor"])
        write_json(new_file, normalized_grantha(g))
    label = " › ".join(path) or "(root)"
    extra = f" (also added empty place(s): {'; '.join(created)})" if created else ""
    return f"{verb} {g['id']}: {label}{extra}"


# --------------------------------------------------------------------------
# Small corrections (the website's "correct this" form, through GitHub issues)
# --------------------------------------------------------------------------

FIX_KINDS = ("correction", "variant", "status", "report")
MAX_HISTORY = 5000


def add_editor(node, login):
    if not login or not LOGIN_RE.match(login):
        return
    eds = list(node.get("editors") or [])
    if login not in eds:
        eds.append(login)
    node["editors"] = eds[-MAX_EDITORS:]


def history_file(root, grantha_id):
    return Path(root) / "history" / f"{grantha_id}.json"


def read_history(root, grantha_id):
    f = history_file(root, grantha_id)
    if not f.exists():
        return []
    data = read_json(f)
    return data if isinstance(data, list) else []


def apply_fix(root, fix, login="", issue=None, date=""):
    """Apply one small change to one passage and record it in its history.

    fix = {"kind": "correction" | "variant" | "status",
           "grantha_id", "path": [...], "part": 1-based number of the part,
           "heading": the part's name (checked when given),
           "find": the words now in the text, "replace": the corrected words,
           "reading", "source" (variant), "status" (status: "", "proofread" or "verified")}

    The words to find must occur exactly once in that part, so a correction
    can never change the wrong place.  Returns (summary, history entry).
    """
    root = Path(root)
    kind = (fix.get("kind") or "").strip()
    if kind not in FIX_KINDS or kind == "report":
        raise ContentError(f"this kind of change is not applied automatically: {kind!r}")
    data = load(root)
    gid = (fix.get("grantha_id") or "").strip()
    g = data["granthas"].get(gid)
    if not g:
        raise ContentError(f"grantha {gid!r} not found")
    gfile = data["files"][gid]
    path = clean_path(fix.get("path") or [])
    node = next((n for n in g.get("nodes", []) if clean_path(n.get("path", [])) == path), None)
    if node is None:
        raise ContentError("the passage was not found; it may have been moved")
    entry = {"date": date, "login": login, "issue": issue, "kind": kind, "path": path}

    if kind == "status":
        new = (fix.get("status") or "").strip()
        if new and new not in STATUSES:
            raise ContentError(f"unknown status {new!r}")
        old = node.get("status", "")
        if new == old:
            raise ContentError("the passage already has this status")
        if new:
            node["status"] = new
        else:
            node.pop("status", None)
        entry.update({"before": old, "after": new})
        summary = f"Status of {gid}: {' › '.join(path)} is now {new or 'not proofread'}"
    else:
        try:
            part = int(str(fix.get("part") or "1").strip())
        except ValueError:
            raise ContentError("the part number must be a number")
        secs = node.get("sections", [])
        if not 1 <= part <= len(secs):
            raise ContentError(f"this passage has no part number {part}")
        sec = secs[part - 1]
        heading = nfc(fix.get("heading") or "").strip()
        if heading and heading != sec.get("heading", ""):
            raise ContentError(f"part {part} is now called {sec.get('heading')!r}, not {heading!r}")
        find = nfc(fix.get("find") or "").replace("\r\n", "\n")
        if not find.strip():
            raise ContentError("the words to look for are empty")
        if len(find) > MAX_FIX:
            raise ContentError("the words to look for are too long")
        count = sec["text"].count(find)
        if count == 0:
            raise ContentError("the words to look for are not in that part (the text may have changed already)")
        if count > 1:
            raise ContentError(f"the words to look for occur {count} times in that part; give a few more words")
        entry["heading"] = sec.get("heading", "")
        if kind == "correction":
            repl = nfc(fix.get("replace") or "").replace("\r\n", "\n")
            if len(repl) > MAX_FIX:
                raise ContentError("the corrected words are too long")
            if repl == find:
                raise ContentError("the corrected words are the same as the old ones")
            sec["text"] = sec["text"].replace(find, repl, 1).rstrip()
            entry.update({"before": find, "after": repl})
            summary = f"Corrected {gid}: {' › '.join(path)}, part {part}"
        else:
            reading = nfc(fix.get("reading") or "").strip()
            source = nfc(fix.get("source") or "").strip()
            if not reading:
                raise ContentError("the other reading is empty")
            if not source:
                raise ContentError("please name the source (edition or manuscript) of the other reading")
            sec["variants"] = list(sec.get("variants") or []) + [{"anchor": find.strip(), "reading": reading, "source": source}]
            entry.update({"anchor": find.strip(), "reading": reading, "source": source})
            summary = f"Added a variant reading to {gid}: {' › '.join(path)}, part {part}"

    add_editor(node, login)
    write_json(gfile, normalized_grantha(g))
    hist = read_history(root, gid)
    hist.append(entry)
    write_json(history_file(root, gid), hist[-MAX_HISTORY:])
    return summary, entry


# --------------------------------------------------------------------------
# Corrections made on the website (tools/issue_to_correction.py writes them,
# tools/apply_corrections.py applies them)
# --------------------------------------------------------------------------

def replace_all_at_once(text, edits):
    """Put every edit into the text as it stands now.

    The words of each edit must occur exactly once in the text and no two edits
    may touch each other, so the order of the edits does not matter and a
    correction can never change the wrong place.
    """
    places = []
    for e in edits:
        if not isinstance(e, dict):
            raise ContentError("an edit must have the old and the new words")
        find = nfc(e.get("find")).replace("\r\n", "\n")
        repl = nfc(e.get("replace")).replace("\r\n", "\n")
        if not find.strip():
            raise ContentError("the words to look for are empty")
        if len(find) > MAX_FIX or len(repl) > MAX_FIX:
            raise ContentError("the words are too long")
        if find == repl:
            raise ContentError("the corrected words are the same as the old ones")
        at = text.find(find)
        if at < 0:
            raise ContentError(f"these words are not in the text now: {find[:80]!r}")
        # Places that overlap count too: "च च" stands twice in "च च च".
        if text.find(find, at + 1) >= 0:
            raise ContentError(f"these words occur more than once in the text: {find[:80]!r}")
        places.append((at, at + len(find), repl))
    places.sort()
    for a, b in zip(places, places[1:]):
        if b[0] < a[1]:
            raise ContentError("two changes touch the same words")
    for start, end, repl in reversed(places):
        text = text[:start] + repl + text[end:]
    return text.rstrip()


def apply_correction(root, c):
    """Apply one correction, as a file of corrections/ holds it, and return a
    one-line summary. "login" is the GitHub name of the reader who sent it."""
    root = Path(root)
    kind = c.get("kind")
    login = c.get("login") if LOGIN_RE.match(str(c.get("login") or "")) else ""
    issue, date = c.get("issue"), str(c.get("date") or "")
    if kind == "delete":
        return apply_change(root, {"action": "delete_node", "grantha_id": c.get("grantha_id"),
                                   "path": c.get("path") or []})
    if kind == "passage":
        change = {k: c[k] for k in ("category_id", "grantha_id", "grantha_name", "path", "original_path",
                                    "sections", "levels", "section_names") if c.get(k)}
        change.setdefault("path", [])
        if login:
            change["editor"] = login
        return apply_change(root, {"action": "save", **change})
    if kind != "correction":
        fix = {k: c.get(k) for k in ("kind", "grantha_id", "path", "part", "heading", "find",
                                     "reading", "source", "status")}
        return apply_fix(root, fix, login=login, issue=issue, date=date)[0]

    data = load(root)
    gid = str(c.get("grantha_id") or "")
    g = data["granthas"].get(gid)
    if not g:
        raise ContentError(f"grantha {gid!r} not found")
    path = clean_path(c.get("path") or [])
    node = next((n for n in g.get("nodes", []) if clean_path(n.get("path", [])) == path), None)
    if node is None:
        raise ContentError("the passage was not found; it may have been moved")
    part, secs = c.get("part"), node.get("sections", [])
    if type(part) is not int or not 1 <= part <= len(secs):
        raise ContentError(f"this passage has no part number {part}")
    sec = secs[part - 1]
    if nfc(c.get("heading")).strip() != nfc(sec.get("heading")).strip():
        raise ContentError(f"part {part} is now called {sec.get('heading')!r}, not {c.get('heading')!r}")
    edits = c.get("edits") or []
    if not edits:
        raise ContentError("there is nothing to change")
    sec["text"] = replace_all_at_once(nfc(sec["text"]), edits)
    add_editor(node, login)
    write_json(data["files"][gid], normalized_grantha(g))
    hist = read_history(root, gid)
    hist += [{"date": date, "login": login, "issue": issue, "kind": kind, "path": path,
              "heading": sec.get("heading", ""), "before": nfc(e.get("find")), "after": nfc(e.get("replace"))}
             for e in edits]
    write_json(history_file(root, gid), hist[-MAX_HISTORY:])
    return f"Corrected {gid}: {' › '.join(path)}, part {part}"
