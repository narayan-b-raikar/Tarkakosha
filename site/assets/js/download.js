// Downloading a text with the commentaries the reader chooses, as EPUB, Word or
// PDF (only on the server version of the website, after signing in). The files
// are made here in the browser, in the script the reader has set.
import { h, announce } from './util.js';
import {
  t, tx, contentLang, href,
} from './ui.js';
import { findGranthaInfo, loadCatalog, loadGrantha, loadPart } from './data.js';
import { signInForm, whoAmI } from './account.js';
import { splitNoteMarks } from './notes.js';
import { zip } from './zip.js';

const DEVA = '०१२३४५६७८९';
const deva = (n) => String(n).replace(/[0-9]/g, (d) => DEVA[d]);

/** The text as one list of blocks, in the order of its passages:
 *  { kind: 'h', level, text } a place in the text or the name of a part
 *  { kind: 'p', lines: [[piece | { note }, ...], ...] }   a paragraph
 *  { kind: 'n', no, text }    a footnote
 *  parts: [{ heading, rows: [[place of the passage, text, notes?], ...] }] */
export function blocksOf(g, parts) {
  const by = new Map();
  parts.forEach((part, k) => {
    for (const [i, text, notes] of part.rows) {
      if (!by.has(i)) by.set(i, []);
      by.get(i).push({ k, heading: part.heading, text, notes: notes || [] });
    }
  });
  const out = [];
  let open = [];
  g.nodes.forEach((n, i) => {
    const mine = by.get(i);
    if (!mine) return;
    let same = 0;
    while (same < open.length && same < n.path.length && open[same] === n.path[same]) same += 1;
    n.path.slice(same).forEach((name, j) => out.push({ kind: 'h', level: same + j + 1, text: name }));
    open = n.path;
    for (const s of mine.sort((a, b) => a.k - b.k)) {
      // The name of a part is needed only where there is more than one.
      if (s.heading && parts.length > 1) out.push({ kind: 'h', level: n.path.length + 1, text: s.heading, part: true });
      for (const para of s.text.split(/\n\s*\n/)) {
        if (para.trim()) out.push({ kind: 'p', lines: para.split('\n').map((line) => splitNoteMarks(line)) });
      }
      s.notes.forEach((text, j) => out.push({ kind: 'n', no: j + 1, text }));
    }
  });
  return out;
}

// Characters that XML does not allow never reach a file.
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
  .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** What stands at the end of every file: where the text is from, and its licence. */
function colophon(g, show) {
  return [...String(g.source_sa || '').split('\n').filter((x) => x.trim()).map(show),
    `${show('तर्ककोषः')} · ${typeof location === 'undefined' ? '' : location.origin}`];
}

