import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const roots = [path.join(frontendRoot, 'src', 'copy'), path.join(frontendRoot, 'src', 'components')];
const forbidden = [/AI-powered/i, /machine learning/i, /\bML model\b/i, /artificial intelligence/i, /persisted record/i];
const violations = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      for (const pattern of forbidden) if (pattern.test(text)) violations.push(`${path.relative(frontendRoot, full)}: ${pattern}`);
    }
  }
}

for (const root of roots) walk(root);
if (violations.length) {
  console.error('User-facing copy guard failed:');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}
console.log('User-facing copy guard passed.');
