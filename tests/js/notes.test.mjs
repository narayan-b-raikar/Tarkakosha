// Footnote markers in a part's text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitNoteMarks, stripNoteMarks } from '../../site/assets/js/notes.js';

test('markers split a line into text and note numbers', () => {
  assert.deepEqual(splitNoteMarks('पदम्[^1] इति[^12]।'), ['पदम्', { note: 1 }, ' इति', { note: 12 }, '।']);
  assert.deepEqual(splitNoteMarks('[^2]'), [{ note: 2 }]);
  assert.deepEqual(splitNoteMarks('न [^x] किञ्चित्'), ['न [^x] किञ्चित्']);
});

test('markers can be removed', () => {
  assert.equal(stripNoteMarks('पदम्[^1] इति[^12]।'), 'पदम् इति।');
});
