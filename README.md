# Tarkakosha · तर्ककोषः

**An open, accessible digital library of Nyāya texts.**

*यस्तर्केणानुसन्धत्ते स धर्मं वेद नेतरः । (मनुस्मृतिः १२.१०६)*

*न्यायशास्त्रसम्बद्धः एकः स्वतन्त्रः ग्रन्थकोषः*

Website: [https://tarkakosha.github.io/](https://tarkakosha.github.io/)

Tarkakosha brings together the classical texts of the Nyāya and Vaiśeṣika traditions, along with their commentaries, in a format that anyone can read, search, cite, and correct. The site works fully with keyboard navigation and screen readers, renders every text in Devanagari, Kannada, or Roman (IAST) script, and maintains every passage as plain, versioned data on GitHub so that each correction is recorded, attributed, and reversible.

## Contents

* [What the library holds](https://www.google.com/search?q=%23what-the-library-holds)
* [Reading the texts](https://www.google.com/search?q=%23reading-the-texts)
* [Correcting and improving the texts](https://www.google.com/search?q=%23correcting-and-improving-the-texts)
* [For editors](https://www.google.com/search?q=%23for-editors)
* [How a text is structured](https://www.google.com/search?q=%23how-a-text-is-structured)
* [Sources and licences](https://www.google.com/search?q=%23sources-and-licences)
* [Accessibility](https://www.google.com/search?q=%23accessibility)
* [Running the site on your own computer](https://www.google.com/search?q=%23running-the-site-on-your-own-computer)
* [Publishing from GitHub](https://www.google.com/search?q=%23publishing-from-github)
* [Project layout](https://www.google.com/search?q=%23project-layout)
* [Tests and checks](https://www.google.com/search?q=%23tests-and-checks)
* [Licence](https://www.google.com/search?q=%23licence)

## What the library holds

The home page presents the groups of texts as cards: introductions to the śāstra and its authors (शास्त्रपरिचयः), ancient texts (प्राचीनग्रन्थाः), later texts (अर्वाचीनग्रन्थाः), Navya-Nyāya texts (नव्यग्रन्थाः), vāda texts (वादग्रन्थाः), texts on śābdabodha, the understanding of sentence meaning (शाब्दबोधग्रन्थाः), articles on Nyāya (न्यायशास्त्रसम्बद्धाः लेखाः, none yet), standalone sūtra texts (सूत्राणि), standalone kārikā collections (कारिकाः), searchable glossaries (कोषान्वेषणम्), and supplementary works (परिशिष्टम्). Within each group, texts are ordered by their authors' dates as far as these are known; this ordering is maintained in the `order` lists of `content/categories.json`. Group listings name each work once: a work with multiple commentaries opens an index page listing them, while a work whose commentaries are combined in one text, such as तर्कसङ्ग्रहः, opens directly to that text, where every passage displays the mūla alongside all its commentaries. At present, the library holds twenty-two texts and two kārikā collections derived from them:

| Group | Text | Divided by | Parts of each passage |
| --- | --- | --- | --- |
| शास्त्रपरिचयः | न्यायशास्त्रस्य परिचयः: nature, importance, history, old and new Nyāya, the chief works | topic | text |
| शास्त्रपरिचयः | ग्रन्थकर्तॄणां सङ्क्षिप्तः परिचयः (from the Nyāyakośa's introductions) | topic | text |
| शास्त्रपरिचयः | ग्रन्थकर्तॄणां विस्तृतः परिचयः | author | text |
| शास्त्रपरिचयः | दर्शनशास्त्रस्येतिहासः (Śaśibālā Gauḍa), the parts on the other darśanas | darśana › topic | text |
| प्राचीनग्रन्थाः | सवात्स्यायनभाष्यं न्यायदर्शनम्, with Vārttika, Tātparyaṭīkā, Pariśuddhi (adhyāya 1), Viśvanātha's Vṛtti, Bhāṣyacandra, Prasannapadā and Khadyota | adhyāya › āhnika › sūtra | introduction, sūtra, bhāṣya, seven commentaries in order of date |
| प्राचीनग्रन्थाः | वैशेषिकदर्शनम्, with Upaskāra, Vivṛti, Bhāṣya, Rasāyana, Svāmī Hariprasāda's Vaidika-vṛtti and a Hindi commentary on the Upaskāra | adhyāya › āhnika › sūtra | sūtra, six commentaries, variant readings |
| प्राचीनग्रन्थाः | पदार्थधर्मसङ्ग्रहः (Praśastapāda), with Vyomavatī, Nyāyakandalī, Kiraṇāvalī (to buddhi) and Setu (dravya only) | padārtha › topic › prakaraṇa | mūla, four commentaries in order of date |
| प्राचीनग्रन्थाः | न्यायमञ्जरी (Jayanta), with Granthibhaṅga and Nyāyasaurabha | āhnika › prakaraṇa | mūla, two commentaries |
| अर्वाचीनग्रन्थाः | न्यायसारः (Bhāsarvajña), with Nyāyabhūṣaṇa, Nyāyamuktāvalī, Nyāyakalānidhi, Jñānadīpikā and Padapañcikā | pariccheda › topic (› prakaraṇa where a topic is long) | mūla, five commentaries in order of date; footnotes to the first three |
| अर्वाचीनग्रन्थाः | लक्षणावली, with Prakāśa | padārtha | mūla, Prakāśa |
| अर्वाचीनग्रन्थाः | तर्कभाषा, with Prakāśikā | padārtha › prakaraṇa › sentence | mūla, Prakāśikā |
| अर्वाचीनग्रन्थाः | न्यायसंग्रहः, with Nyāyārthamañjūṣā | vakṣaskāra › nyāya | mūla, Nyāyārthamañjūṣā |
| अर्वाचीनग्रन्थाः | न्यायकुसुमाञ्जलिः (Udayana), with Haridāsī, Āmoda, Parimala, Bodhanī, Prakāśa (Vardhamāna), Makaranda (Rucidatta), Viveka and Vistara | stabaka › kārikā | kārikā, prose, eight commentaries |
| अर्वाचीनग्रन्थाः | न्यायलीलावती (Vallabha), with Kaṇṭhābharaṇa, Prakāśa and Prakāśavivṛti | pariccheda › prakaraṇa › part | mūla, three commentaries |
| अर्वाचीनग्रन्थाः | सर्वदर्शनसङ्ग्रहः (Mādhava), with Darśanāṅkura (Vāsudeva Śāstrī Abhyankar) | darśana | text, Darśanāṅkura |
| अर्वाचीनग्रन्थाः | न्यायप्रदीपः (Gaṅgāsahāya Śarmā, 1888), kārikās and prose | pariccheda › prakaraṇa | text |
| अर्वाचीनग्रन्थाः | सप्तपदार्थी (Śivāditya), with Jinavardhanī (Jinavardhanasūri) | prakaraṇa › topic | mūla, Jinavardhanī |
| नव्यग्रन्थाः | तत्त्वचिन्तामणिः (Gaṅgeśa) | khaṇḍa › vāda | text; Prakāśa (Rucidatta) on hetvābhāsa-sāmānyanirukti only |
| नव्यग्रन्थाः | न्यायसिद्धान्तमुक्तावली, with Kārikāvalī, Dinakarī, Rāmarudrī (to the end of śabdakhaṇḍa), Prabhā (Rāyanarasiṃha), Mañjūṣā (Paṭṭābhirāma, to kārikā 44), Muktāvalīsaṅgraha and Anvayārthadīpikā | khaṇḍa › kārikā | kārikā, Muktāvalī, Dinakarī, Rāmarudrī, Prabhā, Mañjūṣā, Muktāvalīsaṅgraha, Anvayārthadīpikā |
| नव्यग्रन्थाः | तर्कसङ्ग्रहः, with Dīpikā, Nyāyabodhinī, Padakṛtya, Paṭṭābhirāma's Ṭippaṇī (to vyāpti), Vākyavṛtti (Meru Śāstrī), Nirukti (Jagannātha Śāstrī), Siddhāntacandrodaya (Kṛṣṇadhūrjaṭi Dīkṣita), Phakkikā (Kṣamākalyāṇa Gaṇi), Laghubodhinī (Śrīraṅgadeśika of Govardhana Pīṭha), Sarvasva (Kurugaṇṭi Śrīrāma Śāstrī), Sukhapraveśinī (Uttamūr T. Vīrarāghavācārya), Prakāśikā, Bālapriyā, Prasāraṇā, Rāmarudrīya (Rāmarudra, to the middle of prāmāṇyavāda), Paṭṭābhirāmaprakāśikā (to the definition of guṇa), Nṛsiṃhaprakāśikā (Rāya Narasiṃha) and Kiraṇāvalī (on the Dīpikā) | topic › sentence | mūla; its commentaries (Nyāyabodhinī, Padakṛtya, Ṭippaṇī, Vākyavṛtti, Nirukti, Siddhāntacandrodaya, Phakkikā, Laghubodhinī, Sarvasva, Sukhapraveśinī); the Dīpikā; the Dīpikā's commentaries (Prakāśikā, with Bālapriyā and Prasāraṇā on it, Rāmarudrīya, Paṭṭābhirāmaprakāśikā, Nṛsiṃhaprakāśikā, and Kiraṇāvalī), each of which the reader can show or hide; the introductory essays at the end |
| नव्यग्रन्थाः | न्यायकौस्तुभः (Mahādeva Puṇatāmakara), Pratyakṣa part | vāda › part | text |
| नव्यग्रन्थाः | पारिभाषिकपदार्थसङ्ग्रहः | topic | text |
| वादग्रन्थाः | विषयतावादः | विषयः | text |
| वादग्रन्थाः | मुक्तिवादविचारः | वादः | text |
| वादग्रन्थाः | ज्ञानलक्षणाविचाररहस्यम् | वादः | text |
| वादग्रन्थाः | नव्यन्यायवादग्रन्थाः | वादः | text |
| वादग्रन्थाः | ईश्वरवादः (महादेवविरचितः) | ग्रन्थः | text |
| शाब्दबोधग्रन्थाः | शब्दशक्तिप्रकाशिका (Jagadīśa), with three commentaries | प्रकरणम् › विषयः › कारिका | mūla, कृष्णकान्ती, रामभद्री, प्रविरलटिप्पणी |
| शाब्दबोधग्रन्थाः | आख्यातवादः | खण्डः | मूलम्, सार्वभौमव्याख्या, मथुरानाथव्याख्या, रामचन्द्रव्याख्या, रघुदेवव्याख्या, जयरामव्याख्या, न्यायवाचस्पतिव्याख्या, रामकृष्णव्याख्या |
| शाब्दबोधग्रन्थाः | कारकवादार्थः | वादः | text |
| शाब्दबोधग्रन्थाः | समासवादः | विषयः | text |
| शाब्दबोधग्रन्थाः | एवकारवादः | ग्रन्थः | text |
| शाब्दबोधग्रन्थाः | शक्तिवादः (Gadādhara), with Ādarśa (Sudarśanācārya) | काण्डः › प्रकरणम् | mūla, Ādarśa |
| शाब्दबोधग्रन्थाः | व्युत्पत्तिवादः | विभक्तिः › प्रकरणम् | text |
| शाब्दबोधग्रन्थाः | व्युत्पत्तिवादसिद्धान्तमाला | विभक्तिः | text |
| शाब्दबोधग्रन्थाः | शब्दार्थसारमञ्जरी (Jayakṛṣṇa Tarkālaṅkāra), with a commentary | विषयः | mūla, आशुबोधव्याख्या |
| शाब्दबोधग्रन्थाः | विभक्त्यर्थनिर्णयः (Giridhara) | विभक्तिः › अर्थभेदः › विषयः | mūla |
| शाब्दबोधग्रन्थाः | वादसुधाकरः (Kṛṣṇācārya) | विषयः | mūla |
| शाब्दबोधग्रन्थाः | लघुविभक्त्यर्थनिर्णयः (Mauni Śrīkṛṣṇa Bhaṭṭa) | विषयः | mūla |
| शाब्दबोधग्रन्थाः | शाब्दबोधप्रकाशिका (Rāmakiśora) | विषयः | mūla |
| सूत्राणि | न्यायसूत्राणि (Gautama) | adhyāya › āhnika › sūtra | sūtra (a note on its topic is kept in the data) |
| सूत्राणि | वैशेषिकसूत्राणि (Kaṇāda) | adhyāya › āhnika › sūtra | sūtra |
| कारिकाः | भाषापरिच्छेदः (कारिकावली), from the Muktāvalī | khaṇḍa › kārikā | kārikā |
| कारिकाः | न्यायकुसुमाञ्जलिकारिकाः, from the Kusumāñjali | stabaka › kārikā | kārikā |
| कारिकाः | तार्किकरक्षाकारिकाः (Varadarāja), checked against the 1903 Varanasi print, with his सारसङ्ग्रहः, Mallinātha's निष्कण्टकः (chapter 1) and Jñānapūrṇa's लघुदीपिका (chapters 2–3), read from the same print and checked page by page against the scan | pariccheda › kārikā | kārikā, सारसङ्ग्रहः, निष्कण्टकः, लघुदीपिका |
| पारिभाषिकपदार्थकोषः | सर्वतन्त्रसिद्धान्तपदार्थलक्षणसंग्रहः (letter अ) | letter › term | definition, text |
| पारिभाषिकपदार्थकोषः | पारिभाषिकपदार्थावली | letter › term | explanation |
| पारिभाषिकपदार्थकोषः | न्यायकोशः (Jhalakikar, third edition, 1928) | letter › term | explanation |
| परिशिष्टम् | नियमसङ्ग्रहः | letter › rule | text |
| परिशिष्टम् | परिष्कारदर्पणः (Veṇīmādhava Śukla) | topic | text |
| परिशिष्टम् | न्यायकलिका (Jayanta) | topic | text |
| परिशिष्टम् | कारकचक्रम् (Bhavānanda) | kāraka | mūla, Mādhavī |
| परिशिष्टम् | नव्यन्यायभाषाप्रदीपः (Maheśacandra Nyāyaratna) | topic | text |
| परिशिष्टम् | पदार्थसङ्ग्रहः (Padmanābha) | topic | text |
| परिशिष्टम् | काणादसिद्धान्तचन्द्रिका (Gaṅgādharasūri) | topic | text |

The opening page of every text describes the work and lists its principal divisions, with each division enumerating its constituent parts. Source and licence details appear at the end of each text—both below the passage listing and after the final passage.

## Reading the texts

* **Browse** by group and work from the home page, or via the table of contents alongside every page. In texts with commentary, each passage has its own dedicated page. In sūtra and kārikā texts without commentary, a single page displays an entire āhnika or khaṇḍa—its sūtras or kārikās arranged sequentially with numbers and without headings. In the kārikā collections, each number links to that kārikā together with its commentary. Every passage has a permanent URL so it can be bookmarked, shared, and cited. *Previous* and *Next* links step through the text in sequence.
* **Search the glossaries** on the *कोषान्वेषणम्* (glossary search) page: a single numbered list returns matching headwords from the Nyāyakośa first, then from the other glossaries, and then the titles, sub-headings and deeper headings of every other text that hold the term. The body of the texts is not searched there; the search box at the top of every page searches the full text.
* **Search** across the entire library or within a single category. Queries can be entered in Devanagari, Kannada script, or plain Roman transliteration: `nyaya`, `nyAya`, and `nyāya` all match न्याय. Results are paginated at twenty per page, with *अग्रिमफलितांशः* (next) and *प्राक्तनफलितांशः* (previous) for navigation.
* **Configure your reading view** under *Settings*: text script (Devanagari, Kannada, or IAST), interface language (Sanskrit, Kannada, or English), font size (80% to 200%), and light, dark, or high-contrast themes. Preferences are persisted locally on that device.
* **Commentaries covering multiple passages** are stored once and displayed beneath each passage they explain, accompanied by a note listing every covered passage.
* Each passage displays its **proofreading status**, the **GitHub usernames of contributors who corrected it**, any **variant readings** with their sources, and a **revision history**.
* **Footnotes** appear inline as numbered links. Each jumps to its note below that section, and a return link brings you back to the exact spot in the text.

## Correcting and improving the texts

Anyone can contribute corrections. The only requirement is a free GitHub account, created at [https://github.com/signup](https://github.com/signup) using an email address.

A step-by-step guide in Sanskrit, Hindi, Kannada, and English is available on the site under **Guide**. In brief:

1. Open the passage and under *Editing options* at the end of the text press **Correct …** for the part that has the mistake; the edit box opens at that part.
2. The text of that part opens in an edit box, where it stands. Change what is wrong; several mistakes can be corrected together. Kannada script is converted to Devanagari.
3. Press **Send through GitHub**. GitHub opens with the changes filled in; sign in if asked and press **Create**.

The website finds out by itself which words were changed, so nobody has to copy them out, and a correction can only change the place it was made for. What was written is kept in the browser tab until it is cancelled.

A **variant reading** with its source, the **proofreading status** of a passage, or a **report** of an error is sent with the form under *Editing options* at the end of the text.

**What happens next.** Pressing *Create* makes a GitHub issue, and a workflow turns it into a **pull request** that shows the old and the new words:

* When an editor merges it, the change is in the texts and on the website a few minutes later. When the editor closes it, the sender is told.
* What the editors (people with write access) send themselves goes into the texts at once, except the removal of a passage.
* The sender's GitHub name is added to the passage's list of correctors, and the change is kept in the passage's history.

**Discussion.** Every passage links to existing discussions on that passage and allows starting a new thread. Discussions are GitHub issues tagged for discovery from the passage.

**Reverting a change.** A passage's revision history provides *Propose undoing this change* for each correction. This pre-fills the correction form with the inverse edit and follows the standard review pipeline.

**Larger contributions.** To rewrite an entire passage, relocate it, restructure its sections, or add a new passage or work, use the full form under **Contribute**. These become pull requests in the same way.

## For editors

Editors comprise the repository owner and anyone granted write access.

* **Accept** a change by merging its pull request. It adds one small file to `corrections/`; the workflow *Apply corrections* then puts the change into `content/`, removes the file, and publishes the site. Corrections waiting side by side never conflict with each other.
* **Reject** a change by closing its pull request.
* If the text was changed meanwhile and an accepted correction no longer fits, it is kept in `corrections/failed/` and an issue says so. Nothing is ever changed in the wrong place.
* **Reports** (labelled `report`) stay open as issues; they serve as notes for editorial review.
* Adding the label `approved` to an issue accepts it without the pull request.
* To let the changes of frequent contributors in without review, set the repository variable `TRUST_AFTER` to the number of accepted changes that is enough (*Settings › Secrets and variables › Actions › Variables*). Without it every change waits for an editor.

Workflow labels (`contribution`, `correction`, `approved`, `needs-review`, `applied`, `report`, `discussion`) are provisioned automatically by the deployment workflow.

## How a text is structured

All content is stored as plain JSON under `content/`, with no database or server-side runtime.

* `content/categories.json` defines the categories.
* `content/granthas/<category>/<id>.json` stores a single text.
* `content/history/<id>.json` records corrections applied to a text via the website.

Each work follows its own division scheme, and the site imposes no single hierarchy. A text consists of **passages** (`nodes`). Each passage contains:

* a **location** (`path`): its position in the text using the work's own hierarchy from top to bottom (for example, adhyāya › āhnika › sūtra). Any depth is supported; a single level suffices.
* one or more **sections** (`sections`): the constituent parts of the passage, such as root text and commentary. An undivided passage has a single section without a heading.

A work may declare its hierarchy and standard parts in `levels` and `section_names`, which the forms use. A section covering multiple passages is recorded once and references the others in `also`.

```json
{
  "id": "nyayasootrani",
  "name_sa": "न्यायसूत्राणि",
  "work_sa": "न्यायसूत्राणि",
  "category_id": "sootrani",
  "description_sa": "…",
  "source_sa": "…",
  "levels": ["अध्यायः", "आह्निकम्", "सूत्रम्"],
  "section_names": ["सूत्रम्", "भाष्यम्"],
  "nodes": [
    {
      "path": ["प्रथमोऽध्यायः", "प्रथमाह्निकम्", "सूत्रम्–१"],
      "status": "proofread",
      "editors": ["github-user"],
      "sections": [
        { "heading": "सूत्रम्", "text": "…" },
        {
          "heading": "भाष्यम्",
          "text": "…",
          "also": [["प्रथमोऽध्यायः", "प्रथमाह्निकम्", "सूत्रम्–२"]],
          "variants": [{ "anchor": "…", "reading": "…", "source": "…" }],
          "notes": ["…"]
        }
      ]
    }
  ]
}

```

| Field | Purpose |
| --- | --- |
| `work_sa` | Optional title of the parent work when the file is one edition or commentary; entries sharing `work_sa` are grouped together |
| `description_sa` | Optional one-line summary of what the text is |
| `source_sa` | Optional source and licence notice, rendered at the end of the text |
| `levels`, `section_names` | Optional labels for the text's hierarchy and standard sections, used by submission forms |
| `page_level` | Optional: the hierarchy level whose entries form individual pages; descendants render sequentially on that page (1 = top level) |
| `hidden_sections` | Optional: section names retained in the data but omitted on such pages (for example, topic notes on sūtras) |
| `moved` | Optional: old passage addresses after a new division, `[{"from": [...], "to": [...]}]`, so that old links open the new place |
| `path` | Passage coordinates, one label per hierarchy level |
| `sections[].text` | Text of a section; a blank line starts a new paragraph |
| `sections[].also` | Additional passages explained jointly by this section (full paths) |
| `sections[].variants` | Variant readings: target phrase in the text (`anchor`), alternate reading, and source |
| `sections[].notes` | Footnotes for the section; marked inline as `[^1]`, `[^2]`, … (1-indexed per section), with every marker matched to a note |
| `status` | `proofread` or `verified`; omitted when not yet proofread |
| `editors` | GitHub usernames of contributors whose edits were applied |

`content/views.json` defines derived collections extracted from one section of another text (such as standalone kārikās). Each entry specifies `id`, `name_sa`, `category_id`, the source text (`of`), and the target part (`section`); the site generates them at build time so corrections to the full text propagate automatically.

`python tools/build.py --check` validates all files against these constraints.

## Sources and licences

Each text's source and licence are displayed at the end of the work. Texts adapted from external projects retain their original licences:

* *Sarvatantrasiddhāntapadārthalakṣaṇasaṃgraha*: Sanskrit Wikisource, CC BY-SA.
* *Tarkasaṅgraha* with *Nyāyabodhinī*: Sanskrit Wikisource, CC BY-SA.
* *Vaiśeṣikasūtra* with the *Upaskāra* of Śaṅkara Miśra, the *Vivṛti* of Jayanārāyaṇa and the *Bhāṣya* of Candrakānta: compared with the Bombay edition of Mahādeva Gaṅgādhara Bākre (Gujarati Printing Press, 1913; archive.org scans, CC0) by reconciling five OCR readings and checking doubtful words on the page images, and then proofread line by line against the page images (about 2,750 further corrections, including missing passages and colophons).
* *Vaidika-vṛtti* on the *Vaiśeṣikasūtra* by Svāmī Hariprasāda: typed afresh from the page images of the printed edition (Digital Library of India scan on archive.org, CC0), with the clear corrections from its own errata list applied, and then proofread a second time against the images. Spots that are unreadable in the scan are marked [?].
* *Nyāyabhāṣya* of Vātsyāyana: SARIT, CC BY-SA. *Prasannapadā* of Sudarśanācārya Śāstrī: OCR output of the printed volume; only doubtful passages were corrected, so full proofreading remains pending. *Bhāṣyacandra* of Raghūttama (with notes by Ambādāsa Śāstrī) and *Khadyota* of Gaṅgānātha Jhā: OCR output from Mahesh Jha's edition, corrected in the same manner; full proofreading remains pending.
* *Nyāyakusumāñjali* of Udayana: Sanskrit Wikisource, CC BY-SA. Legacy font-conversion errors were scripted out, though full proofreading remains pending. *Āmoda*, *Parimala* (up to 1.13, as printed), *Bodhanī* of Varadarāja, and *Viveka*: OCR output of the Mithila Vidyapeeth edition. *Āmoda* and *Parimala* have been read through and corrected; in the other two, only doubtful spots were corrected, so full proofreading remains pending.
* *Nyāyabhūṣaṇa* (ed. Swami Yogindrananda), *Nyāyamuktāvalī* of Aparārka, and *Nyāyakalānidhi* of Ānandānubhava (ed. S. and V. Subrahmanya Sastri, Madras): OCR output of the printed volumes. The full *Nyāyabhūṣaṇa* has been collated against the print; the other two still require proofreading.
* *Nyāyalīlāvatī* of Vallabha with *Kaṇṭhābharaṇa* of Śaṅkara Miśra, *Prakāśa* of Vardhamāna, and *Prakāśavivṛti* of Bhagīratha Ṭhakkura: OCR output of the Chowkhamba edition, reconciled across five readings from two scans; published errata were applied and doubtful passages corrected, though full print collation is still pending.
* *Tattvacintāmaṇi* of Gaṅgeśa: Sanskrit Wikisource (from the Rashtriya Sanskrit Sansthan digital edition), CC BY-SA. Proofreading remains pending.
* *Nyāyakośa* of Bhīmācārya Jhalakīkar, third edition revised by Vāsudev Shāstrī Abhyankar (Bhandarkar Oriental Research Institute, 1928): OCR output of the printed book. Headwords were detected programmatically, so some entries remain nested inside the preceding entry; proofreading remains pending.
* *Anvayārthadīpikā* of Vaṃśīdhara Śarmā on the *Kārikāvalī* and *Muktāvalī* (ed. Jeṭhālāla Śarmā, Bhavnagar, 1917): OCR output of the edition (archive.org scan, CC0). Frequent OCR errors were corrected by script against sibling texts in the repository; the text has not been collated against the print and requires proofreading. Where the commentary spans multiple kārikās, it is placed under one of them.
* *Padakṛtya* of Candrajasiṃha on the *Tarkasaṅgraha*: text of the Nirṇaya Sāgara edition (Bombay, 1925; archive.org scan, CC0), read against the printed pages and corrected.
* *Ṭippaṇī* of Paṭṭābhirāma Śāstrī on the *Tarkasaṅgraha* (ending at vyāpti): text of the nine-commentary edition, ed. Candraśekhara Śāstrī (Bālamanoramā Press, Madras; archive.org scan, CC0), read against the printed pages and corrected, and placed under the sentences by its pratīkas. A few places the scan does not show clearly are marked [?].
* *Vākyavṛtti* of Meru Śāstrī and *Nirukti* of Jagannātha Śāstrī on the *Tarkasaṅgraha*: text of S. Chandrasekhara Sastrigal's edition with nine commentaries (Śrī Bālamanoramā Press, Madras, 1916; archive.org scans), read against the printed pages and corrected, with the errata list at the end of the print taken in.
* *Siddhāntacandrodaya* of Kṛṣṇadhūrjaṭi Dīkṣita on the *Tarkasaṅgraha*, with the notes of the print: text of the Nirṇaya Sāgara edition (Bombay, 1900; archive.org scan), read against the printed pages and corrected.
* *Phakkikā* of Kṣamākalyāṇa Gaṇi on the *Tarkasaṅgraha* and its *Dīpikā*: text of Jitendra Jetly's edition (Rajasthan Puratana Granthamala, Jaipur, 1956; archive.org scan, CC0), read against the printed pages and corrected. Letters in square brackets are the editor's additions.
* *Laghubodhinī* of Śrīraṅgadeśika of the Govardhana Pīṭha, Vrindavan, on the *Tarkasaṅgraha*, with the notes of the print: text of the Lakṣmīveṅkaṭeśvara Press edition (Kalyan and Bombay, Śaka 1815 / 1893; archive.org scan, CC0), read against the printed pages and corrected, with the errata list of the print taken in.
* *Rāmarudrīya* on the *Dīpikā*, which the manuscripts carry only up to the middle of the prāmāṇyavāda: OCR of C. Candraśekhara Śāstrī's edition with nine commentaries (Balamanorama Press, Madras, 1916; archive.org scan), read through and corrected, with doubtful places checked against the page images and the errata list of the print taken in.
* *Paṭṭābhirāmaprakāśikā* on the *Dīpikā*, which the print gives only up to the section on qualities: OCR of C. Candraśekhara Śāstrī's edition with nine commentaries (Balamanorama Press, Madras, 1916; archive.org scan), read through and corrected, with doubtful places checked against the page images and the errata list of the print taken in.
* *Nṛsiṃhaprakāśikā* of Rāya Narasiṃha Paṇḍita on the *Dīpikā*: OCR of C. Candraśekhara Śāstrī's edition with nine commentaries (Balamanorama Press, Madras, 1916; archive.org scan), with every word or passage flagged as doubtful checked against the page images and the errata list of the print taken in. It has not been read through word by word, so small slips may remain.
* *Tarkasaṅgrahasarvasva* of Kurugaṇṭi Śrīrāma Śāstrī: text of the first print (Śāradābhāṇḍāra Press, Tenali, 1924; archive.org scan, CC0), read against the printed pages and corrected, with the errata list at the end of the print taken in. The author's own footnotes are given as notes.
* *Sukhapraveśinī* of Uttamūr T. Vīrarāghavācārya: text of the print of 1934 (Śrīnivāsa Press; archive.org scans), read against the printed pages and corrected. A reading that stays in doubt is marked [?].
* *Ārambhavāda* (part 1) of Badarīnātha Śukla (Kashi, 1951): OCR output of the first edition (archive.org scan, CC0), reconciled across two readings; doubtful passages were verified against the scan, though full print collation is still pending.
* *Śabdaśaktiprakāśikā* of Jagadīśa Tarkālaṅkāra with the *Kṛṣṇakāntī* of Kṛṣṇakānta Vidyāvāgīśa and the *Rāmabhadrī* of Rāmabhadra Siddhāntavāgīśa: OCR output of the Kashi Sanskrit Series edition (Benares, 1934; archive.org scans), reconciled across readings of two scans and divided by the printed table of contents. The *Praviralaṭippaṇī* of Jayacandra Siddhāntabhūṣaṇa: OCR output of the 1907 print (archive.org scan). The editor's footnotes are left out; the printed errata were applied where the place was certain. Proofreading is still pending.
* *Śabdārthasāramañjarī* of Jayakṛṣṇa Tarkālaṅkāra with the commentary of Āśubodha Vidyābhūṣaṇa: OCR output of the Calcutta edition of 1935 (archive.org scan), reconciled across several readings, the mūla also against the Hyderabad edition of 2011, which supplied two pages missing from the scan. Proofreading against the print is still pending.
* *Vibhaktyarthanirṇaya* of Giridhara: OCR output of the Chowkhamba edition of 1901-02 (Jīvanātha Miśra; two archive.org scans, the second for ten pages missing from the first), divided by the printed table of contents. Proofreading against the print is still pending.
* The commentaries of Mathurānātha, Rāmacandra, Raghudeva, Jayarāma, Nyāyavācaspati and Rāmakṛṣṇa on the *Ākhyātavāda*: OCR output of the *Vādārthasaṅgraha*, part 4 (ed. Mahādeva Gaṅgādhara Bākre, Gujarati Printing Press, Bombay, 1931; archive.org scans), divided into the seventeen sections of that print. Rāmakṛṣṇa's commentary is missing from section 13 to the beginning of section 16 in the print itself. Proofreading against the print is still pending.
* *Vādasudhākara* of Kṛṣṇācārya, *Laghuvibhaktyarthanirṇaya* of Mauni Śrīkṛṣṇa Bhaṭṭa and *Śābdabodhaprakāśikā* of Rāmakiśora: OCR output of the *Vādārthasaṅgraha*, part 3 (Gujarati Printing Press, Bombay, 1914-15; archive.org scan, of low resolution). Proofreading against the print is still pending.

## Accessibility

Accessibility is a core design requirement rather than a retrofit.

* Every feature operates via keyboard alone and with screen readers. Pages include skip links, semantic landmarks, and a single main heading; focus shifts to the updated heading after navigation, and search results, validation errors, and saved changes are announced.
* Forms present errors in a summary linking to each field and expose invalid states to assistive technologies.
* Sanskrit, Hindi, Kannada, and English segments carry explicit language attributes for accurate screen-reader pronunciation.
* No single-key shortcuts are used that could collide with screen-reader commands.
* Text scales up to 200%, with light, dark, and high-contrast themes available.
* Pages are audited automatically against WCAG rules using axe-core. Testing with NVDA and JAWS is encouraged; please report issues via the site or a GitHub issue.

## Running the site on your own computer

The site uses plain HTML, CSS, and JavaScript modules with no front-end build step. Only [Python 3](https://www.python.org/downloads/) is required.

**Edit locally, saving directly into `content/`:**

```
python tools/serve.py

```

On Windows, double-click `START_HERE.bat`. The site opens at [http://127.0.0.1:8000/](http://127.0.0.1:8000/). The local server binds only to localhost, and in this mode forms write directly to `content/` instead of opening GitHub. Commit and push your changes to publish.

**Build the published site:**

```
python tools/build.py --out _site --repo <owner>/<name>

```

This validates `content/`, copies `site/`, and writes generated artefacts (catalogue, texts, search index, and histories) into `_site/`. Passing `--repo` enables contribution and correction links.

## Publishing from GitHub

GitHub Actions deploys the site to GitHub Pages on updates to `main`. One-time setup:

1. In the repository, open **Settings › Pages**.
2. Under **Build and deployment › Source**, select **GitHub Actions**.
3. Wait for *Deploy website* to complete under **Actions**, or trigger it manually via *Run workflow*.

4. In **Settings › Actions › General › Workflow permissions**, turn on **Allow GitHub Actions to create and approve pull requests**. Readers' corrections need it.

The published site is then available at `https://<owner>.github.io/<repository>/`.

### Moving to an organization

The website and the workflows take the owner and the name of the repository from GitHub, so nothing in the code changes. Only the address at the top of this file does.

1. Create the organization. In **its** settings, *Actions › General*, allow GitHub Actions to create and approve pull requests; repositories follow this setting.
2. Transfer the repository (*Settings › General › Danger Zone › Transfer*). With the new name `<organization>.github.io` the website opens at that address itself; with any other name, at `https://<organization>.github.io/<repository>/`. Issues, pull requests, and history move along, and links to the repository lead to the new place, as long as no new repository with the old name is made at the old owner.
3. Check *Settings › Pages* (source: GitHub Actions) and the setting under 4 above, and run *Deploy website* once.

GitHub does **not** forward the old address of the website. A repository named `<old owner>.github.io` can: [narayan-b-raikar.github.io](https://github.com/narayan-b-raikar/narayan-b-raikar.github.io) sends every link to the former address, `narayan-b-raikar.github.io/Tarkakosha/`, on to the same passage here.

## Project layout

| Path | Contents |
| --- | --- |
| `content/` | All texts, categories, and correction histories (JSON) |
| `site/index.html` | Single-page application entry point |
| `site/assets/js/` | Vanilla JS modules: routing and views (`app.js`), correcting a part where it stands (`edit.js`), sending to GitHub (`send.js`), form for variants, status, and reports (`fix.js`), full editor (`editor.js`), guide (`help.js`), i18n strings (`i18n.js`), transliteration and search folding (`translit.js`) |
| `site/assets/css/` | Stylesheets, including dark and high-contrast themes |
| `tools/content.py` | Content schema rules and patch-application logic |
| `tools/build.py` | Validates `content/` and builds the static site |
| `tools/serve.py` | Local editing server |
| `tools/issue_to_correction.py` | Turns an issue filled in by the website into a correction file and the text of its pull request (`issue_to_content.py` reads the forms) |
| `tools/apply_corrections.py` | Puts accepted corrections from `corrections/` into `content/` |
| `.github/ISSUE_TEMPLATE/` | Pre-filled issue templates for contributions, corrections, and discussions |
| `.github/workflows/` | `deploy.yml` (publish), `ci.yml` (checks), `contribution.yml` (makes a pull request of what readers send), `corrections.yml` (applies it when merged) |
| `tests/` | Python unit tests (`test_tools.py`, `test_corrections.py`) and JavaScript tests (`tests/js/`) |

## Tests and checks

```
python tools/build.py --check
python -m unittest discover -s tests
node --test tests/js/*.test.mjs

```

These checks run automatically on every pull request.

## Licence

The software is licensed under the GNU General Public License (GPL); see [`LICENSE`](https://www.google.com/search?q=LICENSE). Texts retain the licences declared in their descriptions, as summarised under [Sources and licences](https://www.google.com/search?q=%23sources-and-licences).