// Correcting a part of a passage where it stands. The reader changes the text
// itself; what differs is found here, so that nobody has to write the wrong words
// out a second time. On the published site GitHub opens with the change filled in
// (send.js); with tools/serve.py it is saved into content/ at once.
import { h, announce } from './util.js';
import { t, tx, contentLang, settings, href } from './ui.js';
import { postChange } from './data.js';
import { devaToKnda, kndaToDeva, hasKannada } from './translit.js';
import { sendLink, pasteBox } from './send.js';
import { passageToken } from './fix.js';

const MAX_WORDS = 5000;
const MAX_EDITS = 60;

/** Whether the words stand at one place only; places that overlap count too
 *  ("च च" stands twice in "च च च"). */
const once = (text, find) => {
  const at = text.indexOf(find);
  return at >= 0 && text.indexOf(find, at + 1) < 0;
};

/** Shortest list of [a0, a1, b0, b1]: a[a0..a1) becomes b[b0..b1). */
function changedRanges(a, b, most = 600) {
  let s = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s += 1;
  let e = 0;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e += 1;
  const n = a.length - s - e;
  const m = b.length - s - e;
  if (!n && !m) return [];
  if (!n || !m) return [[s, s + n, s, s + m]];
  // Myers' algorithm on the middle; a text changed nearly everywhere is one range.
  const trace = [];
  const v = new Map([[1, 0]]);
  let found = -1;
  for (let d = 0; d <= Math.min(n + m, most) && found < 0; d += 1) {
    trace.push(new Map(v));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v.get(k - 1) < v.get(k + 1)) ? v.get(k + 1) : v.get(k - 1) + 1;
      while (x < n && x - k < m && a[s + x] === b[s + x - k]) x += 1;
      v.set(k, x);
      if (x >= n && x - k >= m) { found = d; break; }
    }
  }
  if (found < 0) return [[s, s + n, s, s + m]];
  const out = [];
  let [x, y] = [n, m];
  for (let d = found; d > 0; d -= 1) {
    const w = trace[d];
    const k = x - y;
    const down = k === -d || (k !== d && w.get(k - 1) < w.get(k + 1));
    const pk = down ? k + 1 : k - 1;
    const px = w.get(pk);
    const py = px - pk;
    const [cx, cy] = down ? [px, py + 1] : [px + 1, py];
    // From (cx, cy) to (x, y) the two texts agree; the step before it differs.
    const last = out[out.length - 1];
    if (last && last[0] === s + cx && last[2] === s + cy) { last[0] = s + px; last[2] = s + py; }
    else out.push([s + px, s + cx, s + py, s + cy]);
    [x, y] = [px, py];
  }
  return out.reverse();
}

/** The changes between two versions of a text as [{ find, replace }]: the words
 *  of each stand exactly once in the old text (words beside them are taken along
 *  until they do), and no two changes touch the same words. */
export function editsBetween(before, after) {
  const words = (s) => s.split(/(\s+)/).filter((x) => x !== '');
  const a = words(before);
  const b = words(after);
  const ranges = changedRanges(a, b);
  const text = (list, from, to) => list.slice(from, to).join('');
  // Take one more word along on each side. Between two changes the texts agree,
  // so both ends move by the same number; a change that reaches the next one
  // becomes one with it.
  const grow = (i) => {
    const r = ranges[i];
    const before = ranges[i - 1];
    const left = Math.min(2, r[0] - (before ? before[1] : 0), r[2] - (before ? before[3] : 0));
    const next = ranges[i + 1];
    const right = Math.min(2, (next ? next[0] : a.length) - r[1], (next ? next[2] : b.length) - r[3]);
    r[0] -= left; r[2] -= left; r[1] += right; r[3] += right;
    if (next && r[1] === next[0]) { r[1] = next[1]; r[3] = next[3]; ranges.splice(i + 1, 1); }
    if (before && before[1] === r[0]) { before[1] = r[1]; before[3] = r[3]; ranges.splice(i, 1); return i - 1; }
    return i;
  };
  // One word on each side also shows the owner where the change stands.
  for (let i = 0; i < ranges.length; i += 1) i = grow(i);
  for (let i = 0; i < ranges.length; i += 1) {
    for (;;) {
      const r = ranges[i];
      const find = text(a, r[0], r[1]);
      if ((r[0] === 0 && r[1] === a.length) || (find.trim() && once(before, find))) break;
      i = grow(i);
    }
  }
  return ranges.map((r) => ({ find: text(a, r[0], r[1]), replace: text(b, r[2], r[3]) }));
}

