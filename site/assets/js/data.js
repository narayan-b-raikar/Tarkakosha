// Loads the JSON files made by tools/build.py (or served by tools/serve.py).
import { foldIndic, foldRoman } from './translit.js';

let site = null;
let catalog = null;
let searchRows = null;
const granthas = new Map();

async function getJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

export async function loadSite() {
  if (!site) site = await getJson('data/site.json');
  return site;
}

export async function loadCatalog() {
  if (!catalog) catalog = await getJson('data/catalog.json');
  return catalog;
}

export function findGranthaInfo(id) {
  for (const cat of catalog?.categories || []) {
    const g = cat.granthas.find((x) => x.id === id);
    if (g) return { ...g, category: cat };
  }
  return null;
}

/** Where the passage of an old address stands now. A text whose divisions were
 *  changed lists them in "moved": [{ from: path, to: path }]. */
export function movedPath(grantha, path) {
  const same = (a) => JSON.stringify(a) === JSON.stringify(path);
  return (grantha?.moved || []).find((m) => same(m.from))?.to || null;
}

export async function loadGrantha(id) {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(id)) throw new Error('bad id');
  if (!granthas.has(id)) granthas.set(id, await getJson(`data/granthas/${id}.json`));
  return granthas.get(id);
}

/** Forget cached data (after a local save) so the next view shows the change. */
export function invalidate() {
  catalog = null;
  searchRows = null;
  granthas.clear();
  histories.clear();
}

export async function loadSearch() {
  if (!searchRows) {
    const rows = await getJson('data/search.json');
    searchRows = rows.map((r) => {
      const all = [r.p.join(' '), r.t].join('\n');
      return { ...r, deva: foldIndic(all), roman: null, all };
    });
  }
  return searchRows;
}

/** Return matching rows. Every word of the query must be present. */
export async function search(query, categoryId = 'all') {
  const rows = await loadSearch();
  const q = query.trim();
  if (!q) return [];
  const latin = !/[ऀ-ॿಀ-೿]/.test(q);
  const words = (latin ? foldRoman(q) : foldIndic(q)).split(' ').filter(Boolean);
  if (!words.length) return [];
  const allowed = categoryId === 'all' ? null
    : new Set((catalog?.categories.find((c) => c.id === categoryId)?.granthas || []).map((g) => g.id));
  const out = [];
  for (const row of rows) {
    if (allowed && !allowed.has(row.g)) continue;
    let hay;
    if (latin) {
      if (row.roman === null) row.roman = foldRoman(row.all);
      hay = row.roman;
    } else hay = row.deva;
    if (words.every((w) => hay.includes(w))) out.push({ row, words: latin ? [] : words });
  }
  return out;
}

/**
 * Kosha search: only headings, never the body of a text.
 *   group 0: the glossaries of the category, in their order: a term whose
 *            headword holds every word;
 *   group 1: every other text: a part whose heading (title, sub-heading or any
 *            deeper heading) holds every word. When the word is in a heading
 *            above the passage, that heading's part is given once, not every
 *            passage under it.
 * The headings are read from the texts as they are, so new or renamed
 * sections are searched as soon as the site is built again.
 * In a glossary the word itself comes first, then terms that start with it,
 * then terms that hold it. The parts of a text keep the text's own order.
 * Returns one list [{ row, words, kosha, rank, group }].
 */
export function orderKosha(found, ids, query) {
  const q = query.trim();
  const fold = /[ऀ-ॿಀ-೿]/.test(q) ? foldIndic : foldRoman;
  const words = fold(q).split(' ').filter(Boolean);
  const holds = (s) => words.length > 0 && words.every((w) => s.includes(w));
  // A headword that differs from the query only by its ending (व्याप्ति,
  // व्याप्तिः) is the word itself.
  const stem = (x) => x.replace(/(ः|ं|म्)$/, '');
  const rankOf = (name) => {
    if (stem(name) === stem(words.join(' '))) return 0;
    return name.startsWith(words[0]) ? 1 : 2;
  };
  const source = (g) => { const i = ids.indexOf(g); return i < 0 ? ids.length : i; };
  const seen = new Set();
  const out = [];
  found.forEach((x, order) => {
    const p = x.row.p || [];
    const names = p.map((n) => fold(String(n)));
    let j = names.length - 1;
    while (j >= 0 && !holds(names[j])) j -= 1;
    if (j < 0) return; // found only in the body
    const kosha = ids.includes(x.row.g);
    if (kosha && (j !== names.length - 1 || !String(x.row.t).trim())) return;
    const own = j === names.length - 1;
    const row = own ? x.row : { g: x.row.g, p: p.slice(0, j + 1), t: '' };
    const key = `${row.g}\u0000${JSON.stringify(row.p)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ ...x, row, kosha, rank: rankOf(names[j]), order, group: kosha ? 0 : 1 });
  });
  return out
    .sort((a, b) => a.group - b.group
      || (a.kosha ? source(a.row.g) - source(b.row.g) || a.rank - b.rank : 0)
      || a.order - b.order)
    .map(({ order, ...x }) => x);
}

export async function koshaSearch(query, categoryId) {
  const found = await search(query, 'all');
  const ids = (catalog?.categories.find((c) => c.id === categoryId)?.granthas || []).map((g) => g.id);
  return orderKosha(found, ids, query);
}

/** Local editing only: send one change to tools/serve.py. */
export async function postChange(change) {
  const res = await fetch('api/change', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Tarkakosha': '1' },
    body: JSON.stringify(change),
  });
  let data = {};
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok || !data.ok) throw new Error(data.message || `HTTP ${res.status}`);
  invalidate();
  return data.message;
}

const histories = new Map();
/** Applied corrections of one grantha, newest last ([] when there are none yet). */
export async function loadHistory(id) {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(id)) return [];
  if (!histories.has(id)) {
    let rows = [];
    try {
      const res = await fetch(`data/history/${id}.json`, { cache: 'no-cache' });
      if (res.ok) rows = await res.json();
    } catch { /* offline or none yet */ }
    histories.set(id, Array.isArray(rows) ? rows : []);
  }
  return histories.get(id);
}
