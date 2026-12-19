import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const protectedFiles = [
  'App.tsx',
  path.join('components', 'PublicRiskHero.tsx'),
  path.join('components', 'AssamOverviewMap.tsx'),
];
const forbidden = [
  'src/data/assamData',
  'src/data/mockRiskData',
  'src/mocks/',
  'mockHistory',
  'mockSimulation',
  'mockAlert',
  'DEFAULT_MOCK_MAP_PREDICTIONS',
];

const violations = [];
for (const relative of protectedFiles) {
  const file = path.join(root, relative);
  const contents = fs.readFileSync(file, 'utf8');
  for (const token of forbidden) {
    if (contents.includes(token)) violations.push(`${relative}: ${token}`);
  }
}

if (violations.length) {
  console.error('Production Home/Risk Map mock-data guard failed:');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log('Production Home/Risk Map mock-data guard passed.');
