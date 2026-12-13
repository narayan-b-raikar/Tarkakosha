// The form for adding or correcting a part of a grantha.
// Static site: the form opens a pre-filled GitHub issue (sign-in = GitHub account).
// Local editing (tools/serve.py): the form saves straight into content/.
import { QUICK_HEADINGS } from './i18n.js';
import { h, announce } from './util.js';
import { t, tx, contentLang, href } from './ui.js';
import { loadCatalog, loadGrantha, postChange } from './data.js';
import { kndaToDeva, hasKannada } from './translit.js';

const MAX_URL = 7000;
let dirty = false;

export function editorIsDirty() { return dirty; }

/** Turn the flat list of node paths into nested levels. */
export function buildTree(nodes) {
  const root = { name: '', path: [], index: -1, children: [] };
  nodes.forEach((node, index) => {
    let cur = root;
    node.path.forEach((name, depth) => {
      let child = cur.children.find((c) => c.name === name);
      if (!child) {
        child = { name, path: node.path.slice(0, depth + 1), index: -1, children: [] };
        cur.children.push(child);
      }
      cur = child;
    });
    cur.index = index;
  });
  return root;
}

/** Text for the issue's Sections field: '## heading' then the text. */
export function sectionsToIssueText(sections) {
  return sections.map((s) => `## ${s.heading}\n${s.text}`.trimEnd()).join('\n\n');
}

export function issueUrl(site, fields) {
  const params = new URLSearchParams({ template: site.issue_template || 'contribution.yml' });
  for (const [k, v] of Object.entries(fields)) if (v) params.set(k, v);
  return `https://github.com/${site.repo}/issues/new?${params}`;
}

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

