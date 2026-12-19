import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(frontendRoot, 'src');
const protectedEntries = [
  path.join(sourceRoot, 'App.tsx'),
  path.join(sourceRoot, 'components', 'PublicRiskHero.tsx'),
  path.join(sourceRoot, 'components', 'AssamOverviewMap.tsx'),
];
const forbidden = [
  `${path.sep}src${path.sep}data${path.sep}assamData`,
  `${path.sep}src${path.sep}data${path.sep}mockRiskData`,
  `${path.sep}src${path.sep}mocks${path.sep}`,
  'mockHistory',
  'mockSimulation',
  'mockAlert',
];
const visited = new Set();
const violations = [];

function resolveImport(fromFile, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.jsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')];
  return candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? null;
}

function scan(file) {
  const normalized = path.normalize(file);
  if (visited.has(normalized)) return;
  visited.add(normalized);
  const contents = fs.readFileSync(file, 'utf8');

  for (const token of forbidden) {
    if (normalized.includes(token) || contents.includes(token)) violations.push(`${path.relative(frontendRoot, file)}: ${token}`);
  }

  const importPattern = /(?:from\s*|import\s*\()(['"])(.*?)\1/g;
  for (const match of contents.matchAll(importPattern)) {
    const resolved = resolveImport(file, match[2]);
    if (resolved) scan(resolved);
  }
}

for (const entry of protectedEntries) scan(entry);

if (process.argv.includes('--bundle')) {
  const dist = path.join(frontendRoot, 'dist', 'assets');
  const sentinel = '__FLOODGUARD_MOCK_DATA_SENTINEL__';
  if (fs.existsSync(dist)) {
    for (const file of fs.readdirSync(dist).filter((name) => name.endsWith('.js'))) {
      const contents = fs.readFileSync(path.join(dist, file), 'utf8');
      if (contents.includes(sentinel)) violations.push(`dist/assets/${file}: ${sentinel}`);
    }
  }
}

if (violations.length) {
  console.error('Production Home/Risk Map mock-data guard failed:');
  for (const violation of [...new Set(violations)]) console.error(`- ${violation}`);
  process.exit(1);
}

console.log('Production Home/Risk Map mock-data guard passed.');
