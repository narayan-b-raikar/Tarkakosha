// Tarkakosha: the simple correction form.
//
// One small change to one passage: correct a few words, add a variant reading,
// set the proofreading status, or report an error.  On the published site the
// form opens GitHub's issue page with every field filled in; the contributor
// signs in to GitHub and presses Create, and a workflow applies the change.
// When run with tools/serve.py the change is saved straight into content/.
import { h, announce, passageToken } from './util.js';
import { t, tx, contentLang, href } from './ui.js';
import {
  loadGrantha, loadPage, findGranthaInfo, loadCatalog, postChange,
} from './data.js';
import { kndaToDeva, hasKannada, hasDevanagari } from './translit.js';
import { sectionsForNode, issueUrl, MAX_URL } from './editor.js';
import { signInForm } from './account.js';

export const KINDS = ['correction', 'variant', 'status', 'report'];
export const STATUSES = ['', 'proofread', 'verified'];

export { passageToken };

/** The parts of a passage that can be corrected, as shown on its page.
 *  A part shared with other passages is corrected where it is kept. */
export function fixableParts(grantha, node) {
  return sectionsForNode(grantha, node).map((s) => {
    const owner = s.from ? grantha.nodes.find((n) => JSON.stringify(n.path) === JSON.stringify(s.from)) : node;
    const part = owner ? owner.sections.findIndex((x) => x.heading === s.heading && x.text === s.text) + 1 : 0;
    return { heading: s.heading || '', text: s.text, path: owner ? owner.path : node.path, part, shared: !!s.from };
  }).filter((p) => p.part > 0);
}

/** How often the words occur in the text. */
export function occurrences(text, find) {
  if (!find) return 0;
  let n = 0;
  for (let at = text.indexOf(find); at >= 0; at = text.indexOf(find, at + find.length)) n += 1;
  return n;
}

/** Devanagari for what the contributor typed (Kannada script is converted). */
export function toDeva(text) {
  const s = String(text || '').normalize('NFC');
  return hasKannada(s) ? kndaToDeva(s) : s;
}

/** Check one change; returns [[message key, vars, field name], ...]. */
export function checkFix(kind, values, part, currentStatus = '') {
  const errors = [];
  if (kind === 'status') {
    if ((values.status || '') === (currentStatus || '')) errors.push(['err_status_same', {}, 'status']);
    return errors;
  }
  if (kind === 'report') {
    if (!values.note.trim()) errors.push(['err_note', {}, 'note']);
    return errors;
  }
  const find = values.find;
  if (!find.trim()) errors.push(['err_find_empty', {}, 'find']);
  else if (!hasDevanagari(find)) errors.push(['err_find_latin', {}, 'find']);
  else {
    const n = occurrences(part?.text || '', find);
    if (n === 0) errors.push(['err_find_missing', {}, 'find']);
    else if (n > 1) errors.push(['err_find_many', { n }, 'find']);
  }
  if (kind === 'correction' && find.trim() && values.replace === find) errors.push(['err_same', {}, 'replace']);
  if (kind === 'variant') {
    if (!values.reading.trim()) errors.push(['err_reading', {}, 'reading']);
    if (!values.source.trim()) errors.push(['err_source', {}, 'source']);
  }
  return errors;
}

/** The fields of the GitHub issue form .github/ISSUE_TEMPLATE/correction.yml. */
export function fixIssueFields({ kind, grantha, viewPath, part, values }) {
  const place = viewPath.length ? ` › ${viewPath.join(' › ')}` : '';
  const fields = {
    title: `संशोधनम्: ${grantha.name_sa}${place} [${passageToken(grantha.id, viewPath)}]`,
    kind,
    grantha_id: grantha.id,
    path: (part ? part.path : viewPath).join('\n'),
    note: values.note.trim(),
  };
  if (kind === 'status') fields.status = values.status || '';
  else if (part) {
    fields.part = String(part.part);
    fields.heading = part.heading;
    fields.find = values.find;
    if (kind === 'correction') fields.replace = values.replace;
    if (kind === 'variant') { fields.reading = values.reading.trim(); fields.source = values.source.trim(); }
  }
  return fields;
}

/** The same change as the server takes it (server/src/changes.js). */
export function serverChange({ kind, grantha, viewPath, part, values }) {
  const out = {
    kind, grantha_id: grantha.id, title: grantha.name_sa, path: part ? part.path : viewPath, note: values.note.trim(),
  };
  if (kind === 'status') return { ...out, status: values.status || '' };
  Object.assign(out, { part: part ? part.part : 1, heading: part ? part.heading : '' });
  if (kind === 'correction') return { ...out, edits: [{ find: values.find, replace: values.replace }] };
  if (kind === 'variant') return { ...out, find: values.find, reading: values.reading.trim(), source: values.source.trim() };
  return { ...out, find: values.find || '' };
}

let uid = 0;