export async function makeEpub(g, blocks, { lang, show, sourceTitle }) {
  // One file for each of the first divisions, so that readers open it quickly.
  const chapters = [];
  for (const b of blocks) {
    if (!chapters.length || (b.kind === 'h' && b.level === 1)) chapters.push({ title: b.kind === 'h' ? b.text : g.name_sa, blocks: [] });
    chapters[chapters.length - 1].blocks.push(b);
  }
  const page = (title, body) => `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}" xml:lang="${lang}"><head><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>${body}</body></html>`;
  const html = (b) => {
    if (b.kind === 'h') { const l = Math.min(6, b.level); return `<h${l}${b.part ? ' class="part"' : ''}>${esc(show(b.text))}</h${l}>`; }
    if (b.kind === 'n') return `<p class="note">${show(deva(b.no))}. ${esc(show(b.text))}</p>`;
    return `<p>${b.lines.map((line) => line.map((x) => (typeof x === 'string' ? esc(show(x)) : `<sup>${show(deva(x.note))}</sup>`)).join('')).join('<br/>')}</p>`;
  };
  const files = chapters.map((c, i) => [`c${i + 1}.xhtml`, page(show(c.title), c.blocks.map(html).join('\n')), show(c.title)]);
  files.unshift(['title.xhtml', page(show(g.name_sa), `<h1 class="title">${esc(show(g.name_sa))}</h1>${g.description_sa ? `<p>${esc(show(g.description_sa))}</p>` : ''}`), show(g.name_sa)]);
  files.push(['source.xhtml', page(sourceTitle, `<h1>${esc(sourceTitle)}</h1>${colophon(g, show).map((x) => `<p>${esc(x)}</p>`).join('')}`), sourceTitle]);
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="${lang}"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">tarkakosha:${esc(g.id)}:${now}</dc:identifier><dc:title>${esc(show(g.name_sa))}</dc:title><dc:language>${lang}</dc:language><dc:publisher>${esc(show('तर्ककोषः'))}</dc:publisher><meta property="dcterms:modified">${now}</meta><meta property="schema:accessMode">textual</meta><meta property="schema:accessModeSufficient">textual</meta><meta property="schema:accessibilityFeature">structuralNavigation</meta><meta property="schema:accessibilityFeature">tableOfContents</meta><meta property="schema:accessibilityHazard">none</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/>${files.map(([f], i) => `<item id="f${i}" href="${f}" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${files.map((_, i) => `<itemref idref="f${i}"/>`).join('')}</spine></package>`;
  const nav = page(show(g.name_sa), `<nav epub:type="toc"><h1>${esc(show(g.name_sa))}</h1><ol>${files.map(([f, , title]) => `<li><a href="${f}">${esc(title)}</a></li>`).join('')}</ol></nav>`);
  return zip([
    ['mimetype', 'application/epub+zip', { store: true }],
    ['META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'],
    ['OEBPS/content.opf', opf],
    ['OEBPS/nav.xhtml', nav],
    ['OEBPS/style.css', 'body{line-height:1.7}h1,h2,h3,h4,h5,h6{line-height:1.3}.part{font-size:1.05em}.note{font-size:.9em;margin-left:1em}'],
    ...files.map(([f, text]) => [`OEBPS/${f}`, text]),
  ], 'application/epub+zip');
}

