// Signing in with an email address and no password: the reader gets a mail with
// a six-digit code and a link, and either of them signs in, once.
import { mail } from './mail.js';

export class Refused extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const CODE_TIME = 15 * MINUTE;
const TRIES = 5;
const SESSION_TIME = 60 * DAY;
const COOKIE = '__Host-tarkakosha';

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export function token(bytes = 32) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

/** A hash that can't be worked out without the server's secret. */
export async function keyed(env, purpose, value) {
  if (!env.SECRET || env.SECRET.length < 32) throw new Error('SECRET is not set');
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(`${purpose}\n${value}`)));
}

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i += 1) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

/** Six digits, every number equally likely. */
export function sixDigits() {
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box); while (box[0] >= 4_294_000_000);
  return String(box[0] % 1_000_000).padStart(6, '0');
}

export function cleanEmail(value) {
  const s = String(value || '').normalize('NFC').trim().toLowerCase();
  if (s.length > 254 || !/^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\.]{2,}$/.test(s)) throw new Refused('bad_email');
  return s;
}

/** A name shown to everyone beside a correction. An address is never let through. */
export function cleanName(value) {
  // eslint-disable-next-line no-control-regex
  const s = String(value || '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim();
  if ([...s].length > 60 || /[@<>[\]()`*_#|\\]|https?:|www\./i.test(s)) throw new Refused('bad_name');
  return s;
}

/** Count one more use of k and refuse when there are more than max in the time. */
export async function limit(env, k, max, time, code = 'too_many') {
  const now = Date.now();
  const row = await env.DB.prepare(`INSERT INTO counts (k, n, expires) VALUES (?1, 1, ?2)
    ON CONFLICT (k) DO UPDATE SET n = CASE WHEN expires < ?3 THEN 1 ELSE n + 1 END,
      expires = CASE WHEN expires < ?3 THEN ?2 ELSE expires END
    RETURNING n`).bind(k, now + time, now).first();
  if (row.n > max) throw new Refused(code, 429);
}

export async function ask({ email, lang }, env, ip, origin) {
  const to = cleanEmail(email);
  // Addresses are counted by their hashes. The last one keeps within the free
  // plan of the mail service (100 mails a day).
  await limit(env, `ip:${await keyed(env, 'ip', ip)}`, 20, 60 * MINUTE);
  await limit(env, `to:${await keyed(env, 'to', to)}`, 4, 30 * MINUTE);
  await limit(env, `day:${new Date().toISOString().slice(0, 10)}`, Number(env.MAILS_A_DAY) || 90, DAY, 'mail_full');
  const code = sixDigits();
  const link = token();
  await env.DB.prepare(`INSERT INTO signins (email, code, link, tries, expires) VALUES (?1, ?2, ?3, 0, ?4)
    ON CONFLICT (email) DO UPDATE SET code = excluded.code, link = excluded.link, tries = 0, expires = excluded.expires`)
    .bind(to, await keyed(env, 'code', `${to}\n${code}`), await keyed(env, 'link', link), Date.now() + CODE_TIME).run();
  if (!await mail(env, { to, code, link: `${origin}/#/signin?t=${link}`, lang })) throw new Refused('mail_failed', 502);
  return { ok: true };
}

export async function finish({ email, code, link }, env, ip) {
  await limit(env, `try:${await keyed(env, 'ip', ip)}`, 40, 60 * MINUTE);
  const now = Date.now();
  let to;
  if (link) {
    if (!/^[0-9a-f]{64}$/.test(String(link))) throw new Refused('bad_link');
    // Used and removed in one step, so that a link works once.
    const row = await env.DB.prepare('DELETE FROM signins WHERE link = ?1 AND expires > ?2 RETURNING email')
      .bind(await keyed(env, 'link', link), now).first();
    if (!row) throw new Refused('bad_link');
    to = row.email;
  } else {
    to = cleanEmail(email);
    const digits = toDigits(code);
    if (digits.length !== 6) throw new Refused('bad_code');
    const row = await env.DB.prepare('UPDATE signins SET tries = tries + 1 WHERE email = ?1 AND expires > ?2 RETURNING code, tries')
      .bind(to, now).first();
    if (!row) throw new Refused('old_code');
    if (row.tries > TRIES) throw new Refused('old_code');
    if (!sameText(row.code, await keyed(env, 'code', `${to}\n${digits}`))) throw new Refused('bad_code');
    const gone = await env.DB.prepare('DELETE FROM signins WHERE email = ?1 AND code = ?2 RETURNING email').bind(to, row.code).first();
    if (!gone) throw new Refused('old_code');
  }
  const user = await env.DB.prepare(`INSERT INTO users (id, email, name, created, seen) VALUES (?1, ?2, '', ?3, ?3)
    ON CONFLICT (email) DO UPDATE SET seen = excluded.seen RETURNING id, email, name`).bind(token(12), to, now).first();
  const secret = token();
  await env.DB.prepare('INSERT INTO sessions (id, user, expires) VALUES (?1, ?2, ?3)')
    .bind(await keyed(env, 'session', secret), user.id, now + SESSION_TIME).run();
  return { user, cookie: cookie(secret, SESSION_TIME / 1000) };
}

/** Digits as typed: with spaces, or in Devanagari or Kannada script. */
export function toDigits(value) {
  return String(value ?? '').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/[೦-೯]/g, (d) => String(d.charCodeAt(0) - 0xce6)).replace(/[^0-9]/g, '');
}

const cookie = (value, age) => `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;

function secretOf(request) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`).exec(request.headers.get('Cookie') || '');
  return m ? m[1] : '';
}

export async function currentUser(request, env) {
  const secret = secretOf(request);
  if (!secret) return null;
  return env.DB.prepare(`SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user
    WHERE s.id = ?1 AND s.expires > ?2`).bind(await keyed(env, 'session', secret), Date.now()).first();
}

export async function signOut(request, env) {
  const secret = secretOf(request);
  if (secret) await env.DB.prepare('DELETE FROM sessions WHERE id = ?1').bind(await keyed(env, 'session', secret)).run();
  return cookie('', 0);
}

export async function rename(user, { name }, env) {
  const clean = cleanName(name);
  await env.DB.prepare('UPDATE users SET name = ?1 WHERE id = ?2').bind(clean, user.id).run();
  return { email: user.email, name: clean };
}

/** Remove the reader's address and everything that ties them to a correction. */
export async function forget(user, env) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sent WHERE user = ?1').bind(user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user = ?1').bind(user.id),
    env.DB.prepare('DELETE FROM signins WHERE email = ?1').bind(user.email),
    env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(user.id),
  ]);
  return cookie('', 0);
}
