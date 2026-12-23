// Tarkakosha on Cloudflare Workers.
//
// The website itself is static files. This program answers only
//   /data/text/…   the words of one page           (any reader, at reading speed)
//   /data/dl/…     one part of a text, to download (readers who have signed in)
//   /api/…         search, sign-in, corrections
// so that a whole text is never handed out as one file to everyone.
import { runSearch } from './search.js';
import {
  Refused, ask, currentUser, finish, forget, rename, signOut,
} from './account.js';
import { sendChange } from './changes.js';

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
const MAX_BODY = 400_000;

export const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), {
  status, headers: { ...JSON_HEADERS, ...headers },
});

const ipOf = (request) => request.headers.get('CF-Connecting-IP') || 'local';

/** Slows down programs that copy the library page by page. The limit is well
 *  above what one person reads; it is counted for each address. */
async function slowDown(limiter, key) {
  if (!limiter) return;
  const { success } = await limiter.limit({ key });
  if (!success) throw new Refused('too_fast', 429);
}

/** Only this website's own pages may ask: another website can't add this header
 *  without permission, which the server never gives. */
function fromSite(request) {
  if (request.headers.get('X-Tarkakosha') !== '1') throw new Refused('not_here', 403);
}

async function body(request) {
  fromSite(request);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) throw new Refused('not_here', 403);
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Refused('too_long', 413);
  try {
    const obj = JSON.parse(text || '{}');
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
  } catch { /* below */ }
  throw new Refused('bad_request', 400);
}

async function search(request, env, ctx, url, kosha) {
  fromSite(request);
  const q = (url.searchParams.get('q') || '').slice(0, 200);
  const cat = kosha ? '' : (url.searchParams.get('c') || '');
  const page = Number.parseInt(url.searchParams.get('n') || '1', 10) || 1;
  // The same search is answered from the cache for a while: the free plan counts
  // the rows that the database reads.
  const cache = globalThis.caches?.default;
  const key = new Request(`${url.origin}/api/${kosha ? 'kosha' : 'search'}?${new URLSearchParams({ q, c: cat, n: String(page), v: env.VERSION || '' })}`);
  const kept = cache ? await cache.match(key) : null;
  if (kept) return json(await kept.json());
  await slowDown(env.SEARCH_LIMIT, ipOf(request));
  const found = await runSearch(env.DB, q, {
    cat: cat === 'all' ? '' : cat, kosha: kosha ? (env.KOSHA || 'nyayaparibhashikapadavalee') : '', page,
  });
  delete found.read;
  if (cache) {
    const save = cache.put(key, json(found, 200, { 'Cache-Control': 'public, max-age=3600' }));
    if (ctx?.waitUntil) ctx.waitUntil(save); else await save;
  }
  return json(found);
}

async function text(request, env, url) {
  fromSite(request);
  if (!/^\/data\/text\/[a-z0-9_-]+\/k[0-9a-f]{8}\.json$/.test(url.pathname)) throw new Refused('not_found', 404);
  await slowDown(env.TEXT_LIMIT, ipOf(request));
  return passOn(await env.ASSETS.fetch(new Request(url, { headers: pick(request) })), 'private, no-cache');
}

async function download(request, env, url) {
  fromSite(request);
  if (!/^\/data\/dl\/[a-z0-9_-]+\/[0-9]{1,3}\.json$/.test(url.pathname)) throw new Refused('not_found', 404);
  const user = await currentUser(request, env);
  if (!user) throw new Refused('sign_in', 401);
  await slowDown(env.TEXT_LIMIT, `dl:${user.id}`);
  return passOn(await env.ASSETS.fetch(new Request(url, { headers: pick(request) })), 'private, no-store');
}

function pick(request) {
  const out = new Headers();
  const tag = request.headers.get('If-None-Match');
  if (tag) out.set('If-None-Match', tag);
  return out;
}

function passOn(res, cache) {
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', cache);
  headers.set('X-Robots-Tag', 'noindex');
  return new Response(res.body, { status: res.status, headers });
}

async function api(request, env, ctx, url) {
  const route = `${request.method} ${url.pathname}`;
  switch (route) {
    case 'GET /api/search': return search(request, env, ctx, url, false);
    case 'GET /api/kosha': return search(request, env, ctx, url, true);
    case 'GET /api/me': {
      const user = await currentUser(request, env);
      return json({ user: user ? { email: user.email, name: user.name } : null });
    }
    case 'POST /api/signin': return json(await ask(await body(request), env, ipOf(request), url.origin));
    case 'POST /api/verify': {
      const { user, cookie } = await finish(await body(request), env, ipOf(request));
      return json({ user: { email: user.email, name: user.name } }, 200, { 'Set-Cookie': cookie });
    }
    case 'POST /api/signout':
      await body(request);
      return json({ ok: true }, 200, { 'Set-Cookie': await signOut(request, env) });
    case 'POST /api/me': return json({ user: await rename(await need(request, env), await body(request), env) });
    case 'DELETE /api/me': {
      await body(request);
      return json({ ok: true }, 200, { 'Set-Cookie': await forget(await need(request, env), env) });
    }
    case 'POST /api/change': {
      const change = await body(request);
      return json(await sendChange(await need(request, env), change, env));
    }
    default: throw new Refused('not_found', 404);
  }
}

async function need(request, env) {
  const user = await currentUser(request, env);
  if (!user) throw new Refused('sign_in', 401);
  return user;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(request, env, ctx, url);
      if (url.pathname.startsWith('/data/text/')) return await text(request, env, url);
      if (url.pathname.startsWith('/data/dl/')) return await download(request, env, url);
      return await env.ASSETS.fetch(request);
    } catch (err) {
      if (err instanceof Refused) return json({ error: err.code }, err.status);
      // Never the address or the text a reader sent: only what went wrong.
      console.error(`${request.method} ${url.pathname}: ${err?.message || err}`);
      return json({ error: 'server' }, 500);
    }
  },

  /** Once a day: remove what is no longer needed. */
  async scheduled(event, env) {
    const now = Date.now();
    await env.DB.batch(['signins', 'sessions', 'counts'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE expires < ?1`).bind(now)));
  },
};
