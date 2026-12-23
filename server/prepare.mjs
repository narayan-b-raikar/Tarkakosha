// Makes the settings for publishing, from wrangler.jsonc and the values that the
// owner has stored at GitHub. The workflow server.yml runs it before each time
// the website is published:
//
//   node prepare.mjs        writes wrangler.deploy.json and secrets.deploy.json
//
//   DOMAIN            the website's address without https://, for example example.in
//   MAIL_DOMAIN       the domain verified at Resend (the same one when left out)
//   RESEND_KEY        the key from Resend
//   SITE_GITHUB_TOKEN the key from GitHub that may open pull requests
//
// It also makes the database the first time.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/;

/** wrangler.jsonc has comments only on lines of their own. */
export const readConfig = (text) => JSON.parse(text.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'));

export function deployConfig(config, { domain, mailDomain, databaseId, version }) {
  if (!HOST.test(domain)) throw new Error(`DOMAIN is not a domain name: ${JSON.stringify(domain)}`);
  const from = mailDomain || domain;
  if (!HOST.test(from)) throw new Error(`MAIL_DOMAIN is not a domain name: ${JSON.stringify(from)}`);
  return {
    ...config,
    d1_databases: config.d1_databases.map((d) => ({ ...d, database_id: databaseId })),
    routes: [{ pattern: domain, custom_domain: true }],
    // Only the domain itself, so that the limits for each reader always hold.
    workers_dev: false,
    preview_urls: false,
    vars: {
      ...config.vars, SITE_URL: `https://${domain}`, MAIL_FROM: `Tarkakosha <pravesha@${from}>`, VERSION: version || '',
    },
  };
}

function main() {
  const { DOMAIN = '', MAIL_DOMAIN = '', RESEND_KEY, SITE_GITHUB_TOKEN, GITHUB_SHA = '' } = process.env;
  for (const [k, v] of Object.entries({ DOMAIN, RESEND_KEY, SITE_GITHUB_TOKEN })) {
    if (!v) { console.error(`${k} is not set. See server/README.md.`); process.exit(1); }
  }
  const config = readConfig(readFileSync(new URL('wrangler.jsonc', import.meta.url), 'utf8'));
  const wrangler = (...args) => execFileSync('npx', ['wrangler', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const name = config.d1_databases[0].database_name;
  const find = () => JSON.parse(wrangler('d1', 'list', '--json')).find((d) => d.name === name)?.uuid;
  let databaseId = find();
  if (!databaseId) { wrangler('d1', 'create', name); databaseId = find(); }
  if (!databaseId) throw new Error('the database could not be made');

  const secrets = { RESEND_KEY, GITHUB_TOKEN: SITE_GITHUB_TOKEN };
  // The key behind the sign-ins is made once and kept only at Cloudflare. A new
  // one signs every reader out, and does no other harm.
  let known = [];
  try { known = JSON.parse(wrangler('secret', 'list', '--name', config.name, '--format', 'json')).map((s) => s.name); } catch { /* not published yet */ }
  if (!known.includes('SECRET')) secrets.SECRET = randomBytes(32).toString('hex');

  writeFileSync(new URL('wrangler.deploy.json', import.meta.url), JSON.stringify(deployConfig(config, {
    domain: DOMAIN.trim().toLowerCase(), mailDomain: MAIL_DOMAIN.trim().toLowerCase(), databaseId, version: GITHUB_SHA.slice(0, 7),
  }), null, 2));
  writeFileSync(new URL('secrets.deploy.json', import.meta.url), JSON.stringify(secrets), { mode: 0o600 });
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main();
