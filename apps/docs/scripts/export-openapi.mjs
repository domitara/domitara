import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const schema = execFileSync('go', ['run', './cmd/exportopenapi'], {
  cwd: new URL('../../api/', import.meta.url),
});

const output = new URL('../.generated/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('openapi.json', output), schema);
