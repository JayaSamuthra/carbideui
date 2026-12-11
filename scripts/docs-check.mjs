/**
 * docs-check.mjs  (`npm run docs:check`)
 *
 * Fails when the AI-facing docs drift from the library's public API:
 *  - an exported component/directive/service has no `docs/<name>.md`
 *  - a doc maps to no export
 *  - a props/API table is missing, or its rows (name, type, default, required)
 *    differ from what the source declares (run `npm run docs:gen` to refresh)
 *  - required headings are missing or out of order
 *  - descriptions were left as `TODO: describe`
 *  - relative links in docs / AGENTS.md / llms.txt do not resolve
 * `TODO: verify` markers are reported as warnings.
 */
import { existsSync, readFileSync, readdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { extractApi } from './docs-api.mjs';
import { DOCS_DIR, START, END, parseTable, renderTable } from './docs-gen.mjs';

const PKG = resolve(import.meta.dirname, '../projects/carbideui');
const HEADINGS = ['## Import', '## Props|## API', '## Examples', '## Composition', '## Do', "## Don't", '## Accessibility', '## Related'];
const errors = [];
const warnings = [];

const api = extractApi();
const byDoc = new Map(api.map((e) => [e.docName, e]));
const files = readdirSync(DOCS_DIR).filter((f) => f.endsWith('.md'));

for (const e of api) {
  if (!files.includes(`${e.docName}.md`)) errors.push(`missing doc: docs/${e.docName}.md (${e.className})`);
}
for (const f of files) {
  if (!byDoc.has(f.replace(/\.md$/, ''))) errors.push(`orphan doc: docs/${f} does not map to an export`);
}


for (const e of api) {
  const path = resolve(DOCS_DIR, `${e.docName}.md`);
  if (!existsSync(path)) continue;
  const rel = `docs/${e.docName}.md`;
  const text = readFileSync(path, 'utf8');

  if (!text.startsWith(`# ${e.className}\n`)) errors.push(`${rel}: first line must be "# ${e.className}"`);

  let last = -1;
  for (const h of HEADINGS) {
    const idx = Math.min(...h.split('|').map((x) => { const i = text.indexOf(`\n${x}\n`); return i < 0 ? Infinity : i; }));
    if (idx === Infinity) errors.push(`${rel}: missing heading ${h}`);
    else if (idx < last) errors.push(`${rel}: heading ${h} out of order`);
    else last = idx;
  }

  const a = text.indexOf(START.slice(0, 20));
  const b = text.indexOf(END);
  if (a < 0 || b < 0) {
    errors.push(`${rel}: props table markers missing`);
  } else {
    const block = text.slice(text.indexOf('-->', a) + 3, b);
    const actual = parseTable(block);
    const expected = parseTable(renderTable(e));
    for (const [name, row] of expected) {
      const got = actual.get(name);
      if (!got) { errors.push(`${rel}: table is missing \`${name}\` (run npm run docs:gen)`); continue; }
      const cmp = (row.cols.slice(0, -1).join('|') !== got.cols.slice(0, -1).join('|'));
      if (cmp) errors.push(`${rel}: \`${name}\` differs from source: expected [${row.cols.slice(1, -1).join(' | ')}] got [${got.cols.slice(1, -1).join(' | ')}]`);
    }
    for (const name of actual.keys()) if (!expected.has(name)) errors.push(`${rel}: table lists \`${name}\`, which does not exist in source`);
    for (const [name, row] of actual) if (/TODO: describe/.test(row.description)) errors.push(`${rel}: \`${name}\` has no description`);
  }

  const body = text.replace(/<!-- docs:props:start[\s\S]*?docs:props:end -->/, '');
  if (/TODO(?!: verify)/.test(body)) errors.push(`${rel}: unresolved TODO placeholder (use "TODO: verify" only for facts that cannot be determined)`);
  const verify = (text.match(/TODO: verify[^\n]*/g) ?? []).length;
  if (verify) warnings.push(`${rel}: ${verify} × TODO: verify`);
}

// relative links
for (const file of [...files.map((f) => resolve(DOCS_DIR, f)), resolve(PKG, 'AGENTS.md'), resolve(PKG, 'llms.txt')]) {
  if (!existsSync(file)) { errors.push(`missing file: ${file.replace(PKG + '/', '')}`); continue; }
  const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^[a-z]+:/i.test(target)) continue;
    if (!existsSync(resolve(dirname(file), target))) errors.push(`${file.replace(PKG + '/', '')}: broken link ${m[1]}`);
  }
}

// AGENTS.md / llms.txt must reference every doc
for (const idx of ['AGENTS.md', 'llms.txt']) {
  const p = resolve(PKG, idx);
  if (!existsSync(p)) continue;
  const t = readFileSync(p, 'utf8');
  for (const f of files) if (!t.includes(`docs/${f}`)) errors.push(`${idx}: does not reference docs/${f}`);
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
console.log(`\ndocs:check — ${api.length} exports, ${files.length} docs, ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
