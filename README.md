# Tarkakosha · तर्ककोषः

**An open, accessible digital library of Nyāya texts.**
*यस्तर्केणानुसन्धत्ते स धर्मं वेद नेतरः । (मनुस्मृतिः १२.१०६)*

*न्यायशास्त्रसम्बद्धः एकः स्वतन्त्रः ग्रन्थकोषः*

Website: <https://narayan-b-raikar.github.io/Tarkakosha/>

Tarkakosha brings together the classical texts of the Nyāya and Vaiśeṣika schools, with their commentaries, in a form that anyone can read, search, cite and correct. The site works fully with the keyboard and with screen readers, shows every text in Devanagari, Kannada or Roman (IAST) script, and keeps every passage as plain, versioned data on GitHub, so that each correction is recorded, attributed and reversible.

## Contents

- [What the library holds](#what-the-library-holds)
- [Reading the texts](#reading-the-texts)
- [Correcting and improving the texts](#correcting-and-improving-the-texts)
- [For editors](#for-editors)
- [How a text is structured](#how-a-text-is-structured)
- [Sources and licences](#sources-and-licences)
- [Accessibility](#accessibility)
- [Running the site on your own computer](#running-the-site-on-your-own-computer)
- [Publishing from GitHub](#publishing-from-github)
- [Project layout](#project-layout)
- [Tests and checks](#tests-and-checks)
- [Licence](#licence)

## What the library holds

The home page shows the groups of texts as cards: introductions to the authors (ग्रन्थकर्तॄणां परिचयः), ancient texts (प्राचीनग्रन्थाः), later texts (अर्वाचीनग्रन्थाः), Navya-Nyāya texts (नव्यग्रन्थाः), vāda texts (वादग्रन्थाः, none yet), articles on Nyāya (न्यायशास्त्रसम्बद्धाः लेखाः, none yet), the sūtra texts on their own (सूत्राणि), the kārikās on their own (कारिकाः), the glossaries with their search (कोषान्वेषणम्) and supplementary works (परिशिष्टम्). Within a group the texts stand in the order of their authors' dates, as far as these are known; the order is kept in the `order` lists of `content/categories.json`. The group lists name each work once; a work with several commentaries opens a page that lists them, and a work whose commentaries are joined in one text, such as तर्कसङ्ग्रहः, opens that text, where every passage shows the mūla with all its commentaries. The library currently holds twenty-two texts, and two kārikā collections drawn from them:

| Group | Text | Divided by | Parts of each passage |
| --- | --- | --- | --- |
| ग्रन्थकर्तॄणां परिचयः | न्यायशास्त्रस्य परिचयः: nature, importance, history, old and new Nyāya, the chief works | topic | text |
| ग्रन्थकर्तॄणां परिचयः | ग्रन्थकर्तॄणां सङ्क्षिप्तः परिचयः (from the Nyāyakośa's introductions) | topic | text |
| ग्रन्थकर्तॄणां परिचयः | ग्रन्थकर्तॄणां विस्तृतः परिचयः | author | text |
| ग्रन्थकर्तॄणां परिचयः | दर्शनशास्त्रस्येतिहासः (Śaśibālā Gauḍa), the parts on the other darśanas | darśana › topic | text |
| प्राचीनग्रन्थाः | सवात्स्यायनभाष्यं न्यायदर्शनम्, with Vārttika, Tātparyaṭīkā, Pariśuddhi (adhyāya 1), Viśvanātha's Vṛtti, Bhāṣyacandra, Prasannapadā and Khadyota | adhyāya › āhnika › sūtra | introduction, sūtra, bhāṣya, seven commentaries in order of date |
| प्राचीनग्रन्थाः | वैशेषिकदर्शनम्, with Upaskāra, Vivṛti, Bhāṣya, Rasāyana and a Hindi commentary on the Upaskāra | adhyāya › āhnika › sūtra | sūtra, five commentaries, variant readings |
| प्राचीनग्रन्थाः | पदार्थधर्मसङ्ग्रहः (Praśastapāda), with Vyomavatī, Nyāyakandalī, Kiraṇāvalī (to buddhi) and Setu (dravya only) | padārtha › topic › prakaraṇa | mūla, four commentaries in order of date |
| प्राचीनग्रन्थाः | न्यायमञ्जरी (Jayanta), with Granthibhaṅga and Nyāyasaurabha | āhnika › prakaraṇa | mūla, two commentaries |
| अर्वाचीनग्रन्थाः | न्यायसारः (Bhāsarvajña), with Nyāyabhūṣaṇa, Nyāyamuktāvalī, Nyāyakalānidhi, Jñānadīpikā and Padapañcikā | pariccheda › topic (› prakaraṇa where a topic is long) | mūla, five commentaries in order of date; footnotes to the first three |
| अर्वाचीनग्रन्थाः | लक्षणावली, with Prakāśa | padārtha | mūla, Prakāśa |
| अर्वाचीनग्रन्थाः | तर्कभाषा, with Prakāśikā | padārtha › prakaraṇa › sentence | mūla, Prakāśikā |
| अर्वाचीनग्रन्थाः | न्यायसंग्रहः, with Nyāyārthamañjūṣā | vakṣaskāra › nyāya | mūla, Nyāyārthamañjūṣā |
| अर्वाचीनग्रन्थाः | न्यायकुसुमाञ्जलिः (Udayana), with Haridāsī, Āmoda, Parimala, Bodhanī, Prakāśa (Vardhamāna), Makaranda (Rucidatta), Viveka and Vistara | stabaka › kārikā | kārikā, prose, eight commentaries |
| अर्वाचीनग्रन्थाः | न्यायलीलावती (Vallabha), with Kaṇṭhābharaṇa, Prakāśa and Prakāśavivṛti | pariccheda › prakaraṇa › part | mūla, three commentaries |
| अर्वाचीनग्रन्थाः | सर्वदर्शनसङ्ग्रहः (Mādhava), with Darśanāṅkura (Vāsudeva Śāstrī Abhyankar) | darśana | text, Darśanāṅkura |
| नव्यग्रन्थाः | तत्त्वचिन्तामणिः (Gaṅgeśa) | khaṇḍa › vāda | text |
| नव्यग्रन्थाः | न्यायसिद्धान्तमुक्तावली, with Kārikāvalī, Dinakarī, Rāmarudrī (to the end of śabdakhaṇḍa), Muktāvalīsaṅgraha and Anvayārthadīpikā | khaṇḍa › kārikā | kārikā, Muktāvalī, Dinakarī, Rāmarudrī, Muktāvalīsaṅgraha, Anvayārthadīpikā |
| नव्यग्रन्थाः | तर्कसङ्ग्रहः, with Dīpikā, Nyāyabodhinī, Padakṛtya, Paṭṭābhirāma's Ṭippaṇī (to vyāpti), Prakāśikā, Bālapriyā, Prasāraṇā and Kiraṇāvalī (on the Dīpikā) | topic › sentence | mūla, eight commentaries; the introductory essays at the end |
| नव्यग्रन्थाः | न्यायकौस्तुभः (Mahādeva Puṇatāmakara), Pratyakṣa part | vāda › part | text |
| नव्यग्रन्थाः | पारिभाषिकपदार्थसङ्ग्रहः | topic | text |
| वादग्रन्थाः | आख्यातवादः | खण्डः | मूलम्, सार्वभौमव्याख्या |
| वादग्रन्थाः | कारकवादार्थः | वादः | text |
| वादग्रन्थाः | समासवादः | विषयः | text |
| वादग्रन्थाः | विषयतावादः | विषयः | text |
| वादग्रन्थाः | मुक्तिवादविचारः | वादः | text |
| वादग्रन्थाः | ज्ञानलक्षणाविचाररहस्यम् | वादः | text |
| वादग्रन्थाः | एवकारवादः | ग्रन्थः | text |
| वादग्रन्थाः | शक्तिवादः | काण्डः › प्रकरणम् | text |
| वादग्रन्थाः | व्युत्पत्तिवादः | विभक्तिः › प्रकरणम् | text |
| वादग्रन्थाः | नव्यन्यायवादग्रन्थाः | वादः | text |
| वादग्रन्थाः | ईश्वरवादः (महादेवविरचितः) | ग्रन्थः | text |
| वादग्रन्थाः | व्युत्पत्तिवादसिद्धान्तमाला | विभक्तिः | text |
| सूत्राणि | न्यायसूत्राणि (Gautama) | adhyāya › āhnika › sūtra | sūtra (a note on its topic is kept in the data) |
| सूत्राणि | वैशेषिकसूत्राणि (Kaṇāda) | adhyāya › āhnika › sūtra | sūtra |
| कारिकाः | भाषापरिच्छेदः (कारिकावली), from the Muktāvalī | khaṇḍa › kārikā | kārikā |
| कारिकाः | न्यायकुसुमाञ्जलिकारिकाः, from the Kusumāñjali | stabaka › kārikā | kārikā |
| कारिकाः | तार्किकरक्षाकारिकाः (Varadarāja), checked against the 1903 Varanasi print | pariccheda › kārikā | kārikā |
| पारिभाषिकपदार्थकोषः | सर्वतन्त्रसिद्धान्तपदार्थलक्षणसंग्रहः (letter अ) | letter › term | definition, text |
| पारिभाषिकपदार्थकोषः | पारिभाषिकपदार्थावली | letter › term | explanation |
| पारिभाषिकपदार्थकोषः | न्यायकोशः (Jhalakikar, third edition, 1928) | letter › term | explanation |
| परिशिष्टम् | नियमसङ्ग्रहः | letter › rule | text |
| परिशिष्टम् | परिष्कारदर्पणः (Veṇīmādhava Śukla) | topic | text |
| परिशिष्टम् | न्यायकलिका (Jayanta) | topic | text |
| परिशिष्टम् | कारकचक्रम् (Bhavānanda) | kāraka | text |
| परिशिष्टम् | नव्यन्यायभाषाप्रदीपः (Maheśacandra Nyāyaratna) | topic | text |
| परिशिष्टम् | पदार्थसङ्ग्रहः (Padmanābha) | topic | text |
| परिशिष्टम् | काणादसिद्धान्तचन्द्रिका (Gaṅgādharasūri) | topic | text |

The first page of every text says what the text is and lists its main divisions; each division lists the parts within it. The source and licence of a text are shown at its end: below the list of passages, and after its last passage.

## Reading the texts

- **Browse** by group and work from the home page, or through the table of contents beside every page. In a text with commentary each passage has its own page. In the sūtra and kārikā texts, which have no commentary, one page holds a whole āhnika or khaṇḍa: its sūtras or kārikās one after another, each with its number and without headings. In the kārikā collections each number leads to that kārikā with its commentary. Every passage has its own address, so it can be bookmarked, shared and cited. *Previous* and *Next* links lead through the text in order.
- **Search the glossaries** on the *कोषान्वेषणम्* (glossary search) page: one numbered list gives the results from the Nyāyakośa first, then from the other glossaries, then from every text. In a glossary the matching headwords come before the explanations that mention the word.
- **Search** the whole library or one category. Searches can be typed in Devanagari, Kannada script or plain Roman letters: `nyaya`, `nyAya` and `nyāya` all find न्याय. Results come twenty to a page; *अग्रिमफलितांशः* (next) and *प्राक्तनफलितांशः* (previous) lead through the pages.
- **Choose how to read** under *Settings*: the script of the texts (Devanagari, Kannada or IAST), the interface language (Sanskrit, Kannada or English), the text size (80% to 200%) and a light, dark or high-contrast theme. The choices are remembered on that device.
- **Commentaries that explain several passages together** are written once and shown under each passage they explain, with a note naming all of them.
- Each passage shows its **proofreading status**, the **GitHub names of the people who corrected it**, any **variant readings** with their sources, and a **history of changes**.
- **Footnotes** appear in the text as numbered links. Each leads to its note under that part, and a link after the note returns to the same place in the text.

## Correcting and improving the texts

Anyone can correct a text. The only requirement is a free GitHub account, created at <https://github.com/signup> with an email address.

A step-by-step guide in Sanskrit, Hindi, Kannada and English is on the site under **Guide**. In short:

1. Open the passage and choose **Correct …** under the part that needs attention. Words selected beforehand are filled in automatically.
2. Choose what to do:
   - **Correct a few words.** Give a few words exactly as they now appear (enough to occur only once in that part) and the corrected words.
   - **Add a variant reading** with its source (edition and page, or manuscript). The reading is listed under the passage; the main text is unchanged.
   - **Set the proofreading status**: *not yet proofread*, *proofread once* or *verified*.
   - **Report an error** when the right reading is uncertain.
3. Press **Send through GitHub**. GitHub opens with every field already filled in; sign in and press **Create**.

The form checks the change before it is sent, for example that the words to be corrected occur exactly once, so that a correction cannot land in the wrong place. Input in Kannada script is converted to Devanagari.

**What happens next.** Every change arrives as a GitHub issue and is applied by an automated workflow:

- Changes from the repository's owner and collaborators, and from contributors who already have **five** changes applied, are applied at once, and the site is republished within a few minutes.
- Other changes wait for an editor's approval. GitHub notifies the contributor when the change is applied.
- Each applied change is committed in the contributor's name, their GitHub name is added to the passage's list of correctors, and the change is recorded in the passage's history.

**Discussion.** Every passage links to the questions already raised about it and offers to start a new discussion. Discussions are GitHub issues, tagged so that they can be found from the passage.

**Undoing a change.** The history of a passage offers *Propose undoing this change* for each correction. It fills in the correction form with the change reversed, and is handled like any other correction.

**Larger contributions.** To rewrite a whole passage, move it, change its parts, or add a new passage or a new text, use the full form under **Contribute**. These follow the same trust rule; deleting a passage always waits for an editor.

## For editors

Editors are the repository's owner and anyone given write access to it.

- **Approve** a waiting change by adding the label `approved` to its issue. The workflow applies it, comments, closes the issue and republishes the site. If the change can no longer be applied (for example, because the text has changed in the meantime), the workflow explains why on the issue and marks it `needs-review` again.
- **Reject** a change by closing its issue.
- **Reports** (label `report`) are never applied automatically; they are notes for an editor.
- **Deletions** of passages always wait for approval.
- A contributor is trusted after five applied changes by default. The number can be changed with the repository variable `TRUST_AFTER` (*Settings › Secrets and variables › Actions › Variables*).

The labels the workflows use (`contribution`, `correction`, `approved`, `needs-review`, `applied`, `report`, `discussion`) are created automatically by the deployment workflow.

## How a text is structured

All content is plain JSON under `content/`. There is no database and no server-side code.

- `content/categories.json` lists the categories.
- `content/granthas/<category>/<id>.json` holds one text.
- `content/history/<id>.json` records the corrections applied to one text through the site.

Every text is divided in its own way, and nothing in the site assumes one division. A text consists of **passages** (`nodes`). Each passage has:

- a **place** (`path`): where it stands in the text, using the text's own levels from the top down (for example adhyāya › āhnika › sūtra). Any number of levels is allowed; one is enough.
- one or more **parts** (`sections`): the pieces of the passage, such as root text and commentary. An undivided passage has a single part without a heading.

A text may name its levels and its usual parts in `levels` and `section_names`; the forms use these names. A part that explains several passages together is written once and lists the other passages in `also`.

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

| Field | Meaning |
| --- | --- |
| `work_sa` | Optional name of the main work, when the file is one edition or commentary of it; texts with the same `work_sa` are listed together |
| `description_sa` | Optional one-line description: what the text is |
| `source_sa` | Optional source and licence, shown at the end of the text |
| `levels`, `section_names` | Optional names of the text's levels and usual parts, used by the forms |
| `page_level` | Optional: the level whose parts are pages. Everything below it is shown on that page, one passage after another (1 = the top level) |
| `hidden_sections` | Optional: names of parts kept in the data but not shown on such a page, for example a note on each sūtra's topic |
| `path` | The place of the passage, one name per level |
| `sections[].text` | The text of a part; a blank line starts a new paragraph |
| `sections[].also` | Other passages this part explains jointly (full paths) |
| `sections[].variants` | Variant readings: the words in the text (`anchor`), the other reading and its source |
| `sections[].notes` | Footnotes of the part. The text marks the place of each with `[^1]`, `[^2]`, … (numbered from 1 within the part); every marker must name a note in the list |
| `status` | `proofread` or `verified`; absent when not yet proofread |
| `editors` | GitHub user names of the people whose corrections were applied |

`content/views.json` lists collections drawn from one part of another text, such as the kārikās alone. Each names its `id`, `name_sa`, `category_id`, the text it is drawn from (`of`) and the part to take (`section`); the site builds them when it is published, so a correction to the full text reaches the collection too.

`python tools/build.py --check` validates every file against these rules.

## Sources and licences

Each text's source and licence are shown at the end of the text. Texts taken from other projects keep their original licences:

- *Sarvatantrasiddhāntapadārthalakṣaṇasaṃgraha*: Sanskrit Wikisource, CC BY-SA.
- *Tarkasaṅgraha* with *Nyāyabodhinī*: Sanskrit Wikisource, CC BY-SA.
- *Nyāyabhāṣya* of Vātsyāyana: SARIT, CC BY-SA. *Prasannapadā* of Sudarśanācārya Śāstrī: machine-read text of the printed book; only the doubtful places were corrected, so it still needs proofreading. *Bhāṣyacandra* of Raghūttama (with the notes of Ambādāsa Śāstrī) and *Khadyota* of Gaṅgānātha Jhā: machine-read from the edition of Mahesh Jha, corrected in the same way; they also still need proofreading.
- *Nyāyakusumāñjali* of Udayana: Sanskrit Wikisource, CC BY-SA. Errors from an old font conversion were corrected by script; the text still needs proofreading. *Āmoda*, *Parimala* (up to 1.13, as printed), *Bodhanī* of Varadarāja and *Viveka*: machine-read text of the Mithila Vidyapeeth edition. *Āmoda* and *Parimala* have been read through and corrected; in the other two only the doubtful places were corrected, so they still need proofreading.
- *Nyāyabhūṣaṇa* (ed. Swami Yogindrananda), *Nyāyamuktāvalī* of Aparārka and *Nyāyakalānidhi* of Ānandānubhava (ed. S. and V. Subrahmanya Sastri, Madras): machine-read text of the printed books. The whole *Nyāyabhūṣaṇa* has been compared with the print; the other two still need proofreading.
- *Nyāyalīlāvatī* of Vallabha with *Kaṇṭhābharaṇa* of Śaṅkara Miśra, *Prakāśa* of Vardhamāna and *Prakāśavivṛti* of Bhagīratha Ṭhakkura: machine-read text of the Chowkhamba edition, settled by comparing five readings from two scans; the edition's errata were applied and the doubtful places corrected, but the whole has not been read against the print.
- *Tattvacintāmaṇi* of Gaṅgeśa: Sanskrit Wikisource (from the Rashtriya Sanskrit Sansthan digital edition), CC BY-SA. The text still needs proofreading.
- *Nyāyakośa* of Bhīmācārya Jhalakīkar, third edition revised by Vāsudev Shāstrī Abhyankar (Bhandarkar Oriental Research Institute, 1928): machine-read text of the printed book. Headwords were found by script, so some entries remain inside the entry before them; the text still needs proofreading.
- *Anvayārthadīpikā* of Vaṃśīdhara Śarmā on the *Kārikāvalī* and *Muktāvalī* (ed. Jeṭhālāla Śarmā, Bhavnagar, 1917): machine-read text of the edition (scan on archive.org, CC0). Common reading errors were corrected by script against the words of the other texts here; the text has not been read against the print and needs proofreading. Where the commentary explains several kārikās together, it is placed under one of them.
- *Padakṛtya* of Candrajasiṃha on the *Tarkasaṅgraha*: machine-read text of the Nirṇaya Sāgara edition (Bombay, 1925; scan on archive.org, CC0), compared with readings of the Śivadatta edition (1892) and three other scans; common reading errors were corrected by script against the words of the other texts here. The text has not been read against the print and needs proofreading.
- *Ṭippaṇī* of Paṭṭābhirāma Śāstrī on the *Tarkasaṅgraha* (it ends at vyāpti): machine-read text of the edition with nine commentaries, ed. Candraśekhara Śāstrī (Bālamanoramā Press, Madras; scan on archive.org, CC0). Common reading errors were corrected by script; the scan is rough, so the text needs proofreading, and its placement under the sentences follows the printed pages and its pratīkas, so a passage may sit one sentence early or late.
- *Ārambhavāda* (part 1) of Badarīnātha Śukla (Kashi, 1951): machine-read text of the first edition (scan on archive.org, CC0), settled by comparing two readings; the doubtful places were checked against the scan, but the whole has not been read against the print.

## Accessibility

Accessibility is a primary requirement of the project, not an addition.

- Every function works with the keyboard alone and with screen readers. Pages have a skip link, landmarks and a single main heading; focus moves to the new heading after each navigation; search results, form errors and saved changes are announced.
- Forms list their errors in a summary that links to each field, and mark invalid fields for assistive technology.
- Sanskrit, Hindi, Kannada and English text is marked with its language, so that screen readers pronounce it correctly.
- There are no single-key shortcuts that could conflict with screen-reader commands.
- Text size can be raised to 200%, and light, dark and high-contrast themes are available.
- Pages are checked automatically against WCAG rules with axe-core. Testing with NVDA and JAWS is welcome; please report any difficulty through the site or as an issue.

## Running the site on your own computer

The site is plain HTML, CSS and JavaScript modules; the front end has no build step. Only [Python 3](https://www.python.org/downloads/) is needed.

**Edit locally, saving straight into `content/`:**

```
python tools/serve.py
```

On Windows, double-click `START_HERE.bat`. The site opens at <http://127.0.0.1:8000/>. The local server listens only on this computer, and in this mode the forms save directly into `content/` instead of opening GitHub. Commit and push the changes to publish them.

**Build the published site:**

```
python tools/build.py --out _site --repo <owner>/<name>
```

This validates `content/`, copies `site/` and writes the data files (catalogue, texts, search index and histories) into `_site/`. The `--repo` option enables the contribution and correction links.

## Publishing from GitHub

GitHub Actions publishes the site to GitHub Pages whenever `main` changes. To set this up once:

1. In the repository, open **Settings › Pages**.
2. Under **Build and deployment › Source**, choose **GitHub Actions**.
3. Wait for *Deploy website* to finish on the **Actions** tab, or start it there with *Run workflow*.

The site is then available at `https://<owner>.github.io/<repository>/`.

## Project layout

| Path | Contents |
| --- | --- |
| `content/` | All texts, categories and correction histories (JSON) |
| `site/index.html` | The single page of the website |
| `site/assets/js/` | Plain JavaScript modules: pages and navigation (`app.js`), correction form (`fix.js`), full editor (`editor.js`), guide (`help.js`), interface text (`i18n.js`), scripts and search folding (`translit.js`) |
| `site/assets/css/` | Styles, including the dark and high-contrast themes |
| `tools/content.py` | Rules for the content and the code that applies changes |
| `tools/build.py` | Validates `content/` and builds the site |
| `tools/serve.py` | Local editing server |
| `tools/issue_to_content.py` | Turns a contribution or correction issue into a content change |
| `.github/ISSUE_TEMPLATE/` | The issue forms the website fills in: contribution, correction and discussion |
| `.github/workflows/` | `deploy.yml` (publish), `ci.yml` (checks), `contribution.yml` (apply contributions) |
| `tests/` | Python tests (`test_tools.py`) and JavaScript tests (`tests/js/`) |

## Tests and checks

```
python tools/build.py --check
python -m unittest discover -s tests
node --test tests/js/*.test.mjs
```

The same checks run on every pull request.

## Licence

The software is licensed under the GNU General Public License (GPL); see [`LICENSE`](LICENSE). The texts keep the licences stated in their descriptions, as described under [Sources and licences](#sources-and-licences).
