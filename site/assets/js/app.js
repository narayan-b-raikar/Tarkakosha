// Tarkakosha: pages, navigation and settings.
import { LANGS } from './i18n.js';
import { h, announce, samePath, startsWithPath } from './util.js';
import {
  settings, loadSettings, saveSettings, t, tx, contentLang, href, parseRoute,
} from './ui.js';
import {
  loadSite, loadCatalog, loadGrantha, loadPage, findGranthaInfo, searchPage, koshaPage, postChange, loadHistory,
  RESULTS_PER_PAGE,
} from './data.js';
import { kndaToDeva, hasKannada, hasDevanagari } from './translit.js';
import {
  renderEditor, editorIsDirty, buildTree, sectionsForNode, issueUrl, groupParts, partToggle,
} from './editor.js';
import { renderFix, passageToken, fixableParts } from './fix.js';
import { editHere } from './edit.js';
import { viewAccount, viewSignInLink } from './account.js';
import { viewDownload } from './download.js';
import { viewHelp } from './help.js';
import { homeBody, homeTitle, workList, editionsOf, KOSHA_CATEGORY } from './home.js';
import { splitNoteMarks } from './notes.js';

const view = () => document.getElementById('view');
let firstRender = true;
let site = { mode: 'static' };

function findTreeItem(tree, path) {
  let cur = tree;
  for (const name of path) {
    cur = cur.children.find((c) => c.name === name);
    if (!cur) return null;
  }
  return cur;
}

const pathLabel = (path) => (path.length ? path.map(tx).join(' › ') : t('root_part'));
const nodeTitle = (path) => (path.length ? tx(path[path.length - 1]) : t('root_part'));

/** A text read like a book (bare sūtras, kārikās) has pages at this level; the
 *  passages below it are shown one after another on that page. 0: every passage
 *  has its own page. */
const pageLevel = (g) => (Number.isInteger(g?.page_level) && g.page_level > 0 ? g.page_level : 0);

/** The paths of a book's pages, in the order of the text. */
function bookPages(g) {
  const pl = pageLevel(g);
  const out = [];
  const seen = new Set();
  for (const n of g.nodes) {
    if (n.path.length < pl) continue;
    const p = n.path.slice(0, pl);
    const k = JSON.stringify(p);
    if (!seen.has(k)) { seen.add(k); out.push(p); }
  }
  return out;
}

const DEVA_DIGITS = '०१२३४५६७८९';
const devaNum = (n) => String(n).replace(/[0-9]/g, (d) => DEVA_DIGITS[d]);

/** "१.२.५": the place of each level above the passage, then the passage's own
 *  number from its name ("सूत्रम्–५"). A level with only one part is left out.
 *  Null when the name has no number. */
const NUM_RE = /[–-]\s*([०-९0-9]+)\s*$/;

/** True when no two passages of the text share a number, so a passage's own
 *  number names it without the numbers of the parts above it. */
function numbersAreUnique(g) {
  if (g._uniqueNums === undefined) {
    const seen = new Set();
    g._uniqueNums = g.nodes.every((n) => {
      const m = NUM_RE.exec(n.path[n.path.length - 1] || '');
      if (!m) return true;
      if (seen.has(m[1])) return false;
      seen.add(m[1]);
      return true;
    });
  }
  return g._uniqueNums;
}

function passageNumber(tree, path, unique = false) {
  const m = NUM_RE.exec(path[path.length - 1] || '');
  if (!m) return null;
  if (unique) return devaNum(m[1]);
  const parts = [];
  let cur = tree;
  for (const name of path.slice(0, -1)) {
    const i = cur.children.findIndex((c) => c.name === name);
    if (i < 0) return null;
    if (cur.children.length > 1) parts.push(devaNum(i + 1));
    cur = cur.children[i];
  }
  parts.push(devaNum(m[1]));
  return parts.join('.');
}

// --------------------------------------------------------------------------
// Header, settings and sidebar
// --------------------------------------------------------------------------

function applyStaticText() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
    // The site's name and subtitle are Sanskrit in every interface language.
    if (['site_title', 'tagline'].includes(el.dataset.i18n)) el.lang = contentLang();
  });
  document.querySelectorAll('[data-i18n-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  });
  document.getElementById('site-title').lang = contentLang();
}

function fillSelect(select, options, value) {
  select.replaceChildren(...options.map(([v, label, lang]) => h('option', { value: v, lang }, label)));
  select.value = value;
}

function renderSettingsControls() {
  fillSelect(document.getElementById('set-lang'),
    Object.entries(LANGS).map(([k, v]) => [k, v, k]), settings.lang);
  fillSelect(document.getElementById('set-script'),
    [['deva', t('script_deva')], ['knda', t('script_knda')], ['iast', t('script_iast')]], settings.script);
  fillSelect(document.getElementById('set-theme'),
    [['auto', t('theme_auto')], ['light', t('theme_light')], ['dark', t('theme_dark')],
      ['contrast', t('theme_contrast')]], settings.theme);
}

function renderSearchScope(catalog) {
  const scope = document.getElementById('search-scope');
  const current = scope.value || 'all';
  scope.replaceChildren(
    h('option', { value: 'all' }, t('search_all')),
    ...catalog.categories.map((c) => h('option', { value: c.id, lang: contentLang() }, tx(c.name_sa))),
  );
  scope.value = [...scope.options].some((o) => o.value === current) ? current : 'all';
}

function wireHeader() {
  document.getElementById('skip-link').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('main').focus();
  });
  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('search-input').value;
    const c = document.getElementById('search-scope').value;
    location.hash = href.search(q, c);
  });
  const onSetting = (id, key) => document.getElementById(id).addEventListener('change', (e) => {
    saveSettings({ [key]: e.target.value });
    refreshAll(id);
  });
  onSetting('set-lang', 'lang');
  onSetting('set-script', 'script');
  onSetting('set-theme', 'theme');
  const font = (delta) => () => {
    const n = delta === 0 ? 100 : Math.min(200, Math.max(80, settings.fontScale + delta));
    saveSettings({ fontScale: n });
    announce(t('font_now', { n }));
  };
  document.getElementById('font-smaller').addEventListener('click', font(-10));
  document.getElementById('font-larger').addEventListener('click', font(10));
  document.getElementById('font-reset').addEventListener('click', font(0));
}

