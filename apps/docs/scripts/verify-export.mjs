import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import { basePath } from '../site.config.mjs';

const legacyPaths = [
  '',
  'getting-started/installation',
  'getting-started/configuration',
  'features/asset-ids',
  'features/electrical-panels',
  'features/homes',
  'features/inventory',
  'features/locations-labels',
  'features/maintenance',
  'features/maintenance-schedules',
  'mobile',
  'api/overview',
];

await Promise.all(legacyPaths.map((path) => access(join('out', path, 'index.html'))));

const intro = await readFile('out/index.html', 'utf8');
assert(
  intro.includes('src="' + basePath + '/img/web/dashboard.png"'),
  'Missing prefixed screenshot'
);
assert(
  intro.includes('href="' + basePath + '/getting-started/installation/"'),
  'Missing prefixed guide link'
);
await access('out/img/web/dashboard.png');

const schema = JSON.parse(await readFile('.generated/openapi.json', 'utf8'));
const methods = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']);
const operationCount = Object.values(schema.paths).flatMap((path) =>
  Object.keys(path).filter((method) => methods.has(method))
).length;
const referenceFiles = await readdir('out/api/reference', { recursive: true });
const referenceCount = referenceFiles.filter((file) => basename(file) === 'index.html').length - 1;
assert(operationCount > 0, 'The exported schema has no operations');
assert.equal(referenceCount, operationCount, 'Each operation should have a reference page');

const searchIndex = await readFile('out/search-index.json');
const searchUrl = basePath + '/search-index.json';
globalThis.fetch = async (url) => {
  assert.equal(url, searchUrl);
  return new Response(searchIndex);
};
const client = staticClient({ from: searchUrl });
for (const [query, path] of [
  ['maintenance schedule ideas', '/features/maintenance-schedules'],
  ['notification destinations', '/api/reference/admin/get-admin-notification-destinations'],
]) {
  const results = await client.search(query);
  assert(
    results.some((result) => result.url === path),
    'Missing search result for ' + query
  );
}

console.log(
  'Verified existing guide paths, the Pages prefix, static search, and ' +
    operationCount +
    ' API operations.'
);
