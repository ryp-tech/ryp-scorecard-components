// This repository is PUBLIC. Fail if any shipped or source file names a real service, URL or store.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
// Generic vendor and store patterns only (naming our own project or bucket ids here would publish them).
const FORBIDDEN = [
  /sugarondemand/i, /storage\.googleapis\.com/i, /storage\.cloud\.google\.com/i, /gs:\/\//i, /\.run\.app/i,
  /restyourpaws\.(com|co)/i, /supabase\.co/i, /bigquery/i,
];
const files = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : [p];
}) : []);

describe('public repository safety', () => {
  const scanned = [...files(join(ROOT, 'src')), ...files(join(ROOT, 'dist')).filter((f) => !f.endsWith('.map')), join(ROOT, 'README.md'), join(ROOT, 'package.json')];
  it('no service URL, bucket, project or store name in src/, dist/, the README or package.json', () => {
    const hits = scanned.flatMap((f) => FORBIDDEN.filter((re) => re.test(readFileSync(f, 'utf8'))).map((re) => `${f.replace(ROOT, '')}: ${re}`));
    expect(hits).toEqual([]);
  });
  it('no criteria document is bundled', () => {
    expect(scanned.filter((f) => f.endsWith('.md') && !f.endsWith('README.md'))).toEqual([]);
  });
});
