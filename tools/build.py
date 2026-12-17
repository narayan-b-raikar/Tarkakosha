"""Build the static website that GitHub Pages serves.

    python tools/build.py                       # check content and build _site/
    python tools/build.py --check               # only check content
    python tools/build.py --repo owner/name     # also enable the "contribute" link

The output folder contains site/ as it is plus a data/ folder:

    data/site.json               mode and repository for the contribution form
    data/catalog.json            categories and granthas (small, loaded first)
    data/granthas/<id>.json      one grantha with all its parts
    data/search.json             every part, for the search page
    data/history/<id>.json       applied corrections of one grantha (when there are any)
"""
import argparse
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import content as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def catalog(data):
    by_cat = {}
    files = {g.get("id"): f"content/granthas/{g.get('category_id')}/{g.get('id')}.json" for g in data["granthas"].values()}
    for g in [*data["granthas"].values(), *C.derived_granthas(data)]:
        by_cat.setdefault(g.get("category_id"), []).append({
            "id": g["id"],
            "name_sa": C.nfc(g.get("name_sa", "")),
            "work_sa": C.nfc(g.get("work_sa", "")),
            "description_sa": C.nfc(g.get("description_sa", "")),
            "parts": len(g.get("nodes", [])),
            "levels": C.clean_names(g.get("levels"), "levels", C.MAX_LEVELS),
            "section_names": C.clean_names(g.get("section_names"), "section_names"),
            "file": files.get(g.get("view_of") or g["id"], ""),
            **({"view_of": g["view_of"]} if g.get("view_of") else {}),
        })
    cats = []
    for c in data["categories"]:
        # The texts named in "order" first, in that order (by date); the rest by name.
        place = {gid: i for i, gid in enumerate(c.get("order") or [])}
        items = sorted(by_cat.get(c["id"], []),
                       key=lambda x: (place.get(x["id"], len(place)), x["name_sa"]))
        cats.append({"id": c["id"], "name_sa": C.nfc(c["name_sa"]), "granthas": items})
    return {"categories": cats}


def search_index(data):
    """Every passage, text by text in the order of the catalogue."""
    rows = []
    ids = [g["id"] for c in catalog(data)["categories"] for g in c["granthas"]]
    place = {gid: i for i, gid in enumerate(ids)}
    for g in sorted(data["granthas"].values(), key=lambda x: place.get(x["id"], len(place))):
        for n in C.normalized_grantha(g)["nodes"]:
            body = "\n".join(
                "\n".join([s["heading"], C.strip_note_marks(s["text"]), *s.get("notes", [])])
                for s in n["sections"]
            )
            rows.append({"g": g["id"], "p": n["path"], "t": body})
    return rows


def data_files(data, repo="", branch="main", mode="static"):
    """Return {relative path: JSON-able object} for the data/ folder."""
    files = {
        "data/site.json": {
            "mode": mode,
            "repo": repo,
            "branch": branch,
            "issue_template": "contribution.yml",
            "built": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        },
        "data/catalog.json": catalog(data),
        "data/search.json": search_index(data),
    }
    for g in data["granthas"].values():
        files[f"data/granthas/{g['id']}.json"] = C.normalized_grantha(g)
    # Extracts are not searched: their words are found in the full text.
    for g in C.derived_granthas(data):
        files[f"data/granthas/{g['id']}.json"] = g
    return files


def history_files(content_dir, data):
    out = {}
    for g in data["granthas"].values():
        hist = C.read_history(content_dir, g["id"])
        if hist:
            out[f"data/history/{g['id']}.json"] = hist
    return out


def build(content_dir, site_dir, out_dir, repo="", branch="main"):
    data = C.load(content_dir)
    problems = C.validate(data)
    if problems:
        return problems
    out_dir = Path(out_dir)
    if out_dir.exists():
        shutil.rmtree(out_dir)
    shutil.copytree(site_dir, out_dir)
    for rel, obj in {**data_files(data, repo, branch), **history_files(content_dir, data)}.items():
        C.write_json(out_dir / rel, obj)
    (out_dir / ".nojekyll").write_text("", encoding="utf-8")
    return []


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--content", default=str(ROOT / "content"))
    ap.add_argument("--site", default=str(ROOT / "site"))
    ap.add_argument("--out", default=str(ROOT / "_site"))
    ap.add_argument("--repo", default="", help="owner/name of the GitHub repository")
    ap.add_argument("--branch", default="main")
    ap.add_argument("--check", action="store_true", help="only check the content")
    args = ap.parse_args(argv)

    if args.check:
        problems = C.validate(C.load(args.content))
    else:
        problems = build(args.content, args.site, args.out, args.repo, args.branch)
    if problems:
        print("Content problems found:", file=sys.stderr)
        for p in problems:
            print("  - " + p, file=sys.stderr)
        return 1
    print("Content is valid." if args.check else f"Built {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