export async function makeDocx(g, blocks, { lang, show, sourceTitle }) {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const run = (s, extra = '') => `<w:r>${extra ? `<w:rPr>${extra}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(s)}</w:t></w:r>`;
  const para = (style, inside) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}${inside}</w:p>`;
  const body = blocks.map((b) => {
    // Word's title is the text's name, so the first division is "Heading 1".
    if (b.kind === 'h') return para(`Heading${Math.min(9, b.level)}`, run(show(b.text)));
    if (b.kind === 'n') return para('Note', run(`${show(deva(b.no))}. ${show(b.text)}`));
    return para('', b.lines.map((line, i) => (i ? '<w:r><w:br/></w:r>' : '')
      + line.map((x) => (typeof x === 'string' ? run(show(x)) : run(show(deva(x.note)), '<w:vertAlign w:val="superscript"/>'))).join('')).join(''));
  });
  const first = [para('Title', run(show(g.name_sa))), g.description_sa ? para('', run(show(g.description_sa))) : ''];
  const last = [para('Heading1', run(sourceTitle)), ...colophon(g, show).map((x) => para('', run(x)))];
  // Indic scripts take the font and size of "complex scripts" (cs, szCs).
  const font = '<w:rFonts w:ascii="Nirmala UI" w:hAnsi="Nirmala UI" w:cs="Nirmala UI" w:eastAsia="Nirmala UI"/>';
  const size = (n) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`;
  const heading = Array.from({ length: 9 }, (_, i) => `<w:style w:type="paragraph" w:styleId="Heading${i + 1}"><w:name w:val="heading ${i + 1}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${i}"/></w:pPr><w:rPr><w:b/><w:bCs/>${size(Math.max(24, 34 - i * 3))}</w:rPr></w:style>`).join('');
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${font}${size(24)}<w:lang w:val="${lang}" w:bidi="${lang}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="320" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:bCs/>${size(44)}</w:rPr></w:style><w:style w:type="paragraph" w:styleId="Note"><w:name w:val="Note"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360"/></w:pPr><w:rPr>${size(20)}</w:rPr></w:style>${heading}</w:styles>`;
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
    ['docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(show(g.name_sa))}</dc:title><dc:language>${lang}</dc:language></cp:coreProperties>`],
    ['word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['word/styles.xml', styles],
    ['word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${[...first, ...body, ...last].join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`],
  ], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/** The whole choice on a page of its own, laid out for printing. The browser's
 *  print window saves it as a PDF, with the script shaped as it should be. */
function printPage(g, blocks, { show, sourceTitle, lang }) {
  const level = (n) => `h${Math.min(6, n + 1)}`;
  const body = blocks.map((b) => {
    if (b.kind === 'h') return h(level(b.level), {}, show(b.text));
    if (b.kind === 'n') return h('p', { class: 'print-note' }, `${show(deva(b.no))}. ${show(b.text)}`);
    return h('p', {}, b.lines.map((line, i) => [i ? h('br') : null,
      line.map((x) => (typeof x === 'string' ? show(x) : h('sup', {}, show(deva(x.note)))))]));
  });
  return h('div', { class: 'print-page', lang },
    h('h1', { tabindex: '-1' }, show(g.name_sa)), g.description_sa ? h('p', {}, show(g.description_sa)) : null, body,
    h('h2', {}, sourceTitle), colophon(g, show).map((x) => h('p', {}, x)));
}

export async function viewDownload(route) {
  await loadCatalog();
  const info = findGranthaInfo(route.id);
  if (!info) return null;
  const g = await loadGrantha(route.id);
  const L = contentLang();
  const title = t('download');
  const names = g.parts || [];
  const boxes = names.map((name, i) => h('input', { type: 'checkbox', id: `dl-${i}`, checked: true }));
  const formats = ['epub', 'docx', 'pdf'].map((f, i) => h('input', { type: 'radio', name: 'dl-format', id: `dl-${f}`, value: f, checked: i === 0 }));
  const error = h('p', { class: 'field-error', role: 'alert' });
  const signIn = h('div', {});
  const make = h('button', { type: 'submit', class: 'btn btn-primary' }, t('download_make'));
  const form = h('form', { class: 'editor', novalidate: true },
    names.length > 1 ? h('fieldset', {}, h('legend', {}, t('download_parts')),
      names.map((name, i) => h('p', { class: 'check' }, boxes[i], ' ', h('label', { for: `dl-${i}`, lang: name ? L : null }, name ? tx(name) : t('this_part'))))) : null,
    h('fieldset', {}, h('legend', {}, t('download_format')),
      formats.map((f) => h('p', { class: 'check' }, f, ' ', h('label', { for: f.id }, t(`download_${f.value}`))))),
    error, h('div', { class: 'row-actions submit-row' }, make));
  const box = h('div', {}, form, signIn);

  async function run() {
    error.textContent = '';
    const chosen = names.map((heading, i) => ({ heading, i })).filter(({ i }) => names.length === 1 || boxes[i].checked);
    if (!chosen.length) { error.textContent = t('err_no_part'); boxes[0]?.focus(); return; }
    make.disabled = true;
    try {
      if (!await whoAmI()) { ask(); return; }
      announce(t('download_wait'));
      const parts = [];
      for (const { heading, i } of chosen) parts.push({ heading, rows: await loadPart(g.id, i) });
      const blocks = blocksOf(g, parts);
      const how = { lang: L, show: tx, sourceTitle: t('source_heading') };
      const format = formats.find((f) => f.checked).value;
      if (format === 'pdf') {
        const paper = printPage(g, blocks, how);
        const back = h('p', { class: 'no-print' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => window.print() }, t('download_print')), ' ',
          h('a', { href: href.grantha(g.id), class: 'btn btn-quiet' }, t('back_to_text')));
        document.getElementById('view').replaceChildren(back, paper);
        back.querySelector('button').focus();
        window.print();
        return;
      }
      const blob = await (format === 'epub' ? makeEpub : makeDocx)(g, blocks, how);
      const a = h('a', { href: URL.createObjectURL(blob), download: `${g.id}.${format}` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      announce(t('download_done'));
    } catch (err) {
      if (err.code === 'sign_in') ask(); else error.textContent = err.message;
    } finally { make.disabled = false; }
  }
  function ask() {
    signIn.replaceChildren(signInForm({ why: t('sign_in_to_download'), level: 2, done: () => { signIn.replaceChildren(); make.focus(); run(); } }));
    signIn.querySelector('h2').focus();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  return {
    title: `${title}: ${tx(g.name_sa)} – ${t('site_title')}`,
    body: [h('h1', { tabindex: '-1' }, title),
      h('p', { class: 'fix-place', lang: L }, h('a', { href: href.grantha(g.id) }, tx(g.name_sa))), box],
  };
}
