// Loads the JSON files made by tools/build.py (or served by tools/serve.py).
// On the server version of the website (server/README.md) a text comes without its
// words, the words of one page at a time, and the searches are made by the server.
import { foldIndic, foldRoman } from './translit.js';
import { passageToken } from './util.js';
import { t } from './ui.js';

let site = null;
let catalog = null;
let searchRows = null;
const granthas = new Map();

async function getJson(url) {
  const res = await fetch(url, { cache: 'no-cache', headers: site?.mode === 'server' ? { 'X-Tarkakosha': '1' } : {} });
  if (res.status === 429) throw new Error(t('err_too_fast'));
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

const onServer = () => site?.mode === 'server';

/** Ask the server. An error carries the server's code and a message to show. */
export async function api(method, path, body) {
  let res;
  let data = {};
  try {
    res = await fetch(`api/${path}`, {
      method,
      headers: { 'X-Tarkakosha': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    data = await res.json();
  } catch { /* no connection, or not JSON */ }
  if (!res?.ok) {
    const code = data.error || 'server';
    const key = `err_${code}`;
    const message = t(key);
    throw Object.assign(new Error(message === key ? t('err_server') : message), { code });
  }
  return data;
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
  if (!granthas.has(id)) granthas.set(id, await getJson(`data/${onServer() ? 'outline' : 'granthas'}/${id}.json`));
  return granthas.get(id);
}

/** Make sure that the words of one page are there: of one passage, or in a text
 *  read like a book of every passage under this path. Only the server version
 *  has anything to do here. */
export async function loadPage(g, path) {
  if (!g.outline) return;
  const pl = Number.isInteger(g.page_level) && g.page_level > 0 ? g.page_level : 0;
  const page = pl ? path.slice(0, pl) : path;
  const token = passageToken(g.id, page);
  g.loaded ||= new Set();
  if (g.loaded.has(token)) return;
  const { nodes } = await getJson(`data/text/${g.id}/${token}.json`);
  for (const full of nodes) {
    const key = JSON.stringify(full.path);
    const node = g.nodes.find((n) => JSON.stringify(n.path) === key);
    if (node) Object.assign(node, full);
  }
  g.loaded.add(token);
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

/** One part of a text (the mūla or a commentary) for a download. */
export async function loadPart(id, n) {
  const res = await fetch(`data/dl/${id}/${n}.json`, { headers: { 'X-Tarkakosha': '1' } });
  if (res.status === 401) throw Object.assign(new Error(t('err_sign_in')), { code: 'sign_in' });
  if (!res.ok) throw new Error(t(res.status === 429 ? 'err_too_fast' : 'err_server'));
  return res.json();
}

export const RESULTS_PER_PAGE = 20;

/** One page of a list of results: { total, first, page, rows }. */
function onePage(results, wanted) {
  const page = Math.min(wanted, Math.max(1, Math.ceil(results.length / RESULTS_PER_PAGE)));
  const start = (page - 1) * RESULTS_PER_PAGE;
  return {
    total: results.length,
    first: results.filter((x) => x.group === 0).length,
    page,
    rows: results.slice(start, start + RESULTS_PER_PAGE),
  };
}

async function askServer(kind, params) {
  const r = await api('GET', `${kind}?${new URLSearchParams(params)}`);
  return {
    total: r.total,
    first: r.first || 0,
    page: r.page || 1,
    rows: r.rows.map((x) => ({ row: { g: x.g, p: x.p, t: x.t, cut: x.cut }, words: r.words, rank: x.rank, group: x.group })),
  };
}

export async function searchPage(query, categoryId, page) {
  if (onServer()) return askServer('search', { q: query, c: categoryId, n: page });
  return onePage(await search(query, categoryId), page);
}

export async function koshaPage(query, categoryId, page) {
  if (onServer()) return askServer('kosha', { q: query, n: page });
  return onePage(await koshaSearch(query, categoryId), page);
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

/** Local editing: send one change to tools/serve.py. On the server version it
 *  goes to the owner for review, and nothing changes here until then. */
export async function postChange(change) {
  if (onServer()) return api('POST', 'change', change);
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
