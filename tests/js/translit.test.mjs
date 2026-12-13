// Run with: node --test tests/js/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  devaToIast, devaToKnda, kndaToDeva, foldRoman, foldIndic, slugify, toScript, langFor,
} from '../../site/assets/js/translit.js';

test('Devanagari to IAST', () => {
  assert.equal(devaToIast('न्यायसूत्राणि'), 'nyāyasūtrāṇi');
  assert.equal(devaToIast('प्रथमोऽध्यायः'), "prathamo'dhyāyaḥ");
  assert.equal(devaToIast('तत्त्वज्ञानान्निःश्रेयसाधिगमः'), 'tattvajñānānniḥśreyasādhigamaḥ');
  assert.equal(devaToIast('सूत्रम्–१'), 'sūtram–1');
});

test('Devanagari to Kannada and back', () => {
  assert.equal(devaToKnda('न्यायः'), 'ನ್ಯಾಯಃ');
  assert.equal(devaToKnda('प्रथमोऽध्यायः।'), 'ಪ್ರಥಮೋಽಧ್ಯಾಯಃ।');
  assert.equal(devaToKnda('ॐ'), 'ಓಂ');
  assert.equal(kndaToDeva('ನ್ಯಾಯಃ'), 'न्यायः');
  assert.equal(kndaToDeva('ಎಲ್ಲ'), 'एल्ल');
  const text = 'प्रमाणप्रमेयसंशयप्रयोजनदृष्टान्तसिद्धान्त';
  assert.equal(kndaToDeva(devaToKnda(text)), text);
});

test('search folding', () => {
  for (const q of ['nyaya', 'nyAya', 'nyāya', 'Nyaaya', 'न्याय', 'ನ್ಯಾಯ']) {
    assert.equal(foldRoman(q), 'nyaya', q);
  }
  assert.equal(foldRoman('shabda'), foldRoman('शब्द'));
  assert.equal(foldIndic('ನ್ಯಾಯಃ'), 'न्यायः');
  assert.equal(foldIndic('सूत्रम्।  १'), 'सूत्रम् १');
});

test('slugs match the Python tools', () => {
  assert.equal(slugify('न्यायसूत्राणि'), 'nyayasutrani');
  assert.equal(slugify('तर्कसङ्ग्रहः'), 'tarkasangrahah');
  assert.equal(slugify('!!!', 'x'), 'x');
});

test('script choice and language tags', () => {
  assert.equal(toScript('न्यायः', 'deva'), 'न्यायः');
  assert.equal(toScript('न्यायः', 'knda'), 'ನ್ಯಾಯಃ');
  assert.equal(toScript('Nyaya', 'iast'), 'Nyaya');
  assert.equal(langFor('knda'), 'sa-Knda');
  assert.equal(langFor('iast'), 'sa-Latn');
});
