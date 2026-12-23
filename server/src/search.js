// Search in the database. The rules and the order of the results are those of
// the website's own search (site/assets/js/data.js: search and orderKosha):
// every word must be in the passage, results stand in the order of the
// catalogue, and in the glossary search headings come before the texts.
import { MAX_WORDS, queryWords, toBytes } from './fold.js';

export const PAGE = 20;
export const HEADING_FIRST = 10;
const PER_TEXT = 10000;
const PER_DOC = 100;

/** The SQL for one page of results. kosha: the id of the glossaries' category,
 *  or '' for the ordinary search. cat: only this category, or '' for all. */
export function searchSql({ indic, words, phrase }, { cat = '', kosha = '', page = 1 }) {
  const args = [];
  const arg = (v) => { args.push(v); return `?${args.length}`; };
  const w = words.map((x) => arg(toBytes(x)));
  const table = indic ? 'dtext' : 'rtext';
  const [term, above] = indic ? ['d.dterm', 'd.dabove'] : ['d.rterm', 'd.rabove'];
  const all = (col) => w.map((x) => `instr(${col}, ${x}) > 0`).join(' AND ');
  const scope = cat ? ` WHERE g.cat = ${arg(cat)}` : '';
  // One row for each passage in which every word is found somewhere.
  const hit = `SELECT t.id / ${PER_DOC} AS doc, g.id AS gid, g.cat AS cat, g.ord AS ord
    FROM grantha g CROSS JOIN ${table} t
      ON t.id BETWEEN g.num * ${PER_TEXT * PER_DOC} AND g.num * ${PER_TEXT * PER_DOC} + ${PER_TEXT * PER_DOC - 1}${scope}
    GROUP BY doc HAVING ${w.map((x) => `max(instr(t.x, ${x}) > 0)`).join(' AND ')}`;
  let tier = '2';
  let rank = '3';
  let order = 'h.ord, h.doc';
  let keep = '';
  if (kosha) {
    const k = arg(kosha);
    const p = arg(toBytes(phrase));
    tier = `CASE WHEN ${all(term)} THEN 0 WHEN ${all(above)} THEN 1 ELSE 2 END`;
    rank = `CASE WHEN ${all(term)} THEN (CASE WHEN ${term} = ${p} THEN 0 WHEN instr(${term}, ${w[0]}) = 1 THEN 1 ELSE 2 END)
      WHEN ${all(above)} THEN 2 ELSE 3 END`;
    keep = `WHERE h.cat <> ${k} OR d.has = 1`;
    // The glossaries in their own order, then every other text together.
    order = `tier, CASE WHEN h.cat = ${k} THEN h.ord ELSE 1000000000 END, rank, h.ord, h.doc`;
  }
  const from = arg((page - 1) * PAGE);
  // A piece of the text around the first word that the text itself holds.
  const near = !indic ? [] : words.map((x) => {
    const y = arg(x);
    return `(SELECT json_array(substr(r.x, max(1, instr(r.x, ${y}) - 90), 360), instr(r.x, ${y}) > 91 OR r.id % ${PER_DOC} > 0)
      FROM raw r WHERE r.id BETWEEN p.doc * ${PER_DOC} AND p.doc * ${PER_DOC} + ${PER_DOC - 1} AND instr(r.x, ${y}) > 0 ORDER BY r.id LIMIT 1)`;
  });
  const start = `(SELECT json_array(substr(r.x, 1, 260), 0) FROM raw r WHERE r.id = p.doc * ${PER_DOC})`;
  const piece = near.length ? `CASE WHEN p.rank < 2 THEN ${start} ELSE coalesce(${[...near, start].join(', ')}) END` : start;
  const sql = `WITH hit AS (${hit}),
    ranked AS (SELECT h.doc, h.gid, d.path, ${tier} AS tier, ${rank} AS rank, h.ord, h.cat
      FROM hit h JOIN doc d ON d.id = h.doc ${keep}),
    page AS (SELECT *, count(*) OVER () AS total, sum(tier < 2) OVER () AS heads
      FROM ranked h ORDER BY ${order} LIMIT ${PAGE} OFFSET ${from})
    SELECT gid, path, tier, rank, total, heads, ${piece} AS piece FROM page p`;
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
export { MAX_WORDS };
