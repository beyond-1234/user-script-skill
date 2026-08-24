#!/usr/bin/env node
/**
 * Zero-dependency scaffold for the multi-file Userscript mode.
 *
 * Copies templates/multi-file/ into <dir>/<name>/ and pre-fills the metadata
 * block (meta.js) and package.json from CLI arguments. Uses only Node
 * built-ins — no npm install required to run this script.
 *
 * Usage:
 *   node scripts/scaffold.mjs <project-name> --match <url> [options]
 *
 * Options:
 *   --match <url>      target page URL pattern (@match); repeatable, required
 *   --desc <text>      short description
 *   --namespace <ns>   namespace (default: http://tampermonkey.net/)
 *   --version <ver>    version (default: 0.1.0)
 *   --dir <dir>        output base directory (default: output)
 *   --force            overwrite the target directory if it exists
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_DIR = path.join(REPO_ROOT, 'templates', 'multi-file');

const USAGE = `Usage:
  node scripts/scaffold.mjs <project-name> --match <url> [options]

Options:
  --match <url>      target page URL pattern (@match); repeatable, required
  --desc <text>      short description
  --namespace <ns>   namespace (default: http://tampermonkey.net/)
  --version <ver>    version (default: 0.1.0)
  --dir <dir>        output base directory (default: output)
  --force            overwrite the target directory if it exists`;

function parseArgs(argv) {
  const args = {
    match: [],
    dir: 'output',
    namespace: 'http://tampermonkey.net/',
    version: '0.1.0',
    desc: '',
    force: false,
    name: '',
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '--match':
        args.match.push(argv[++i]);
        break;
      case '--desc':
        args.desc = argv[++i];
        break;
      case '--namespace':
        args.namespace = argv[++i];
        break;
      case '--version':
        args.version = argv[++i];
        break;
      case '--dir':
        args.dir = argv[++i];
        break;
      case '--force':
        args.force = true;
        break;
      default:
        if (a === undefined) break;
        if (a.startsWith('--')) {
          fail(`unknown option: ${a}`);
        }
        positional.push(a);
    }
  }
  args.name = positional[0];
  return args;
}

function fail(message) {
  console.error(`scaffold: ${message}\n\n${USAGE}`);
  process.exit(1);
}

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

const args = parseArgs(process.argv.slice(2));

if (!args.name) fail('missing project name');
if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(args.name)) {
  fail('project name must match [a-zA-Z0-9][a-zA-Z0-9_-]*');
}
if (args.match.length === 0) {
  fail('at least one --match <url> is required (e.g. --match "https://example.com/*")');
}
if (!fs.existsSync(TEMPLATE_DIR)) {
  fail(`template not found: ${TEMPLATE_DIR}`);
}

const target = path.join(args.dir, args.name);
if (fs.existsSync(target)) {
  if (!args.force) fail(`target already exists: ${target} (use --force to overwrite)`);
  fs.rmSync(target, { recursive: true, force: true });
}
fs.cpSync(TEMPLATE_DIR, target, { recursive: true });

// ---- rewrite meta.js ----
const metaPath = path.join(target, 'meta.js');
const description = args.desc || `${args.name} userscript`;
let meta = read(metaPath);
const replacements = {
  __NAME__: args.name,
  __NAMESPACE__: args.namespace,
  __VERSION__: args.version,
  __DESCRIPTION__: description,
  __MATCH__: args.match.join('\n// @match        '),
};
for (const [token, value] of Object.entries(replacements)) {
  meta = meta.split(token).join(value);
}
fs.writeFileSync(metaPath, meta);

// ---- rewrite package.json ----
const pkgPath = path.join(target, 'package.json');
const pkg = JSON.parse(read(pkgPath));
pkg.name = args.name;
pkg.version = args.version;
pkg.description = description;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

console.log(`\nScaffolded userscript project: ${target}`);
console.log('Metadata:');
console.log(`  @name         ${args.name}`);
for (const m of args.match) console.log(`  @match        ${m}`);
console.log(`  @namespace    ${args.namespace}`);
console.log(`  @version      ${args.version}`);
console.log('\nNext steps (npm install is a user action per environment discipline):');
console.log(`  cd ${target}`);
console.log('  npm install        # one-time, run by the user (agent must not)');
console.log('  npm run check      # validate:metadata + build + smoke');
console.log('  # then edit src/, rebuild, and deploy via Tampermonkey MCP or the install page');
