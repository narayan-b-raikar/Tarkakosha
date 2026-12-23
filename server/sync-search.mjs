// Writes the SQL that brings the search tables up to date, changed passages only.
//
//   node server/sync-search.mjs dist/search have.json out.sql
//
// have.json is what the database holds now, from
//   wrangler d1 execute tarkakosha --json --command \
//     "SELECT 'g' AS k, num AS a, id AS b FROM grantha UNION ALL SELECT 'd', id, hash FROM doc"
// (an empty list, [], for a new database). The free plan allows 100,000 written
// rows a day; the whole library is about 31,000 and one correction about 5.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
export const PER_TEXT = 10000;

export function haveFrom(json) {
  const rows = Array.isArray(json) ? json.flatMap((x) => (x.results ? x.results : [x])) : json.results || [];
  const nums = new Map();
  const hashes = new Map();
  for (const r of rows) {
    if (r.k === 'g') nums.set(r.b, Number(r.a));
    else if (r.k === 'd') hashes.set(Number(r.a), r.b);
  }
  return { nums, hashes };
}

/** SQL statements, and how many rows they write. */
export function syncSql(texts, have) {
  const out = [];
  let written = 0;
  const { nums, hashes } = have;
  let next = Math.max(0, ...nums.values()) + 1;
  const keep = new Set();
  for (const g of texts) {
    if (g.docs.length >= PER_TEXT) throw new Error(`${g.id}: too many passages`);
    let num = nums.get(g.id);
    if (!num) { num = next; next += 1; }
    keep.add(g.id);
    out.push(`INSERT INTO grantha (num, id, cat, ord) VALUES (${num}, ${q(g.id)}, ${q(g.cat)}, ${g.ord}) ON CONFLICT (num) DO UPDATE SET cat = excluded.cat, ord = excluded.ord WHERE cat <> excluded.cat OR ord <> excluded.ord;`);
    const base = num * PER_TEXT;
    g.docs.forEach((d, i) => {
      const id = base + i;
      if (hashes.get(id) === d.hash) return;
      // A statement may be 100 KB long, so a long passage is put in piece by piece.
      // The hash is written last: a passage left half-written is done again.
      out.push(`DELETE FROM doc WHERE id = ${id};`);
      for (const [table, f] of [['dfold', d.d], ['rfold', d.r]]) {
        f.x.forEach((x, k) => {
          out.push(k ? `UPDATE ${table} SET x = CAST(x || x'20${x}' AS BLOB) WHERE id = ${id};`
            : `INSERT OR REPLACE INTO ${table} VALUES (${id}, ${d.has}, x'${f.term}', x'${f.above}', x'${x}');`);
        });
        written += f.x.length;
      }
      d.raw.forEach((x, k) => {
        out.push(k ? `UPDATE doc SET raw = raw || ${q(` ${x}`)} WHERE id = ${id};`
          : `INSERT INTO doc VALUES (${id}, ${q('')}, ${q(JSON.stringify(d.p))}, ${q(x)});`);
      });
      out.push(`UPDATE doc SET hash = ${q(d.hash)} WHERE id = ${id};`);
      written += d.raw.length + 1;
    });
    // Passages that the text no longer has.
    const last = base + g.docs.length;
    if ([...hashes.keys()].some((id) => id >= last && id < base + PER_TEXT)) out.push(...drop(last, base + PER_TEXT - 1));
  }
  for (const [id, num] of nums) {
    if (keep.has(id)) continue;
    out.push(...drop(num * PER_TEXT, num * PER_TEXT + PER_TEXT - 1), `DELETE FROM grantha WHERE num = ${num};`);
  }
  return { sql: `${out.join('\n')}\n`, written };
}

const drop = (a, b) => ['dfold', 'rfold', 'doc'].map((t) => `DELETE FROM ${t} WHERE id BETWEEN ${a} AND ${b};`);

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [dir, haveFile, outFile] = process.argv.slice(2);
  const texts = readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  const { sql, written } = syncSql(texts, haveFrom(JSON.parse(readFileSync(haveFile, 'utf8'))));
  writeFileSync(outFile, sql);
  console.log(`${written} rows to write`);
}
