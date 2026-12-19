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
 * Kosha search. Every result whose heading holds every word comes before every
 * result found only in the body of a text, so the first results are the terms
 * and topics themselves:
 *   tier 0: the part's own heading (its sub-heading, the last name of its path);
 *   tier 1: a heading above it (an earlier name of its path);
 *   tier 2: the body of the text only.
 * In each tier the glossaries of the category come first, in their order, then
 * every other text. In a heading the word itself comes first, then headings that
 * start with it, then headings that hold it.
 * Only the first HEADING_FIRST heading matches stand in the first group; the
 * rest of them open the second group, before the matches in the body.
 * Returns one list [{ row, words, kosha, tier, rank, group }].
 */
export const HEADING_FIRST = 10;

export function orderKosha(found, ids, query) {
  const q = query.trim();
  const fold = /[ऀ-ॿಀ-೿]/.test(q) ? foldIndic : foldRoman;
  const words = fold(q).split(' ').filter(Boolean);
  const holds = (s) => words.length > 0 && words.every((w) => s.includes(w));
  const place = (row) => {
    const names = (row.p || []).map((x) => fold(String(x)));
    const term = names[names.length - 1] || '';
    if (holds(term)) {
      if (term === words.join(' ')) return [0, 0];
      return [0, term.startsWith(words[0]) ? 1 : 2];
    }
    if (holds(names.slice(0, -1).join(' '))) return [1, 2];
    return [2, 3];
  };
  const source = (g) => { const i = ids.indexOf(g); return i < 0 ? ids.length : i; };
  return found
    .filter((x) => !ids.includes(x.row.g) || String(x.row.t).trim())
    .map((x, order) => {
      const [tier, rank] = place(x.row);
      return { ...x, kosha: ids.includes(x.row.g), tier, rank, order };
    })
    .sort((a, b) => a.tier - b.tier || source(a.row.g) - source(b.row.g)
      || a.rank - b.rank || a.order - b.order)
    .map(({ order, ...x }, i) => ({ ...x, group: x.tier < 2 && i < HEADING_FIRST ? 0 : 1 }));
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
