// Reader settings, interface text and link building.
import { STRINGS } from './i18n.js';
import { toScript, langFor, hasDevanagari } from './translit.js';
import { fmt } from './util.js';

const KEY = 'tarkakosha.settings';
const DEFAULTS = { lang: 'sa', script: 'deva', theme: 'auto', fontScale: 100 };

export const settings = { ...DEFAULTS };

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    Object.assign(settings, DEFAULTS, saved);
  } catch { /* private mode or bad JSON: keep defaults */ }
  if (!STRINGS[settings.lang]) settings.lang = DEFAULTS.lang;
  if (!['deva', 'knda', 'iast'].includes(settings.script)) settings.script = DEFAULTS.script;
  if (!['auto', 'light', 'dark', 'contrast'].includes(settings.theme)) settings.theme = 'auto';
  settings.fontScale = Math.min(200, Math.max(80, Number(settings.fontScale) || 100));
  applySettings();
}

export function saveSettings(patch) {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  applySettings();
}

function applySettings() {
  const root = document.documentElement;
  root.lang = uiLang();
  root.dataset.theme = settings.theme;
  root.style.fontSize = `${settings.fontScale}%`;
}

/** Language tag for interface text (Sanskrit follows the chosen script). */
export function uiLang() {
  return settings.lang === 'sa' ? langFor(settings.script) : settings.lang;
}

/** Language tag for Sanskrit content in the chosen script. */
export function contentLang() {
  return langFor(settings.script);
}

/** Interface string. Sanskrit interface text is shown in the reader's script. */
export function t(key, vars) {
  const table = STRINGS[settings.lang] || STRINGS.sa;
  const raw = table[key] ?? STRINGS.en[key] ?? key;
  const text = fmt(raw, vars);
  // Sanskrit words inside any interface string (examples, names) follow the reader's script.
  return settings.lang === 'sa' || key === 'site_title' || hasDevanagari(text) ? toScript(text, settings.script) : text;
}

/** Sanskrit content in the reader's script. */
export function tx(text) {
  return toScript(text, settings.script);
}

const enc = (s) => encodeURIComponent(s);

export const href = {
  home: () => '#/',
  category: (id) => `#/c/${enc(id)}`,
  grantha: (id) => `#/g/${enc(id)}`,
  work: (name) => `#/w/${enc(name)}`,
  node: (id, path) => `#/g/${[id, ...path].map(enc).join('/')}`,
  search: (q, c = 'all', n = 1) => `#/search?${new URLSearchParams(n > 1 ? { q, c, n } : { q, c })}`,
  kosha: (q = '', n = 1) => (q ? `#/kosha?${new URLSearchParams(n > 1 ? { q, n } : { q })}` : '#/kosha'),
  contribute: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return `#/contribute${qs ? `?${qs}` : ''}`;
  },
  fix: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return `#/fix${qs ? `?${qs}` : ''}`;
  },
  account: () => '#/account',
  download: (id) => `#/download/${enc(id)}`,
  help: () => '#/help',
  about: () => '#/about',
};

function parsePathParam(value) {
  if (!value) return null;
  try {
    const p = JSON.parse(value);
    return Array.isArray(p) ? p.map(String) : null;
  } catch { return null; }
}

/** The page of a list of results, counted from 1. */
const pageNumber = (params) => Math.max(1, Number.parseInt(params.get('n') || '1', 10) || 1);

/** Read the current hash into {name, ...params}. */
export function parseRoute(hash = location.hash) {
  if (!hash.startsWith('#/')) return { name: 'home' };
  const [pathPart, query = ''] = hash.slice(2).split('?');
  const segs = pathPart.split('/').filter((s) => s !== '').map((s) => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  const params = new URLSearchParams(query);
  switch (segs[0]) {
    case undefined: return { name: 'home' };
    case 'c': return { name: 'category', id: segs[1] || '' };
    case 'w': return { name: 'work', id: segs[1] || '' };
    case 'g': return { name: 'node', id: segs[1] || '', path: segs.slice(2) };
    case 'search': return { name: 'search', q: params.get('q') || '', c: params.get('c') || 'all', n: pageNumber(params) };
    case 'kosha': return { name: 'kosha', q: params.get('q') || '', n: pageNumber(params) };
    case 'contribute': return {
      name: 'contribute',
      g: params.get('g') || '',
      p: parsePathParam(params.get('p')),
      mode: params.get('mode') || 'new',
    };
    case 'fix': return {
      name: 'fix',
      g: params.get('g') || '',
      p: parsePathParam(params.get('p')),
      s: Number.parseInt(params.get('s') || '0', 10) || 0,
      k: params.get('k') || 'correction',
      f: params.get('f') || '',
      r: params.get('r') || '',
    };
    case 'download': return { name: 'download', id: segs[1] || '' };
    case 'account': return { name: 'account' };
    case 'signin': return { name: 'signin', token: params.get('t') || '' };
    case 'help': return { name: 'help' };
    case 'about': return { name: 'about' };
    default: return { name: 'notfound' };
  }
}
