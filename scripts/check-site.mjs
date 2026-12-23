import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';

const root = path.resolve('dist');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const siteJs = await readFile(path.join(root, 'site.js'), 'utf8');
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

const emailMatch = siteJs.match(/const\s+contactEmail\s*=\s*'([^']+)'/);
assert.ok(emailMatch && emailMatch[1].trim() === 'info@oguzhanocak.com', 'contactEmail must be set to info@oguzhanocak.com');

for (const forbidden of [
  'I’m Oğuzhan',
  "I'm Oğuzhan",
  'My local commitment',
  'My role is',
  'A personal commitment',
]) {
  assert.ok(!html.includes(forbidden), `Individual-person phrasing found in index.html: ${forbidden}`);
}

await access(path.resolve('worker/src/index.js'));
console.log('Site checks passed: local assets, anchor targets, unique IDs, contact email and corporate voice.');
