// Tarkakosha: the home page, laid out from the owner's sketch, and the grouping
// of texts by work (a commentary is listed with its main text, not on its own).
import { h } from './util.js';
import { t, tx, contentLang, href } from './ui.js';

// The owner's Sanskrit text. It is shown in Sanskrit in every interface language.
const MOTTO = 'यस्तर्केणानुसन्धत्ते स धर्मं वेद नेतरः ।';
const MOTTO_SOURCE = 'मनुस्मृतिः १२.१०६';
const SUBTITLE = 'न्यायशास्त्रसम्बद्धः एकः स्वतन्त्रः ग्रन्थकोषः';
const MANGALA = [
  'अनादिनिधनं देवं जगत्कारणमीश्वरम् ।',
  'प्रपद्ये सत्यसङ्कल्पं नित्यविज्ञानविग्रहम् ॥',
];
const WELCOME = 'न्यायशास्त्रग्रन्थकोषंप्रति भवतां हार्दं स्वागतम् ।';
const INTRO = [
  '“काणादं पाणिनीयञ्च सर्वशास्त्रोपकारकम्” इति प्रसिद्धवचनानुसारं भाषायाः शुद्धस्वरूपमवगन्तुं व्याकरणशास्त्रस्येव पदार्थानां यथार्थतत्त्वं ज्ञातुं न्यायशास्त्रमत्यन्तम् आवश्यकम् । न्यायशास्त्रस्य वैशेषिकदर्शनं न्यायदर्शनम् इति धाराद्वयं प्रवर्तते । तदेव अद्य न्यायशास्त्रमिति नाम्ना विदुषां समाजे व्यवह्रियते ।',
  'अस्मिन् जालपुटे पठितॄणां, अनुसन्धातॄणां, शोधलेखादीनां निर्माणकर्तॄणां सौकर्यानुसारं न्यायशास्त्रसम्बद्धानां ग्रन्थानां व्याख्यानोपव्याख्यानक्रमेण, अध्यायाह्निकादिमुख्यविभागोपविभागक्रमेण च योजनं कर्तुं प्रयासः कृतः । तेन साकं न्यायशास्त्रे उपयुज्यमानानां पारिभाषिकपदानां निघण्टुक्रमेण योजनं कर्तुमपि प्रयासो विहितः ।',
];
const SEARCH_HEADING = 'अन्विष्यताम्';
const SEARCH_NOTE = 'न्यायशास्त्रसम्बद्धविशिष्टविचाराणां पारिभाषिकपदार्थानाम् अन्वेषणं कर्तुमर्हन्ति ।';
const INDEX_HEADING = 'ग्रन्थानुक्रमणिका';
const EDIT_HEADING = 'ग्रन्थसम्पादनम्';
const EDIT_TEXT = 'यदि भवन्तः अत्रारोपितानां ग्रन्थानां ग्रन्थांशानां शोधनं, नूतनग्रन्थानां योजनं वा कर्तुमिच्छन्ति, तर्हि प्रदत्तसूचनानुसारं भवताम् गिट्हब् खाताद्वारा अत्र प्रविष्यताम् ।';

/** Works with their commentaries shown together, after the three groups of texts. */
export const FEATURED = ['तत्त्वचिन्तामणिः', 'न्यायसिद्धान्तमुक्तावली', 'तर्कसङ्ग्रहः'];
// The featured works come right after this group; the rest follow in their own order.
const FEATURED_AFTER = 'navyagranthah';

export const workName = (g) => g.work_sa || g.name_sa;

/** Group a list of texts by the work they belong to, in first-seen order. */
export function groupWorks(granthas) {
  const works = new Map();
  for (const g of granthas) {
    const name = workName(g);
    if (!works.has(name)) works.set(name, []);
    works.get(name).push(g);
  }
  return [...works].map(([name, items]) => ({ name, granthas: items }));
}

/** Every text of one work, from all groups. */
export function editionsOf(catalog, name) {
  return catalog.categories.flatMap((c) => c.granthas).filter((g) => workName(g) === name);
}

/** A link to a work: straight to the text when there is one, else to the work's page. */
function workHref(work) {
  return work.granthas.length === 1 ? href.grantha(work.granthas[0].id) : href.work(work.name);
}

