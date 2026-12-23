// Brings the search database up to date:
//   node sync.mjs --local
//   node sync.mjs --remote --config wrangler.deploy.json
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const where = process.argv.includes('--remote') ? '--remote' : '--local';
const at = process.argv.indexOf('--config');
const config = at > 0 ? ['--config', process.argv[at + 1]] : [];
const wrangler = (...args) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', where, '--yes', ...config, ...args], {
  encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'],
});
wrangler('--file', 'schema.sql');
const have = wrangler('--json', '--command', "SELECT 'g' AS k, num AS a, id AS b FROM grantha UNION ALL SELECT 'd', id, hash FROM doc");
const dir = mkdtempSync(join(tmpdir(), 'tarkakosha-'));
writeFileSync(join(dir, 'have.json'), have.slice(have.indexOf('[')));
const said = execFileSync('node', ['sync-search.mjs', 'dist/search', join(dir, 'have.json'), join(dir, 'search.sql')], { encoding: 'utf8' });
process.stdout.write(said);
if (!said.startsWith('0 rows') || have.includes('"g"')) wrangler('--file', join(dir, 'search.sql'));