async function refreshAll(focusId) {
  applyStaticText();
  renderSettingsControls();
  renderSearchScope(await loadCatalog());
  await route({ keepFocus: true });
  // The select was rebuilt; keep the keyboard where the reader was.
  if (focusId) document.getElementById(focusId)?.focus();
}

function treeList(gid, item, current, depth = 0, limit = 0) {
  const ul = h('ul', { class: depth ? 'tree' : 'tree tree-root' });
  for (const child of item.children) {
    const isCurrent = samePath(child.path, limit ? current.slice(0, limit) : current);
    const open = child.children.length > 0 && startsWithPath(current, child.path);
    const link = h('a', {
      href: href.node(gid, child.path), lang: contentLang(),
      'aria-current': isCurrent ? 'page' : null,
    }, tx(child.name));
    const li = h('li');
    if (child.children.length && !(limit && depth + 1 >= limit)) {
      const sub = treeList(gid, child, current, depth + 1, limit);
      sub.hidden = !open;
      const btn = h('button', {
        type: 'button', class: 'tree-toggle', 'aria-expanded': open ? 'true' : 'false',
        'aria-label': t('expand', { name: tx(child.name) }),
      });
      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        sub.hidden = expanded;
      });
      li.append(h('div', { class: 'tree-row' }, btn, link), sub);
    } else {
      li.append(h('div', { class: 'tree-row tree-leaf' }, link));
    }
    ul.append(li);
  }
  return ul;
}

async function renderSidebar(currentGid = '', currentPath = []) {
  const catalog = await loadCatalog();
  const box = document.getElementById('toc-list');
  const currentCat = findGranthaInfo(currentGid)?.category.id;
  const grantha = currentGid ? await loadGrantha(currentGid).catch(() => null) : null;
  const list = h('ul', { class: 'toc-cats' });
  for (const cat of catalog.categories) {
    const items = h('ul', { class: 'toc-granthas' });
    for (const g of cat.granthas) {
      const isCur = g.id === currentGid;
      const li = h('li', {}, h('a', {
        href: href.grantha(g.id), lang: contentLang(),
        'aria-current': isCur && !currentPath.length ? 'page' : null,
      }, tx(g.name_sa)));
      if (isCur && grantha) li.append(treeList(g.id, buildTree(grantha.nodes), currentPath, 0, pageLevel(grantha)));
      items.append(li);
    }
    if (!cat.granthas.length) items.append(h('li', { class: 'muted' }, t('no_granthas')));
    const det = h('details', { open: cat.id === currentCat },
      h('summary', { lang: contentLang() }, tx(cat.name_sa)), items);
    list.append(h('li', {}, det));
  }
  box.replaceChildren(list);
}

// --------------------------------------------------------------------------
// Views. Each returns {title, body: [elements]}.
// --------------------------------------------------------------------------

function breadcrumb(items) {
  const ol = h('ol');
  items.forEach((it, i) => {
    const last = i === items.length - 1;
    ol.append(h('li', {}, last
      ? h('span', { 'aria-current': 'page', lang: it.lang }, it.label)
      : h('a', { href: it.href, lang: it.lang }, it.label)));
  });
  return h('nav', { class: 'breadcrumb', 'aria-label': t('breadcrumb') }, ol);
}

/** Move focus to an element on this page without changing the address,
 *  which holds the page's own route. */
function jumpTo(id) {
  return (e) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.focus();
    el.scrollIntoView?.({ block: 'center' });
  };
}

/** Blank lines separate paragraphs (P key in NVDA); single newlines stay as line breaks.
 *  With a note prefix, each [^N] becomes a link to note N below the part. */
function paragraphs(text, notePrefix = null) {
  const out = [];
  const seen = new Set();
  for (const para of String(text).split(/\n\s*\n/)) {
    if (!para.trim()) continue;
    const p = h('p', { lang: contentLang() });
    para.split('\n').forEach((line, i) => {
      if (i) p.append(h('br'));
      for (const piece of splitNoteMarks(line)) {
        if (typeof piece === 'string') { p.append(tx(piece)); continue; }
        if (!notePrefix) continue;
        const k = piece.note;
        // The first mark of a note is where its back link returns.
        const a = h('a', {
          href: `#${notePrefix}-n${k}`, class: 'note-ref', lang: document.documentElement.lang,
          'aria-label': t('note_ref', { n: k }), onclick: jumpTo(`${notePrefix}-n${k}`),
        }, tx(devaNum(k)));
        if (!seen.has(k)) { a.id = `${notePrefix}-r${k}`; seen.add(k); }
        p.append(h('sup', {}, a));
      }
    });
    out.push(p);
  }
  return out;
}

/** The footnotes of one part, each with a link back to its place in the text. */
function noteList(section, notePrefix, underHeading, level = 2) {
  if (!section.notes?.length) return null;
  const L = contentLang();
  return h('div', { class: 'notes' },
    h(underHeading ? `h${Math.min(6, level + 1)}` : 'h2', {}, t('notes_heading')),
    h('ol', {}, section.notes.map((note, i) => {
      const k = i + 1;
      return h('li', { id: `${notePrefix}-n${k}`, tabindex: '-1' },
        h('span', { class: 'note-no', lang: L }, tx(devaNum(k)), '. '),
        h('span', { lang: L }, tx(note)), ' ',
        h('a', {
          href: `#${notePrefix}-r${k}`, class: 'note-back',
          'aria-label': t('note_back', { n: k }), onclick: jumpTo(`${notePrefix}-r${k}`),
        }, '↑'));
    })));
}

