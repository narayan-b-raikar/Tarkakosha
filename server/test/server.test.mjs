// The server, with stand-ins for the database (SQLite), the mail service and GitHub.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { cleanEmail, cleanName, sixDigits, toDigits } from '../src/account.js';
import { cleanChange, describe, fenced } from '../src/changes.js';
import { queryWords, toBytes } from '../src/fold.js';
import {
  chunks, outline, pages, partOf, searchDoc,
} from '../build.mjs';
import { haveFrom, syncSql } from '../sync-search.mjs';
import { deployConfig, readConfig } from '../prepare.mjs';

/** The few calls of Cloudflare's database that the server uses. */
function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args), meta: {} }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: async () => { db.prepare(sql).run(...args); return {}; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => { for (const s of list) await s.run(); } };
}

let db;
let env;
let mails;
let calls;
let broken;
const files = { '/data/text/demo/k0123abcd.json': '{"path":[],"nodes":[]}', '/data/dl/demo/0.json': '[]', '/index.html': 'page' };

globalThis.fetch = async (url, init) => {
  const body = init.body ? JSON.parse(init.body) : null;
  const answer = (o, status = 200) => new Response(status === 204 ? null : JSON.stringify(o), { status });
  if (String(url).startsWith('https://api.resend.com/')) { mails.push(body); return answer({}, broken === 'mail' ? 500 : 200); }
  calls.push({ method: init.method, path: String(url).replace('https://api.github.com/repos/o/r', ''), body });
  if (broken && String(url).endsWith(broken)) return answer({}, 500);
  if (init.method === 'DELETE') return answer(null, 204);
  return answer({ object: { sha: 'abc' }, number: 7 });
};
console.error = () => {};

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  mails = [];
  calls = [];
  broken = '';
  env = {
    DB: d1(db), SECRET: 's'.repeat(40), RESEND_KEY: 'k', MAIL_FROM: 'T <t@example.in>', GITHUB_TOKEN: 'g', GITHUB_REPO: 'o/r',
    ASSETS: { fetch: async (r) => { const f = files[new URL(r.url).pathname]; return new Response(f || 'no', { status: f ? 200 : 404 }); } },
  };
});

const site = 'https://t.example.in';
async function call(method, path, body, headers = {}) {
  const res = await worker.fetch(new Request(site + path, {
    method, headers: { 'X-Tarkakosha': '1', ...headers }, body: body ? JSON.stringify(body) : undefined,
  }), env, { waitUntil() {} });
  const type = res.headers.get('Content-Type') || '';
  return { status: res.status, data: type.includes('json') ? await res.json() : await res.text(), cookie: res.headers.get('Set-Cookie') };
}
const codeIn = (m) => /\d{6}/.exec(m.text)[0];
async function signIn(email = 'reader@example.com') {
  await call('POST', '/api/signin', { email });
  const r = await call('POST', '/api/verify', { email, code: codeIn(mails.at(-1)) });
  assert.equal(r.status, 200);
  return { Cookie: r.cookie.split(';')[0] };
}
const FIX = { kind: 'correction', grantha_id: 'demo', title: 'ग्रन्थः', path: ['अ१'], part: 1, heading: 'मूलम्', edits: [{ find: 'क ख', replace: 'क ग' }], note: '' };

test('a code signs in once, and the session is kept only as a hash', async () => {
  const cookie = await signIn('Reader@Example.com ');
  assert.deepEqual((await call('GET', '/api/me', null, cookie)).data.user, { email: 'reader@example.com', name: '' });
  const again = await call('POST', '/api/verify', { email: 'reader@example.com', code: codeIn(mails[0]) });
  assert.equal(again.data.error, 'old_code');
  const secret = cookie.Cookie.split('=')[1];
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM sessions').all()).includes(secret));
  assert.ok((await call('POST', '/api/signout', {}, cookie)).cookie.includes('Max-Age=0'));
  assert.equal((await call('GET', '/api/me', null, cookie)).data.user, null);
});

test('five wrong codes use up a code', async () => {
  await call('POST', '/api/signin', { email: 'a@example.com' });
  const right = codeIn(mails[0]);
  const wrong = right === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i += 1) assert.equal((await call('POST', '/api/verify', { email: 'a@example.com', code: wrong })).data.error, 'bad_code');
  assert.equal((await call('POST', '/api/verify', { email: 'a@example.com', code: right })).data.error, 'old_code');
});

