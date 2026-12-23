"""Tests for corrections that come through the website's own sign-in."""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import apply_corrections as A  # noqa: E402
import content as C  # noqa: E402

TEXT = "प्रमाणप्रमेयसंशयः प्रयोजनम्\n\nदृष्टान्तः सिद्धान्तः दृष्टान्ते"


class CorrectionsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.root = self.tmp / "content"
        self.box = self.tmp / "corrections"
        self.box.mkdir()
        (self.root / "granthas" / "prachina").mkdir(parents=True)
        C.write_json(self.root / "categories.json", [{"id": "prachina", "name_sa": "प्राचीनग्रन्थाः"}])
        C.write_json(self.root / "granthas" / "prachina" / "demo.json", {
            "id": "demo", "name_sa": "ग्रन्थः", "category_id": "prachina",
            "nodes": [{"path": ["अ१", "सू१"], "sections": [
                {"heading": "सूत्रम्", "text": "अथ"}, {"heading": "भाष्यम्", "text": TEXT}]}]})

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def put(self, name="2026-12-23-ab", **more):
        c = {"id": "ab", "date": "2026-12-23", "name": "", "kind": "correction", "grantha_id": "demo",
             "path": ["अ१", "सू१"], "part": 2, "heading": "भाष्यम्", "note": "",
             "edits": [{"find": "संशयः", "replace": "संशय"}], **more}
        (self.box / f"{name}.json").write_text(json.dumps(c, ensure_ascii=False), encoding="utf-8")

    def run_tool(self, *extra):
        report = self.tmp / "report.md"
        code = A.main(["--content", str(self.root), "--corrections", str(self.box), "--report", str(report), *extra])
        return code, report.read_text(encoding="utf-8")

    def node(self):
        return C.read_json(self.root / "granthas" / "prachina" / "demo.json")["nodes"][0]

    def test_several_edits_with_a_name(self):
        self.put(name="2026-12-23-ab", edits=[{"find": "सिद्धान्तः", "replace": "राद्धान्तः"}, {"find": "संशयः", "replace": "संशय"}])
        f = next(self.box.glob("*.json"))
        c = json.loads(f.read_text(encoding="utf-8"))
        f.write_text(json.dumps({**c, "name": "देवदत्तः"}, ensure_ascii=False), encoding="utf-8")
        code, report = self.run_tool()
        self.assertEqual(code, 0, report)
        n = self.node()
        self.assertEqual(n["sections"][1]["text"], "प्रमाणप्रमेयसंशय प्रयोजनम्\n\nदृष्टान्तः राद्धान्तः दृष्टान्ते")
        self.assertEqual(n["contributors"], ["देवदत्तः"])
        self.assertEqual(list(self.box.glob("*.json")), [])
        hist = C.read_history(self.root, "demo")
        self.assertEqual([(h["before"], h["after"], h["name"], h["id"]) for h in hist],
                         [("सिद्धान्तः", "राद्धान्तः", "देवदत्तः", "ab"), ("संशयः", "संशय", "देवदत्तः", "ab")])
        self.assertEqual(C.validate(C.load(self.root)), [])

    def test_no_name_leaves_no_contributor(self):
        self.put()
        self.run_tool()
        self.assertNotIn("contributors", self.node())

    def test_check_changes_nothing(self):
        self.put()
        before = self.node()
        code, _ = self.run_tool("--check")
        self.assertEqual((code, self.node(), len(A.waiting(self.box))), (0, before, 1))

    def test_what_does_not_fit_is_set_aside_and_the_rest_applied(self):
        self.put(name="1", edits=[{"find": "नास्ति", "replace": "अस्ति"}])
        self.put(name="2", edits=[{"find": "दृष्टान्त", "replace": "दृष्ट"}])       # twice in the text
        self.put(name="3", edits=[{"find": "संशयः प्र", "replace": "क"}, {"find": "प्रयोजनम्", "replace": "ख"}])  # overlap
        self.put(name="4", part=1)                                                 # another part's name
        self.put(name="5", grantha_id="../../x")
        self.put(name="6")
        code, report = self.run_tool()
        self.assertEqual(code, 0)
        self.assertEqual(report.count("NOT applied"), 5, report)
        self.assertEqual(sorted(f.name for f in (self.box / "failed").glob("*")), [f"{i}.json" for i in range(1, 6)])
        self.assertIn("संशय प्रयोजनम्", self.node()["sections"][1]["text"])

    def test_places_that_overlap_are_not_one_place(self):
        with self.assertRaises(C.ContentError):
            C.replace_all_at_once("च च च", [{"find": "च च", "replace": "च न"}])
        self.assertEqual(C.replace_all_at_once("च च न", [{"find": "च च", "replace": "च"}]), "च न")

    def test_the_check_fails_when_it_does_not_fit(self):
        self.put(edits=[{"find": "नास्ति", "replace": "अस्ति"}])
        self.assertEqual(self.run_tool("--check")[0], 1)

    def test_an_address_never_becomes_a_name(self):
        self.put(name="x1")
        f = self.box / "x1.json"
        f.write_text(f.read_text(encoding="utf-8").replace('"name": ""', '"name": "a@example.com"'), encoding="utf-8")
        _, report = self.run_tool()
        self.assertIn("NOT applied", report)
        self.assertFalse(C.history_file(self.root, "demo").exists())

    def test_status_variant_and_whole_passage(self):
        self.put(name="1", kind="status", status="proofread")
        self.put(name="2", kind="variant", find="संशयः", reading="संशयाः", source="काशी १९२०")
        self.put(name="3", kind="passage", category_id="prachina", grantha_name="ग्रन्थः",
                 path=["अ१", "सू२"], sections=[{"heading": "सूत्रम्", "text": "नवीनम्"}])
        code, report = self.run_tool()
        self.assertNotIn("NOT", report)
        n = self.node()
        self.assertEqual(n["status"], "proofread")
        self.assertEqual(n["sections"][1]["variants"][0]["reading"], "संशयाः")
        nodes = C.read_json(self.root / "granthas" / "prachina" / "demo.json")["nodes"]
        self.assertEqual(nodes[1]["path"], ["अ१", "सू२"])
        self.assertEqual([h["kind"] for h in C.read_history(self.root, "demo")], ["status", "variant"])


if __name__ == "__main__":
    unittest.main()
