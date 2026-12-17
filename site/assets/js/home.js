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
const SEARCH_HEADING = 'अन्वेषणम्';
const SEARCH_NOTE = 'भवन्तः अन्वेषणाय देवनागरी, कन्नड, रोमन् लिप्या च टङ्कनं कर्तुं शक्नुवन्ति ।';
const INDEX_HEADING = 'ग्रन्थविभागसूची';
const EDIT_HEADING = 'सम्पादनविभागः';
const EDIT_TEXT = 'ग्रन्थसम्पादनाय प्रदत्तसूचनानुसारं भवतां गिट्हब् खाताद्वारा प्रविष्यताम् ।';

// The category that holds the glossaries of technical terms.
export const KOSHA_CATEGORY = 'nyayaparibhashikapadavalee';
// A group's card shows this many works; the rest are on the group's own page.
const CARD_WORKS = 6;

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

function sa(tag, props, text) {
  return h(tag, { ...props, lang: contentLang() }, tx(text));
}

function searchForm() {
  const input = h('input', { id: 'home-search', type: 'search', autocomplete: 'off' });
  return h('form', {
    class: 'inline-search',
    role: 'search',
    'aria-labelledby': 'home-search-h',
    onsubmit: (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) location.hash = href.search(q, 'all');
    },
  },
  h('label', { for: 'home-search' }, t('search_placeholder')),
  input,
  h('button', { type: 'submit', class: 'btn' }, t('search_button')));
}

/** One group: its name and its works. The glossaries' card leads to their search. */
function groupBlock(cat) {
  const L = contentLang();
  const kosha = cat.id === KOSHA_CATEGORY;
  const title = kosha ? h('a', { href: href.kosha() }, t('kosha_search'))
    : h('a', { href: href.category(cat.id), lang: L }, tx(cat.name_sa));
  const works = groupWorks(cat.granthas);
  const shown = works.slice(0, CARD_WORKS).flatMap((w) => w.granthas);
  return h('section', { class: cat.granthas.length ? 'card' : 'card card-empty', 'aria-labelledby': `grp-${cat.id}` },
    h('h3', { id: `grp-${cat.id}` }, title),
    cat.granthas.length ? workList(shown) : h('p', { class: 'muted' }, t('no_granthas')),
    works.length > CARD_WORKS
      ? h('p', {}, h('a', { href: href.category(cat.id) }, t('show_all', { n: works.length }))) : null);
}

/** GitHub keeps the accounts: signing in and out happens there. */
function accountLinks() {
  const link = (url, key) => h('a', { href: url, class: 'btn btn-quiet', target: '_blank', rel: 'noopener' }, t(key));
  return [link('https://github.com/login', 'gh_login'), link('https://github.com/logout', 'gh_logout')];
}

/** The home page body, from the owner's sketch. */
export function homeBody(catalog) {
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
      h('div', { class: 'card-list' }, catalog.categories.map(groupBlock))),

    h('section', { 'aria-labelledby': 'home-edit-h' },
      sa('h2', { id: 'home-edit-h' }, EDIT_HEADING),
      sa('p', { class: 'intro' }, EDIT_TEXT),
      h('div', { class: 'actions' },
        h('a', { href: href.help(), class: 'btn btn-quiet' }, t('fx_guide_link')),
        h('a', { href: href.contribute(), class: 'btn' }, t('add_part')),
        ...accountLinks())),
  ];
}

export function homeTitle() {
  return `${t('site_title')} – ${tx(SUBTITLE)}`;
}
