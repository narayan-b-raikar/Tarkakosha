"""Tests for the content tools (run: python -m unittest discover -s tests)."""
import http.client
import json
import shutil
import sys
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import build as B  # noqa: E402
import content as C  # noqa: E402
import issue_to_content as I  # noqa: E402
import apply_corrections as A  # noqa: E402
import issue_to_correction as P  # noqa: E402
import serve as S  # noqa: E402
from translit import deva_to_iast, slugify  # noqa: E402


def make_content(tmp):
    root = Path(tmp) / "content"
    (root / "granthas" / "prachina").mkdir(parents=True)
    C.write_json(root / "categories.json", [
        {"id": "prachina", "name_sa": "प्राचीनग्रन्थाः"},
        {"id": "navya", "name_sa": "नव्यग्रन्थाः"},
    ])
    C.write_json(root / "granthas" / "prachina" / "nyayasutrani.json", {
        "id": "nyayasutrani", "name_sa": "न्यायसूत्राणि", "category_id": "prachina",
        "nodes": [
            {"path": ["अ१", "आ१", "सू१"], "sections": [{"heading": "सूत्रम्", "text": "प्रमाण"}]},
            {"path": ["अ२", "आ१", "सू१"], "sections": []},
        ],
    })
    return root


class TranslitTest(unittest.TestCase):
    def test_iast(self):
        self.assertEqual(deva_to_iast("न्यायसूत्राणि"), "nyāyasūtrāṇi")
        self.assertEqual(deva_to_iast("प्रथमोऽध्यायः"), "prathamo'dhyāyaḥ")
        self.assertEqual(deva_to_iast("कृष्णः"), "kṛṣṇaḥ")

    def test_slug(self):
        self.assertEqual(slugify("न्यायसूत्राणि"), "nyayasutrani")
        self.assertEqual(slugify("तर्कसङ्ग्रहः"), "tarkasangrahah")
        self.assertEqual(slugify("!!!", "x"), "x")


class ContentTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.root = make_content(self.tmp)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def grantha(self, cat="prachina", gid="nyayasutrani"):
        return C.read_json(self.root / "granthas" / cat / f"{gid}.json")

    def test_repository_content_is_valid(self):
        self.assertEqual(C.validate(C.load(ROOT / "content")), [])

    def test_validate_finds_problems(self):
        g = self.grantha()
        g["nodes"].append({"path": ["अ१", "आ१", "सू१"], "sections": []})
        g["category_id"] = "missing"
        g["source_sa"] = ["not", "text"]
        g["work_sa"] = 5
        C.write_json(self.root / "granthas" / "prachina" / "nyayasutrani.json", g)
        errors = C.validate(C.load(self.root))
        self.assertTrue(any("unknown category_id" in e for e in errors))
        self.assertTrue(any("appears twice" in e for e in errors))
        self.assertTrue(any("source_sa must be text" in e for e in errors))
        self.assertTrue(any("work_sa must be text" in e for e in errors))

    def test_new_node_goes_next_to_its_siblings(self):
        C.apply_change(self.root, {
            "action": "save", "category_id": "prachina", "grantha_name": "न्यायसूत्राणि",
            "path": ["अ१", "आ१", "सू२"], "sections": [{"heading": "सूत्रम्", "text": "x"}],
        })
        paths = [n["path"] for n in self.grantha()["nodes"]]
        self.assertEqual(paths[1], ["अ१", "आ१", "सू२"])
        self.assertEqual(paths[2], ["अ२", "आ१", "सू१"])

    def test_duplicate_path_is_refused(self):
        with self.assertRaises(C.ContentError):
            C.apply_change(self.root, {
                "action": "save", "category_id": "prachina", "grantha_name": "न्यायसूत्राणि",
                "path": ["अ१", "आ१", "सू१"], "sections": [],
            })

    def test_edit_replaces_node_and_can_rename_path(self):
        C.apply_change(self.root, {
            "action": "save", "category_id": "prachina", "grantha_id": "nyayasutrani",
            "grantha_name": "न्यायसूत्राणि", "original_path": ["अ१", "आ१", "सू१"],
            "path": ["अ१", "आ१", "सूत्रम्–१"], "sections": [{"heading": "भाष्यम्", "text": " t "}],
        })
        node = self.grantha()["nodes"][0]
        self.assertEqual(node["path"], ["अ१", "आ१", "सूत्रम्–१"])
        self.assertEqual(node["sections"], [{"heading": "भाष्यम्", "text": " t"}])

    def test_edit_of_missing_node_is_refused(self):
        with self.assertRaises(C.ContentError):
            C.apply_change(self.root, {
                "action": "save", "category_id": "prachina", "grantha_id": "nyayasutrani",
                "grantha_name": "न्यायसूत्राणि", "original_path": ["nope"], "path": ["x"], "sections": [],
            })

    def test_new_grantha_and_category_move(self):
        msg = C.apply_change(self.root, {
            "action": "save", "category_id": "navya", "grantha_name": "तर्कसङ्ग्रहः",
            "path": ["मङ्गलम्"], "sections": [{"heading": "", "text": "निधाय हृदि"}],
        })
        self.assertIn("tarkasangrahah", msg)
        self.assertTrue((self.root / "granthas" / "navya" / "tarkasangrahah.json").exists())
        C.apply_change(self.root, {
            "action": "save", "category_id": "prachina", "grantha_id": "tarkasangrahah",
            "grantha_name": "तर्कसङ्ग्रहः", "original_path": ["मङ्गलम्"], "path": ["मङ्गलम्"], "sections": [],
        })
        self.assertFalse((self.root / "granthas" / "navya" / "tarkasangrahah.json").exists())
        self.assertTrue((self.root / "granthas" / "prachina" / "tarkasangrahah.json").exists())
        self.assertEqual(C.validate(C.load(self.root)), [])

    def test_delete_node_removes_children(self):
        C.apply_change(self.root, {"action": "delete_node", "grantha_id": "nyayasutrani", "path": ["अ१"]})
        self.assertEqual([n["path"] for n in self.grantha()["nodes"]], [["अ२", "आ१", "सू१"]])

    def test_grantha_keeps_its_own_division(self):
        base = {"action": "save", "category_id": "navya", "grantha_name": "कारिकावली", "path": ["कारिका–१"],
                "sections": [{"heading": "", "text": "नूतनजलधररुचये"}]}
        C.apply_change(self.root, dict(base, levels=["कारिका", "कारिका"], section_names=["मूलम्", " ", "व्याख्या"]))
        g = self.grantha("navya", "karikavali")
        self.assertEqual(g["levels"], ["कारिका"])
        self.assertEqual(g["section_names"], ["मूलम्", "व्याख्या"])
        self.assertEqual(g["nodes"][0]["sections"], [{"heading": "", "text": "नूतनजलधररुचये"}])
        # A change without the keys leaves the division alone.
        C.apply_change(self.root, dict(base, path=["कारिका–२"]))
        self.assertEqual(self.grantha("navya", "karikavali")["levels"], ["कारिका"])
        # An empty list removes it.
        C.apply_change(self.root, dict(base, path=["कारिका–३"], levels=[], section_names=[]))
        g = self.grantha("navya", "karikavali")
        self.assertNotIn("levels", g)
        self.assertNotIn("section_names", g)
        self.assertEqual(C.validate(C.load(self.root)), [])

    def test_bad_division_is_reported(self):
        g = self.grantha()
        g["levels"] = "अध्यायः"
        g["section_names"] = [1, 2]
        C.write_json(self.root / "granthas" / "prachina" / "nyayasutrani.json", g)
        errors = C.validate(C.load(self.root))
        self.assertTrue(any("section_names" in e for e in errors))

    def test_add_category(self):
        C.apply_change(self.root, {"action": "add_category", "category_name": "लेखाः"})
        ids = [c["id"] for c in C.read_json(self.root / "categories.json")]
        self.assertIn("lekhah", ids)

    def test_reads_files_with_byte_order_mark(self):
        p = self.root / "categories.json"
        p.write_bytes(b"\xef\xbb\xbf" + p.read_bytes())
        self.assertEqual(len(C.load(self.root)["categories"]), 2)


