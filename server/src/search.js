// Search in the database. The rules and the order of the results are those of
// the website's own search (site/assets/js/data.js: search and orderKosha):
// every word must be in the passage, results stand in the order of the
// catalogue, and in the glossary search headings come before the texts.
import { queryWords, toBytes } from './fold.js';

export const PAGE = 20;
export const HEADING_FIRST = 10;
const PER_TEXT = 10000;

/** The SQL for one page of results. kosha: the id of the glossaries' category,
 *  or '' for the ordinary search. cat: only this category, or '' for all. */
export function searchSql({ indic, words, phrase }, { cat = '', kosha = '', page = 1 }) {
  const args = [];
  const arg = (v) => { args.push(v); return `?${args.length}`; };
  const w = words.map((x) => arg(toBytes(x)));
  const all = (col) => w.map((x) => `instr(${col}, ${x}) > 0`).join(' AND ');
  let tier = '2';
  let rank = '3';
  let order = 'ord, id';
  let keep = cat ? `AND g.cat = ${arg(cat)}` : '';
  if (kosha) {
    const k = arg(kosha);
    const p = arg(toBytes(phrase));
    tier = `CASE WHEN ${all('t.term')} THEN 0 WHEN ${all('t.above')} THEN 1 ELSE 2 END`;
    rank = `CASE WHEN ${all('t.term')} THEN (CASE WHEN t.term = ${p} THEN 0 WHEN instr(t.term, ${w[0]}) = 1 THEN 1 ELSE 2 END)
      WHEN ${all('t.above')} THEN 2 ELSE 3 END`;
    keep = `AND (g.cat <> ${k} OR t.has = 1)`;
    // The glossaries in their own order, then every other text together.
    order = `tier, CASE WHEN cat = ${k} THEN ord ELSE 1000000000 END, rank, ord, id`;
  }
  const from = arg((page - 1) * PAGE);
  // A piece of the text around the first word that the text itself holds.
  const start = "json_array(substr(d.raw, 1, 260), 0)";
  const near = !indic ? '' : words.map((x) => {
    const y = arg(x);
    return `WHEN p.rank > 1 AND instr(d.raw, ${y}) > 0 THEN json_array(substr(d.raw, max(1, instr(d.raw, ${y}) - 90), 360), instr(d.raw, ${y}) > 91)`;
  }).join('\n      ');
  const sql = `WITH hit AS (
      SELECT t.id AS id, g.id AS gid, g.cat AS cat, g.ord AS ord, ${tier} AS tier, ${rank} AS rank
      FROM grantha g CROSS JOIN ${indic ? 'dfold' : 'rfold'} t
        ON t.id BETWEEN g.num * ${PER_TEXT} AND g.num * ${PER_TEXT} + ${PER_TEXT - 1}
      WHERE ${all('t.x')} ${keep}),
    page AS (SELECT *, count(*) OVER () AS total, sum(tier < 2) OVER () AS heads FROM hit ORDER BY ${order} LIMIT ${PAGE} OFFSET ${from})
    SELECT p.gid, d.path, p.rank, p.total, p.heads,
      CASE ${near || 'WHEN 0 THEN 0'} ELSE ${start} END AS piece
    FROM page p JOIN doc d ON d.id = p.id ORDER BY ${order.replace(/\b(tier|cat|rank|ord|id)\b/g, 'p.$1')}`;
  return { sql, args };
}

export async function runSearch(db, query, options) {
  const q = queryWords(query);
  if (!q.words.length) return { total: 0, heads: 0, rows: [] };
  const page = Math.min(Math.max(1, options.page || 1), 500);
  const { sql, args } = searchSql(q, { ...options, page });
  const { results, meta } = await db.prepare(sql).bind(...args).all();
  let total = results[0]?.total || 0;
  let heads = results[0]?.heads || 0;
  if (!results.length && page > 1) {
    // A page after the last one: the website goes back to the last page.
    const first = await runSearch(db, query, { ...options, page: 1 });
    ({ total, heads } = first);
    const last = Math.ceil(total / PAGE);
    return last > 1 ? runSearch(db, query, { ...options, page: last }) : first;
  }
  const inFirst = options.kosha ? Math.min(heads, HEADING_FIRST) : 0;
  return {
    total,
    first: inFirst,
    page,
    words: q.indic ? q.words : [],
    rows: results.map((r, i) => {
      const [t, cut] = JSON.parse(r.piece || '["",0]');
      return {
        g: r.gid,
        p: JSON.parse(r.path),
        t,
        ...(cut ? { cut: true } : {}),
        rank: r.rank,
        ...(options.kosha ? { group: (page - 1) * PAGE + i < inFirst ? 0 : 1 } : {}),
      };
    }),
    read: meta?.rows_read,
  };
}