test('the link works once, and neither after its time', async () => {
  await call('POST', '/api/signin', { email: 'a@example.com', lang: 'kn' });
  const link = /signin\?t=([0-9a-f]{64})/.exec(mails[0].text)[1];
  assert.equal((await call('POST', '/api/verify', { link })).data.user.email, 'a@example.com');
  assert.equal((await call('POST', '/api/verify', { link })).data.error, 'bad_link');
  await call('POST', '/api/signin', { email: 'a@example.com' });
  db.exec('UPDATE signins SET expires = 5');
  assert.equal((await call('POST', '/api/verify', { email: 'a@example.com', code: codeIn(mails[1]) })).data.error, 'old_code');
});

test('mails are kept within bounds, for one address and for a day', async () => {
  for (let i = 0; i < 4; i += 1) assert.equal((await call('POST', '/api/signin', { email: 'a@example.com' })).status, 200);
  assert.equal((await call('POST', '/api/signin', { email: 'a@example.com' })).data.error, 'too_many');
  env.MAILS_A_DAY = '5';
  assert.equal((await call('POST', '/api/signin', { email: 'b@example.com' })).status, 200);
  assert.equal((await call('POST', '/api/signin', { email: 'c@example.com' })).data.error, 'mail_full');
  assert.equal(mails.length, 5);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM counts').all()).includes('example.com'));
});

test('a mail that could not be sent is said', async () => {
  broken = 'mail';
  assert.equal((await call('POST', '/api/signin', { email: 'a@example.com' })).data.error, 'mail_failed');
});

test('a correction becomes a pull request without the address', async () => {
  const cookie = await signIn();
  assert.equal((await call('POST', '/api/me', { name: 'देवदत्तः' }, cookie)).data.user.name, 'देवदत्तः');
  const r = await call('POST', '/api/change', { ...FIX, note: 'write to me@example.com' }, cookie);
  assert.equal(r.status, 200);
  assert.deepEqual(calls.map((c) => c.method), ['GET', 'POST', 'PUT', 'POST']);
  const file = JSON.parse(Buffer.from(calls[2].body.content, 'base64').toString('utf8'));
  assert.deepEqual(file.edits, FIX.edits);
  assert.equal(file.name, 'देवदत्तः');
  assert.equal(calls[3].body.head, calls[2].body.branch);
  assert.ok(!JSON.stringify([calls, file]).includes('example.com'));
  assert.equal(db.prepare('SELECT number FROM sent').get().number, 7);
});

test('when GitHub fails nothing is left behind and the reader hears of it', async () => {
  const cookie = await signIn();
  broken = '/pulls';
  assert.equal((await call('POST', '/api/change', FIX, cookie)).data.error, 'not_sent');
  assert.equal(calls.at(-1).method, 'DELETE');
  assert.equal(db.prepare('SELECT count(*) AS n FROM sent').get().n, 0);
});

test('without signing in nothing can be sent or downloaded', async () => {
  assert.equal((await call('POST', '/api/change', FIX)).status, 401);
  assert.equal((await call('GET', '/data/dl/demo/0.json')).status, 401);
  assert.equal((await call('GET', '/data/dl/demo/0.json', null, await signIn())).status, 200);
  assert.equal(calls.length, 0);
});

test('a page of text is given to the site\'s own pages, at reading speed', async () => {
  assert.equal((await call('GET', '/data/text/demo/k0123abcd.json')).status, 200);
  assert.equal((await call('GET', '/data/text/demo/k0123abcd.json', null, { 'X-Tarkakosha': '' })).status, 403);
  assert.equal((await call('GET', '/data/text/demo/other.json')).status, 404);
  env.TEXT_LIMIT = { limit: async () => ({ success: false }) };
  assert.equal((await call('GET', '/data/text/demo/k0123abcd.json')).status, 429);
});