function sourceLink(info) {
  if (site.mode !== 'static' || !site.repo || !info) return null;
  const url = `https://github.com/${site.repo}/blob/${site.branch || 'main'}/${info.file}`;
  return h('a', { href: url, class: 'btn btn-quiet', rel: 'noopener', target: '_blank' }, t('view_source'));
}

function copyLinkButton() {
  return h('button', {
    type: 'button', class: 'btn btn-quiet',
    onclick: async () => {
      try { await navigator.clipboard.writeText(location.href); announce(t('link_copied')); }
      catch { announce(location.href); }
    },
  }, t('copy_link'));
}

async function viewHome() {
  const catalog = await loadCatalog();
  return { title: homeTitle(), body: homeBody(catalog) };
}

async function viewCategory(route) {
  const catalog = await loadCatalog();
  const cat = catalog.categories.find((c) => c.id === route.id);
  if (!cat) return viewNotFound();
  return {
    title: `${tx(cat.name_sa)} – ${t('site_title')}`,
    body: [
      breadcrumb([{ href: href.home(), label: t('home') }, { label: tx(cat.name_sa), lang: contentLang() }]),
      h('h1', { tabindex: '-1', lang: contentLang() }, tx(cat.name_sa)),
      cat.id === KOSHA_CATEGORY ? h('p', {}, h('a', { href: href.kosha(), class: 'btn' }, t('kosha_search'))) : null,
      cat.granthas.length ? workList(cat.granthas, 'plain big-links') : h('p', {}, t('no_granthas')),
    ].filter(Boolean),
  };
}

/** One work with all its texts: the main text and its commentaries. */
async function viewWork(route) {
  const catalog = await loadCatalog();
  const items = editionsOf(catalog, route.id);
  if (!items.length) return viewNotFound();
  return {
    title: `${tx(route.id)} – ${t('site_title')}`,
    body: [
      breadcrumb([{ href: href.home(), label: t('home') }, { label: tx(route.id), lang: contentLang() }]),
      h('h1', { tabindex: '-1', lang: contentLang() }, tx(route.id)),
      h('ul', { class: 'plain big-links' }, items.map((g) => h('li', {},
        h('a', { href: href.grantha(g.id), lang: contentLang() }, tx(g.name_sa))))),
    ],
  };
}

const SHOWN_KEY = 'tarkakosha.shownParts';

/** Which commentaries the reader chose to show (true) or hide (false), per text. */
function loadShownParts(gid) {
  try { return JSON.parse(localStorage.getItem(SHOWN_KEY) || '{}')[gid] || {}; } catch { return {}; }
}

function saveShownParts(gid, patch) {
  try {
    const all = JSON.parse(localStorage.getItem(SHOWN_KEY) || '{}');
    all[gid] = { ...(all[gid] || {}), ...patch };
    localStorage.setItem(SHOWN_KEY, JSON.stringify(all));
  } catch { /* private mode: the choice lasts for this page only */ }
}

/** A book page: every passage under it, one after another, each with its
 *  number, without part headings. Parts named in hidden_sections are left out.
 *  In an extract each number leads to the passage in the full text. */
function bookPage(g, tree, pagePath) {
  const L = contentLang();
  const out = [];
  const corrections = [];
  const hidden = new Set(g.hidden_sections || []);
  let list = null;
  let first = true;
  g.nodes.forEach((n, i) => {
    if (!startsWithPath(n.path, pagePath)) return;
    const texts = n.sections.filter((s) => !hidden.has(s.heading) && String(s.text).trim());
    if (samePath(n.path, pagePath)) {
      texts.forEach((s, j) => out.push(...paragraphs(s.text, `p${i}s${j}`), ...[noteList(s, `p${i}s${j}`, false)].filter(Boolean)));
      return;
    }
    if (!list) { list = h('ul', { class: 'passage-list' }); out.push(list); }
    const num = passageNumber(tree, n.path, numbersAreUnique(g)) || tx(n.path[n.path.length - 1]);
    const label = g.view_of
      ? h('a', { href: href.node(g.view_of, n.path), class: 'passage-no', lang: L }, num)
      : h('span', { class: 'passage-no', lang: L }, num);
    list.append(h('li', { id: `p${i}`, tabindex: '-1' }, label,
      h('div', { class: 'passage-text' }, ...texts.flatMap((s, j) => [
        ...paragraphs(s.text, `p${i}s${j}`), noteList(s, `p${i}s${j}`, false)]).filter(Boolean))));
    if (!g.view_of) {
      corrections.push(h('li', {}, h('a', { href: href.fix({ g: g.id, p: JSON.stringify(n.path) }), lang: L },
        t('correct_this', { name: num }))));
    }
    first = false;
  });
  if (first && !out.length) out.push(h('p', { class: 'muted' }, t('empty_part')));
  return { out, corrections };
}

/** Buttons to the page before and after, in a book. */
function bookPager(g, path, label, where) {
  const pages = bookPages(g);
  const pl = pageLevel(g);
  const i = path.length >= pl
    ? pages.findIndex((p) => samePath(p, path.slice(0, pl)))
    : pages.findIndex((p) => startsWithPath(p, path));
  if (i < 0) return null;
  const prev = pages[i - 1];
  const next = path.length >= pl ? pages[i + 1] : pages[i];
  if (!prev && !next) return null;
  return h('nav', { class: `pager pager-${where}`, 'aria-label': label },
    pagerLink(g.id, prev && { path: prev }, 'prev', t('prev')),
    pagerLink(g.id, next && { path: next }, 'next', t('next')));
}

/** The editing and proofreading tools of a page, kept together in one menu so
 *  they do not come between the passages while one reads. Closed at first;
 *  Escape closes it and puts the focus back on its button. */
function toolsMenu(items) {
  const panel = h('div', { class: 'tools-panel' }, ...items.filter(Boolean));
  const menu = h('details', { class: 'tools-menu' },
    h('summary', { class: 'btn btn-quiet' }, t('tools_menu')), panel);
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
    e.stopPropagation();
  });
  return menu;
}

