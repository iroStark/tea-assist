import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const path = '.var/releases/tea-assist-source.tar.gz';
mkdirSync('.var/releases', { recursive: true });
const files = [
  'README.md',
  'PLANO_DO_SISTEMA.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'playwright.config.ts',
  '.env.example',
  '.gitignore',
  '.dockerignore',
  '.prettierrc.json',
  '.prettierignore',
  '.github',
  'apps',
  'packages',
  'scripts',
  'tests',
  'infra',
  'docs',
];
execFileSync('tar', ['--exclude=.DS_Store', '-czf', path, ...files]);
console.log(path);
