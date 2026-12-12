import 'dotenv/config';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { scryptSync, createDecipheriv } from 'node:crypto';
import { Client } from 'pg';
if (!process.env.BACKUP_PASSWORD || !process.env.RESTORE_DATABASE_URL || !process.argv[2])
  throw new Error('Defina BACKUP_PASSWORD e RESTORE_DATABASE_URL, e indique o ficheiro de backup.');
const url = new URL(process.env.RESTORE_DATABASE_URL),
  dbName = url.pathname.slice(1);
if (!/^tea_assist_restore_[a-z0-9_]+$/.test(dbName))
  throw new Error('A recuperação só cria uma base isolada com prefixo tea_assist_restore_.');
const temp = mkdtempSync(join(tmpdir(), 'tea-restore-'));
let client;
try {
  const data = readFileSync(process.argv[2]);
  if (data.subarray(0, 8).toString() !== 'TEABK001') throw new Error('Formato de backup inválido');
  const key = scryptSync(process.env.BACKUP_PASSWORD, data.subarray(8, 24), 32);
  const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(24, 36));
  cipher.setAuthTag(data.subarray(36, 52));
  const raw = Buffer.concat([cipher.update(data.subarray(52)), cipher.final()]);
  const bundle = join(temp, 'bundle.tar.gz');
  writeFileSync(bundle, raw, { mode: 0o600 });
  const names = execFileSync('tar', ['-tzf', bundle], { encoding: 'utf8' }).trim().split('\n');
  if (names.some((n) => n.startsWith('/') || n.split('/').includes('..')))
    throw new Error('Caminhos inválidos no backup');
  execFileSync('tar', ['-xzf', bundle, '-C', temp]);
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  client = new Client({ connectionString: adminUrl.toString() });
  await client.connect();
  await client.query(`CREATE DATABASE ${dbName}`);
  await client.end();
  client = undefined;
  const env = {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || '5432',
    PGUSER: decodeURIComponent(url.username) || process.env.USER,
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: dbName,
  };
  execFileSync(
    'pg_restore',
    ['--exit-on-error', '--no-owner', '--dbname', dbName, join(temp, 'database.dump')],
    { env, stdio: 'pipe' },
  );
  const reportDir = resolve(`.var/restores/${dbName}/reports`);
  mkdirSync(reportDir, { recursive: true, mode: 0o700 });
  execFileSync('cp', ['-R', join(temp, 'reports') + '/.', reportDir]);
  client = new Client({ connectionString: url.toString() });
  await client.connect();
  const reports = await client.query(
    'SELECT id, ficheiro_pdf FROM relatorios WHERE ficheiro_pdf IS NOT NULL',
  );
  for (const r of reports.rows)
    await client.query('UPDATE relatorios SET ficheiro_pdf=$1 WHERE id=$2', [
      join(reportDir, basename(r.ficheiro_pdf)),
      r.id,
    ]);
  const count = await client.query('SELECT COUNT(*) FROM criancas');
  console.log(
    `Recuperação isolada concluída: ${dbName}; ${count.rows[0].count} crianças. Preserve ENCRYPTION_KEY para ler os dados.`,
  );
} finally {
  if (client) await client.end();
  rmSync(temp, { recursive: true, force: true });
}
