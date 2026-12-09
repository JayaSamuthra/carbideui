/**
 * docs-examples.mjs  (`npm run docs:examples`)
 *
 * Extracts every ```ts block from the docs and compiles it with the Angular
 * compiler (AOT, strict templates) against the library source, so examples
 * cannot reference props or components that do not exist.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { spawnSync } from 'child_process';

const ROOT = resolve(import.meta.dirname, '..');
const DOCS = resolve(ROOT, 'projects/carbideui/docs');
const OUT = resolve(ROOT, 'node_modules/.cache/carbideui-docs-examples');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const index = [];
let count = 0;
for (const f of readdirSync(DOCS).filter((x) => x.endsWith('.md'))) {
  const text = readFileSync(resolve(DOCS, f), 'utf8');
  let n = 0;
  for (const m of text.matchAll(/```ts\n([\s\S]*?)```/g)) {
    // Skip one-line import statements shown in "## Import".
    if (!/@Component|@Directive|ApplicationConfig|export /.test(m[1])) continue;
    const name = `${f.replace(/\.md$/, '')}.${++n}.ts`;
    writeFileSync(resolve(OUT, name), m[1]);
    index.push(name);
    count++;
  }
}

writeFileSync(
  resolve(OUT, 'tsconfig.json'),
  JSON.stringify({
    extends: resolve(ROOT, 'tsconfig.json'),
    compilerOptions: {
      outDir: resolve(OUT, 'out'),
      noEmit: false,
      baseUrl: ROOT,
      rootDir: ROOT,
      types: [],
      paths: { '@assistanz/carbideui': ['projects/carbideui/src/public-api.ts'] },
    },
    files: index.map((n) => resolve(OUT, n)),
    angularCompilerOptions: { strictTemplates: true, strictInjectionParameters: true },
  }),
);

console.log(`docs:examples — compiling ${count} example(s)…`);
const r = spawnSync('npx', ['ngc', '-p', resolve(OUT, 'tsconfig.json')], { cwd: ROOT, stdio: 'inherit' });
process.exit(r.status ?? 1);
