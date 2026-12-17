// The home page groups commentaries with their main work.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupWorks, editionsOf, workName } from '../../site/assets/js/home.js';
import { parseRoute, href } from '../../site/assets/js/ui.js';

const catalog = {
  categories: [
    { id: 'a', granthas: [{ id: 'x', name_sa: 'क' }] },
    { id: 'b', granthas: [
      { id: 't1', name_sa: 'तर्कसङ्ग्रहः (दीपिकासहितः)', work_sa: 'तर्कसङ्ग्रहः' },
      { id: 'm', name_sa: 'मुक्तावली' },
      { id: 't2', name_sa: 'तर्कसङ्ग्रहः (न्यायबोधिनीसहितः)', work_sa: 'तर्कसङ्ग्रहः' },
    ] },
  ],
};

test('commentaries are listed once, under their main work', () => {
  const works = groupWorks(catalog.categories[1].granthas);
  assert.deepEqual(works.map((w) => w.name), ['तर्कसङ्ग्रहः', 'मुक्तावली']);
  assert.deepEqual(works[0].granthas.map((g) => g.id), ['t1', 't2']);
});

test('a work page finds every text of that work', () => {
  assert.deepEqual(editionsOf(catalog, 'तर्कसङ्ग्रहः').map((g) => g.id), ['t1', 't2']);
  assert.equal(workName({ name_sa: 'क' }), 'क');
});

test('work pages have their own address', () => {
  assert.deepEqual(parseRoute(href.work('तर्कसङ्ग्रहः')), { name: 'work', id: 'तर्कसङ्ग्रहः' });
});

test('pages of results have their own address', () => {
  assert.deepEqual(parseRoute(href.kosha('न्याय', 3)), { name: 'kosha', q: 'न्याय', n: 3 });
  assert.deepEqual(parseRoute(href.search('न्याय')), { name: 'search', q: 'न्याय', c: 'all', n: 1 });
});