export async function renderFix(route, site) {
  await loadCatalog();
  const local = site.mode === 'local';
  const server = site.mode === 'server';
  const grantha = route.g ? await loadGrantha(route.g).catch(() => null) : null;
  const node = grantha && route.p
    ? grantha.nodes.find((n) => JSON.stringify(n.path) === JSON.stringify(route.p)) : null;
  const title = t('fx_title');
  const body = [h('h1', { tabindex: '-1' }, title)];
  const done = (extra = []) => ({ title: `${title} – ${t('site_title')}`, body: [...body, ...extra] });

  if (!grantha || !node) {
    body.push(h('p', {}, t('not_found_text')), h('p', {}, h('a', { href: href.home() }, t('home'))));
    return done();
  }
  if (!local && !server && !site.repo) { body.push(h('p', {}, t('fx_no_repo'))); return done(); }

  await loadPage(grantha, node.path);
  const L = contentLang();
  const info = findGranthaInfo(grantha.id);
  body.push(h('p', { class: 'fix-place', lang: L },
    h('a', { href: href.node(grantha.id, node.path) }, `${tx(grantha.name_sa)} › ${node.path.map(tx).join(' › ')}`)));
  body.push(h('p', { class: 'note' }, t(local ? 'fx_intro_local' : (server ? 'fx_intro_server' : 'fx_intro_static'))));
  if (server) body.push(h('p', {}, h('a', { href: href.help() }, t('fx_guide_link'))));
  else if (!local) {
    body.push(h('p', {},
      h('a', { href: 'https://github.com/signup', target: '_blank', rel: 'noopener' }, t('fx_signup')),
      ' · ', h('a', { href: href.help() }, t('fx_guide_link'))));
  }
  if (!info) return done();

  const parts = fixableParts(grantha, node);
  const kinds = KINDS.filter((k) => !(local && k === 'report'));
  let kind = kinds.includes(route.k) ? route.k : 'correction';
  if (!parts.length && (kind === 'correction' || kind === 'variant')) kind = 'status';

  const id = (name) => `fx-${name}-${uid}`;
  uid += 1;
  const errorBox = h('div', { class: 'error-summary', tabindex: '-1', hidden: true });
  const result = h('div', { class: 'result', tabindex: '-1', hidden: true });

  // ---- what to do ----
  const kindSet = h('fieldset', {}, h('legend', {}, t('fx_kind')),
    kinds.map((k) => h('p', { class: 'check' },
      h('input', { type: 'radio', name: id('kind'), id: id(`k-${k}`), value: k, checked: k === kind }),
      ' ', h('label', { for: id(`k-${k}`) }, t(`fx_k_${k}`)))));

  // ---- which part ----
  const partSelect = h('select', { id: id('part') }, parts.map((p, i) => h('option', { value: String(i), lang: L },
    `${p.heading ? tx(p.heading) : t('this_part')}${p.shared ? ` (${p.path.map(tx).join(' › ')})` : ''}`)));
  const start = Math.min(Math.max((route.s || 1) - 1, 0), Math.max(parts.length - 1, 0));
  partSelect.value = String(start);
  const current = h('textarea', { id: id('current'), rows: '6', readonly: true, lang: 'sa', class: 'current-text' });
  const showCurrent = () => { current.value = parts[Number(partSelect.value)]?.text || ''; };
  partSelect.addEventListener('change', showCurrent);
  const partBox = h('div', { class: 'fix-part' },
    h('label', { for: id('part') }, t('fx_part')), partSelect,
    h('label', { for: id('current') }, t('fx_current')), current);

  // ---- fields ----
  const area = (name, rows, max) => h('textarea', {
    id: id(name), rows: String(rows), maxlength: String(max), lang: 'sa', 'aria-describedby': `${id(name)}-hint`,
  });
  const findInput = area('find', 2, 300);
  const replaceInput = area('replace', 2, 300);
  const readingInput = area('reading', 2, 300);
  const sourceInput = h('input', { id: id('source'), type: 'text', maxlength: '200', 'aria-describedby': `${id('source')}-hint` });
  const statusSelect = h('select', { id: id('status') },
    STATUSES.map((s) => h('option', { value: s }, t(`st_${s || 'none'}`))));
  statusSelect.value = node.status || '';
  const noteInput = h('textarea', { id: id('note'), rows: '3', maxlength: '500' });
  findInput.value = toDeva(route.f);
  replaceInput.value = toDeva(route.r);

  const findLabel = h('label', { for: id('find') });
  const noteLabel = h('label', { for: id('note') });
  const row = (...kids) => h('div', { class: 'fix-row' }, ...kids);
  const findRow = row(findLabel, h('p', { class: 'hint', id: `${id('find')}-hint` }, t('fx_find_hint')), findInput);
  const replaceRow = row(h('label', { for: id('replace') }, t('fx_replace')),
    h('p', { class: 'hint', id: `${id('replace')}-hint` }, t('fx_replace_hint')), replaceInput);
  readingInput.removeAttribute('aria-describedby');
  const readingRow = row(h('label', { for: id('reading') }, t('fx_reading')), readingInput);
  const sourceRow = row(h('label', { for: id('source') }, t('fx_source')),
    h('p', { class: 'hint', id: `${id('source')}-hint` }, t('fx_source_hint')), sourceInput);
  const statusRow = row(h('label', { for: id('status') }, t('fx_status')), statusSelect);
  const noteRow = row(noteLabel, noteInput);

  function showKind() {
    const textKind = kind === 'correction' || kind === 'variant';
    partBox.hidden = !(textKind || kind === 'report') || !parts.length;
    findRow.hidden = !(textKind || kind === 'report');
    findLabel.textContent = kind === 'variant' ? t('fx_find_variant') : t('fx_find');
    replaceRow.hidden = kind !== 'correction';
    readingRow.hidden = kind !== 'variant';
    sourceRow.hidden = kind !== 'variant';
    statusRow.hidden = kind !== 'status';
    noteRow.hidden = local;
    noteLabel.textContent = kind === 'report' ? t('fx_note_report') : t('fx_note');
  }
  kindSet.addEventListener('change', (e) => {
    if (e.target.name === id('kind')) { kind = e.target.value; showKind(); showErrors([]); }
  });

  const submit = h('button', { type: 'submit', class: 'btn btn-primary' }, t(local ? 'fx_save' : (server ? 'send_correction' : 'fx_send')));
  const cancel = h('a', { class: 'btn btn-quiet', href: href.node(grantha.id, node.path) }, t('ed_cancel'));
  const form = h('form', { class: 'editor fix-form', novalidate: true },
    errorBox, kindSet, partBox, findRow, replaceRow, readingRow, sourceRow, statusRow, noteRow,
    h('div', { class: 'row-actions submit-row' }, submit, cancel));

  const fieldsByName = { find: findInput, replace: replaceInput, reading: readingInput, source: sourceInput, status: statusSelect, note: noteInput };
  function showErrors(errors) {
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (!errors.length) { errorBox.hidden = true; return false; }
    errorBox.replaceChildren(h('h2', {}, t('ed_errors')),
      h('ul', {}, errors.map(([msg, field]) => h('li', {},
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); field.focus(); } }, msg)))));
    errors.forEach(([, field]) => field.setAttribute('aria-invalid', 'true'));
    errorBox.hidden = false;
    errorBox.focus();
    return true;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = {
      find: toDeva(findInput.value),
      replace: toDeva(replaceInput.value),
      reading: toDeva(readingInput.value),
      source: toDeva(sourceInput.value),
      status: statusSelect.value,
      note: noteInput.value,
    };
    const part = kind === 'status' ? null : parts[Number(partSelect.value)] || null;
    if ((kind === 'correction' || kind === 'variant') && !part) {
      showErrors([[t('err_no_parts'), submit]]);
      return;
    }
    const problems = checkFix(kind, values, part, node.status || '');
    if (showErrors(problems.map(([key, vars, field]) => [t(key, vars), fieldsByName[field]]))) return;

    if (local) {
      submit.disabled = true;
      try {
        const msg = await postChange({
          action: 'fix',
          fix: {
            kind, grantha_id: grantha.id, path: part ? part.path : node.path, part: part ? part.part : 1,
            heading: part ? part.heading : '', find: values.find, replace: values.replace,
            reading: values.reading, source: values.source, status: values.status,
          },
        });
        announce(t('saved', { msg }));
        location.hash = href.node(grantha.id, node.path);
      } catch (err) {
        showErrors([[err.message, submit]]);
      } finally {
        submit.disabled = false;
      }
      return;
    }

    if (server) {
      const send = async () => {
        submit.disabled = true;
        try {
          await postChange(serverChange({ kind, grantha, viewPath: node.path, part, values }));
          result.replaceChildren(h('p', {}, t('sent_for_review')),
            h('p', {}, h('a', { href: href.node(grantha.id, node.path) }, t('back_to_text'))));
          result.hidden = false;
          form.hidden = true;
          result.focus();
        } catch (err) {
          if (err.code !== 'sign_in') { showErrors([[err.message, submit]]); return; }
          result.replaceChildren(signInForm({ why: t('sign_in_to_send'), level: 2, done: () => { result.hidden = true; send(); } }));
          result.hidden = false;
          result.querySelector('h2').focus();
        } finally {
          submit.disabled = false;
        }
      };
      await send();
      return;
    }

    const fields = fixIssueFields({ kind, grantha, viewPath: node.path, part, values });
    const url = issueUrl({ ...site, issue_template: 'correction.yml' }, fields);
    if (url.length > MAX_URL) { showErrors([[t('err_too_long'), findInput]]); return; }
    window.open(url, '_blank', 'noopener');
    result.replaceChildren(h('p', {}, t('fx_sent')),
      h('p', {}, h('a', { href: url, target: '_blank', rel: 'noopener' }, t('open_github'))));
    result.hidden = false;
    result.focus();
  });

  showKind();
  showCurrent();
  body.push(result, form,
    h('p', { class: 'muted' }, t('fx_whole'), ' ',
      h('a', { href: href.contribute({ g: grantha.id, p: JSON.stringify(node.path), mode: 'edit' }) }, t('fx_whole_link')), '.'));
  return done();
}