/** The links and buttons that change a part, for the editing menu. */
function editActions(gid, path, isNode, info) {
  const p = JSON.stringify(path);
  const list = h('ul', { class: 'tools-list' });
  const add = (el) => list.append(h('li', {}, el));
  if (isNode) add(h('a', { href: href.fix({ g: gid, p }) }, t(site.mode === 'server' ? 'edit_other' : 'edit_part')));
  add(h('a', { href: href.contribute({ g: gid, p, mode: 'child' }) }, t('add_inside')));
  const src = sourceLink(info);
  if (src) { src.className = ''; add(src); }
  if (site.mode === 'local' && isNode) {
    add(h('button', {
      type: 'button', class: 'btn btn-danger btn-small',
      onclick: async () => {
        if (!confirm(t('confirm_delete', { name: pathLabel(path) }))) return;
        try {
          await postChange({ action: 'delete_node', grantha_id: gid, path });
          announce(t('deleted'));
          location.hash = href.grantha(gid);
        } catch (err) { showError(err.message); }
      },
    }, t('delete_part')));
  }
  return list;
}

/** A joint commentary: say which passages it explains together, before its text,
 *  so a screen reader hears it right after the part's heading. */
function jointNote(gid, members, current) {
  const L = contentLang();
  const items = [];
  members.forEach((m, i) => {
    if (i) items.push(', ');
    const here = JSON.stringify(m) === JSON.stringify(current);
    items.push(here
      ? h('span', { lang: L, 'aria-current': 'page' }, pathLabel(m.slice(commonParent(members).length)))
      : h('a', { href: href.node(gid, m), lang: L }, pathLabel(m.slice(commonParent(members).length))));
  });
  return h('p', { class: 'joint-note' }, t('joint_note'), ' ', ...items);
}

/** The levels all the members share, so the note shows "सूत्रम्–२३, सूत्रम्–२४"
 *  and not the whole place each time. */
function commonParent(paths) {
  const first = paths[0] || [];
  let n = first.length - 1;
  for (const p of paths) {
    let i = 0;
    while (i < n && i < p.length - 1 && p[i] === first[i]) i += 1;
    n = i;
  }
  return first.slice(0, Math.max(n, 0));
}

/** A button (not a link, so a screen reader names it a button and finds it
 *  with the button key) that opens the part before or after. */
function pagerLink(gid, node, rel, label) {
  if (!node) return h('span');
  const arrow = h('span', { 'aria-hidden': 'true', class: 'pager-arrow' }, rel === 'prev' ? '← ' : ' →');
  const to = href.node(gid, node.path);
  return h('button', {
    type: 'button', class: `btn btn-quiet pager-${rel}`, 'data-href': to,
    onclick: () => { location.hash = to; },
  },
    rel === 'prev' ? arrow : null,
    h('span', { class: 'pager-dir' }, label),
    rel === 'next' ? arrow : null);
}

/** Buttons to the passage before and after this page. On a page that is not a
 *  passage itself (the text's first page, or a heading over passages), "next"
 *  is its first passage. */
function pager(g, path, node, label, where) {
  const i = node ? g.nodes.indexOf(node) : g.nodes.findIndex((x) => startsWithPath(x.path, path));
  if (i < 0) return null;
  const prev = g.nodes[i - 1];
  const next = node ? g.nodes[i + 1] : g.nodes[i];
  if (!prev && !next) return null;
  return h('nav', { class: `pager pager-${where}`, 'aria-label': label },
    pagerLink(g.id, prev, 'prev', t('prev')),
    pagerLink(g.id, next, 'next', t('next')));
}

const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const githubUser = (login) => (LOGIN.test(login || '')
  ? h('a', { href: `https://github.com/${login}` }, login) : null);

/** The proofreading status of a passage and the people who corrected it. */
function passageInfo(node) {
  const box = h('div', { class: 'passage-info' },
    h('p', { class: 'status-line' }, t('status_label', { status: t(`st_${node.status || 'none'}`) })));
  const eds = [...(node.editors || []).map(githubUser).filter(Boolean), ...(node.contributors || [])];
  if (eds.length) {
    const items = [];
    eds.forEach((a, i) => { if (i) items.push(', '); items.push(a); });
    box.append(h('p', { class: 'editors-line' }, t('editors_label'), ' ', ...items));
  }
  return box;
}

/** Other readings of words in one part, each with its source. */
function variantList(section, underHeading, level = 2) {
  if (!section.variants?.length) return null;
  const L = contentLang();
  return h('div', { class: 'variants' },
    h(underHeading ? `h${Math.min(6, level + 1)}` : 'h2', {}, t('variants_heading')),
    h('ul', {}, section.variants.map((v) => h('li', {},
      h('span', { lang: L }, tx(v.anchor)), ' ] ', h('span', { lang: L }, tx(v.reading)),
      ' (', t('fx_variant_src', { source: v.source }), ')'))));
}

/** "Correct this part": opens the correction form; words selected in the
 *  part first are filled in as the words to correct. */
function correctLink(gid, path, n, heading, sectionEl) {
  const params = { g: gid, p: JSON.stringify(path), s: String(n) };
  const name = heading ? tx(heading) : t('this_part');
  const a = h('a', { href: href.fix(params) }, t('correct_this', { name }));
  if (heading) a.lang = contentLang();
  const take = () => {
    const sel = window.getSelection?.();
    const text = sel ? sel.toString().trim() : '';
    const inside = text && sel.anchorNode && sectionEl.contains(sel.anchorNode);
    a.href = inside && (hasDevanagari(text) || hasKannada(text))
      ? href.fix({ ...params, f: text.slice(0, 300) }) : href.fix(params);
  };
  // Read the selection before following the link.
  a.addEventListener('pointerdown', take);
  a.addEventListener('keydown', (e) => { if (e.key === 'Enter') take(); });
  return a;
}

