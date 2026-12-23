// What the website sends to GitHub: it must fit into a link and come out of
// tools/issue_to_content.py exactly as it went in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pack, sendLink, fits, MAX_LINK } from '../../site/assets/js/send.js';

const site = { repo: 'owner/name' };
const unpack = (s) => JSON.parse(execFileSync('python3', ['-c',
  'import sys, json; sys.path.insert(0, "tools"); import issue_to_content as I; print(json.dumps(I.unpack(sys.stdin.read())))'],
{ input: s, encoding: 'utf8' }));
const words = (n, seed = 7) => {
  let x = seed;
  const next = (m) => { x = (x * 1103515245 + 12345) % 2147483648; return x % m; };
  return Array.from({ length: n }, () => Array.from({ length: 3 + next(6) },
    () => String.fromCharCode(0x915 + next(36)) + ['', 'ा', 'ि', 'े', '्'][next(5)]).join('')).join(' ');
};
const change = (n) => ({ kind: 'correction', grantha_id: 'demo', path: ['अ१'], part: 1, heading: 'मूलम्', edits: [{ find: words(n), replace: words(n, 8) }] });

test('what is packed comes out the same', async () => {
  for (const c of [change(3), change(400), { note: '`"\\ 𑀓 ಕ\n\t' }]) assert.deepEqual(unpack(await pack(c)), c);
});

test('without CompressionStream it is sent as it is', async () => {
  const kept = globalThis.CompressionStream;
  globalThis.CompressionStream = undefined;
  try {
    const s = await pack(change(5));
    assert.match(s, /^j1\.[\w-]+$/);
    assert.deepEqual(unpack(s), change(5));
  } finally { globalThis.CompressionStream = kept; }
});

test('a small correction is written out, a longer one still fits, a huge one is pasted', async () => {
  const ask = async (n) => {
    const c = change(n);
    const r = await sendLink(site, { title: 'संशोधनम्: ग्रन्थः › अ१ [k0]', place: 'ग्रन्थः › अ१', change: c });
    assert.ok(fits(r.url), `${n}: ${r.url.length}`);
    const p = new URL(r.url).searchParams;
    assert.equal(p.get('template'), 'website.yml');
    assert.deepEqual(unpack(r.packed || p.get('data')), c);
    return { ...r, p, c };
  };
  const small = await ask(2);
  assert.ok(small.p.get('changes').includes(small.c.edits[0].replace));
  const longer = await ask(90);
  assert.ok(longer.p.get('data') && !longer.packed);
  const huge = await ask(3000);
  assert.ok(huge.packed && !huge.p.get('data'));
  assert.ok(MAX_LINK < 7644);
});
