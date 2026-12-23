// Prepares the website for the server (Cloudflare Workers).
//
//   python tools/build.py --out _site
//   node server/build.mjs _site server/dist
//
// Input: the static site made by tools/build.py. Output:
//
//   dist/public/                     the site's own files, plus
//     data/site.json                 mode "server" (no repository name)
//     data/catalog.json              as before, without file names
//     data/outline/<text>.json       a text without its words: places, names of parts
//     data/text/<text>/<token>.json  the words of ONE page; only the Worker gives these out
//     data/dl/<text>/<n>.json        ONE part (mula or a commentary) of a text, for
//                                    downloads; only for readers who have signed in
//   dist/search/                     rows for the search database (see sync-search.mjs)
import { createHash } from 'node:crypto';
import {
  cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { passageToken } from '../site/assets/js/fix.js';
import { foldIndic, foldRoman, toBytes } from './src/fold.js';

// Characters in one row of the search tables. A statement for the database may
// be 100 KB long: 15,000 characters are at most 45 KB of text or 30 KB of hex.
export const CHUNK = 15000;

/** Cut a text into rows, only at spaces, so that no word is cut in two. */
export function chunks(text, size = CHUNK) {
  const out = [];
  let at = 0;
  while (text.length - at > size) {
    let end = text.lastIndexOf(' ', at + size);
    if (end <= at) {
      end = text.indexOf(' ', at + size);
      if (end < 0) break;
    }
    out.push(text.slice(at, end));
    at = end + 1;
  }
  out.push(text.slice(at));
  return out;
}


/** A text without its words. */
export function outline(g) {
  const { nodes, ...rest } = g;
  return {
    ...rest,
    outline: true,
    nodes: nodes.map((n) => ({
      path: n.path,
      ...(n.status ? { status: n.status } : {}),
      sections: n.sections.map((s) => ({ heading: s.heading, ...(s.also ? { also: s.also } : {}) })),
    })),
  };
}

/** The pages of a text: [{ path, nodes: [index, ...] }]. In a text read like a
 *  book (page_level) a page holds every passage under it; elsewhere a page is one
 *  passage, with the passages whose joint commentary also stands on it. */
export function pages(g) {
  const pl = Number.isInteger(g.page_level) && g.page_level > 0 ? g.page_level : 0;
  if (pl) {
    const by = new Map();
    g.nodes.forEach((n, i) => {
      const path = n.path.slice(0, pl);
      const key = JSON.stringify(path);
      if (!by.has(key)) by.set(key, { path, nodes: [] });
      by.get(key).nodes.push(i);
    });
    return [...by.values()];
  }
  const joint = new Map();
  g.nodes.forEach((n, i) => {
    for (const s of n.sections) {
      for (const a of s.also || []) {
        const key = JSON.stringify(a);
        joint.set(key, [...(joint.get(key) || []), i]);
      }
    }
  });
  return g.nodes.map((n, i) => ({
    path: n.path,
    nodes: [...new Set([i, ...(joint.get(JSON.stringify(n.path)) || [])])],
  }));
}

/** One part of a text for downloads: [[place, text, notes?], ...]. */
export function partOf(g, heading) {
  const rows = [];
  g.nodes.forEach((n, i) => {
    for (const s of n.sections) {
      if ((s.heading || '') === heading && s.text.trim()) rows.push([i, s.text, ...(s.notes?.length ? [s.notes] : [])]);
    }
  });
  return rows;
}

export function headingsOf(g) {
  const seen = new Set();
  for (const n of g.nodes) for (const s of n.sections) if (s.text.trim()) seen.add(s.heading || '');
  const order = g.section_names || [];
  const rank = (x) => { const i = order.indexOf(x); return i < 0 ? order.length : i; };
  return [...seen].map((x, i) => [x, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
}

const hex = (bytes) => Buffer.from(bytes).toString('hex');

/** One passage as rows for the search database. */
export function searchDoc(row) {
  const all = [row.p.join(' '), row.t].join('\n');
  const last = row.p[row.p.length - 1] || '';
  const above = row.p.slice(0, -1);
  const both = (fold) => ({
    x: chunks(fold(all)).map((c) => hex(toBytes(c))),
    // Each name is folded by itself and joined, as the website's own search does.
    term: hex(toBytes(fold(last))),
    above: hex(toBytes(above.map(fold).join(' '))),
  });
  const doc = {
    p: row.p,
    has: row.t.trim() ? 1 : 0,
    raw: chunks(row.t.replace(/\s+/g, ' ').trim()),
    d: both(foldIndic),
    r: both(foldRoman),
  };
  doc.hash = createHash('sha256').update(JSON.stringify(doc)).digest('hex').slice(0, 16);
  return doc;
}

/** What the browser may do with the site's files. */
const HEADERS = `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: same-origin
  Strict-Transport-Security: max-age=31536000
/data/*
  X-Robots-Tag: noindex
`;

function main([from, to]) {
  if (!from || !to || !existsSync(join(from, 'data/catalog.json'))) {
    console.error('usage: node server/build.mjs <folder made by tools/build.py> <output folder>');
    process.exit(1);
  }
  const read = (p) => JSON.parse(readFileSync(join(from, p), 'utf8'));
  const pub = join(to, 'public');
  const write = (path, obj) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(obj));
  };
  rmSync(pub, { recursive: true, force: true });
  rmSync(join(to, 'search'), { recursive: true, force: true });
  mkdirSync(pub, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name !== 'data' && name !== '.nojekyll') cpSync(join(from, name), join(pub, name), { recursive: true });
  }
  if (existsSync(join(from, 'data/history'))) cpSync(join(from, 'data/history'), join(pub, 'data/history'), { recursive: true });

  writeFileSync(join(pub, '_headers'), HEADERS);
  const built = read('data/site.json').built;
  write(join(pub, 'data/site.json'), { mode: 'server', built });
  const catalog = read('data/catalog.json');
  let files = 0;
  const searchTexts = [];
  catalog.categories.forEach((cat, c) => {
    cat.granthas.forEach((info, i) => {
      delete info.file;
      const g = read(`data/granthas/${info.id}.json`);
      const heads = headingsOf(g);
      write(join(pub, `data/outline/${g.id}.json`), { ...outline(g), parts: heads });
      const names = new Set();
      for (const page of pages(g)) {
        const token = passageToken(g.id, page.path);
        if (names.has(token)) throw new Error(`${g.id}: two pages have the token ${token}`);
        names.add(token);
        write(join(pub, `data/text/${g.id}/${token}.json`), {
          path: page.path,
          nodes: page.nodes.map((k) => g.nodes[k]),
        });
        files += 1;
      }
      heads.forEach((name, k) => { write(join(pub, `data/dl/${g.id}/${k}.json`), partOf(g, name)); files += 1; });
      if (!info.view_of) searchTexts.push({ id: g.id, cat: cat.id, ord: c * 1000 + i });
    });
  });
  write(join(pub, 'data/catalog.json'), catalog);

  // Search: one file of rows for each text, in the order of its passages.
  const byText = new Map();
  for (const row of read('data/search.json')) {
    if (!byText.has(row.g)) byText.set(row.g, []);
    byText.get(row.g).push(row);
  }
  for (const s of searchTexts) {
    write(join(to, `search/${s.id}.json`), { ...s, docs: (byText.get(s.id) || []).map(searchDoc) });
  }
  if (files > 19000) throw new Error(`${files} files: the free plan takes at most 20,000`);
  console.log(`${files} text files, ${searchTexts.length} searchable texts -> ${to}`);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main(process.argv.slice(2));

