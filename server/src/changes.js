// A reader's correction becomes a pull request.
//
// The pull request adds one small file, corrections/<id>.json, and says in its
// text what stands now and what is proposed. When the owner merges it, the
// workflow "corrections.yml" puts the change into content/ and removes the file.
// So corrections never clash with each other, and nothing changes on the website
// until the owner has accepted it.
import { Refused, limit, token } from './account.js';

const DAY = 24 * 60 * 60_000;
const MAX_EDITS = 60;
const MAX_WORDS = 5000;
export const KINDS = ['correction', 'variant', 'status', 'report', 'passage'];
const STATUSES = ['', 'proofread', 'verified'];

const bad = (code = 'bad_request') => { throw new Refused(code); };
const str = (v, max, what) => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' || v.length > max) bad(what);
  return v.normalize('NFC').replace(/\r\n/g, '\n');
};
const names = (v, max = 12) => {
  if (!Array.isArray(v) || v.length > max) bad();
  return v.map((x) => str(x, 500).replace(/\s+/g, ' ').trim());
};

/** Only known fields, of the right kind and length, go any further. Whether the
 *  words are really in the text is checked where the text is: by the check on the
 *  pull request and again when it is applied (tools/apply_corrections.py). */
export function cleanChange(c) {
  const kind = KINDS.includes(c.kind) ? c.kind : bad();
  const out = { kind };
  if (kind === 'passage') {
    out.category_id = str(c.category_id, 64);
    out.grantha_id = str(c.grantha_id, 64);
    out.grantha_name = str(c.grantha_name, 300).trim();
    out.path = names(c.path);
    if (c.original_path) out.original_path = names(c.original_path);
    if (c.levels) out.levels = names(c.levels);
    if (c.section_names) out.section_names = names(c.section_names, 20);
    if (!Array.isArray(c.sections) || c.sections.length > 40) bad();
    out.sections = c.sections.map((s) => ({
      heading: str(s?.heading, 300).trim(), text: str(s?.text, 200_000, 'too_long'),
      ...(s?.also?.length ? { also: names(s.also, 50) } : {}),
    }));
    if (!out.grantha_name || !out.sections.some((s) => s.text.trim())) bad();
  } else {
    out.grantha_id = str(c.grantha_id, 64);
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(out.grantha_id)) bad();
    out.path = names(c.path);
    if (kind === 'status') out.status = STATUSES.includes(c.status) ? c.status : bad();
    else {
      out.part = Number.isInteger(c.part) && c.part > 0 && c.part < 1000 ? c.part : bad();
      out.heading = str(c.heading, 300).trim();
    }
    if (kind === 'correction') {
      if (!Array.isArray(c.edits) || !c.edits.length) bad();
      if (c.edits.length > MAX_EDITS) bad('too_long');
      out.edits = c.edits.map((e) => {
        const edit = { find: str(e?.find, MAX_WORDS, 'too_long'), replace: str(e?.replace, MAX_WORDS, 'too_long') };
        if (!edit.find.trim() || edit.find === edit.replace) bad();
        return edit;
      });
    }
    if (kind === 'variant') {
      out.find = str(c.find, MAX_WORDS, 'too_long');
      out.reading = str(c.reading, MAX_WORDS, 'too_long').trim();
      out.source = str(c.source, 500).trim();
      if (!out.find.trim() || !out.reading || !out.source) bad();
    }
    if (kind === 'report') out.find = str(c.find, MAX_WORDS, 'too_long');
  }
  out.note = hideAddresses(str(c.note, 2000).trim());
  if (kind === 'report' && !out.note) bad();
  return out;
}

