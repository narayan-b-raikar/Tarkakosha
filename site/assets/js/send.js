// Sending a change to GitHub without a server of our own: the website opens
// GitHub's issue page with everything filled in, the reader presses "Create",
// and .github/workflows/contribution.yml makes a pull request of it.
//
// A link can only be so long. Devanagari grows ninefold in a link, so the change
// itself travels packed (deflated, in letters that a link carries as they are) and
// is written out for reading as far as there is room.

/** GitHub sends a reader who is not signed in to its sign-in page, with the whole
 *  link inside another link. Seen in December 2026: it keeps the way back up to
 *  about 7,650 letters of that, and beyond them silently forgets it. */
export const MAX_LINK = 7300;

/** Whether the filled-in page also survives the reader's signing in. */
export const fits = (url) => encodeURIComponent(url).length <= MAX_LINK;

export function formUrl(site, template, fields) {
  const params = new URLSearchParams({ template });
  for (const [k, v] of Object.entries(fields)) if (v) params.set(k, v);
  return `https://github.com/${site.repo}/issues/new?${params}`;
}

const base64url = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** "z1." and the deflated JSON; "j1." and the JSON as it is where the browser
 *  can't deflate. tools/issue_to_content.py unpacks it. */
export async function pack(change) {
  const bytes = new TextEncoder().encode(JSON.stringify(change));
  let stream;
  try { stream = new CompressionStream('deflate-raw'); } catch { return `j1.${base64url(bytes)}`; }
  const packed = await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
  return `z1.${base64url(new Uint8Array(packed))}`;
}

/** The changes for reading on GitHub, old and new words one below the other. */
export function writtenOut(change) {
  const pair = (a, b) => `वर्तमानः पाठः: ${a}\nशुद्धः पाठः: ${b || '(—)'}`;
  if (change.edits) return change.edits.map((e) => pair(e.find.trim(), e.replace.trim())).join('\n\n');
  return '';
}

/** What to open for a change: { url, packed }. packed is set only when the change
 *  is too long for any link; the reader then pastes it into the last field. */
export async function sendLink(site, { title, place, change }) {
  const data = await pack(change);
  const url = (changes, d) => formUrl(site, 'website.yml', { title, place, changes, data: d });
  const words = writtenOut(change);
  const rest = '… (सर्वाणि परिवर्तनानि प्रेष्यन्ते; all changes are sent)';
  if (words && fits(url(words, data))) return { url: url(words, data), packed: '' };
  // As much as there is room for, at least a line of it.
  const letters = [...words];
  for (let n = Math.min(letters.length, 400); n >= 50; n -= 50) {
    const u = url(`${letters.slice(0, n).join('')}${rest}`, data);
    if (fits(u)) return { url: u, packed: '' };
  }
  if (fits(url('', data))) return { url: url('', data), packed: '' };
  return { url: url('', ''), packed: data };
}

/** The packed change to paste by hand, with a button that copies it. */
export function pasteBox({ h, t, announce, packed, id }) {
  const box = h('textarea', { id, rows: '4', readonly: true, class: 'packed', spellcheck: 'false' });
  box.value = packed;
  const copy = h('button', { type: 'button', class: 'btn' }, t('copy_packed'));
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(packed); announce(t('packed_copied')); } catch { box.focus(); box.select(); announce(t('packed_select')); }
  });
  return h('div', { class: 'paste-box' }, h('p', {}, t('packed_why')), h('p', {}, copy),
    h('label', { for: id }, t('packed_label')), box);
}
