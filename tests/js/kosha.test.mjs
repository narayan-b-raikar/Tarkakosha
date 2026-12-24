import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderKosha, movedPath } from '../../site/assets/js/data.js';

const r = (g, p, t = 'पाठः') => ({ row: { g, p, t }, words: [] });

test('glossaries first, then the headings of texts, never the body', () => {
  const found = [
    r('nyayabhashyam', ['अध्यायः', 'सूत्रम्–१'], 'अत्र व्याप्तिः उच्यते'),
    r('tarkasangrahah', ['अनुमानखण्डः', 'व्याप्तिः']),
    r('nyayakoshah', ['व', 'वह्निः'], 'व्याप्तिः इति'),
    r('nyayakoshah', ['व', 'व्याप्तिग्रहः']),
    r('nyayakoshah', ['व', 'व्याप्तिः']),
    r('nyayabhashyam', ['व्याप्तिप्रकरणम्', 'सूत्रम्–२'], 'पाठः'),
    r('nyayabhashyam', ['व्याप्तिप्रकरणम्', 'सूत्रम्–३'], 'पाठः'),
  ];
  const out = orderKosha(found, ['nyayakoshah'], 'व्याप्ति');
  assert.deepEqual(out.map((x) => [x.row.g, x.row.p.join('/'), x.group]), [
    ['nyayakoshah', 'व/व्याप्तिः', 0],
    ['nyayakoshah', 'व/व्याप्तिग्रहः', 0],
    ['tarkasangrahah', 'अनुमानखण्डः/व्याप्तिः', 1],
    ['nyayabhashyam', 'व्याप्तिप्रकरणम्', 1],
  ]);
  assert.equal(out[0].kosha, true);
  assert.equal(out[2].kosha, false);
});

test('an empty glossary entry is left out', () => {
  const out = orderKosha([r('nyayakoshah', ['व', 'व्याप्तिः'], ' ')], ['nyayakoshah'], 'व्याप्ति');
  assert.equal(out.length, 0);
});

test('an old address is found in the list of moved passages', () => {
  const g = { moved: [{ from: ['अ', 'वाक्यम्–१'], to: ['अ'] }] };
  assert.deepEqual(movedPath(g, ['अ', 'वाक्यम्–१']), ['अ']);
  assert.equal(movedPath(g, ['अ', 'वाक्यम्–२']), null);
  assert.equal(movedPath({}, ['अ']), null);
});
