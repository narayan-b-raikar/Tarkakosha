# ತರ್ಕಕೋಷಃ · तर्ककोषः · Tarkakosha

ನ್ಯಾಯಶಾಸ್ತ್ರದ ಗ್ರಂಥಗಳು, ಲೇಖನಗಳು ಮತ್ತು ಪಾರಿಭಾಷಿಕ ಪದಗಳಿಗಾಗಿ ಮುಕ್ತ, ಎಲ್ಲರಿಗೂ ಬಳಸಲು ಸುಲಭವಾದ (accessible) ಜಾಲತಾಣ.
An open, accessible reference site for Nyāya texts, articles and technical terms.

---

## ಕನ್ನಡದಲ್ಲಿ

### ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ

- ಎಲ್ಲ ಪಠ್ಯವೂ `content/` ಫೋಲ್ಡರ್‌ನಲ್ಲಿರುವ JSON ಕಡತಗಳಲ್ಲಿ ಇರುತ್ತದೆ. ಸರ್ವರ್ ಅಥವಾ ಡೇಟಾಬೇಸ್ ಬೇಕಿಲ್ಲ.
- `main` ಶಾಖೆಗೆ ಬದಲಾವಣೆ ಬಂದಾಗಲೆಲ್ಲ GitHub Actions ತಾಣವನ್ನು ಕಟ್ಟಿ GitHub Pages‌ಗೆ ಹಾಕುತ್ತದೆ.
- ಬಳಕೆದಾರರು ತಮ್ಮ GitHub ಖಾತೆಯಿಂದ ಸೈನ್ ಇನ್ ಆಗಿ, ತಾಣದ “ಕೊಡುಗೆ ನೀಡಿ” ಫಾರ್ಮ್ ಮೂಲಕ ಪಠ್ಯ ಕಳುಹಿಸುತ್ತಾರೆ. ಅದು ಒಂದು GitHub Issue ಆಗಿ ಬರುತ್ತದೆ.
- ನೀವು (ಮಾಲೀಕರು) ಆ Issue‌ಗೆ `approved` ಎಂಬ ಲೇಬಲ್ ಹಾಕಿದರೆ, ಬದಲಾವಣೆ ತಾನಾಗಿಯೇ `content/` ಗೆ ಸೇರಿ ತಾಣ ನವೀಕರಣಗೊಳ್ಳುತ್ತದೆ. ಒಪ್ಪದಿದ್ದರೆ Issue ಮುಚ್ಚಿ.

### ಗ್ರಂಥದ ವಿಭಾಗಗಳು

ಪ್ರತಿಯೊಂದು ಗ್ರಂಥವೂ ತನ್ನದೇ ರೀತಿಯಲ್ಲಿ ವಿಭಾಗವಾಗಿರುತ್ತದೆ (ಕೇವಲ ಕಾರಿಕೆಗಳು; ಅಧ್ಯಾಯ, ಸೂತ್ರ; ಮೂಲ, ವ್ಯಾಖ್ಯಾನ ಇತ್ಯಾದಿ). ತಾಣ ಯಾವುದೇ ಒಂದು ವಿಭಾಗ ಕ್ರಮವನ್ನು ಊಹಿಸುವುದಿಲ್ಲ.

