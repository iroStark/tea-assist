import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
mkdirSync('.var', { recursive: true });
if (!existsSync('.env'))
  writeFileSync(
    '.env',
    `NODE_ENV=development\nPORT=4310\nAPP_ORIGIN=http://localhost:5173\nDATABASE_URL=postgres://localhost:5432/tea_assist\nJWT_SECRET=${randomBytes(48).toString('hex')}\nENCRYPTION_KEY=${randomBytes(32).toString('hex')}\nDEMO_MODE=true\nSTORAGE_DIR=.var/reports\n`,
    { mode: 0o600 },
  );
try {
  execFileSync('createdb', ['tea_assist'], { stdio: 'pipe' });
} catch (e) {
  if (!String(e.stderr).includes('already exists') && !String(e.stderr).includes('já existe')) {
    console.error('Configure PostgreSQL e DATABASE_URL antes de migrar.');
    process.exit(1);
  }
}
execFileSync('npm', ['run', 'db:migrate'], { stdio: 'inherit' });
execFileSync('npm', ['run', 'db:seed'], { stdio: 'inherit' });