/** The works of one group, as a list of links. */
export function workList(granthas, cls = 'plain') {
  const L = contentLang();
  return h('ul', { class: cls }, groupWorks(granthas).map((w) => h('li', {},
    h('a', { href: workHref(w), lang: L }, tx(w.name)))));
}

function editionList(items) {
  const L = contentLang();
  return h('ul', { class: 'plain' }, items.map((g) => h('li', {},
    h('a', { href: href.grantha(g.id), lang: L }, tx(g.name_sa)))));
}

function sa(tag, props, text) {
  return h(tag, { ...props, lang: contentLang() }, tx(text));
}

function searchForm() {
  const input = h('input', { id: 'home-search', type: 'search', autocomplete: 'off' });
  return h('form', {
    role: 'search',
    'aria-labelledby': 'home-search-h',
    onsubmit: (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) location.hash = href.search(q, 'all');
    },
  },
  h('label', { for: 'home-search', class: 'visually-hidden' }, t('search')),
  input, ' ',
  h('button', { type: 'submit', class: 'btn' }, t('search_button')));
}

function groupBlock(cat) {
  const L = contentLang();
  return h('section', { class: 'card', 'aria-labelledby': `grp-${cat.id}` },
    h('h3', { id: `grp-${cat.id}` }, h('a', { href: href.category(cat.id), lang: L }, tx(cat.name_sa))),
    cat.granthas.length ? workList(cat.granthas) : h('p', { class: 'muted' }, t('no_granthas')));
}

function featuredBlock(catalog, name, i) {
  const items = editionsOf(catalog, name);
  const id = `work-${i}`;
  const L = contentLang();
  const title = items.length > 1
    ? h('a', { href: href.work(name), lang: L }, tx(name))
    : items.length === 1
      ? h('a', { href: href.grantha(items[0].id), lang: L }, tx(name))
      : h('span', { lang: L }, tx(name));
  return h('section', { class: 'card', 'aria-labelledby': id },
    h('h3', { id }, title),
    items.length > 1 ? editionList(items)
      : items.length ? null : h('p', { class: 'muted' }, t('no_granthas')));
}

/** The home page body, from the owner's sketch. */
export function homeBody(catalog) {
  const blocks = [];
  const featured = () => FEATURED.map((name, i) => featuredBlock(catalog, name, i));
  let placed = false;
  for (const cat of catalog.categories) {
    blocks.push(groupBlock(cat));
    if (cat.id === FEATURED_AFTER) { blocks.push(...featured()); placed = true; }
  }
  if (!placed) blocks.push(...featured());

  return [
    sa('h1', { tabindex: '-1' }, t('site_title')),
    h('p', { class: 'motto', lang: contentLang() }, tx(MOTTO), h('br'),
      h('cite', {}, tx(MOTTO_SOURCE))),
    sa('p', { class: 'subtitle' }, SUBTITLE),
    h('p', { class: 'mangala', lang: contentLang() }, tx(MANGALA[0]), h('br'), tx(MANGALA[1])),
    sa('p', { class: 'intro welcome' }, WELCOME),
    ...INTRO.map((para) => sa('p', { class: 'intro' }, para)),

    h('section', { 'aria-labelledby': 'home-search-h' },
      sa('h2', { id: 'home-search-h' }, SEARCH_HEADING),
      sa('p', {}, SEARCH_NOTE),
      searchForm(),
      h('p', {}, h('a', { href: href.kosha() }, t('kosha_search')), ': ', t('kosha_short'))),

    h('section', { 'aria-labelledby': 'home-index-h' },
      sa('h2', { id: 'home-index-h' }, INDEX_HEADING),
      h('div', { class: 'card-list' }, blocks)),

    h('section', { 'aria-labelledby': 'home-edit-h' },
      sa('h2', { id: 'home-edit-h' }, EDIT_HEADING),
      sa('p', { class: 'intro' }, EDIT_TEXT),
      h('p', {},
        h('a', { href: href.help() }, t('fx_guide_link')), ' ',
        h('a', { href: href.contribute(), class: 'btn' }, t('add_part')))),
  ];
}

export function homeTitle() {
  return `${t('site_title')} – ${tx(SUBTITLE)}`;
}
