import 'dotenv/config';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomBytes, scryptSync, createCipheriv } from 'node:crypto';
if (!process.env.BACKUP_PASSWORD || process.env.BACKUP_PASSWORD.length < 16)
  throw new Error('Defina BACKUP_PASSWORD com pelo menos 16 caracteres.');
const url = new URL(process.env.DATABASE_URL);
const env = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username) || process.env.USER,
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: url.pathname.slice(1),
};
const temp = mkdtempSync(join(tmpdir(), 'tea-backup-'));
try {
  execFileSync('pg_dump', ['--format=custom', '--file', join(temp, 'database.dump')], {
    env,
    stdio: 'pipe',
  });
  const reports = resolve(process.env.STORAGE_DIR || '.var/reports');
  mkdirSync(join(temp, 'reports'));
  if (existsSync(reports)) {
    execFileSync('cp', ['-R', reports + '/.', join(temp, 'reports')]);
  }
  writeFileSync(
    join(temp, 'manifest.json'),
    JSON.stringify({ version: 1, createdAt: new Date().toISOString(), database: env.PGDATABASE }),
  );
  const bundle = join(temp, 'bundle.tar.gz');
  execFileSync('tar', ['-czf', bundle, '-C', temp, 'database.dump', 'reports', 'manifest.json']);
  const raw = readFileSync(bundle);
  if (raw.length > 256 * 1024 * 1024)
    throw new Error('Use backups geridos para volumes superiores a 256 MB.');
  const salt = randomBytes(16),
    iv = randomBytes(12),
    key = scryptSync(process.env.BACKUP_PASSWORD, salt, 32);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(raw), cipher.final()]);
  const out = resolve(process.argv[2] || `.var/backups/tea-${Date.now()}.enc`);
  mkdirSync(resolve(out, '..'), { recursive: true, mode: 0o700 });
  writeFileSync(
    out,
    Buffer.concat([Buffer.from('TEABK001'), salt, iv, cipher.getAuthTag(), encrypted]),
    { mode: 0o600 },
  );
  console.log(`Backup cifrado: ${out}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
