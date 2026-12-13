// Script conversion and search folding for Sanskrit text.
// Content is stored in Devanagari; readers can see it in Kannada script or IAST.

const VIRAMA = '्';
const NUKTA = '़';

const VOWELS = {
  'अ': 'a', 'आ': 'ā', 'इ': 'i', 'ई': 'ī', 'उ': 'u', 'ऊ': 'ū', 'ऋ': 'ṛ', 'ॠ': 'ṝ',
  'ऌ': 'ḷ', 'ॡ': 'ḹ', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऎ': 'e', 'ऒ': 'o',
};
const MATRAS = {
  'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ',
  'ॣ': 'ḹ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॆ': 'e', 'ॊ': 'o',
};
const CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ṅ', 'च': 'c', 'छ': 'ch', 'ज': 'j',
  'झ': 'jh', 'ञ': 'ñ', 'ट': 'ṭ', 'ठ': 'ṭh', 'ड': 'ḍ', 'ढ': 'ḍh', 'ण': 'ṇ', 'त': 't',
  'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh',
  'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'ḻ', 'व': 'v', 'श': 'ś', 'ष': 'ṣ',
  'स': 's', 'ह': 'h',
};
const OTHERS = { 'ं': 'ṃ', 'ः': 'ḥ', 'ँ': 'm̐', 'ऽ': "'", 'ॐ': 'oṃ', '।': '|', '॥': '||' };

const DEVA_START = 0x0900;
const DEVA_END = 0x097f;
const KNDA_OFFSET = 0x0c80 - 0x0900;

// Kannada code points that exist (so we never produce an unassigned character).
const KNDA_RANGES = [
  [0x0c80, 0x0c8c], [0x0c8e, 0x0c90], [0x0c92, 0x0ca8], [0x0caa, 0x0cb3], [0x0cb5, 0x0cb9],
  [0x0cbc, 0x0cc4], [0x0cc6, 0x0cc8], [0x0cca, 0x0ccd], [0x0cd5, 0x0cd6], [0x0cdd, 0x0cde],
  [0x0ce0, 0x0ce3], [0x0ce6, 0x0cef], [0x0cf1, 0x0cf3],
];
const kndaExists = (cp) => KNDA_RANGES.some(([a, b]) => cp >= a && cp <= b);

export const SCRIPTS = ['deva', 'knda', 'iast'];

export function devaToIast(text) {
  const chars = Array.from(String(text ?? '').normalize('NFC'));
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch] !== undefined) {
      out += CONSONANTS[ch];
      let j = i + 1;
      while (chars[j] === NUKTA) j++;
      const next = chars[j];
      if (next === VIRAMA) { i = j; continue; }
      if (MATRAS[next] !== undefined) { out += MATRAS[next]; i = j; continue; }
      out += 'a';
      i = j - 1;
      continue;
    }
    if (VOWELS[ch] !== undefined) out += VOWELS[ch];
    else if (OTHERS[ch] !== undefined) out += OTHERS[ch];
    else if (ch >= '०' && ch <= '९') out += String(ch.codePointAt(0) - 0x0966);
    else if (ch === VIRAMA || ch === NUKTA || ch === '‌' || ch === '‍') { /* skip */ }
    else out += ch;
  }
  return out;
}

export function devaToKnda(text) {
  let out = '';
  for (const ch of String(text ?? '')) {
    const cp = ch.codePointAt(0);
    if (ch === 'ॐ') { out += 'ಓಂ'; continue; }
    if (ch === '।' || ch === '॥') { out += ch; continue; }
    if (cp >= DEVA_START && cp <= DEVA_END && kndaExists(cp + KNDA_OFFSET)) {
      out += String.fromCodePoint(cp + KNDA_OFFSET);
    } else out += ch;
  }
  return out;
}

export function kndaToDeva(text) {
  let out = '';
  for (const ch of String(text ?? '')) {
    const cp = ch.codePointAt(0);
    if (kndaExists(cp)) {
      let d = String.fromCodePoint(cp - KNDA_OFFSET);
      // Kannada short e/o have no place in Sanskrit; use the usual Devanagari letters.
      d = { 'ऎ': 'ए', 'ऒ': 'ओ', 'ॆ': 'े', 'ॊ': 'ो' }[d] || d;
      out += d;
    } else out += ch;
  }
  return out;
}

export function hasKannada(text) { return /[ಀ-೿]/.test(text); }
export function hasDevanagari(text) { return /[ऀ-ॿ]/.test(text); }

/** Show Devanagari text in the reader's chosen script. */
export function toScript(text, script) {
  if (!text) return text ?? '';
  if (script === 'knda') return devaToKnda(text);
  if (script === 'iast') return hasDevanagari(text) ? devaToIast(text) : text;
  return text;
}

/** BCP 47 language tag for Sanskrit shown in a script (for screen readers). */
export function langFor(script) {
  return { deva: 'sa', knda: 'sa-Knda', iast: 'sa-Latn' }[script] || 'sa';
}

/** Loose Roman form: 'Nyāya', 'nyaya', 'nyAya', 'nyaaya' all become 'nyaya'. */
export function foldRoman(text) {
  let s = devaToIast(kndaToDeva(String(text ?? ''))).toLowerCase();
  s = s.replace(/[ṛṝ]/g, 'ri').replace(/[ḷḹ]/g, 'li');
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return s
    .replace(/sh/g, 's').replace(/z/g, 's').replace(/w/g, 'v')
    .replace(/aa/g, 'a').replace(/ii|ee/g, 'i').replace(/uu|oo/g, 'u')
    .replace(/rii?/g, 'ri')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Devanagari form used for matching: Kannada script input becomes Devanagari. */
export function foldIndic(text) {
  return kndaToDeva(String(text ?? '')).normalize('NFC')
    .replace(/[‌‍]/g, '')
    .replace(/ँ/g, 'ं')
    .replace(/[।॥|,.;:!?"'()[\]{}\-–—]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

/** Short ASCII id from a Sanskrit name, same rules as tools/translit.py. */
export function slugify(name, fallback = 'item') {
  let s = devaToIast(kndaToDeva(String(name ?? ''))).toLowerCase();
  s = s.replace(/[ṛṝ]/g, 'ri').replace(/[ḷḹ]/g, 'li');
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
  return s.slice(0, 60) || fallback;
}
