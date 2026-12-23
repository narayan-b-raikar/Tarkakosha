"""Tests for corrections made on the website: from the issue to the texts."""
import base64
import json
import shutil
import sys
import tempfile
import unittest
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import apply_corrections as A  # noqa: E402
import content as C  # noqa: E402
import issue_to_content as I  # noqa: E402
import issue_to_correction as P  # noqa: E402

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
        c = {"issue": 7, "date": "2026-12-23", "login": "reader-1", "kind": "correction", "grantha_id": "demo",
             "path": ["अ१", "सू१"], "part": 2, "heading": "भाष्यम्", "note": "",
             "edits": [{"find": "संशयः", "replace": "संशय"}], **more}
        (self.box / f"{name}.json").write_text(json.dumps(c, ensure_ascii=False), encoding="utf-8")

    def run_tool(self, *extra):
        report = self.tmp / "report.md"
        code = A.main(["--content", str(self.root), "--corrections", str(self.box), "--report", str(report), *extra])
        return code, report.read_text(encoding="utf-8")

    def node(self):
        return C.read_json(self.root / "granthas" / "prachina" / "demo.json")["nodes"][0]

    def test_several_edits(self):
        self.put(edits=[{"find": "सिद्धान्तः", "replace": "राद्धान्तः"}, {"find": "संशयः", "replace": "संशय"}])
        code, report = self.run_tool()
        self.assertEqual(code, 0, report)
        n = self.node()
        self.assertEqual(n["sections"][1]["text"], "प्रमाणप्रमेयसंशय प्रयोजनम्\n\nदृष्टान्तः राद्धान्तः दृष्टान्ते")
        self.assertEqual(n["editors"], ["reader-1"])
        self.assertEqual(list(self.box.glob("*.json")), [])
        hist = C.read_history(self.root, "demo")
        self.assertEqual([(h["before"], h["after"], h["login"], h["issue"]) for h in hist],
                         [("सिद्धान्तः", "राद्धान्तः", "reader-1", 7), ("संशयः", "संशय", "reader-1", 7)])
        self.assertEqual(C.validate(C.load(self.root)), [])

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

    # ---- from the issue to the correction and the pull request ----

    CHANGE = {"kind": "correction", "grantha_id": "demo", "path": ["अ१", "सू१"], "part": 2, "heading": "भाष्यम्",
              "edits": [{"find": "संशयः", "replace": "संशय"}, {"find": "सिद्धान्तः", "replace": "राद्धान्तः"}]}

    def pack(self, value, how="z"):
        raw = json.dumps(value, ensure_ascii=False).encode() if not isinstance(value, bytes) else value
        if how == "z":
            z = zlib.compressobj(wbits=-15)
            raw = z.compress(raw) + z.flush()
        return f"{how}1." + base64.urlsafe_b64encode(raw).decode().rstrip("=")

    def packed_body(self, data, changes="_No response_"):
        return "".join(f"### {label}\n\n{value}\n\n" for label, value in zip(
            I.PACKED_FIELDS.values(), ["ग्रन्थः › अ१ › सू१", changes, data]))

    def issue(self, body, **more):
        event = self.tmp / "event.json"
        event.write_text(json.dumps({"issue": {"number": 9, "body": body, "created_at": "2026-12-24T01:00:00Z",
                                               "user": {"login": "reader-1"}, **more}}), encoding="utf-8")
        out = self.tmp / "out"
        shutil.rmtree(out, ignore_errors=True)
        code = P.main(["--event", str(event), "--out", str(out), "--content", str(self.root),
                       "--site", "https://x.github.io/y/"])
        return code, {f.name: f.read_text(encoding="utf-8") for f in out.iterdir()}

    def test_issue_becomes_a_correction_that_applies(self):
        before = self.node()
        for how in "zj":
            code, out = self.issue(self.packed_body(self.pack(self.CHANGE, how)))
            self.assertEqual((code, out["kind"], out["file"]), (0, "correction", "2026-12-24-issue-9.json"))
        self.assertEqual(self.node(), before)
        self.assertEqual(out["title"], "संशोधनम्: ग्रन्थः › अ१ › सू१")
        for words in ("राद्धान्तः", "@reader-1", "Closes #9", "https://x.github.io/y/#/g/demo/%E0%A4%85"):
            self.assertIn(words, out["body.md"])
        (self.box / out["file"]).write_text(out["correction.json"], encoding="utf-8")
        _, report = self.run_tool()
        self.assertNotIn("NOT", report)
        self.assertIn("राद्धान्तः", self.node()["sections"][1]["text"])
        # Sent once more it no longer fits, and the reader is told why.
        code, out = self.issue(self.packed_body(self.pack(self.CHANGE)))
        self.assertEqual((code, list(out)), (1, ["problem.md"]))
        self.assertIn("not in the text now", out["problem.md"])

    def test_nothing_in_an_issue_is_trusted(self):
        bomb = zlib.compressobj(9, wbits=-15)
        big = bomb.compress(b" " * 30_000_000) + bomb.flush()
        c = self.CHANGE
        for data in ("", "hello", "z1.!!!", "z1.AAAA", "j1.AAAA", "z1." + "A" * 70_000, self.pack(c)[:-8],
                     "z1." + base64.urlsafe_b64encode(big).decode().rstrip("="),
                     self.pack([1]), self.pack({**c, "kind": "delete_grantha"}), self.pack({**c, "part": True}),
                     self.pack({**c, "grantha_id": "../../etc"}), self.pack({**c, "path": "अ१"}),
                     self.pack({**c, "edits": [1]}), self.pack({**c, "edits": []}), self.pack({**c, "heading": 5}),
                     self.pack({**c, "edits": [{"find": "संशयः", "replace": 5}]}),
                     self.pack({**c, "edits": c["edits"] * 31}), self.pack(b"[" * 100_000, "z")):
            code, out = self.issue(self.packed_body(data))
            self.assertEqual((code, list(out)), (1, ["problem.md"]), data[:60])

    def test_text_from_readers_stays_text(self):
        c = {**self.CHANGE, "note": "@everyone ```\n[x](http://bad) me@example.com $(id)", "login": "owner", "issue": 1,
             "date": "x", "file": "../x"}
        code, out = self.issue(self.packed_body(self.pack(c)), user={"login": "bad name`$(id)"})
        self.assertEqual(code, 0)
        self.assertIn("````text\n@everyone ```\n[x](http://bad) (…) $(id)\n````", out["body.md"])
        self.assertNotIn("example.com", "".join(out.values()))
        kept = json.loads(out["correction.json"])
        self.assertEqual((kept["login"], kept["issue"], kept["date"]), ("", 9, "2026-12-24"))
        self.assertNotIn("file", kept)

    def test_other_kinds(self):
        for c, word in (({"kind": "status", "grantha_id": "demo", "path": ["अ१", "सू१"], "status": "proofread"}, "proofread"),
                        ({"kind": "variant", "grantha_id": "demo", "path": ["अ१", "सू१"], "part": 2, "heading": "भाष्यम्",
                          "find": "संशयः", "reading": "संशयाः", "source": "काशी"}, "काशी"),
                        ({"kind": "delete", "grantha_id": "demo", "path": ["अ१", "सू१"]}, "removes the passage"),
                        ({"kind": "passage", "category_id": "prachina", "grantha_id": "demo", "grantha_name": "ग्रन्थः",
                          "path": ["अ१", "सू२"], "sections": [{"heading": "सूत्रम्", "text": "नवीनम्"}]}, "whole text"),
                        ({"kind": "report", "grantha_id": "demo", "path": ["अ१", "सू१"], "note": "दोषः"}, "दोषः")):
            code, out = self.issue(self.packed_body(self.pack(c)))
            self.assertEqual((code, out["kind"]), (0, c["kind"]), out)
            self.assertIn(word, out["body.md"])

    def test_labels_match_the_template(self):
        template = (ROOT / ".github" / "ISSUE_TEMPLATE" / "website.yml").read_text(encoding="utf-8")
        for key, label in I.PACKED_FIELDS.items():
            self.assertIn(f'label: "{label}"', template)
            self.assertIn(f"id: {key}", template)


if __name__ == "__main__":
    unittest.main()
