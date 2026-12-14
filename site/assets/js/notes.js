// Footnotes: the text marks a note with [^1], [^2], ... counted within its part.

const MARK_RE = /\[\^([0-9]{1,4})\]/g;

/** Split one line into text pieces and note numbers: ["a", {note: 1}, "b"]. */
export function splitNoteMarks(line) {
  const out = [];
  let last = 0;
  for (const m of String(line).matchAll(MARK_RE)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    out.push({ note: Number(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** The text without its note markers. */
export function stripNoteMarks(text) {
  return String(text).replace(MARK_RE, '');
}
