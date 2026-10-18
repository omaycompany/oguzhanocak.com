import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';

const root = path.resolve('dist');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'IDs must be unique');
for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
  const url = match[1];
  if (url.startsWith('#')) {
    if (url.length > 1) assert.ok(ids.includes(url.slice(1)), `Missing anchor ${url}`);
  } else if (!/^(https?:|mailto:|data:)/.test(url)) {
    await access(path.join(root, url));
  }
}
for (const match of (await readFile(path.join(root, 'style.css'), 'utf8')).matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)) {
  await access(path.join(root, match[1]));
}
console.log('Site checks passed: local assets, anchor targets and unique IDs.');
