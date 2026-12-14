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
 * Search the glossaries of one category, glossary by glossary. In each, the
 * terms whose headword holds every word come first, then the terms whose
 * explanation holds them. Returns [{ id, head: [rows], body: [rows], words }].
 */
export async function koshaSearch(query, categoryId) {
  const rows = await loadSearch();
  const q = query.trim();
  const ids = (catalog?.categories.find((c) => c.id === categoryId)?.granthas || []).map((g) => g.id);
  if (!q || !ids.length) return [];
  const latin = !/[ऀ-ॿಀ-೿]/.test(q);
  const fold = latin ? foldRoman : foldIndic;
  const words = fold(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  const groups = new Map(ids.map((id) => [id, { id, head: [], body: [], words: latin ? [] : words }]));
  for (const row of rows) {
    const group = groups.get(row.g);
    if (!group || !String(row.t).trim()) continue;
    let hay;
    if (latin) {
      if (row.roman === null) row.roman = foldRoman(row.all);
      hay = row.roman;
    } else hay = row.deva;
    if (!words.every((w) => hay.includes(w))) continue;
    const term = fold(String(row.p[row.p.length - 1] || ''));
    if (words.every((w) => term.includes(w))) group.head.push({ row, term });
    else group.body.push(row);
  }
  for (const group of groups.values()) {
    // A term that is the word itself first, then terms that start with it.
    const rank = ({ term }) => (term === words.join(' ') ? 0 : term.startsWith(words[0]) ? 1 : 2);
    group.head.sort((a, b) => rank(a) - rank(b));
    group.head = group.head.map((x) => x.row);
  }
  return [...groups.values()];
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