const marks = (s) => (s.match(/\[\^[0-9]+\]/g) || []).join(' ');

/** Why a changed text can't be sent: a message key, or '' when it can. */
export function checkText(before, after) {
  if (after === before) return 'err_no_change';
  if (marks(before) !== marks(after)) return 'err_marks';
  const edits = editsBetween(before, after);
  if (edits.length > MAX_EDITS || edits.some((e) => e.find.length > MAX_WORDS || e.replace.length > MAX_WORDS)) return 'err_too_much';
  return '';
}

/** The script to correct in: Kannada script only when every letter of the text
 *  comes back the same from it. */
export function editScript(text, script) {
  return script === 'knda' && kndaToDeva(devaToKnda(text)) === text ? 'knda' : 'deva';
}

/** What the reader wrote, as it is kept in the texts. */
export function asKept(value) {
  const s = String(value).normalize('NFC').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  return hasKannada(s) ? kndaToDeva(s) : s;
}

const DRAFTS = 'tarkakosha.draft.';
const drafts = {
  get: (k) => { try { return sessionStorage.getItem(DRAFTS + k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(DRAFTS + k, v); } catch { /* private mode */ } },
  drop: (k) => { try { sessionStorage.removeItem(DRAFTS + k); } catch { /* private mode */ } },
};

let uid = 0;

/** Correcting one part. The page shows nothing for it under the part itself: the
 *  button stands in the editing menu at the end of the page, and the edit box
 *  opens in place of the part's text (bodyEl) when it is pressed.
 *  part = { grantha_id, title, path, part, heading, text, viewPath };
 *  site = data/site.json; reload shows the page again after a local save;
 *  reveal shows a part the reader has hidden and returns what hides it again.
 *  Returns { box, button, take }: box goes after bodyEl, button into the menu,
 *  and take notes the words selected in the text (to be called before a press
 *  can drop the selection). */
export function editHere(part, bodyEl, site, reload, reveal = () => () => {}) {
  const name = part.heading ? tx(part.heading) : t('this_part');
  const box = h('div', { class: 'edit-here' });
  const open = h('button', { type: 'button', class: 'btn btn-quiet btn-small edit-open' }, t('correct_this', { name }));
  let form = null;
  let conceal = null;
  if (part.heading) open.lang = contentLang();
  let words = '';
  const take = () => {
    const sel = window.getSelection?.();
    if (sel && sel.anchorNode && bodyEl.contains(sel.anchorNode)) words = sel.toString().trim();
  };
  open.addEventListener('pointerdown', take);
  open.addEventListener('keydown', take);
  open.addEventListener('click', () => {
    // Pressed again while the box is open: go back to it.
    if (form) { form.querySelector('textarea').focus(); return; }
    conceal = reveal();
    bodyEl.hidden = true;
    form = editForm(part, name, words, site, (result) => {
      form.remove();
      form = null;
      words = '';
      bodyEl.hidden = false;
      if (result === 'saved') reload();
      else if (result) { box.append(result); result.focus(); } else { conceal(); open.focus(); }
    });
    box.querySelector('.result')?.remove();
    box.append(form);
    form.begin();
  });
  return { box, button: open, take };
}

function editForm(part, name, words, site, done) {
  const local = site.mode === 'local';
  uid += 1;
  const id = (x) => `edit-${uid}-${x}`;
  const key = `${part.grantha_id}|${JSON.stringify(part.path)}|${part.part}`;
  const script = editScript(part.text, settings.script);
  const show = (s) => (script === 'knda' ? devaToKnda(s) : s);
  const lang = script === 'knda' ? 'sa-Knda' : 'sa';
  const errorBox = h('p', { class: 'field-error', id: id('error'), role: 'alert' });
  const area = h('textarea', {
    id: id('text'), rows: String(Math.min(24, Math.max(5, Math.ceil(part.text.length / 70)))), lang,
    'aria-describedby': id('hint'), spellcheck: 'false', autocapitalize: 'off', class: 'edit-text',
  });
  const note = h('textarea', { id: id('note'), rows: '2', maxlength: '500' });
  const send = h('button', { type: 'submit', class: 'btn btn-primary' }, t(local ? 'fx_save' : 'edit_send'));
  const cancel = h('button', { type: 'button', class: 'btn btn-quiet' }, t('ed_cancel'));
  const form = h('form', { class: 'editor edit-form', novalidate: true, 'aria-label': t('correct_this', { name }) },
    h('label', { for: id('text') }, t('edit_label', { name })),
    h('p', { class: 'hint', id: id('hint') }, t('edit_hint')), area,
    local ? null : [h('p', { class: 'hint' }, t('edit_needs'), ' ',
      h('a', { href: 'https://github.com/signup', target: '_blank', rel: 'noopener' }, t('fx_signup')), ' · ',
      h('a', { href: href.help() }, t('fx_guide_link'))),
    h('label', { for: id('note') }, t('fx_note')), note],
    errorBox,
    h('div', { class: 'row-actions submit-row' }, send, cancel));
  const fail = (message) => {
    errorBox.textContent = message;
    area.setAttribute('aria-invalid', 'true');
    area.setAttribute('aria-describedby', `${id('error')} ${id('hint')}`);
    area.focus();
  };

  form.begin = () => {
    const kept = drafts.get(key);
    let start = show(part.text);
    if (kept) {
      try { const d = JSON.parse(kept); if (d.from === part.text) start = d.now; } catch { /* not ours */ }
    }
    area.value = start;
    area.focus();
    const at = words ? area.value.indexOf(words) : -1;
    if (at >= 0) area.setSelectionRange(at, at + words.length); else area.setSelectionRange(0, 0);
    if (start !== show(part.text)) announce(t('draft_back'));
  };
  area.addEventListener('input', () => drafts.set(key, JSON.stringify({ from: part.text, now: area.value })));
  cancel.addEventListener('click', () => { drafts.drop(key); done(false); });

  let busy = false;
  async function submit() {
    if (busy) return;
    errorBox.textContent = '';
    area.removeAttribute('aria-invalid');
    const after = asKept(area.value);
    // The text goes to Kannada script and back without a change (editScript).
    const problem = checkText(part.text, after);
    if (problem) { fail(t(problem)); return; }
    busy = true;
    send.disabled = true;
    const change = {
      kind: 'correction', grantha_id: part.grantha_id, path: part.path, part: part.part,
      heading: part.heading, edits: editsBetween(part.text, after),
    };
    try {
      if (local) {
        const msg = await postChange({ action: 'correct', correction: change });
        drafts.drop(key);
        announce(t('saved', { msg }));
        done('saved');
        return;
      }
      if (note.value.trim()) change.note = note.value.trim();
      const place = [part.title, ...part.viewPath].join(' › ');
      const { url, packed } = await sendLink(site, {
        title: `संशोधनम्: ${place} [${passageToken(part.grantha_id, part.viewPath)}]`, place, change,
      });
      // What was written stays kept in this tab: GitHub does not tell us whether
      // the reader pressed "Create" there.
      if (!packed) window.open(url, '_blank', 'noopener');
      done(h('div', { class: 'result', tabindex: '-1' },
        packed ? [pasteBox({ h, t, announce, packed, id: id('packed') }),
          h('p', {}, h('a', { href: url, target: '_blank', rel: 'noopener' }, t('open_github_now')))]
          : [h('p', {}, t('edit_sent')), h('p', {}, h('a', { href: url, target: '_blank', rel: 'noopener' }, t('open_github')))]));
    } catch (err) {
      fail(err.message);
    } finally {
      busy = false;
      send.disabled = false;
    }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  return form;
}
