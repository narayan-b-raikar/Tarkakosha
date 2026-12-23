// The form for adding or correcting a part of a grantha.
// Static site: the form opens a pre-filled GitHub issue (sign-in = GitHub account).
// Local editing (tools/serve.py): the form saves straight into content/.
//
// Texts are divided in many ways (only kārikās; adhyāya and sūtra; mūla and
// vyākhyā ...).  Nothing here assumes one division: a grantha may describe its
// own ("levels" and "section_names"), and the form follows that description.
import { h, announce } from './util.js';
import { t, tx, contentLang, href } from './ui.js';
import {
  loadCatalog, loadGrantha, loadPage, postChange,
} from './data.js';
import { signInForm } from './account.js';
import { kndaToDeva, hasKannada } from './translit.js';

export const MAX_URL = 7000;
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

/** Text for the issue's Sections field: '## name' then the text.
 *  A first part without a name is written as plain text.
 *  Other passages a joint commentary also explains follow the name as '@ name' lines. */
export function sectionsToIssueText(sections) {
  return sections.map((s, i) => {
    const also = (s.also || []).map((a) => `@ ${a}\n`).join('');
    return (!s.heading && i === 0 ? `${also}${s.text}` : `## ${s.heading}\n${also}${s.text}`).trimEnd();
  }).join('\n\n');
}

const pathKey = (p) => JSON.stringify(p);

/** How a joint commentary's place is written in the form: a sibling by its
 *  name alone, any other place in full with › between the levels. */
export function alsoLabel(path, ownPath) {
  const parent = (ownPath || []).slice(0, -1);
  const sibling = path.length === parent.length + 1 && parent.every((x, i) => x === path[i]);
  return sibling ? path[path.length - 1] : path.join(' › ');
}

/** The parts to show for one passage: its own parts, and the joint
 *  commentaries written in other passages that also explain this one.
 *  A shared part is placed among the own parts by the grantha's
 *  section_names order.  Every part gets "members": all the passages it
 *  explains together (empty when it belongs to this passage alone). */
export function sectionsForNode(grantha, node) {
  const key = pathKey(node.path);
  const out = node.sections.map((s) => ({
    ...s, from: null, members: s.also?.length ? [node.path, ...s.also] : [],
  }));
  const shared = [];
  for (const other of grantha.nodes) {
    if (other === node) continue;
    for (const s of other.sections) {
      if ((s.also || []).some((a) => pathKey(a) === key)) {
        shared.push({ ...s, from: other.path, members: [other.path, ...s.also] });
      }
    }
  }
  if (!shared.length) return out;
  const order = grantha.section_names || [];
  const rank = (heading) => { const i = order.indexOf(heading); return i < 0 ? order.length : i; };
  for (const s of shared) {
    let at = out.findIndex((x) => rank(x.heading) > rank(s.heading));
    if (at < 0) at = out.length;
    out.splice(at, 0, s);
  }
  return out;
}

/** The parts of a passage as they stand on its page.  Parts named in one of
 *  the grantha's "section_groups" are gathered under that group's name when
 *  they come one after another:
 *  [{ part }, { group: { name_sa }, parts: [...] }, { part }, ...]. */
export function groupParts(grantha, parts) {
  const groupOf = new Map();
  for (const grp of grantha.section_groups || []) {
    for (const name of grp.sections || []) groupOf.set(name, grp);
  }
  const out = [];
  parts.forEach((part, index) => {
    const grp = part.heading ? groupOf.get(part.heading) : null;
    const last = out[out.length - 1];
    if (grp && last?.group === grp) last.parts.push({ part, index });
    else if (grp) out.push({ group: grp, parts: [{ part, index }] });
    else out.push({ part, index });
  });
  return out;
}

/** Whether the reader can show and hide a part, and whether it is shown at
 *  first: only in a grantha with section_groups; the first part (the mūla) is
 *  always shown, parts in a group start hidden, the others start shown. */
export function partToggle(grantha, heading) {
  const groups = grantha.section_groups || [];
  if (!groups.length || !heading || heading === (grantha.section_names || [])[0]) return null;
  const grouped = groups.some((grp) => (grp.sections || []).includes(heading));
  return { open: !grouped };
}