/** An email address that someone writes into a note must not become public. */
export function hideAddresses(s) {
  return s.replace(/[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[^\s@<>()[\],;:".]+/g, '(…)');
}

/** Text shown as it is: a fence longer than any row of backquotes inside it, so
 *  that nothing in it is read as Markdown, a link or an @name. */
export function fenced(s) {
  const longest = Math.max(2, ...[...s.matchAll(/`+/g)].map((m) => m[0].length));
  const f = '`'.repeat(longest + 1);
  return `${f}text\n${s}\n${f}`;
}

const TITLES = {
  correction: 'संशोधनम्', variant: 'पाठभेदः', status: 'शोधनस्थितिः', report: 'दोषसूचना', passage: 'पाठयोगदानम्',
};
const inline = (s) => String(s).replace(/[\r\n`@<>[\]\\*_|#]/g, ' ').replace(/\s+/g, ' ').trim();

export function describe(c, { id, name, site }) {
  const text = inline(c.grantha_name || c.title || c.grantha_id);
  const place = [text, ...c.path.map(inline)].join(' › ');
  const short = [...place];
  const title = `${TITLES[c.kind]}: ${short.length > 180 ? `${short.slice(0, 180).join('')}…` : place}`;
  const b = [`**स्थानम् (Place):** ${place}`];
  if (c.heading) b.push(`**अंशः (Part):** ${inline(c.heading)}`);
  if (site && c.grantha_id) b.push(`**Page:** ${site}/#/g/${[c.grantha_id, ...(c.original_path || c.path)].map(encodeURIComponent).join('/')}`);
  const pair = (before, after) => `**अशुद्धपाठः (Now):**\n\n${fenced(before)}\n\n**शुद्धपाठः (Proposed):**\n\n${fenced(after || '(…)')}`;
  if (c.kind === 'correction') c.edits.forEach((e, i) => b.push(`${c.edits.length > 1 ? `### ${i + 1}\n\n` : ''}${pair(e.find, e.replace)}`));
  if (c.kind === 'variant') b.push(`**मूलपाठः (Text):**\n\n${fenced(c.find)}\n\n**पाठभेदः (Variant):**\n\n${fenced(c.reading)}\n\n**आकरः (Source):**\n\n${fenced(c.source)}`);
  if (c.kind === 'status') b.push(`**शोधनस्थितिः (Status):** ${c.status || 'not yet proofread'}`);
  if (c.kind === 'report' && c.find) b.push(`**पाठः (Text):**\n\n${fenced(c.find)}`);
  if (c.kind === 'passage') b.push('The whole passage is in the file of this pull request.');
  if (c.note) b.push(`**टिप्पणी (Note):**\n\n${fenced(c.note)}`);
  b.push(`**प्रेषकः (Sent by):** ${name ? inline(name) : 'a reader'}, through the website. Id: ${id}`);
  if (c.kind !== 'report') b.push('Merge this pull request to accept the change, or close it to reject it.');
  const text2 = b.join('\n\n');
  // GitHub takes 65,536 characters; the file of the pull request has everything.
  return { title, body: text2.length > 60000 ? `${text2.slice(0, 60000)}\n\n…` : text2 };
}

const base64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
};

async function github(env, method, path, body) {
  const res = await fetch(`${env.GITHUB_API || 'https://api.github.com'}/repos/${env.GITHUB_REPO}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'tarkakosha-site',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`GitHub ${method} ${path.split('/').slice(0, 3).join('/')}: HTTP ${res.status}`);
  return res.status === 204 ? null : res.json();
}

// Without this, GitHub would put the owner's own address into every commit.
const COMMITTER = { name: 'Tarkakosha website', email: '41898282+github-actions[bot]@users.noreply.github.com' };

export async function sendChange(user, raw, env) {
  const change = cleanChange(raw);
  const title = str(raw.title, 300);
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) throw new Error('GITHUB_TOKEN or GITHUB_REPO is not set');
  await limit(env, `sent:${user.id}`, Number(env.CHANGES_A_DAY) || 60, DAY);
  const id = token(6);
  const date = new Date().toISOString().slice(0, 10);
  const about = describe({ ...change, title }, { id, name: user.name, site: env.SITE_URL || '' });
  await env.DB.prepare('INSERT INTO sent (id, user, created) VALUES (?1, ?2, ?3)').bind(id, user.id, Date.now()).run();
  let made;
  try {
    if (change.kind === 'report') {
      made = await github(env, 'POST', '/issues', { ...about, labels: ['report'] });
    } else {
      const main = env.GITHUB_BRANCH || 'main';
      const branch = `correction/${date}-${id}`;
      const file = `corrections/${date}-${id}.json`;
      const { object } = await github(env, 'GET', `/git/ref/heads/${main}`);
      await github(env, 'POST', '/git/refs', { ref: `refs/heads/${branch}`, sha: object.sha });
      try {
        await github(env, 'PUT', `/contents/${file}`, {
          message: about.title,
          branch,
          content: base64(`${JSON.stringify({ id, date, name: user.name, ...change }, null, 2)}\n`),
          author: COMMITTER,
          committer: COMMITTER,
        });
        made = await github(env, 'POST', '/pulls', { ...about, head: branch, base: main, maintainer_can_modify: false });
      } catch (err) {
        await github(env, 'DELETE', `/git/refs/heads/${branch}`).catch(() => {});
        throw err;
      }
    }
  } catch (err) {
    console.error(err.message);
    await env.DB.prepare('DELETE FROM sent WHERE id = ?1').bind(id).run();
    throw new Refused('not_sent', 502);
  }
  await env.DB.prepare('UPDATE sent SET number = ?1 WHERE id = ?2').bind(made.number, id).run();
  return { ok: true, id };
}