function discussionLinks(g, path) {
  if (!site.repo) return null;
  const token = passageToken(g.id, path);
  const place = `${g.name_sa}${path.length ? ` › ${path.join(' › ')}` : ''}`;
  const q = `is:issue label:discussion in:title ${token}`;
  const pageUrl = `${location.origin}${location.pathname}${href.node(g.id, path)}`;
  return h('p', { class: 'discussion-links' },
    h('a', { href: `https://github.com/${site.repo}/issues?q=${encodeURIComponent(q)}`, target: '_blank', rel: 'noopener' }, t('discussion')),
    ' · ',
    h('a', {
      href: issueUrl({ ...site, issue_template: 'discussion.yml' }, { title: `चर्चा: ${place} [${token}]`, place: `${place}\n${pageUrl}` }),
      target: '_blank', rel: 'noopener',
    }, t('discussion_new')));
}

/** The corrections made to this passage through the site, newest first,
 *  loaded when the reader opens the box. */
function historyBox(g, node) {
  const L = contentLang();
  const list = h('div', { class: 'history-list', 'aria-live': 'polite' });
  const box = h('details', { class: 'history' }, h('summary', {}, t('history_show')), list);
  const parts = fixableParts(g, node);
  const mine = (e) => parts.some((p) => JSON.stringify(p.path) === JSON.stringify(e.path))
    || JSON.stringify(e.path) === JSON.stringify(node.path);
  let loaded = false;
  box.addEventListener('toggle', async () => {
    if (!box.open || loaded) return;
    loaded = true;
    const rows = (await loadHistory(g.id)).filter(mine).reverse();
    if (!rows.length) { list.replaceChildren(h('p', {}, t('history_none'))); return; }
    list.replaceChildren(h('h2', {}, t('history')), h('ol', { class: 'history-entries' }, rows.map((e) => {
      const who = githubUser(e.login) || e.name || '–';
      const li = h('li', {},
        h('p', {}, h('strong', {}, t(`h_${e.kind}`)),
          e.heading ? [' (', h('span', { lang: L }, tx(e.heading)), ')'] : null,
          ': ', who, e.date ? `, ${e.date}` : ''));
      if (e.kind === 'correction') {
        li.append(h('p', {}, t('h_before'), ' ', h('span', { lang: L }, tx(e.before || ''))),
          h('p', {}, t('h_after'), ' ', h('span', { lang: L }, tx(e.after || ''))));
        const n = parts.findIndex((p) => JSON.stringify(p.path) === JSON.stringify(e.path) && p.heading === e.heading);
        if (e.after && n >= 0 && (site.repo || site.mode !== 'static')) {
          li.append(h('p', {}, h('a', {
            href: href.fix({ g: g.id, p: JSON.stringify(node.path), s: String(n + 1), k: 'correction', f: e.after, r: e.before || '' }),
          }, t('undo'))));
        }
      } else if (e.kind === 'variant') {
        li.append(h('p', {}, h('span', { lang: L }, tx(e.anchor || '')), ' ] ', h('span', { lang: L }, tx(e.reading || '')),
          ' (', t('fx_variant_src', { source: e.source || '' }), ')'));
      } else if (e.kind === 'status') {
        li.append(h('p', {}, t('h_before'), ' ', t(`st_${e.before || 'none'}`), '. ', t('h_after'), ' ', t(`st_${e.after || 'none'}`), '.'));
      }
      return li;
    })));
  });
  return box;
}

/** On a text's first page: how much is proofread, and the passages of one status. */
function statusFilter(g) {
  const select = h('select', { id: 'status-filter' },
    h('option', { value: 'all' }, t('filter_all')),
    ['none', 'proofread', 'verified'].map((st) => h('option', { value: st }, t(`status_filter_${st}`))));
  const count = h('p', { role: 'status', class: 'muted' });
  const list = h('ul', { class: 'contents-list', hidden: true });
  select.addEventListener('change', () => {
    const want = select.value;
    if (want === 'all') { list.hidden = true; list.replaceChildren(); count.textContent = ''; return; }
    const rows = g.nodes.filter((x) => (x.status || 'none') === want);
    list.replaceChildren(...rows.map((x) => h('li', {},
      h('a', { href: href.node(g.id, x.path), lang: contentLang() }, pathLabel(x.path)))));
    list.hidden = !rows.length;
    count.textContent = t('filter_count', { n: rows.length });
  });
  return h('section', { class: 'status-filter', 'aria-labelledby': 'status-filter-h' },
    h('h2', { id: 'status-filter-h' }, t('filter_heading')),
    h('label', { for: 'status-filter' }, t('filter_label')), ' ', select, count, list);
}

function sourceNote(g) {
  return h('section', { class: 'source-note', 'aria-labelledby': 'source-note-h' },
    h('h2', { id: 'source-note-h' }, t('source_heading')),
    ...paragraphs(g.source_sa));
}

