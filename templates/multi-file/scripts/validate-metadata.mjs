import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const metaPath = path.join(root, 'meta.js');

if (!fs.existsSync(metaPath)) {
  console.error('Missing metadata file: meta.js');
  process.exit(1);
}

const source = fs.readFileSync(metaPath, 'utf8');

const errors = [];
const warnings = [];

// Recursively collect file paths (manual walk keeps full paths, unlike
// readdirSync({ recursive: true }) whose Dirent.name is only the basename).
function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(p, out);
    } else if (entry.isFile()) {
      out.push(p);
    }
  }
  return out;
}

// Strip comments and string literals before scanning for GM_* usage, so
// mentions inside comments/strings are not falsely reported as usage.
function stripCommentsAndStrings(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/`(?:[^`\\]|\\.)*`/g, '``');
}

// 0. Source-of-truth sanity: src/ is the source, dist/ is generated output.
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');
if (!fs.existsSync(srcDir)) {
  console.error('Missing source directory: src/ (never edit dist/ directly)');
  process.exit(1);
}
if (fs.existsSync(distDir)) {
  const artifacts = fs.readdirSync(distDir).filter((f) => f.endsWith('.user.js'));
  const distTime = artifacts.length
    ? Math.max(...artifacts.map((f) => fs.statSync(path.join(distDir, f)).mtimeMs))
    : 0;
  const srcNewer = walkFiles(srcDir).some((p) => fs.statSync(p).mtimeMs > distTime);
  if (srcNewer) {
    warnings.push('src/ is newer than the built artifact(s) in dist/; rebuild with npm run build');
  }
}

// 1. Locate and extract the metadata block.
const blockMatch = source.match(/\/\/\s*==UserScript==\s*([\s\S]*?)\/\/\s*==\/UserScript==/);
if (!blockMatch) {
  console.error('Missing // ==UserScript== metadata block in meta.js');
  process.exit(1);
}
const block = blockMatch[1];

// 2. Parse directive values (repeatable directives produce arrays).
const directives = new Map();
for (const line of block.split('\n')) {
  const m = line.match(/\/\/\s*@(\S+)\s*(.*)/);
  if (!m) continue;
  const key = m[1];
  const value = m[2].trim();
  if (!directives.has(key)) directives.set(key, []);
  directives.get(key).push(value);
}

const get = (key) => directives.get(key) ?? [];
const first = (key) => get(key)[0] ?? '';

// 3. Required directives with non-empty values.
const required = ['name', 'match', 'grant', 'run-at'];
for (const key of required) {
  if (get(key).length === 0) {
    errors.push(`Missing required metadata directive: @${key}`);
  } else if (first(key) === '') {
    errors.push(`Metadata directive @${key} has an empty value`);
  }
}
if (get('version').length === 0) {
  warnings.push('No @version directive; consider adding one for deploy tracking');
}

// 4. Semantic validation of directive values.
const RUN_AT_VALUES = new Set([
  'document-start',
  'document-end',
  'document-idle',
  'document-body',
  'context-menu',
  'menu',
]);
for (const v of get('run-at')) {
  if (!RUN_AT_VALUES.has(v)) {
    errors.push(`Invalid @run-at value "${v}" (expected one of: ${[...RUN_AT_VALUES].join(', ')})`);
  }
}

for (const v of get('grant')) {
  const valid =
    v === 'none' || v === 'unsafeWindow' || v === 'window.close' || /^GM_[A-Za-z_]+$/.test(v);
  if (!valid) {
    warnings.push(`Unrecognized @grant value "${v}"; verify it is a real GM_ API`);
  }
}

if (get('connect').some((v) => v === '*')) {
  warnings.push('@connect * grants broad cross-origin access; narrow it to the required hosts');
}
if (get('match').some((v) => v === '*://*/*')) {
  warnings.push('@match *://*/* runs on every page; narrow it to the target site');
}

// 5. Minimal-permission contract. rollup-plugin-userscript auto-appends
// @grant for every GM_* / unsafeWindow API used in src/, so @grant none must
// not coexist with GM_* usage in the source (that would emit a contradiction).
const gmApiRegex = /\b(?:GM(?:[._][A-Za-z_$][\w$]*)+|unsafeWindow)\b/g;
const gmUsage = [];
if (fs.existsSync(srcDir)) {
  for (const p of walkFiles(srcDir)) {
    if (!p.endsWith('.js')) continue;
    const text = stripCommentsAndStrings(fs.readFileSync(p, 'utf8'));
    for (const match of text.matchAll(gmApiRegex)) {
      gmUsage.push(`${path.relative(root, p)}: ${match[0]}`);
    }
  }
}

if (get('grant').includes('none') && gmUsage.length > 0) {
  errors.push(
    '@grant none conflicts with GM_* usage in src/. Remove @grant none and declare the needed grants in meta.js (the plugin also appends used GM_* automatically):\n  ' +
      gmUsage.slice(0, 5).join('\n  ')
  );
}
if (!get('grant').includes('none') && gmUsage.length > 0) {
  warnings.push(
    `GM_* usage detected (${[...new Set(gmUsage.map((u) => u.split(': ')[1]))].join(', ')}); the plugin auto-appends the matching @grant directives at build time`
  );
}

// 6. Report.
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length > 0) {
  console.error('Metadata validation failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Metadata validation passed (${first('name') || 'unnamed'} @version ${first('version') || 'unset'}).`);
