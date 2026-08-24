import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const artifacts = fs.existsSync(distDir)
  ? fs.readdirSync(distDir).filter((f) => f.endsWith('.user.js'))
  : [];

if (artifacts.length === 0) {
  console.error('Missing built artifact: no .user.js in dist/ (run npm run build)');
  process.exit(1);
}
// Validate the newest artifact regardless of its configured output name.
const target = path.join(
  distDir,
  artifacts.sort((a, b) => fs.statSync(path.join(distDir, b)).mtimeMs - fs.statSync(path.join(distDir, a)).mtimeMs)[0]
);

const content = fs.readFileSync(target, 'utf8');

// The generated metadata header must be present in the deployable artifact.
const required = ['@name', '@match', '@grant', '@run-at'];
const missing = required.filter((token) => !content.includes(token));

if (missing.length > 0) {
  console.error(`Artifact missing expected metadata markers: ${missing.join(', ')}`);
  process.exit(1);
}

// The artifact must parse as plain JavaScript.
try {
  new vm.Script(content);
} catch (err) {
  console.error('Smoke check failed: artifact is not valid JavaScript.');
  console.error(err.message);
  process.exit(1);
}

// Informational: the scaffold runtime observes DOM mutations for SPA pages.
if (!content.includes('MutationObserver')) {
  console.warn('warning: artifact contains no MutationObserver; SPA re-renders may need a lifecycle hook');
}

console.log('Smoke check passed.');