async function viewNode(route) {
  await loadCatalog();
  const info = findGranthaInfo(route.id);
  if (!info) return viewNotFound();
  const g = await loadGrantha(route.id);
  const tree = buildTree(g.nodes);
  const pl = pageLevel(g);
  let path = route.path;
  // In a book an address of one passage opens its page, at that passage.
  let target = null;
  if (pl && path.length > pl) { target = path; path = path.slice(0, pl); }
  let item = path.length ? findTreeItem(tree, path) : tree;
  if (!item && route.moved) {
    // An old address whose part has another name here opens the text's first page.
    path = [];
    target = null;
    item = tree;
    history.replaceState(null, '', href.grantha(g.id));
  }
  if (!item) return viewNotFound();
  const book = pl > 0 && path.length === pl;
  const node = item.index >= 0 ? g.nodes[item.index] : null;
  if (book || node) await loadPage(g, path);

  const L = contentLang();
  const crumbs = [
    { href: href.home(), label: t('home') },
    { href: href.category(info.category.id), label: tx(info.category.name_sa), lang: L },
  ];
  if (path.length) {
    crumbs.push({ href: href.grantha(g.id), label: tx(g.name_sa), lang: L });
    path.forEach((name, i) => crumbs.push({ href: href.node(g.id, path.slice(0, i + 1)), label: tx(name), lang: L }));
  } else crumbs.push({ label: tx(g.name_sa), lang: L });

  const heading = path.length ? nodeTitle(path) : tx(g.name_sa);
  const body = [breadcrumb(crumbs), h('h1', { tabindex: '-1', lang: L }, heading)];

  // Only the heading comes before the text. Moving between passages, the link,
  // the buttons that show or hide every commentary, and the one menu that holds
  // every editing and proofreading tool all come after the text (see below).
  const corrections = [];
  const tools = h('div', { class: 'page-tools' }, copyLinkButton());
  let partControls = null;
  if (!path.length && g.description_sa) body.push(...paragraphs(g.description_sa));

  let focus = null;
  if (book) {
    const page = bookPage(g, tree, path);
    body.push(h('div', { class: 'sections book' }, ...page.out));
    corrections.push(...page.corrections);
    if (target) {
      const ti = g.nodes.findIndex((x) => samePath(x.path, target));
      if (ti >= 0) focus = `#p${ti}`;
    }
  } else if (node) {
    const art = h('div', { class: 'sections' });
    const parts = sectionsForNode(g, node);
    if (!parts.length) art.append(h('p', { class: 'muted' }, t('empty_part')));
    const shown = loadShownParts(g.id);
    const toggles = [];
    // On the server version a part is corrected where it stands.
    const fixable = site.mode === 'server' && !g.view_of ? fixableParts(g, node) : [];
    // One part of the passage.  A commentary the reader may show or hide has a
    // button for a heading (aria-expanded tells its state), and the reader's
    // choice is kept for the whole text.
    const partSection = (s, i, level) => {
      const toggle = partToggle(g, s.heading);
      const cls = s.members.length ? 'text-section joint' : 'text-section';
      let words = paragraphs(s.text, `s${i + 1}`);
      const owner = fixable.find((p) => p.heading === (s.heading || '') && p.text === s.text);
      if (owner && s.text.trim()) {
        const wordsEl = h('div', {}, ...words);
        words = [wordsEl, editHere({ ...owner, grantha_id: g.id, title: g.name_sa }, wordsEl)];
      }
      const content = [
        s.members.length ? jointNote(g.id, s.members, path) : null,
        ...words,
        noteList(s, `s${i + 1}`, !!s.heading, level),
        variantList(s, !!s.heading, level)];
      let sec;
      if (toggle) {
        const bodyEl = h('div', { class: 'part-body', id: `s${i + 1}-body` }, ...content);
        const btn = h('button', {
          type: 'button', class: 'part-toggle', lang: L, 'aria-controls': `s${i + 1}-body`,
        }, tx(s.heading));
        const set = (open) => {
          btn.setAttribute('aria-expanded', String(open));
          bodyEl.hidden = !open;
        };
        set(shown[s.heading] ?? toggle.open);
        btn.addEventListener('click', () => {
          const open = btn.getAttribute('aria-expanded') !== 'true';
          set(open);
          saveShownParts(g.id, { [s.heading]: open });
        });
        toggles.push({ heading: s.heading, set });
        sec = h('section', { class: `${cls} has-toggle` }, h(`h${level}`, {}, btn), bodyEl);
      } else {
        sec = h('section', { class: cls }, s.heading ? h(`h${level}`, { lang: L }, tx(s.heading)) : null, ...content);
      }
      if (site.mode !== 'server') corrections.push(h('li', {}, correctLink(g.id, path, i + 1, s.heading, sec)));
      return sec;
    };
    for (const item of groupParts(g, parts)) {
      if (item.group) {
        art.append(h('section', { class: 'part-group' },
          h('h2', { lang: L }, tx(item.group.name_sa)),
          ...item.parts.map(({ part, index }) => partSection(part, index, 3))));
      } else art.append(partSection(item.part, item.index, 2));
    }
    if (toggles.length > 1) {
      const all = (open) => () => {
        toggles.forEach((x) => x.set(open));
        saveShownParts(g.id, Object.fromEntries(toggles.map((x) => [x.heading, open])));
        announce(t(open ? 'parts_all_shown' : 'parts_all_hidden'));
      };
      partControls = h('div', { class: 'part-controls' },
        h('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: all(true) }, t('show_all_parts')),
        h('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: all(false) }, t('hide_all_parts')));
    }
    body.push(art);
  }
  const full = g.view_of ? findGranthaInfo(g.view_of) : null;
  tools.append(toolsMenu(g.view_of ? [
    full ? h('ul', { class: 'tools-list' }, h('li', {}, t('view_full_text'), ' ',
      h('a', { href: href.node(g.view_of, path), lang: L }, tx(full.name_sa)))) : null,
  ] : [
    node && !book ? passageInfo(node) : null,
    corrections.length ? h('ul', { class: 'tools-list' }, corrections) : null,
    editActions(g.id, path, !!node, info),
    node && !book ? discussionLinks(g, path) : null,
    node && !book ? historyBox(g, node) : null,
    !path.length && g.nodes.length ? statusFilter(g) : null,
  ]));

  // The parts directly under this page, one level at a time: a text's first
  // page lists its first divisions only (adhyāyas), each of those its own.
  if (item.children.length && !book) {
    body.push(h('h2', {}, path.length ? t('children') : t('contents')));
    body.push(h('ul', { class: 'contents-list' }, item.children.map((c) => h('li', {},
      h('a', { href: href.node(g.id, c.path), lang: L }, tx(c.name))))));
  }

  // Source and licence come at the end of the text: on its first page below the
  // contents, and on its last passage below the reading.
  const isLast = book
    ? samePath(bookPages(g).slice(-1)[0] || [], path)
    : node && g.nodes.indexOf(node) === g.nodes.length - 1;
  if (g.source_sa && (!path.length || isLast)) body.push(sourceNote(g));

  // After the text: the page's tools, then moving to the part before or after.
  if (partControls) body.push(partControls);
  if (!path.length && site.mode === 'server') body.push(h('p', {}, h('a', { href: href.download(g.id), class: 'btn btn-quiet' }, t('download_text'))));
  body.push(tools);
  const end = pl ? bookPager(g, path, t('pager'), 'end') : pager(g, path, node, t('pager'), 'end');
  if (end) body.push(end);
  await renderSidebar(g.id, path);
  const gname = tx(g.name_sa);
  const title = path.length ? `${heading} – ${gname} – ${t('site_title')}` : `${gname} – ${t('site_title')}`;
  return { title, body, sidebarDone: true, focus };
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/** A short piece of the text around the first found word, or its beginning. */
function snippet(text, words, fromStart = false, cut = false) {
  const raw = String(text).replace(/\s+/g, ' ').trim();
  if (!words.length) return [tx(raw.slice(0, 180)) + (raw.length > 180 ? '…' : '')];
  let at = -1;
  if (!fromStart) for (const w of words) { at = raw.indexOf(w); if (at >= 0) break; }
  // Begin at a whole word, not inside a syllable.
  const start = at > 60 ? Math.min(at, raw.indexOf(' ', at - 60) + 1) : 0;
  const piece = (start > 0 || cut ? '…' : '') + raw.slice(start, start + 180) + (raw.length > start + 180 ? '…' : '');
  const pattern = new RegExp(`(${words.map(escapeRe).join('|')})`, 'g');
  return piece.split(pattern).map((part, i) => (i % 2 ? h('mark', {}, tx(part)) : tx(part)));
}

/** One page of a numbered list of results. The results of one text stand under
 *  its name; the numbers run on through all pages. */
function resultPages(found, count, pageHref) {
  if (!found.total) return [h('p', { id: 'results-status', tabindex: '-1' }, t('search_none'))];
  const L = contentLang();
  const pages = Math.ceil(found.total / RESULTS_PER_PAGE);
  const { page, rows: shown } = found;
  const start = (page - 1) * RESULTS_PER_PAGE;
  const where = t('results_page', { p: page, of: pages, a: start + 1, b: start + shown.length });
  const out = [h('p', { id: 'results-status', tabindex: '-1' }, count, pages > 1 ? `. ${where}` : '')];
  let list = null;
  let gid = null;
  let tier = null;
  // Kosha results come in tiers (headings, then the body of the texts): each
  // tier has its own heading, and the texts stand under it one level lower.
  const tiered = shown.some((x) => x.group !== undefined);
  shown.forEach(({ row, words, rank, group }, i) => {
    if (tiered && group !== tier) {
      tier = group;
      gid = null;
      out.push(h('h2', { class: 'result-tier' }, t(tier === 0 ? 'kosha_tier_heading' : 'kosha_tier_body')));
    }
    if (row.g !== gid) {
      gid = row.g;
      const id = `res-${i}`;
      list = h('ol', { class: 'results', start: start + i + 1 });
      out.push(h('section', { class: 'result-group', 'aria-labelledby': id },
        h(tiered ? 'h3' : 'h2', { id, lang: L }, tx(findGranthaInfo(gid)?.name_sa || gid)), list));
    }
    list.append(h('li', {},
      h('a', { href: href.node(row.g, row.p), lang: L }, pathLabel(row.p)),
      h('p', { lang: L, class: 'snippet' }, snippet(row.t, words, rank < 2, row.cut))));
  });
  if (pages > 1) {
    const link = (n, rel) => h('a', { href: pageHref(n), rel, class: `btn btn-quiet pager-${rel}` },
      rel === 'prev' ? h('span', { 'aria-hidden': 'true' }, '← ') : null,
      h('span', { class: 'pager-dir' }, t(`results_${rel}`)),
      rel === 'next' ? h('span', { 'aria-hidden': 'true' }, ' →') : null);
    out.push(h('nav', { class: 'pager pager-end', 'aria-label': t('results_nav') },
      page > 1 ? link(page - 1, 'prev') : h('span'),
      h('span', { class: 'pager-place' }, `${page}/${pages}`),
      page < pages ? link(page + 1, 'next') : h('span')));
  }
  return out;
}

async function viewSearch(route) {
  await loadCatalog();
  document.getElementById('search-input').value = route.q;
  const scope = document.getElementById('search-scope');
  if ([...scope.options].some((o) => o.value === route.c)) scope.value = route.c;
  const form = h('form', { class: 'inline-search', role: 'search', 'aria-label': t('search_refine') },
    h('label', { for: 'search-page-input' }, t('search_placeholder')),
    h('input', { id: 'search-page-input', type: 'search', value: route.q, autocomplete: 'off', 'aria-describedby': 'search-hint' }),
    h('button', { class: 'btn', type: 'submit' }, t('search_button')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    location.hash = href.search(form.querySelector('input').value, route.c);
  });
  const body = [h('h1', { tabindex: '-1' }, t('search_results')), form,
    h('p', { class: 'muted', id: 'search-hint' }, t('search_hint'))];

  if (route.q.trim()) {
    const found = await searchPage(kndaToDeva(route.q), route.c, route.n);
    body.push(...resultPages(found, t('search_count', { n: found.total }),
      (n) => href.search(route.q, route.c, n)));
  }
  return { title: `${t('search_results')}${route.q ? `: ${route.q}` : ''} – ${t('site_title')}`, body, focus: route.q.trim() ? '#results-status' : null };
}

/** कोषान्वेषणम्: one search, first in the glossaries and then in every text. */
async function viewKosha(route) {
  const catalog = await loadCatalog();
  const cat = catalog.categories.find((c) => c.id === KOSHA_CATEGORY);
  const L = contentLang();
  const input = h('input', { id: 'kosha-input', type: 'search', value: route.q, autocomplete: 'off', 'aria-describedby': 'kosha-hint' });
  const form = h('form', { class: 'inline-search', role: 'search', 'aria-label': t('kosha_search') },
    h('label', { for: 'kosha-input' }, t('search_placeholder')),
    input,
    h('button', { class: 'btn', type: 'submit' }, t('search_button')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    location.hash = href.kosha(input.value.trim());
  });
  const body = [
    breadcrumb([{ href: href.home(), label: t('home') }, { label: t('kosha_search') }]),
    h('h1', { tabindex: '-1' }, t('kosha_search')),
    h('p', {}, t('kosha_intro')),
    form,
    h('p', { class: 'muted', id: 'kosha-hint' }, t('search_hint')),
    cat ? h('details', { class: 'kosha-list', open: !route.q.trim() }, h('summary', {}, t('kosha_open')),
      h('ul', { class: 'plain' }, cat.granthas.map((g) => h('li', {},
        h('a', { href: href.grantha(g.id), lang: L }, tx(g.name_sa)))))) : null,
  ].filter(Boolean);

  if (route.q.trim()) {
    const found = await koshaPage(kndaToDeva(route.q), KOSHA_CATEGORY, route.n);
    const k = found.first;
    body.push(...resultPages(found,
      t('kosha_count', { n: found.total, k, m: found.total - k }), (n) => href.kosha(route.q, n)));
  }
  return { title: `${t('kosha_search')}${route.q ? `: ${route.q}` : ''} – ${t('site_title')}`, body, focus: route.q.trim() ? '#results-status' : null };
}

function viewAbout() {
  const body = [
    h('h1', { tabindex: '-1' }, t('about')),
    h('p', {}, t(site.mode === 'server' ? 'about_text_server' : 'about_text')),
    h('p', {}, t('about_access')),
    h('p', {}, t('license')),
  ];
  if (site.repo) body.push(h('p', {}, h('a', { href: `https://github.com/${site.repo}` }, `GitHub: ${site.repo}`)));
  return { title: `${t('about')} – ${t('site_title')}`, body };
}

function viewNotFound() {
  return {
    title: `${t('not_found')} – ${t('site_title')}`,
    body: [
      h('h1', { tabindex: '-1' }, t('not_found')),
      h('p', {}, t('not_found_text')),
      h('p', {}, h('a', { href: href.home() }, t('home'))),
    ],
  };
}

function showError(message) {
  const box = document.getElementById('page-error');
  box.textContent = message;
  box.hidden = !message;
}

// --------------------------------------------------------------------------
// Router
// --------------------------------------------------------------------------

// Texts that were joined into another keep working at their old addresses.
const MOVED = {
  tarkasangrahadipika: 'tarkasangrahah',
  tarkasangrahanyayabodhini: 'tarkasangrahah',
  tarkasangrahaprakashika: 'tarkasangrahah',
};

async function route({ keepFocus = false } = {}) {
  const r = parseRoute();
  if (r.name === 'node' && MOVED[r.id]) {
    r.id = MOVED[r.id];
    r.moved = true;
    history.replaceState(null, '', href.node(r.id, r.path));
  }
  showError('');
  const container = view();
  container.setAttribute('aria-busy', 'true');
  let result;
  try {
    switch (r.name) {
      case 'home': result = await viewHome(); break;
      case 'category': result = await viewCategory(r); break;
      case 'work': result = await viewWork(r); break;
      case 'node': result = await viewNode(r); break;
      case 'search': result = await viewSearch(r); break;
      case 'kosha': result = await viewKosha(r); break;
      case 'contribute': result = await renderEditor(r, site); break;
      case 'fix': result = await renderFix(r, site); break;
      case 'download': result = (site.mode === 'server' && await viewDownload(r)) || viewNotFound(); break;
      case 'account': result = site.mode === 'server' ? await viewAccount() : viewNotFound(); break;
      case 'signin': result = site.mode === 'server' ? viewSignInLink(r) : viewNotFound(); break;
      case 'help': result = viewHelp(site); break;
      case 'about': result = viewAbout(); break;
      default: result = viewNotFound();
    }
  } catch (err) {
    console.error(err);
    result = {
      title: t('load_error'),
      body: [h('h1', { tabindex: '-1' }, t('load_error')), h('p', {}, String(err.message || err))],
    };
  }
  document.body.classList.toggle('home', r.name === 'home');
  // The home page has its own search box; the one in the header is hidden there.
  const headerSearch = document.getElementById('search-form');
  if (headerSearch) headerSearch.hidden = r.name === 'home';
  container.replaceChildren(...result.body);
  container.removeAttribute('aria-busy');
  document.title = result.title;
  if (!result.sidebarDone) renderSidebar().catch(() => {});
  document.querySelectorAll('.site-nav a').forEach((a) => {
    if (a.getAttribute('href') === `#/${r.name}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  // Move focus to the new heading so screen readers start reading the new
  // page, except on the very first load, when the reader starts at the top.
  const target = result.focus ? container.querySelector(result.focus) : null;
  if (target) {
    // An address of one passage in a book: go to that passage on its page.
    target.focus();
    target.scrollIntoView?.({ block: 'start' });
  } else if (!firstRender && !keepFocus) {
    container.querySelector('h1')?.focus();
    window.scrollTo(0, 0);
  }
  firstRender = false;
}

window.addEventListener('hashchange', (e) => {
  if (location.hash && !location.hash.startsWith('#/')) return;
  if (editorIsDirty() && !confirm(t('dirty'))) {
    history.replaceState(null, '', new URL(e.oldURL).hash || '#/');
    return;
  }
  route();
});

window.addEventListener('beforeunload', (e) => {
  if (editorIsDirty()) { e.preventDefault(); e.returnValue = ''; }
});

async function init() {
  loadSettings();
  applyStaticText();
  renderSettingsControls();
  wireHeader();
  try { site = await loadSite(); } catch { site = { mode: 'static' }; }
  if (site.mode === 'local') document.getElementById('local-badge').hidden = false;
  if (site.mode === 'server') document.getElementById('nav-account').hidden = false;
  try {
    renderSearchScope(await loadCatalog());
  } catch (err) {
    showError(`${t('load_error')} ${err.message}`);
  }
  await route();
}

init();