export async function renderEditor(route, site) {
  dirty = false;
  const catalog = await loadCatalog();
  const local = site.mode === 'local';
  const mode = route.mode === 'edit' && route.g && route.p ? 'edit' : (route.mode === 'child' ? 'child' : 'new');
  let grantha = null;
  if (route.g) grantha = await loadGrantha(route.g).catch(() => null);
  let original = null;
  if (mode === 'edit' && grantha) original = grantha.nodes.find((n) => JSON.stringify(n.path) === JSON.stringify(route.p)) || null;

  const title = mode === 'edit' ? t('ed_edit') : t('ed_new');
  const body = [h('h1', { tabindex: '-1' }, title)];

  if (!local && !site.repo) {
    body.push(h('p', {}, t('no_repo')));
    return { title: `${title} – ${t('site_title')}`, body };
  }
  body.push(h('p', { class: 'note' }, local ? t('ed_intro_local') : t('ed_intro_static')));

  // ---------------- state ----------------
  const state = {
    categoryId: grantha?.category_id || catalog.categories[0]?.id || '',
    granthaName: grantha?.name_sa || '',
    levels: original ? [...original.path] : (mode === 'child' && route.p ? [...route.p, ''] : ['']),
    sections: original ? original.sections.map((s) => ({ ...s })) : [],
    note: '',
  };
  if (!state.levels.length) state.levels = [''];

  const errorBox = h('div', { class: 'error-summary', tabindex: '-1', hidden: true });
  const result = h('div', { class: 'result', tabindex: '-1', hidden: true });

  // ---------------- grantha ----------------
  const catSelect = h('select', { id: 'ed-category' },
    catalog.categories.map((c) => h('option', { value: c.id, lang: contentLang() }, tx(c.name_sa))));
  catSelect.value = state.categoryId;
  const allGranthas = catalog.categories.flatMap((c) => c.granthas.map((g) => ({ ...g, category_id: c.id })));
  const nameInput = h('input', {
    id: 'ed-grantha', type: 'text', list: 'ed-grantha-list', value: state.granthaName,
    lang: 'sa', 'aria-describedby': 'ed-grantha-hint', autocomplete: 'off',
  });
  nameInput.addEventListener('change', () => {
    const match = allGranthas.find((g) => g.name_sa === nameInput.value.trim());
    if (match) catSelect.value = match.category_id;
  });
  const granthaSet = h('fieldset', {},
    h('legend', {}, t('ed_grantha')),
    h('label', { for: 'ed-category' }, t('ed_category')), catSelect,
    h('label', { for: 'ed-grantha' }, t('ed_grantha_name')),
    h('p', { class: 'hint', id: 'ed-grantha-hint' }, t('ed_grantha_hint')),
    nameInput,
    h('datalist', { id: 'ed-grantha-list' }, allGranthas.map((g) => h('option', { value: g.name_sa }))));

  // ---------------- levels ----------------
  const levelList = h('ol', { class: 'level-list' });
  const readLevels = () => { state.levels = [...levelList.querySelectorAll('input')].map((i) => i.value); };
  function renderLevels(focusIndex = -1) {
    levelList.replaceChildren(...state.levels.map((value, i) => {
      const id = nextId('level');
      const input = h('input', { id, type: 'text', value, lang: 'sa', class: 'level-input' });
      const remove = h('button', { type: 'button', class: 'btn btn-quiet btn-small' }, t('ed_remove_level', { n: i + 1 }));
      remove.addEventListener('click', () => {
        readLevels();
        state.levels.splice(i, 1);
        if (!state.levels.length) state.levels = [''];
        dirty = true;
        renderLevels(Math.min(i, state.levels.length - 1));
      });
      return h('li', { class: 'level-row' }, h('label', { for: id }, t('ed_level', { n: i + 1 })), input, remove);
    }));
    if (focusIndex >= 0) levelList.querySelectorAll('input')[focusIndex]?.focus();
  }
  const addLevel = h('button', { type: 'button', class: 'btn btn-quiet' }, t('ed_add_level'));
  addLevel.addEventListener('click', () => {
    readLevels();
    state.levels.push('');
    dirty = true;
    renderLevels(state.levels.length - 1);
  });
  const pathSet = h('fieldset', { 'aria-describedby': 'ed-path-hint' },
    h('legend', {}, t('ed_path')),
    h('p', { class: 'hint', id: 'ed-path-hint' }, t('ed_path_hint')),
    levelList, addLevel);

  // ---------------- sections ----------------
  const sectionList = h('div', { class: 'section-list' });
  const readSections = () => {
    state.sections = [...sectionList.querySelectorAll('.section-editor')].map((box) => ({
      heading: box.querySelector('.sec-heading').value,
      text: box.querySelector('.sec-text').value,
    }));
  };
  function renderSections(focus = null) {
    sectionList.replaceChildren(...state.sections.map((s, i) => {
      const hid = nextId('sec-h');
      const tid = nextId('sec-t');
      const n = i + 1;
      const move = (delta) => () => {
        readSections();
        const j = i + delta;
        if (j < 0 || j >= state.sections.length) return;
        [state.sections[i], state.sections[j]] = [state.sections[j], state.sections[i]];
        dirty = true;
        renderSections({ index: j, field: 'button', delta });
        announce(t('ed_section', { n: j + 1 }));
      };
      const up = h('button', { type: 'button', class: 'btn btn-quiet btn-small', disabled: i === 0, 'data-move': '-1' }, t('ed_move_up', { n }));
      const down = h('button', { type: 'button', class: 'btn btn-quiet btn-small', disabled: i === state.sections.length - 1, 'data-move': '1' }, t('ed_move_down', { n }));
      up.addEventListener('click', move(-1));
      down.addEventListener('click', move(1));
      const remove = h('button', { type: 'button', class: 'btn btn-quiet btn-small' }, t('ed_remove_section', { n }));
      remove.addEventListener('click', () => {
        readSections();
        state.sections.splice(i, 1);
        dirty = true;
        renderSections(state.sections.length ? { index: Math.min(i, state.sections.length - 1), field: 'heading' } : { add: true });
      });
      return h('fieldset', { class: 'section-editor' },
        h('legend', {}, t('ed_section', { n })),
        h('label', { for: hid }, t('ed_heading')),
        h('input', { id: hid, type: 'text', class: 'sec-heading', value: s.heading, lang: 'sa' }),
        h('label', { for: tid }, t('ed_text')),
        h('textarea', { id: tid, class: 'sec-text', rows: '8', lang: 'sa', value: s.text }),
        h('div', { class: 'row-actions' }, up, down, remove));
    }));
    // textarea "value" must be set as a property to show its text.
    sectionList.querySelectorAll('.sec-text').forEach((ta, i) => { ta.value = state.sections[i].text; });
    if (focus?.add) addSection.focus();
    else if (focus) {
      const box = sectionList.querySelectorAll('.section-editor')[focus.index];
      if (focus.field === 'button') {
        const btn = box?.querySelector(`[data-move="${focus.delta}"]`);
        (btn && !btn.disabled ? btn : box?.querySelector('.sec-heading'))?.focus();
      } else box?.querySelector(focus.field === 'text' ? '.sec-text' : '.sec-heading')?.focus();
    }
  }
  function addSectionWith(heading) {
    readSections();
    state.sections.push({ heading, text: '' });
    dirty = true;
    renderSections({ index: state.sections.length - 1, field: heading ? 'text' : 'heading' });
  }
  const addSection = h('button', { type: 'button', class: 'btn btn-quiet' }, t('ed_add_section'));
  addSection.addEventListener('click', () => addSectionWith(''));
  const quick = h('div', { class: 'quick-add', role: 'group', 'aria-label': t('ed_quick_add') },
    h('span', { 'aria-hidden': 'true' }, `${t('ed_quick_add')}: `),
    QUICK_HEADINGS.map((name) => {
      const b = h('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-label': t('ed_add_named', { name: tx(name) }) },
        h('span', { lang: contentLang() }, tx(name)));
      b.addEventListener('click', () => addSectionWith(name));
      return b;
    }));
  const sectionSet = h('fieldset', { 'aria-describedby': 'ed-sections-hint' },
    h('legend', {}, t('ed_sections')),
    h('p', { class: 'hint', id: 'ed-sections-hint' }, t('ed_sections_hint')),
    sectionList, h('div', { class: 'row-actions' }, addSection), quick);

  // ---------------- note, options, buttons ----------------
  const convert = h('input', { id: 'ed-convert', type: 'checkbox', checked: true });
  const noteInput = h('textarea', { id: 'ed-note', rows: '3', 'aria-describedby': 'ed-note-hint' });
  const extras = h('div', {},
    h('p', { class: 'check' }, convert, ' ', h('label', { for: 'ed-convert' }, t('ed_convert'))),
    local ? null : h('div', {},
      h('label', { for: 'ed-note' }, t('ed_note')),
      h('p', { class: 'hint', id: 'ed-note-hint' }, t('ed_note_hint')),
      noteInput));

  const submit = h('button', { type: 'submit', class: 'btn btn-primary' }, local ? t('ed_submit_local') : t('ed_submit_static'));
  const cancel = h('a', { class: 'btn btn-quiet', href: route.g ? href.node(route.g, route.p || []) : href.home() }, t('ed_cancel'));
  cancel.addEventListener('click', () => { dirty = false; });

  const form = h('form', { class: 'editor', novalidate: true },
    errorBox, granthaSet, pathSet, sectionSet, extras,
    h('div', { class: 'row-actions submit-row' }, submit, cancel));
  form.addEventListener('input', () => { dirty = true; });

  function collect() {
    readLevels();
    readSections();
    const fix = (s) => (convert.checked && hasKannada(s) ? kndaToDeva(s) : s);
    return {
      categoryId: catSelect.value,
      granthaName: fix(nameInput.value.trim()),
      path: state.levels.map((x) => fix(x.trim())).filter(Boolean),
      sections: state.sections.map((s) => ({ heading: fix(s.heading.trim()), text: fix(s.text) }))
        .filter((s) => s.heading || s.text.trim()),
      note: noteInput.value.trim(),
    };
  }

  function showErrors(errors) {
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (!errors.length) { errorBox.hidden = true; return false; }
    errorBox.replaceChildren(
      h('h2', {}, t('ed_errors')),
      h('ul', {}, errors.map(([msg, field]) => h('li', {}, h('a', {
        href: '#', onclick: (e) => { e.preventDefault(); field.focus(); },
      }, msg)))));
    errors.forEach(([, field]) => field.setAttribute('aria-invalid', 'true'));
    errorBox.hidden = false;
    errorBox.focus();
    return true;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = collect();
    const errors = [];
    if (!v.categoryId) errors.push([t('err_category'), catSelect]);
    if (!v.granthaName) errors.push([t('err_grantha'), nameInput]);
    if (!v.path.length && !v.sections.length) errors.push([t('err_empty'), levelList.querySelector('input')]);
    if (showErrors(errors)) return;

    const existing = allGranthas.find((g) => g.name_sa === v.granthaName);
    const granthaId = mode === 'edit' && grantha ? grantha.id : (existing?.id || '');

    if (local) {
      submit.disabled = true;
      try {
        const msg = await postChange({
          action: 'save', category_id: v.categoryId, grantha_id: granthaId, grantha_name: v.granthaName,
          path: v.path, sections: v.sections, ...(mode === 'edit' && original ? { original_path: original.path } : {}),
        });
        dirty = false;
        announce(t('saved', { msg }));
        const fresh = await loadCatalog();
        const saved = fresh.categories.flatMap((c) => c.granthas).find((g) => g.name_sa === v.granthaName);
        location.hash = saved ? href.node(saved.id, v.path) : href.home();
      } catch (err) {
        showErrors([[err.message, submit]]);
      } finally {
        submit.disabled = false;
      }
      return;
    }

    // Static site: open GitHub with the issue form already filled in.
    const sectionsText = sectionsToIssueText(v.sections);
    const fields = {
      title: `पाठयोगदानम्: ${v.granthaName}${v.path.length ? ` › ${v.path.join(' › ')}` : ''}`,
      action: 'save',
      category: v.categoryId,
      grantha: v.granthaName,
      grantha_id: granthaId,
      original_path: mode === 'edit' && original ? original.path.join('\n') : '',
      path: v.path.join('\n'),
      sections: sectionsText,
      note: v.note,
    };
    let url = issueUrl(site, fields);
    const notes = [h('p', {}, t('sent'))];
    if (url.length > MAX_URL) {
      url = issueUrl(site, { ...fields, sections: '' });
      let copied = false;
      try { await navigator.clipboard.writeText(sectionsText); copied = true; } catch { /* not allowed */ }
      notes.push(h('p', {}, copied ? t('long_copied') : t('long_manual')));
      const box = h('textarea', { rows: '8', readonly: true, lang: 'sa', 'aria-label': t('ed_sections') });
      box.value = sectionsText;
      notes.push(box);
    }
    window.open(url, '_blank', 'noopener');
    dirty = false;
    notes.push(h('p', {}, h('a', { href: url, target: '_blank', rel: 'noopener' }, t('open_github'))));
    result.replaceChildren(...notes);
    result.hidden = false;
    result.focus();
  });

  renderLevels();
  renderSections();
  body.push(result, form);

  if (local) body.push(categoryForm());
  return { title: `${title} – ${t('site_title')}`, body };
}

function categoryForm() {
  const input = h('input', { id: 'new-cat', type: 'text', lang: 'sa' });
  const msg = h('p', { role: 'status' });
  const form = h('form', { class: 'editor' },
    h('fieldset', {},
      h('legend', {}, t('new_category')),
      h('label', { for: 'new-cat' }, t('category_name')), input,
      h('button', { type: 'submit', class: 'btn' }, t('add_category')), msg));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) { input.focus(); return; }
    try {
      msg.textContent = t('saved', { msg: await postChange({ action: 'add_category', category_name: kndaToDeva(name) }) });
      input.value = '';
    } catch (err) { msg.textContent = err.message; }
  });
  return form;
}
