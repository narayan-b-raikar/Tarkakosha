// Correcting a text where it stands: what is sent must give back exactly what
// the reader wrote, whatever they changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editsBetween, checkText, editScript, asKept } from '../../site/assets/js/edit.js';
import { STRINGS } from '../../site/assets/js/i18n.js';
import { GUIDES, SERVER_GUIDES, guidesFor } from '../../site/assets/js/help.js';

const count = (text, find) => { let n = 0; for (let at = text.indexOf(find); at >= 0; at = text.indexOf(find, at + 1)) n += 1; return n; };

/** As tools/content.py does it: every place found in the old text. */
function apply(text, edits) {
  const places = edits.map((e) => {
    assert.equal(count(text, e.find), 1, `once: ${JSON.stringify(e.find)}`);
    const at = text.indexOf(e.find);
    return [at, at + e.find.length, e.replace];
  }).sort((a, b) => a[0] - b[0]);
  places.forEach((p, i) => { if (i) assert.ok(places[i - 1][1] <= p[0], 'no overlap'); });
  return places.reverse().reduce((s, [a, b, r]) => s.slice(0, a) + r + s.slice(b), text);
}

test('one changed word is sent with the words beside it', () => {
  const before = 'प्रमाणं प्रमेयं संशयः प्रयोजनं दृष्टान्तः';
  const after = before.replace('संशयः', 'संशय');
  assert.deepEqual(editsBetween(before, after), [{ find: 'प्रमेयं संशयः प्रयोजनं', replace: 'प्रमेयं संशय प्रयोजनं' }]);
});

test('a repeated word takes more words along until it stands once', () => {
  const before = 'च घटः च घटः च घटः पटः च घटः च घटः च';
  const after = 'च घटः च घटः च घटं पटः च घटः च घटः च';
  assert.equal(apply(before, editsBetween(before, after)), after);
});

test('any change is given back exactly', () => {
  let seed = 11;
  // mulberry32
  const rnd = (n) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) % n;
  };
  const words = ['च', 'घटः', 'न', 'पटः', 'तु', 'अनुमानम्', 'व्याप्तिः', 'इति'];
  for (let round = 0; round < 3000; round += 1) {
    const list = Array.from({ length: 1 + rnd(60) }, () => words[rnd(words.length)]);
    const before = list.join(' ').replace(/(इति) /g, () => (rnd(3) ? '$1 ' : '$1\n\n').replace('$1', 'इति'));
    const chars = before.split(/(\s+)/);
    for (let k = 0; k < 1 + rnd(5); k += 1) {
      const at = rnd(chars.length);
      const what = rnd(4);
      if (what === 0) chars.splice(at, 1);
      else if (what === 1) chars.splice(at, 0, ` ${words[rnd(words.length)]} `);
      else if (what === 2) chars[at] = words[rnd(words.length)];
      else chars[at] = '';
    }
    const after = chars.join('');
    if (after === before) continue;
    assert.equal(apply(before, editsBetween(before, after)), after);
  }
});

test('what can not be sent is said before sending', () => {
  assert.equal(checkText('अ इ', 'अ इ'), 'err_no_change');
  assert.equal(checkText('अ[^1] इ', 'अ इ'), 'err_marks');
  assert.equal(checkText('अ इ', `अ ${'क'.repeat(6000)}`), 'err_too_much');
  assert.equal(checkText('अ इ', 'अ उ'), '');
});

test('Kannada script is offered only when nothing is lost by it', () => {
  assert.equal(editScript('घटः पटः।', 'knda'), 'knda');
  assert.equal(editScript('ॐ घटः', 'knda'), 'deva');
  assert.equal(editScript('घटः', 'iast'), 'deva');
  assert.equal(asKept('ಘಟಃ\r\nಪಟಃ  \n'), 'घटः\nपटः');
});

test('every language has the words of the server version', () => {
  const keys = (l) => Object.keys(STRINGS[l]).sort();
  for (const k of keys('en')) for (const l of ['sa', 'kn']) assert.ok(STRINGS[l][k], `${l}: ${k}`);
  for (const g of guidesFor({ mode: 'server' })) {
    assert.ok(SERVER_GUIDES[g.lang]);
    assert.doesNotMatch(JSON.stringify(g), /GitHub/i, g.lang);
    assert.equal(g.sections.length, 8);
  }
  assert.equal(guidesFor({ mode: 'static' }), GUIDES);
});

test('the guides quote the buttons as they are named', () => {
  const lang = { sa: 'sa', hi: 'sa', kn: 'kn', en: 'en' };
  for (const g of guidesFor({ mode: 'server' })) {
    const text = JSON.stringify(g);
    for (const key of ['send_code', 'send_correction', 'account', 'edit_other']) assert.ok(text.includes(STRINGS[lang[g.lang]][key]), `${g.lang}: ${key}`);
  }
});