- “ಸ್ಥಾನ” ಎಂದರೆ ಪಠ್ಯ ಗ್ರಂಥದಲ್ಲಿ ಎಲ್ಲಿದೆ ಎಂಬುದು, ಗ್ರಂಥದ ತನ್ನದೇ ಹಂತಗಳಲ್ಲಿ. ಎಷ್ಟು ಹಂತಗಳಾದರೂ ಸರಿ, ಒಂದೇ ಹಂತವೂ ಸಾಕು.
- “ಭಾಗ” ಎಂದರೆ ಒಂದು ಪಠ್ಯದೊಳಗಿನ ಬೇರೆ ಬೇರೆ ಅಂಶಗಳು (ಉದಾ: ಮೂಲ, ವ್ಯಾಖ್ಯಾನ). ಪಠ್ಯ ವಿಭಾಗವಾಗಿಲ್ಲದಿದ್ದರೆ ಹೆಸರಿಲ್ಲದ ಒಂದು ಭಾಗ ಸಾಕು.
- ಒಂದು ಗ್ರಂಥದ ವಿಭಾಗ ಕ್ರಮವನ್ನು ಫಾರ್ಮ್‌ನ “ಗ್ರಂಥದ ವಿಭಾಗ ಕ್ರಮ” ಭಾಗದಲ್ಲಿ ಒಮ್ಮೆ ಬರೆದರೆ (ಹಂತಗಳ ಹೆಸರುಗಳು, ಭಾಗಗಳ ಹೆಸರುಗಳು), ಆ ಗ್ರಂಥಕ್ಕೆ ಪಠ್ಯ ಸೇರಿಸುವಾಗ ಫಾರ್ಮ್ ಅದೇ ಹೆಸರುಗಳನ್ನು ತೋರಿಸುತ್ತದೆ.
- ಒಂದೇ ವ್ಯಾಖ್ಯಾನ ಎರಡು ಅಥವಾ ಹೆಚ್ಚು ಸೂತ್ರಗಳಿಗೆ ಒಟ್ಟಿಗೆ ಇದ್ದರೆ, ಅದನ್ನು ಮೊದಲ ಸೂತ್ರದಲ್ಲಿ ಒಮ್ಮೆ ಮಾತ್ರ ಬರೆಯಿರಿ. ಆ ಭಾಗದ “ಜೊತೆಯಲ್ಲಿ ವ್ಯಾಖ್ಯಾನಿಸಿದ ಇತರ ಭಾಗಗಳು” ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಉಳಿದ ಸೂತ್ರಗಳನ್ನು ಸಾಲಿಗೊಂದರಂತೆ ಬರೆಯಿರಿ (ಅದೇ ಆಹ್ನಿಕದಲ್ಲಿದ್ದರೆ ಹೆಸರು ಮಾತ್ರ ಸಾಕು; ಬೇರೆಡೆಯಿದ್ದರೆ “ಅ › ಆ › ಇ” ಎಂದು ಪೂರ್ಣ ಸ್ಥಾನ). ತಾಣವು ಆ ವ್ಯಾಖ್ಯಾನವನ್ನು ಪ್ರತಿಯೊಂದು ಸೂತ್ರದ ಕೆಳಗೂ, ಅದು ಯಾವ ಸೂತ್ರಗಳಿಗೆ ಒಟ್ಟಿಗಿನ ವ್ಯಾಖ್ಯಾನ ಎಂಬ ಸೂಚನೆಯೊಂದಿಗೆ ತೋರಿಸುತ್ತದೆ. ಇನ್ನೂ ಇಲ್ಲದ ಸ್ಥಾನಗಳು ಖಾಲಿಯಾಗಿ ಸೇರುತ್ತವೆ. ಗಿಟ್‌ಹಬ್ ಇಶ್ಯೂ ಮೂಲಕ ಬರೆಯುವಾಗ ಭಾಗದ “##” ಶೀರ್ಷಿಕೆಯ ಕೆಳಗೆ “@ सूत्रम्–२४” ರೀತಿಯ ಸಾಲುಗಳನ್ನು ಬರೆಯಿರಿ.

### ಗಿಟ್‌ಹಬ್‌ನಿಂದಲೇ ಲೈವ್ ಮಾಡುವುದು (ಒಮ್ಮೆ ಮಾತ್ರ)

1. ಈ ರೆಪೊದ **Settings → Pages** ತೆರೆಯಿರಿ.
2. **Build and deployment → Source** ನಲ್ಲಿ **GitHub Actions** ಆರಿಸಿ.
3. **Actions** ಟ್ಯಾಬ್‌ನಲ್ಲಿ “Deploy site” ಮುಗಿಯುವವರೆಗೆ ಕಾಯಿರಿ (ಅಥವಾ ಅಲ್ಲಿಂದ *Run workflow* ಒತ್ತಿ).
4. ತಾಣ ಇಲ್ಲಿ ಕಾಣುತ್ತದೆ: `https://<ನಿಮ್ಮ-ಬಳಕೆದಾರ-ಹೆಸರು>.github.io/Tarkakosha/`

### ನಿಮ್ಮ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ನೇರವಾಗಿ ಸಂಪಾದಿಸುವುದು