class JointCommentaryTest(unittest.TestCase):
    """One commentary written once and shown under several passages."""

    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.root = make_content(self.tmp)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def nodes(self):
        g = C.read_json(self.root / "granthas" / "prachina" / "nyayasutrani.json")
        return {tuple(n["path"]): n for n in g["nodes"]}

    def save(self, path, sections, **extra):
        return C.apply_change(self.root, {"action": "save", "grantha_id": "nyayasutrani",
                                          "path": path, "sections": sections, **extra})

    def test_sibling_names_become_full_places_and_missing_ones_are_added(self):
        msg = self.save(["अ१", "आ१", "सू२"], [
            {"heading": "सूत्रम्", "text": "द्वितीयम्"},
            {"heading": "भाष्यम्", "text": "सहव्याख्या", "also": ["सू३", "अ२ › आ१ › सू१", "सू२"]},
        ])
        self.assertIn("also added empty place", msg)
        n = self.nodes()
        self.assertEqual(n[("अ१", "आ१", "सू२")]["sections"][1]["also"],
                         [["अ१", "आ१", "सू३"], ["अ२", "आ१", "सू१"]])
        self.assertEqual(n[("अ१", "आ१", "सू३")]["sections"], [])
        self.assertEqual(C.validate(C.load(self.root)), [])

    def test_place_that_does_not_exist_is_reported(self):
        g = C.read_json(self.root / "granthas" / "prachina" / "nyayasutrani.json")
        g["nodes"][0]["sections"][0]["also"] = [["अ९", "सू१"]]
        C.write_json(self.root / "granthas" / "prachina" / "nyayasutrani.json", g)
        problems = C.validate(C.load(self.root))
        self.assertTrue(any("does not exist" in p for p in problems), problems)

    def test_rename_and_delete_keep_the_links_right(self):
        self.save(["अ१", "आ१", "सू२"], [{"heading": "भाष्यम्", "text": "स", "also": ["सू१"]}])
        self.save(["अ१", "आ१", "सू१-क"], [{"heading": "सूत्रम्", "text": "प्रमाण"}],
                  original_path=["अ१", "आ१", "सू१"])
        self.assertEqual(self.nodes()[("अ१", "आ१", "सू२")]["sections"][0]["also"], [["अ१", "आ१", "सू१-क"]])
        C.apply_change(self.root, {"action": "delete_node", "grantha_id": "nyayasutrani",
                                   "path": ["अ१", "आ१", "सू१-क"]})
        self.assertNotIn("also", self.nodes()[("अ१", "आ१", "सू२")]["sections"][0])
        self.assertEqual(C.validate(C.load(self.root)), [])

    def test_issue_text_with_at_lines(self):
        secs = I.parse_sections("## सूत्रम्\nमूलम्\n\n## उपस्कारः\n@ सूत्रम्–२४\n@ सूत्रम्–२५\nएतानि सूत्राणि\n@ न")
        self.assertEqual(secs, [
            {"heading": "सूत्रम्", "text": "मूलम्"},
            {"heading": "उपस्कारः", "text": "एतानि सूत्राणि\n@ न", "also": ["सूत्रम्–२४", "सूत्रम्–२५"]},
        ])


