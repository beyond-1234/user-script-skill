#!/usr/bin/env node
/**
 * Integration smoke test for the multi-file scaffold pipeline.
 * Usage: node scripts/test-integration.mjs
 *
 * Zero-dependency (node built-ins). Runs:
 *   1. scaffold -> validate with a nested src/ subdirectory (regression test
 *      for the old readdirSync({recursive: true}) basename-only bug)
 *   2. GM_* conflict detection: real usage => error; comment/string mention => no error
 *   3. full build + smoke IF the generated project has rollup installed
 *      (after the user runs `npm install`); otherwise prints a skip note.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'userscript-skill-test-'));
const project = path.join(tmp, 'it-demo');

const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};

const failures = [];
const step = (name, ok, detail = '') => {
  const line = detail.replace(/\s+/g, ' ').trim().slice(0, 160);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${line ? ` — ${line}` : ''}`);
  if (!ok) failures.push(name);
};

// 1. scaffold
const sc = run(process.execPath, [
  path.join(ROOT, 'scripts/scaffold.mjs'),
  'it-demo',
  '--match',
  'https://example.com/*',
  '--dir',
  tmp,
]);
step('scaffold generates project', sc.status === 0);

// nested directory (regression: basename-only statSync used to crash here)
fs.mkdirSync(path.join(project, 'src/components'), { recursive: true });
fs.writeFileSync(path.join(project, 'src/components/helper.js'), 'export const helper = 1;\n');

// 2. validate with nested src/ subdirectory (must not crash)
const v1 = run(process.execPath, [path.join(project, 'scripts/validate-metadata.mjs')], project);
step('validate passes with nested src/ subdirectory', v1.status === 0, (v1.stderr || v1.stdout));

// 3. GM conflict: real usage => error
fs.writeFileSync(path.join(project, 'src/components/gm-use.js'), "GM_getValue('k', 'v');\n");
const v2 = run(process.execPath, [path.join(project, 'scripts/validate-metadata.mjs')], project);
step('GM_* real usage => conflict error', v2.status !== 0);

// 4. GM mention in comment/string => no false positive
fs.rmSync(path.join(project, 'src/components/gm-use.js'));
fs.writeFileSync(
  path.join(project, 'src/components/gm-comment.js'),
  "// GM_getValue is documented elsewhere\nconst note = 'GM_setValue example';\n"
);
const v3 = run(process.execPath, [path.join(project, 'scripts/validate-metadata.mjs')], project);
step('GM_* in comments/strings => not flagged', v3.status === 0, (v3.stderr || v3.stdout));

// 5. full build + smoke if rollup is installed
if (fs.existsSync(path.join(project, 'node_modules/rollup'))) {
  const build = run('npm', ['run', 'build'], project);
  step('build', build.status === 0, (build.stderr || build.stdout));
  const smoke = run('npm', ['run', 'smoke'], project);
  step('smoke', smoke.status === 0, (smoke.stderr || smoke.stdout));
} else {
  console.log('SKIP  build + smoke (npm install not run in the generated project — run it to enable the full chain)');
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length > 0) {
  console.error(`\nIntegration test FAILED: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nIntegration test passed.');