/** One name per line, blanks and repeats removed. */
export function nameLines(text) {
  const out = [];
  for (const line of (text || '').split('\n')) {
    const name = line.trim();
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

/** Part names used in a grantha, in the order they first appear. */
export function usedHeadings(grantha, limit = 8) {
  const out = [];
  for (const node of grantha?.nodes || []) {
    for (const s of node.sections) {
      if (s.heading && !out.includes(s.heading)) out.push(s.heading);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/** The names to offer for parts: the grantha's own list, else the names it already uses. */
export function partNames(structure, grantha) {
  return structure.section_names.length ? structure.section_names : usedHeadings(grantha);
}

export function issueUrl(site, fields) {
  const params = new URLSearchParams({ template: site.issue_template || 'contribution.yml' });
  for (const [k, v] of Object.entries(fields)) if (v) params.set(k, v);
  return `https://github.com/${site.repo}/issues/new?${params}`;
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

export async function renderEditor(route, site) {
  dirty = false;
  const catalog = await loadCatalog();
  const local = site.mode === 'local';
  const server = site.mode === 'server';
  const mode = route.mode === 'edit' && route.g && route.p ? 'edit' : (route.mode === 'child' ? 'child' : 'new');
  let grantha = null;
  if (route.g) grantha = await loadGrantha(route.g).catch(() => null);
  let original = null;
  if (mode === 'edit' && grantha) original = grantha.nodes.find((n) => JSON.stringify(n.path) === JSON.stringify(route.p)) || null;
  if (original) await loadPage(grantha, original.path);

  const title = mode === 'edit' ? t('ed_edit') : t('ed_new');
  const body = [h('h1', { tabindex: '-1' }, title)];

  if (!local && !server && !site.repo) {
    body.push(h('p', {}, t('no_repo')));
    return { title: `${title} – ${t('site_title')}`, body };
  }
  body.push(h('p', { class: 'note' }, t(local ? 'ed_intro_local' : (server ? 'ed_intro_server' : 'ed_intro_static'))));

  // ---------------- state ----------------
  const structureOf = (g) => ({ levels: [...(g?.levels || [])], section_names: [...(g?.section_names || [])] });
  let known = structureOf(grantha);          // the division saved for this grantha
  const structure = structureOf(grantha);    // the division shown in the form
  const blankSections = () => (structure.section_names.length
    ? structure.section_names.map((heading) => ({ heading, text: '' }))
    : [{ heading: '', text: '' }]);
  const state = {
    categoryId: grantha?.category_id || catalog.categories[0]?.id || '',
    granthaName: grantha?.name_sa || '',
    levels: original ? [...original.path]
      : (mode === 'child' && route.p ? [...route.p, ''] : structure.levels.map(() => '')),
    sections: original
      ? original.sections.map((s) => ({ ...s, also: (s.also || []).map((a) => alsoLabel(a, original.path)) }))
      : blankSections(),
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
  nameInput.addEventListener('change', async () => {
    const match = allGranthas.find((g) => g.name_sa === nameInput.value.trim());
    if (!match) return;
    catSelect.value = match.category_id;
    // Follow the division of the grantha that was picked.
    const picked = await loadGrantha(match.id).catch(() => null);
    if (!picked) return;
    grantha = picked;
    known = structureOf(picked);
    if (!structureTouched) {
      Object.assign(structure, structureOf(picked));
      levelNames.value = structure.levels.join('\n');
      sectionNames.value = structure.section_names.join('\n');
      structureBox.open = !structure.levels.length && !structure.section_names.length;
    }
    readLevels();
    readSections();
    if (mode === 'new' && state.levels.every((x) => !x.trim()) && structure.levels.length) {
      state.levels = structure.levels.map(() => '');
    }
    if (!original && state.sections.every((x) => !x.text.trim())) state.sections = blankSections();
    renderLevels();
    renderSections();
    renderQuick();
  });
  const granthaSet = h('fieldset', {},
    h('legend', {}, t('ed_grantha')),
    h('label', { for: 'ed-category' }, t('ed_category')), catSelect,
    h('label', { for: 'ed-grantha' }, t('ed_grantha_name')),
    h('p', { class: 'hint', id: 'ed-grantha-hint' }, t('ed_grantha_hint')),
    nameInput,
    h('datalist', { id: 'ed-grantha-list' }, allGranthas.map((g) => h('option', { value: g.name_sa }))));

  // ---------------- the grantha's own division ----------------
  let structureTouched = false;
  const levelNames = h('textarea', { id: 'ed-level-names', rows: '3', lang: 'sa', 'aria-describedby': 'ed-level-names-hint' });
  const sectionNames = h('textarea', { id: 'ed-section-names', rows: '3', lang: 'sa', 'aria-describedby': 'ed-section-names-hint' });
  levelNames.value = structure.levels.join('\n');
  sectionNames.value = structure.section_names.join('\n');
  const readStructure = () => {
    structure.levels = nameLines(levelNames.value);
    structure.section_names = nameLines(sectionNames.value);
  };
  const onStructureInput = () => {
    structureTouched = true;
    readStructure();
    readLevels();
    // Empty level fields follow the number of level names just given.
    if (!original && state.levels.every((x) => !x.trim()) && structure.levels.length) {
      state.levels = mode === 'child' && route.p ? state.levels : structure.levels.map(() => '');
    }
    readSections();
    if (!original && state.sections.every((x) => !x.text.trim())) state.sections = blankSections();
    renderLevels();
    renderSections();
    renderQuick();
  };
  levelNames.addEventListener('change', onStructureInput);
  sectionNames.addEventListener('change', onStructureInput);
  const structureBox = h('details', { class: 'structure' },
    h('summary', {}, t('ed_structure')),
    h('p', { class: 'hint' }, t('ed_structure_hint')),
    h('label', { for: 'ed-level-names' }, t('ed_levels_names')),
    h('p', { class: 'hint', id: 'ed-level-names-hint' }, t('ed_levels_names_hint')),
    levelNames,
    h('label', { for: 'ed-section-names' }, t('ed_section_names')),
    h('p', { class: 'hint', id: 'ed-section-names-hint' }, t('ed_section_names_hint')),
    sectionNames);
  structureBox.open = !structure.levels.length && !structure.section_names.length;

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
      const kind = structure.levels[i];
      const label = kind ? t('ed_level_named', { n: i + 1, name: tx(kind) }) : t('ed_level', { n: i + 1 });
      return h('li', { class: 'level-row' }, h('label', { for: id }, label), input, remove);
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
      also: nameLines(box.querySelector('.sec-also').value),
    }));
  };
  function renderSections(focus = null) {
    sectionList.replaceChildren(...state.sections.map((s, i) => {
      const hid = nextId('sec-h');
      const tid = nextId('sec-t');
      const aid = nextId('sec-a');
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
        h('details', { class: 'sec-also-box', open: !!(s.also && s.also.length) },
          h('summary', {}, t('ed_also')),
          h('label', { for: aid }, t('ed_also')),
          h('p', { class: 'hint', id: `${aid}-hint` }, t('ed_also_hint')),
          h('textarea', { id: aid, class: 'sec-also', rows: '2', lang: 'sa', 'aria-describedby': `${aid}-hint` })),
        h('div', { class: 'row-actions' }, up, down, remove));
    }));
    // textarea "value" must be set as a property to show its text.
    sectionList.querySelectorAll('.sec-text').forEach((ta, i) => { ta.value = state.sections[i].text; });
    sectionList.querySelectorAll('.sec-also').forEach((ta, i) => { ta.value = (state.sections[i].also || []).join('\n'); });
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
    state.sections.push({ heading, text: '', also: [] });
    dirty = true;
    renderSections({ index: state.sections.length - 1, field: heading ? 'text' : 'heading' });
  }
  const addSection = h('button', { type: 'button', class: 'btn btn-quiet' }, t('ed_add_section'));
  addSection.addEventListener('click', () => addSectionWith(''));
  // Buttons for the part names of this grantha only; none when it has none.
  const quick = h('div', { class: 'quick-add', role: 'group', 'aria-label': t('ed_quick_add') });
  function renderQuick() {
    const names = partNames(structure, grantha);
    quick.hidden = !names.length;
    quick.replaceChildren(
      h('span', { 'aria-hidden': 'true' }, `${t('ed_quick_add')}: `),
      ...names.map((name) => {
        const b = h('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-label': t('ed_add_named', { name: tx(name) }) },
          h('span', { lang: contentLang() }, tx(name)));
        b.addEventListener('click', () => addSectionWith(name));
        return b;
      }));
  }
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

  const submit = h('button', { type: 'submit', class: 'btn btn-primary' }, t(local ? 'ed_submit_local' : (server ? 'send_correction' : 'ed_submit_static')));
  const cancel = h('a', { class: 'btn btn-quiet', href: route.g ? href.node(route.g, route.p || []) : href.home() }, t('ed_cancel'));
  cancel.addEventListener('click', () => { dirty = false; });

  const form = h('form', { class: 'editor', novalidate: true },
    errorBox, granthaSet, structureBox, pathSet, sectionSet, extras,
    h('div', { class: 'row-actions submit-row' }, submit, cancel));
  form.addEventListener('input', () => { dirty = true; });

  function collect() {
    readLevels();
    readSections();
    readStructure();
    const fix = (s) => (convert.checked && hasKannada(s) ? kndaToDeva(s) : s);
    return {
      levelNames: structure.levels.map(fix),
      sectionNames: structure.section_names.map(fix),
      categoryId: catSelect.value,
      granthaName: fix(nameInput.value.trim()),
      path: state.levels.map((x) => fix(x.trim())).filter(Boolean),
      // A part with no text is left out, so unused named parts cost nothing.
      sections: state.sections.map((s) => {
        const sec = { heading: fix(s.heading.trim()), text: fix(s.text) };
        const also = (s.also || []).map((a) => fix(a.trim())).filter(Boolean);
        if (also.length) sec.also = also;
        return sec;
      }).filter((s) => s.text.trim()),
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
          path: v.path, sections: v.sections, levels: v.levelNames, section_names: v.sectionNames,
          ...(mode === 'edit' && original ? { original_path: original.path } : {}),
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

    if (server) {
      const send = async () => {
        submit.disabled = true;
        try {
          await postChange({
            kind: 'passage', category_id: v.categoryId, grantha_id: granthaId, grantha_name: v.granthaName,
            path: v.path, sections: v.sections, note: v.note,
            ...(same(v.levelNames, known.levels) ? {} : { levels: v.levelNames }),
            ...(same(v.sectionNames, known.section_names) ? {} : { section_names: v.sectionNames }),
            ...(mode === 'edit' && original ? { original_path: original.path } : {}),
          });
          dirty = false;
          result.replaceChildren(h('p', {}, t('sent_for_review')));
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
      // Only a changed division is sent, so the editor sees what is new.
      levels: same(v.levelNames, known.levels) ? '' : v.levelNames.join('\n'),
      section_names: same(v.sectionNames, known.section_names) ? '' : v.sectionNames.join('\n'),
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
  renderQuick();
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