class BuildTest(unittest.TestCase):
    def test_category_order(self):
        def g(i, name):
            return {"id": i, "name_sa": name, "category_id": "c", "nodes": []}
        data = {"categories": [{"id": "c", "name_sa": "ग", "order": ["z", "gone", "y"]}],
                "granthas": {i: g(i, n) for i, n in (("a", "ख"), ("b", "क"), ("y", "अ"), ("z", "ह"))}, "views": []}
        ids = [x["id"] for x in B.catalog(data)["categories"][0]["granthas"]]
        self.assertEqual(ids, ["z", "y", "b", "a"])

    def test_build_writes_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_content(tmp)
            out = Path(tmp) / "_site"
            self.assertEqual(B.build(root, ROOT / "site", out, repo="owner/repo"), [])
            site = json.loads((out / "data" / "site.json").read_text(encoding="utf-8"))
            self.assertEqual(site["repo"], "owner/repo")
            cat = json.loads((out / "data" / "catalog.json").read_text(encoding="utf-8"))
            self.assertEqual(cat["categories"][0]["granthas"][0]["parts"], 2)
            self.assertTrue((out / "data" / "granthas" / "nyayasutrani.json").exists())
            self.assertEqual(len(json.loads((out / "data" / "search.json").read_text(encoding="utf-8"))), 2)
            self.assertTrue((out / "index.html").exists())
            self.assertTrue((out / ".nojekyll").exists())


    def test_view_takes_one_part_and_is_not_searched(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_content(tmp)
            C.write_json(root / "views.json", [{
                "id": "sootramatram", "name_sa": "सूत्रमात्रम्", "category_id": "navya",
                "of": "nyayasutrani", "section": "सूत्रम्",
            }])
            data = C.load(root)
            self.assertEqual(C.validate(data), [])
            views = C.derived_granthas(data)
            self.assertEqual(len(views), 1)
            v = views[0]
            self.assertEqual(v["view_of"], "nyayasutrani")
            self.assertEqual(v["page_level"], 2)
            self.assertEqual(v["nodes"][0]["sections"], [{"heading": "", "text": "प्रमाण"}])
            out = Path(tmp) / "_site"
            self.assertEqual(B.build(root, ROOT / "site", out, repo="owner/repo"), [])
            self.assertTrue((out / "data" / "granthas" / "sootramatram.json").exists())
            search = json.loads((out / "data" / "search.json").read_text(encoding="utf-8"))
            self.assertFalse(any(e.get("g") == "sootramatram" for e in search))

    def test_bad_view_and_page_fields_are_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_content(tmp)
            g = C.read_json(root / "granthas" / "prachina" / "nyayasutrani.json")
            g["page_level"] = 0
            g["hidden_sections"] = "विषयः"
            g["section_groups"] = [{"name_sa": "व्याख्याः", "sections": "भाष्यम्"}]
            C.write_json(root / "granthas" / "prachina" / "nyayasutrani.json", g)
            C.write_json(root / "views.json", [{"id": "x", "name_sa": "x", "category_id": "navya", "of": "missing", "section": "सूत्रम्"}])
            errors = C.validate(C.load(root))
            self.assertTrue(any("page_level" in e for e in errors))
            self.assertTrue(any("hidden_sections" in e for e in errors))
            self.assertTrue(any("section_groups" in e for e in errors))
            self.assertTrue(any("missing" in e for e in errors))

    def test_moved_addresses_are_checked(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_content(tmp)
            f = root / "granthas" / "prachina" / "nyayasutrani.json"
            g = C.read_json(f)
            here = g["nodes"][0]["path"]
            g["moved"] = [{"from": ["पुराणम्"], "to": here}]
            C.write_json(f, g)
            self.assertEqual(C.validate(C.load(root)), [])
            g["moved"] = [{"from": here, "to": ["न अस्ति"]}, {"from": ["क"]}]
            C.write_json(f, g)
            errors = " ".join(C.validate(C.load(root)))
            for part in ("still exists", "does not exist", "entry 2"):
                self.assertIn(part, errors)


def through_issue(tmp, root, issue):
    """What the workflow does with an issue; returns (exit code, files written)."""
    event, out = Path(tmp) / "event.json", Path(tmp) / "out"
    event.write_text(json.dumps({"issue": issue}), encoding="utf-8")
    code = P.main(["--event", str(event), "--content", str(root), "--out", str(out)])
    if code == 0:
        A.apply_one(root, out / "correction.json")
    return code, out


class IssueTest(unittest.TestCase):
    BODY = (
        "### क्रिया (Action: save or delete)\n\nsave\n\n"
        "### विभागः (Category id)\n\nprachina\n\n"
        "### ग्रन्थः (Grantha name)\n\nन्यायसूत्राणि\n\n"
        "### ग्रन्थसङ्केतः (Grantha id, for an existing grantha)\n\nnyayasutrani\n\n"
        "### मूलस्थानम् (Original path, only when correcting an existing part)\n\n_No response_\n\n"
        "### स्थानम् (Path: one level per line)\n\nअ१\r\nआ१\r\nसू३\n\n"
        "### पाठांशाः (Sections)\n\n## सूत्रम्\nपंक्तिः १\nपंक्तिः २\n\n## भाष्यम्\nव्याख्या\n\n"
        "### टिप्पणी (Note for the editor)\n\n_No response_\n"
    )

    def test_parse_body(self):
        f = I.parse_issue_body(self.BODY)
        self.assertEqual(f["category"], "prachina")
        self.assertEqual(f["original_path"], "")
        change = I.change_from_fields(f)
        self.assertEqual(change["path"], ["अ१", "आ१", "सू३"])
        self.assertEqual(change["sections"], [
            {"heading": "सूत्रम्", "text": "पंक्तिः १\nपंक्तिः २"},
            {"heading": "भाष्यम्", "text": "व्याख्या"},
        ])
        self.assertNotIn("original_path", change)

    def test_end_to_end(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_content(tmp)
            code, _ = through_issue(tmp, root, {"number": 7, "created_at": "2026-12-14T00:00:00Z", "body": self.BODY,
                                                "user": {"login": "someone"}})
            self.assertEqual(code, 0)
            g = C.read_json(root / "granthas" / "prachina" / "nyayasutrani.json")
            new = next(n for n in g["nodes"] if n["path"] == ["अ१", "आ१", "सू३"])
            self.assertEqual(new["editors"], ["someone"])

    def test_bad_issue_reports_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            code, out = through_issue(tmp, make_content(tmp), {"number": 8, "body": "hello"})
            self.assertEqual(code, 1)
            self.assertIn("could not be used", (out / "problem.md").read_text(encoding="utf-8"))

    def test_division_fields_and_undivided_text(self):
        body = self.BODY.replace(
            "### मूलस्थानम्",
            "### स्तराणां नामानि (Names of the grantha's levels, optional)\n\nप्रकरणम्\nकारिका\n\n"
            "### अंशानां नामानि (Names of the parts of each passage, optional)\n\n_No response_\n\n"
            "### मूलस्थानम्").replace(
            "## सूत्रम्\nपंक्तिः १\nपंक्तिः २\n\n## भाष्यम्\nव्याख्या", "केवलं मूलपाठः\n\nद्वितीया पङ्क्तिः")
        change = I.change_from_fields(I.parse_issue_body(body))
        self.assertEqual(change["levels"], ["प्रकरणम्", "कारिका"])
        self.assertNotIn("section_names", change)
        self.assertEqual(change["sections"], [{"heading": "", "text": "केवलं मूलपाठः\n\nद्वितीया पङ्क्तिः"}])
        self.assertNotIn("levels", I.change_from_fields(I.parse_issue_body(self.BODY)))

    def test_bare_heading_marker(self):
        self.assertEqual(I.parse_sections("मूलम्\n##\nटीका"), [
            {"heading": "", "text": "मूलम्"}, {"heading": "", "text": "टीका"}])

    def test_labels_match_issue_template(self):
        template = (ROOT / ".github" / "ISSUE_TEMPLATE" / "contribution.yml").read_text(encoding="utf-8")
        for key, label in I.FIELDS.items():
            self.assertIn(f'label: "{label}"', template, key)
            self.assertIn(f"id: {key}", template, key)


class FixTest(unittest.TestCase):
    """Small corrections, variant readings and proofreading status."""

    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.root = make_content(self.tmp)
        g = C.read_json(self.root / "granthas" / "prachina" / "nyayasutrani.json")
        g["nodes"][0]["sections"] = [{"heading": "सूत्रम्", "text": "प्रमाणप्रमेयसंशयप्रयोजनदृष्टान्त"},
                                     {"heading": "भाष्यम्", "text": "प्रमाणतोऽर्थप्रतिपत्तौ प्रवृत्तिसामर्थ्यात्"}]
        C.write_json(self.root / "granthas" / "prachina" / "nyayasutrani.json", g)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def node(self):
        return C.read_json(self.root / "granthas" / "prachina" / "nyayasutrani.json")["nodes"][0]

    def fix(self, **kw):
        f = {"grantha_id": "nyayasutrani", "path": ["अ१", "आ१", "सू१"], "part": "2", "heading": "भाष्यम्"}
        f.update(kw)
        return C.apply_fix(self.root, f, login="reader-1", issue=5, date="2026-12-14")

    def test_correction_changes_only_that_place_and_records_history(self):
        self.fix(kind="correction", find="प्रवृत्तिसामर्थ्यात्", replace="प्रवृत्तिसामर्थ्यादर्थवत्")
        n = self.node()
        self.assertEqual(n["sections"][1]["text"], "प्रमाणतोऽर्थप्रतिपत्तौ प्रवृत्तिसामर्थ्यादर्थवत्")
        self.assertEqual(n["editors"], ["reader-1"])
        hist = C.read_history(self.root, "nyayasutrani")
        self.assertEqual(hist[0]["before"], "प्रवृत्तिसामर्थ्यात्")
        self.assertEqual(hist[0]["login"], "reader-1")
        self.assertEqual(C.validate(C.load(self.root)), [])

    def test_correction_needs_words_that_occur_once(self):
        with self.assertRaises(C.ContentError):
            self.fix(kind="correction", find="नास्ति", replace="x")
        with self.assertRaises(C.ContentError):
            self.fix(kind="correction", find="प्र", replace="x")
        with self.assertRaises(C.ContentError):
            self.fix(kind="correction", heading="टीका", find="प्रमाणतो", replace="x")

    def test_variant_and_status(self):
        self.fix(kind="variant", find="प्रमाणतो", reading="प्रमाणेनार्थ", source="काशी-संस्करणम्, पृ. ३")
        self.fix(kind="status", status="proofread")
        n = self.node()
        self.assertEqual(n["status"], "proofread")
        self.assertEqual(n["sections"][1]["variants"][0]["source"], "काशी-संस्करणम्, पृ. ३")
        with self.assertRaises(C.ContentError):
            self.fix(kind="variant", find="प्रमाणतो", reading="x", source="")
        with self.assertRaises(C.ContentError):
            self.fix(kind="status", status="done")
        self.fix(kind="status", status="")
        self.assertNotIn("status", self.node())

    def test_saving_a_passage_keeps_status_and_variants(self):
        self.fix(kind="variant", find="प्रमाणतो", reading="प्रमाणेन", source="क")
        self.fix(kind="status", status="verified")
        n = self.node()
        C.apply_change(self.root, {"action": "save", "grantha_id": "nyayasutrani", "path": n["path"],
                                   "original_path": n["path"], "sections": n["sections"][:1] + [
                                       {"heading": "भाष्यम्", "text": n["sections"][1]["text"]}],
                                   "editor": "reader-2"})
        n = self.node()
        self.assertEqual(n["status"], "verified")
        self.assertEqual(n["editors"], ["reader-1", "reader-2"])
        self.assertTrue(n["sections"][1].get("variants"))

    def test_notes_are_checked_and_kept_when_text_is_edited(self):
        self.assertEqual(C.clean_notes(["पृ० १ — टिप्पणी"], "पदम्[^1] इति"), ["पृ० १ — टिप्पणी"])
        with self.assertRaises(C.ContentError):
            C.clean_notes([], "पदम्[^1]")
        with self.assertRaises(C.ContentError):
            C.clean_notes(["अ"], "पदम्[^2]")
        with self.assertRaises(C.ContentError):
            C.clean_notes([""], "पदम्")
        self.assertEqual(C.strip_note_marks("पदम्[^1] इति[^12]।"), "पदम् इति।")
        n = self.node()
        secs = [dict(x) for x in n["sections"]]
        secs[1] = {"heading": secs[1]["heading"], "text": secs[1]["text"] + "[^1]", "notes": ["टिप्पणी"]}
        C.apply_change(self.root, {"action": "save", "grantha_id": "nyayasutrani", "path": n["path"],
                                   "original_path": n["path"], "sections": secs, "editor": "reader-2"})
        self.assertEqual(self.node()["sections"][1]["notes"], ["टिप्पणी"])
        # An edit sent without the notes keeps them while the text still marks them.
        secs[1] = {"heading": secs[1]["heading"], "text": "नूतनः पाठः[^1]"}
        C.apply_change(self.root, {"action": "save", "grantha_id": "nyayasutrani", "path": n["path"],
                                   "original_path": n["path"], "sections": secs, "editor": "reader-2"})
        self.assertEqual(self.node()["sections"][1]["notes"], ["टिप्पणी"])
        secs[1] = {"heading": secs[1]["heading"], "text": "पाठः[^3]"}
        with self.assertRaises(C.ContentError):
            C.apply_change(self.root, {"action": "save", "grantha_id": "nyayasutrani", "path": n["path"],
                                       "original_path": n["path"], "sections": secs, "editor": "reader-2"})

    def test_issue_end_to_end_and_kind(self):
        body = (
            "### प्रकारः (Kind)\n\ncorrection\n\n"
            "### ग्रन्थसङ्केतः (Grantha id)\n\nnyayasutrani\n\n"
            "### स्थानम् (Place: one level per line)\n\nअ१\nआ१\nसू१\n\n"
            "### अंशसङ्ख्या (Part number)\n\n1\n\n"
            "### अंशनाम (Part name)\n\nसूत्रम्\n\n"
            "### वर्तमानः पाठः (Words now in the text)\n\nप्रयोजनदृष्टान्त\n\n"
            "### शुद्धः पाठः (Corrected words)\n\nप्रयोजनं दृष्टान्तः\n\n"
            "### पाठभेदः (Other reading)\n\n_No response_\n\n"
            "### टिप्पणी (Note)\n\n_No response_\n")
        issue = {"number": 9, "body": body, "created_at": "2026-12-14T00:00:00Z", "user": {"login": "someone"}}
        self.assertEqual(through_issue(self.tmp, self.root, issue)[0], 0)
        self.assertEqual(self.node()["sections"][0]["text"], "प्रमाणप्रमेयसंशयप्रयोजनं दृष्टान्तः")
        self.assertEqual(self.node()["editors"], ["someone"])
        # The same correction again no longer finds the old words, so it is not applied twice.
        self.assertEqual(through_issue(self.tmp, self.root, issue)[0], 1)

    def test_fix_labels_match_issue_template(self):
        template = (ROOT / ".github" / "ISSUE_TEMPLATE" / "correction.yml").read_text(encoding="utf-8")
        for key, label in I.FIX_FIELDS.items():
            self.assertIn(f'label: "{label}"', template, key)
            self.assertIn(f"id: {key}", template, key)

    def test_build_copies_history(self):
        self.fix(kind="status", status="proofread")
        out = Path(self.tmp) / "site"
        self.assertEqual(B.build(self.root, ROOT / "site", out), [])
        self.assertTrue((out / "data" / "history" / "nyayasutrani.json").exists())


class ServeTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.root = make_content(self.tmp)
        handler = S.make_handler(self.root, ROOT / "site", 0)
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.port = self.httpd.server_address[1]
        # Rebuild the handler now that the real port is known.
        self.httpd.RequestHandlerClass = S.make_handler(self.root, ROOT / "site", self.port)
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        shutil.rmtree(self.tmp)

    def request(self, method, path, body=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.request(method, path, body=body, headers=headers or {})
        res = conn.getresponse()
        data = res.read()
        conn.close()
        return res.status, data

    def test_serves_site_and_data(self):
        status, data = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn(b"assets/js/app.js", data)
        status, data = self.request("GET", "/data/site.json")
        self.assertEqual(json.loads(data)["mode"], "local")
        status, _ = self.request("GET", "/../content/categories.json")
        self.assertEqual(status, 404)

    def test_post_needs_header(self):
        body = json.dumps({"action": "add_category", "category_name": "लेखाः"}).encode()
        status, _ = self.request("POST", "/api/change", body, {"Content-Type": "text/plain"})
        self.assertEqual(status, 403)
        status, _ = self.request("POST", "/api/change", body,
                                 {"Content-Type": "application/json", "X-Tarkakosha": "1", "Host": "evil.example"})
        self.assertEqual(status, 403)
        status, data = self.request("POST", "/api/change", body,
                                    {"Content-Type": "application/json", "X-Tarkakosha": "1"})
        self.assertEqual(status, 200, data)
        self.assertTrue(json.loads(data)["ok"])


if __name__ == "__main__":
    unittest.main()
