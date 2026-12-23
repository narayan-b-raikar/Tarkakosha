// Text folding for the search index and for queries: the same rules as the
// website's own search (site/assets/js/translit.js), and one byte for each
// character, so that the database has a third of the text to look through.
import { foldIndic, foldRoman, hasDevanagari, hasKannada } from '../../site/assets/js/translit.js';

export { foldIndic, foldRoman };

/** Devanagari letters become the bytes 80-FF and ASCII stays as it is. Any other
 *  character is written 02 hex 03, which no other text can produce, so a match in
 *  the bytes is always a match in the text. */
export function toBytes(text) {
  const out = [];
  for (const ch of String(text)) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x900 && cp <= 0x97f) out.push(cp - 0x900 + 0x80);
    else if (cp >= 0x20 && cp < 0x7f) out.push(cp);
    else {
      out.push(2);
      for (const d of cp.toString(16)) out.push(d.charCodeAt(0));
      out.push(3);
    }
  }
  return Uint8Array.from(out);
}

export const isIndic = (q) => hasDevanagari(q) || hasKannada(q);

export const MAX_WORDS = 8;

/** The words of a query, folded; every one of them has to be found. */
export function queryWords(query) {
  const q = String(query || '').normalize('NFC').trim().slice(0, 200);
  const indic = isIndic(q);
  const words = (indic ? foldIndic(q) : foldRoman(q)).split(' ').filter(Boolean);
  return { indic, words: [...new Set(words)].slice(0, MAX_WORDS), phrase: words.join(' ') };
}