test('another website can not act for the reader', async () => {
  const cookie = await signIn();
  assert.equal((await call('POST', '/api/change', FIX, { ...cookie, Origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('POST', '/api/change', FIX, { ...cookie, 'X-Tarkakosha': '' })).status, 403);
  assert.equal(calls.length, 0);
});

test('a reader can remove everything kept about them', async () => {
  const cookie = await signIn();
  await call('POST', '/api/change', FIX, cookie);
  assert.equal((await call('DELETE', '/api/me', {}, cookie)).status, 200);
  for (const t of ['users', 'sessions', 'sent', 'signins']) assert.equal(db.prepare(`SELECT count(*) AS n FROM ${t}`).get().n, 0, t);
});

test('what a reader sends is checked field by field', () => {
  assert.throws(() => cleanChange({ ...FIX, kind: 'delete' }));
  assert.throws(() => cleanChange({ ...FIX, grantha_id: '../x' }));
  assert.throws(() => cleanChange({ ...FIX, part: '1' }));
  assert.throws(() => cleanChange({ ...FIX, edits: [{ find: ' ', replace: 'x' }] }));
  assert.throws(() => cleanChange({ ...FIX, edits: [{ find: 'क'.repeat(5001), replace: 'x' }] }));
  assert.equal(cleanChange({ ...FIX, extra: 'x', path: ['अ१\n# x'] }).extra, undefined);
  assert.equal(cleanChange({ ...FIX, path: ['अ१\n# x'] }).path[0], 'अ१ # x');
});

test('nothing in a pull request is read as Markdown', () => {
  assert.equal(fenced('a ``` b'), '````text\na ``` b\n````');
  const { title, body } = describe({ ...FIX, title: '@name [x](y)', path: ['a|b'], note: '' }, { id: 'i', name: '' });
  assert.doesNotMatch(title, /[@[\]|]/);
  assert.match(body, /```text\nक ख\n```/);
});

test('addresses, names and codes', () => {
  assert.equal(cleanEmail(' A.b+c@Example.co.in '), 'a.b+c@example.co.in');
  for (const x of ['', 'a', 'a@b', 'a b@c.de', 'a@b.c,d@e.fg', '<a@b.cd>']) assert.throws(() => cleanEmail(x), x);
  assert.equal(cleanName('  ಡಾ. ನಾರಾಯಣ  '), 'ಡಾ. ನಾರಾಯಣ');
  for (const x of ['a@b.cd', 'http://x.y', '<b>', 'x'.repeat(61)]) assert.throws(() => cleanName(x), x);
  assert.equal(toDigits(' १२३ ೪೫6'), '123456');
  assert.match(sixDigits(), /^\d{6}$/);
});

// ---------- texts and search ----------

const G = {
  id: 'demo', name_sa: 'ग्रन्थः', section_names: ['मूलम्', 'टीका'],
  nodes: [
    { path: ['घटः'], sections: [{ heading: 'मूलम्', text: 'पटः घटः', notes: ['न'] }, { heading: 'टीका', text: 'उभयोः', also: [['पटः']] }] },
    { path: ['पटः'], status: 'verified', sections: [{ heading: 'मूलम्', text: 'व्याप्तिः' }] },
  ],
};

test('the outline has no words, and a page has only its own', () => {
  assert.doesNotMatch(JSON.stringify(outline(G)), /व्याप्तिः|उभयोः/);
  assert.equal(outline(G).nodes[1].status, 'verified');
  assert.deepEqual(pages(G).map((p) => p.nodes), [[0], [1, 0]]);
  assert.deepEqual(pages({ ...G, page_level: 1 }).map((p) => p.nodes), [[0], [1]]);
  assert.deepEqual(partOf(G, 'मूलम्'), [[0, 'पटः घटः', ['न']], [1, 'व्याप्तिः']]);
});

test('texts are cut only between words', () => {
  const s = Array.from({ length: 500 }, (_, i) => `शब्दः${i}`).join(' ');
  const c = chunks(s, 100);
  assert.equal(c.join(' '), s);
  assert.ok(c.length > 10);
  assert.deepEqual(chunks('', 10), ['']);
});

const row = (g, p, t) => ({ g, p, t });
const load = (texts) => {
  const have = haveFrom([...db.prepare("SELECT 'g' AS k, num AS a, id AS b FROM grantha").all(), ...db.prepare("SELECT 'd' AS k, id AS a, hash AS b FROM doc").all()]);
  const { sql, written } = syncSql(texts, have);
  db.exec(sql);
  return written;
};
const doc = (...r) => searchDoc(row(...r));

test('search: every word, Kannada and Roman letters, headings first in the glossaries', async () => {
  const long = `${'अन्यत् '.repeat(6000)}व्याप्तिः अन्ते`;
  load([
    { id: 'text', cat: 'c1', ord: 1, docs: [doc('text', ['अ'], 'व्याप्तिः पक्षता'), doc('text', ['आ'], long), doc('text', ['व्याप्तिवादः'], 'पक्षता')] },
    { id: 'kosha', cat: 'nyayaparibhashikapadavalee', ord: 2, docs: [doc('kosha', ['क'], 'अत्र व्याप्तिः'), doc('kosha', ['व्याप्तिः'], 'लक्षणम्')] },
  ]);
  const find = async (kind, q, more = '') => (await call('GET', `/api/${kind}?q=${encodeURIComponent(q)}${more}`)).data;
  const at = (r) => r.rows.map((x) => x.p[0]);
  assert.deepEqual(at(await find('search', 'व्याप्ति')), ['अ', 'आ', 'व्याप्तिवादः', 'क', 'व्याप्तिः']);
  assert.deepEqual(at(await find('search', 'ವ್ಯಾಪ್ತಿಃ ಪಕ್ಷತಾ')), ['अ']);
  assert.equal((await find('search', 'vyapti')).total, 5);
  assert.deepEqual(at(await find('search', 'व्याप्ति', '&c=c1')), ['अ', 'आ', 'व्याप्तिवादः']);
  const k = await find('kosha', 'व्याप्तिः');
  assert.deepEqual(at(k), ['व्याप्तिः', 'क', 'अ', 'आ']);
  assert.deepEqual([k.first, k.rows.map((x) => x.group)], [1, [0, 1, 1, 1]]);
  const far = (await find('search', 'व्याप्तिः')).rows[1];
  assert.ok(far.cut && far.t.includes('व्याप्तिः'), 'the piece shown holds the word');
  assert.equal((await find('search', 'नास्त्येव')).total, 0);
  assert.equal((await find('search', "' OR 1=1 --")).total, 0);
  assert.deepEqual(at(await find('search', 'व्याप्ति', '&n=99')).length, 5);
});

test('only what changed is written to the search', () => {
  const a = doc('t', ['अ'], 'एकम्');
  const b = doc('t', ['आ'], 'द्वे');
  assert.ok(load([{ id: 't', cat: 'c', ord: 1, docs: [a, b] }]) > 0);
  assert.equal(load([{ id: 't', cat: 'c', ord: 1, docs: [a, b] }]), 0);
  load([{ id: 'new', cat: 'c', ord: 0, docs: [b] }, { id: 't', cat: 'c', ord: 1, docs: [doc('t', ['अ'], 'त्रीणि')] }]);
  assert.deepEqual(db.prepare('SELECT raw FROM doc ORDER BY id').all().map((x) => x.raw), ['त्रीणि', 'द्वे']);
  load([{ id: 'new', cat: 'c', ord: 0, docs: [b] }]);
  assert.equal(db.prepare('SELECT count(*) AS n FROM dfold').get().n, 1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM grantha').get().n, 1);
});

test('one byte for each letter, and no false match', () => {
  assert.deepEqual([...toBytes('क a')], [0x95, 0x20, 0x61]);
  assert.equal(toBytes('é').length, 4);
  assert.deepEqual(queryWords('  घटः, पटः घटः ').words, ['घटः', 'पटः']);
});

test('the settings for publishing take the domain, and nothing that is not one', () => {
  const config = readConfig(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  const c = deployConfig(config, { domain: 'example.in', mailDomain: 'mail.example.in', databaseId: 'id', version: 'v' });
  assert.deepEqual(c.routes, [{ pattern: 'example.in', custom_domain: true }]);
  assert.equal(c.vars.MAIL_FROM, 'Tarkakosha <pravesha@mail.example.in>');
  assert.equal(c.d1_databases[0].database_id, 'id');
  assert.equal(c.workers_dev, false);
  for (const domain of ['', 'https://example.in', 'example', 'a b.in']) assert.throws(() => deployConfig(config, { domain, databaseId: 'id' }), domain);
  assert.doesNotMatch(JSON.stringify(config), /re_[A-Za-z0-9]{8}|gh[ps]_|github_pat_/);
});
