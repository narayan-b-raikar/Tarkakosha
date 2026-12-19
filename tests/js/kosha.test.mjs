import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderKosha } from '../../site/assets/js/data.js';

const r = (g, p, t = 'पाठः') => ({ row: { g, p, t }, words: [] });

test('headings come before the body of the texts', () => {
  const found = [
    r('nyayabhashyam', ['अध्यायः', 'सूत्रम्–१'], 'अत्र व्याप्तिः उच्यते'),
    r('tarkasangrahah', ['अनुमानखण्डः', 'व्याप्तिः']),
    r('nyayakoshah', ['व', 'वह्निः'], 'व्याप्तिः इति'),
    r('nyayakoshah', ['व', 'व्याप्तिः']),
    r('nyayakoshah', ['व', 'व्याप्तिग्रहः']),
    r('nyayabhashyam', ['व्याप्तिप्रकरणम्', 'सूत्रम्–२'], 'पाठः'),
  ];
  const out = orderKosha(found, ['nyayakoshah'], 'व्याप्ति');
  assert.deepEqual(out.map((x) => [x.row.g, x.row.p.at(-1), x.tier]), [
    ['nyayakoshah', 'व्याप्तिः', 0],
    ['nyayakoshah', 'व्याप्तिग्रहः', 0],
    ['tarkasangrahah', 'व्याप्तिः', 0],
    ['nyayabhashyam', 'सूत्रम्–२', 1],
    ['nyayakoshah', 'वह्निः', 2],
    ['nyayabhashyam', 'सूत्रम्–१', 2],
  ]);
  assert.equal(out[0].kosha, true);
  assert.equal(out[2].kosha, false);
});

test('an empty glossary entry is left out', () => {
  const out = orderKosha([r('nyayakoshah', ['व', 'व्याप्तिः'], ' ')], ['nyayakoshah'], 'व्याप्ति');
  assert.equal(out.length, 0);
});

test('only the first ten heading matches stand in the first group', () => {
  const found = Array.from({ length: 13 }, (_, i) => r('nyayakoshah', ['व', `व्याप्तिः (${i})`]));
  found.push(r('tarkasangrahah', ['क', 'ख'], 'व्याप्तिः'));
  const out = orderKosha(found, ['nyayakoshah'], 'व्याप्ति');
  assert.equal(out.filter((x) => x.group === 0).length, 10);
  assert.deepEqual(out.slice(10).map((x) => x.tier), [0, 0, 0, 2]);
  assert.ok(out.slice(10).every((x) => x.group === 1));
});
