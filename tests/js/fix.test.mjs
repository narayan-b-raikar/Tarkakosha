// The correction form's helpers that do not need a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  passageToken, fixableParts, occurrences, checkFix, fixIssueFields, toDeva,
} from '../../site/assets/js/fix.js';
import { parseRoute, href } from '../../site/assets/js/ui.js';
import { STRINGS } from '../../site/assets/js/i18n.js';
import { GUIDES } from '../../site/assets/js/help.js';

const grantha = {
  id: 'demo',
  name_sa: 'ग्रन्थः',
  section_names: ['सूत्रम्', 'भाष्यम्'],
  nodes: [
    { path: ['सू१'], sections: [{ heading: 'सूत्रम्', text: 'प्रमाणप्रमेय' }, { heading: 'भाष्यम्', text: 'उभयोः व्याख्या', also: [['सू२']] }] },
    { path: ['सू२'], sections: [{ heading: 'सूत्रम्', text: 'दुःखजन्म' }], status: 'proofread' },
  ],
};

test('passage token is short, stable and different per passage', () => {
  const a = passageToken('demo', ['सू१']);
  assert.match(a, /^k[0-9a-f]{8}$/);
  assert.equal(a, passageToken('demo', ['सू१']));
  assert.notEqual(a, passageToken('demo', ['सू२']));
});

test('a shared part is corrected where it is kept', () => {
  const node = grantha.nodes[1];
  const parts = fixableParts(grantha, node);
  assert.deepEqual(parts.map((p) => [p.heading, p.path, p.part, p.shared]), [
    ['सूत्रम्', ['सू२'], 1, false],
    ['भाष्यम्', ['सू१'], 2, true],
  ]);
});

test('the words to correct must occur exactly once', () => {
  const part = { text: 'अ ब अ' };
  assert.equal(occurrences(part.text, 'अ'), 2);
  const v = (find, extra = {}) => ({ find, replace: 'क', reading: '', source: '', status: '', note: '', ...extra });
  assert.deepEqual(checkFix('correction', v('अ'), part).map((e) => e[0]), ['err_find_many']);
  assert.deepEqual(checkFix('correction', v('ग'), part).map((e) => e[0]), ['err_find_missing']);
  assert.deepEqual(checkFix('correction', v('abc'), part).map((e) => e[0]), ['err_find_latin']);
  assert.deepEqual(checkFix('correction', v('ब'), part), []);
  assert.deepEqual(checkFix('correction', v('ब', { replace: 'ब' }), part).map((e) => e[0]), ['err_same']);
  assert.deepEqual(checkFix('variant', v('ब'), part).map((e) => e[0]), ['err_reading', 'err_source']);
  assert.deepEqual(checkFix('status', v('', { status: 'verified' }), null, 'proofread'), []);
  assert.deepEqual(checkFix('status', v('', { status: 'proofread' }), null, 'proofread').map((e) => e[0]), ['err_status_same']);
  assert.deepEqual(checkFix('report', v(''), part).map((e) => e[0]), ['err_note']);
});

test('Kannada script is turned into Devanagari', () => {
  assert.equal(toDeva('ಪ್ರಮಾಣ'), 'प्रमाण');
  assert.equal(toDeva('प्रमाण'), 'प्रमाण');
});

test('issue fields match the correction issue form', () => {
  const node = grantha.nodes[1];
  const part = fixableParts(grantha, node)[1];
  const fields = fixIssueFields({
    kind: 'correction', grantha, viewPath: node.path, part,
    values: { find: 'उभयोः', replace: 'द्वयोः', reading: '', source: '', status: '', note: ' ' },
  });
  assert.equal(fields.path, 'सू१');
  assert.equal(fields.part, '2');
  assert.equal(fields.heading, 'भाष्यम्');
  assert.match(fields.title, /\[k[0-9a-f]{8}\]$/);
  const form = readFileSync(new URL('../../.github/ISSUE_TEMPLATE/correction.yml', import.meta.url), 'utf8');
  const ids = [...form.matchAll(/^\s+id: (\w+)$/gm)].map((m) => m[1]);
  for (const key of Object.keys(fields)) if (key !== 'title') assert.ok(ids.includes(key), key);
});

test('correction page links round-trip', () => {
  const r = parseRoute(href.fix({ g: 'demo', p: JSON.stringify(['सू१']), s: '2', k: 'variant', f: 'अ' }));
  assert.deepEqual(r, { name: 'fix', g: 'demo', p: ['सू१'], s: 2, k: 'variant', f: 'अ', r: '' });
  assert.deepEqual(parseRoute(href.help()), { name: 'help' });
});

test('every interface language has the same strings', () => {
  const keys = Object.keys(STRINGS.en).sort();
  for (const lang of Object.keys(STRINGS)) assert.deepEqual(Object.keys(STRINGS[lang]).sort(), keys, lang);
});

test('the guide is in Sanskrit, Hindi, Kannada and English, in that order', () => {
  assert.deepEqual(GUIDES.map((g) => g.lang), ['sa', 'hi', 'kn', 'en']);
  const shape = (g) => g.sections.map((s) => Object.keys(s).join());
  for (const g of GUIDES) assert.deepEqual(shape(g), shape(GUIDES[3]), g.lang);
});