1. [Python 3](https://www.python.org/downloads/) ಸ್ಥಾಪಿಸಿ (“Add python.exe to PATH” ಆರಿಸಿ).
2. `START_HERE.bat` ಮೇಲೆ ಎರಡು ಬಾರಿ ಒತ್ತಿ. ಬ್ರೌಸರ್‌ನಲ್ಲಿ `http://127.0.0.1:8000/` ತೆರೆಯುತ್ತದೆ.
3. ಅಲ್ಲಿ ಮಾಡಿದ ಬದಲಾವಣೆಗಳು ನೇರವಾಗಿ `content/` ಕಡತಗಳಲ್ಲಿ ಉಳಿಯುತ್ತವೆ.
4. ನಂತರ `git add content`, `git commit`, `git push` ಮಾಡಿದರೆ ಲೈವ್ ತಾಣ ನವೀಕರಣಗೊಳ್ಳುತ್ತದೆ.

---

## In English

### How it works

- All text lives in JSON files under `content/`. There is no server or database.
- Every change on `main` makes GitHub Actions build the site and publish it on GitHub Pages.
- Readers sign in with their GitHub account and use the site's “Contribute” form. Their text arrives as a GitHub Issue.
- When you (the owner, or anyone with write access) add the label `approved` to that issue, the change is written into `content/`, committed and published automatically. To reject it, close the issue.

### How a text is divided

Every text is divided in its own way (only kārikās; adhyāya and sūtra; mūla and vyākhyā; …). Nothing in the site assumes one division.

- The **place** (`path`) says where a passage is, using the text's own levels. Any number of levels; one is enough.
- The **parts** (`sections`) are the pieces of one passage, such as root text and commentary. An undivided passage is one part without a name.
- A grantha may describe its own division with two optional lists, `levels` and `section_names`. The form shows these names as level labels and as buttons for adding parts, and fills a new passage with those parts. Contributors can set them in the form's “How this text is divided” box.
- **Joint commentary.** When one commentary explains two or more sūtras together, write it once, in the first passage, and list the other passages in that part's “Other passages this part also explains” box, one per line: a sibling by its name alone, anything else as a full place joined with “ › ”. The site shows the part under every passage it covers, with a note naming all of them, and adds any listed place that does not exist yet as an empty passage. In a GitHub issue, put lines such as `@ सूत्रम्–२४` right under the part's `##` heading.

### Going live from GitHub (once)

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Wait for “Deploy site” to finish on the **Actions** tab (or start it there with *Run workflow*).
4. The site is at `https://<your-username>.github.io/Tarkakosha/`.

### Editing on your own computer

1. Install [Python 3](https://www.python.org/downloads/). Nothing else is needed.
2. Run `START_HERE.bat` (Windows) or `python tools/serve.py`. It opens `http://127.0.0.1:8000/`.
3. The editor saves straight into `content/`. Commit and push to publish.

### Layout

| Path | What it holds |
| --- | --- |
| `content/categories.json` | The list of categories |
| `content/granthas/<category>/<id>.json` | One file per grantha: its name and its nodes (path + sections) |
| `site/` | The website: `index.html`, `assets/css`, `assets/js` (plain JavaScript modules, no build step) |
| `tools/build.py` | Checks `content/` and builds the site into `_site/` |
| `tools/serve.py` | Local editing server (listens only on 127.0.0.1) |
| `tools/issue_to_content.py` | Turns an approved contribution issue into a content change |
| `.github/workflows/` | `deploy.yml` (publish), `ci.yml` (checks on pull requests), `contribution.yml` (approved issues) |
| `tests/` | Python and Node tests |

### A grantha file

```json
{
  "id": "nyayasootrani",
  "name_sa": "न्यायसूत्राणि",
  "category_id": "pracheenagranthah",
  "description_sa": "",
  "levels": ["अध्यायः", "आह्निकम्", "सूत्रम्"],
  "section_names": ["सूत्रम्", "भाष्यम्"],
  "nodes": [
    {
      "path": ["प्रथमोऽध्यायः", "प्रथमाह्निकम्", "सूत्रम्–१"],
      "sections": [
        { "heading": "सूत्रम्", "text": "…" },
        { "heading": "भाष्यम्", "text": "…" }
      ]
    }
  ]
}
```

`path` is the place of the passage in the book, using the book's own levels. A blank line inside `text` starts a new paragraph. `description_sa`, `levels` and `section_names` are optional. A part may also carry `"also"`: a list of the full paths of the other passages it explains jointly, for example `"also": [["सप्तमोऽध्यायः", "द्वितीयाह्निकम्", "सूत्रम्–२४"]]`. Renaming or deleting a passage through the tools keeps these links right.

### Accessibility

- Works fully with the keyboard and with screen readers. Checked against WCAG rules with axe-core; still to be tried with NVDA and JAWS.
- Skip link, landmarks, one main heading per page; focus moves to the page heading after each navigation; results and errors are announced.
- No single-key shortcuts that clash with screen-reader keys.
- Text can be read in Devanagari, Kannada or IAST; the interface is in Sanskrit, Kannada or English.
- Search accepts Devanagari, Kannada or plain Roman letters (`nyaya`, `nyAya`, `nyāya`).
- Light, dark and high-contrast themes, and text size from 80% to 200%.

### Checks

```
python tools/build.py --check
python -m unittest discover -s tests
node --test tests/js/*.test.mjs
```

### License

GPL-3.0, see `LICENSE`. Texts taken from other sources keep their own licences, which each text's description states (for example, the Sarvalakshana from Sanskrit Wikisource and the Nyaya Bhashya from SARIT are CC BY-SA 3.0, and the Tarkasangraha with Nyayabodhini from Sanskrit Wikisource is CC BY-SA 4.0). Some texts were supplied as files by the project owner with no licence stated; their descriptions say where they came from.
