const fs = require('fs');
const path = require('path');

const root = __dirname.replace(/\/scripts$/, '');
const sourcePath = path.join(root, 'src', 'index.js');
const expected = ['@name', '@match', '@grant', '@run-at', 'MutationObserver'];

if (!fs.existsSync(sourcePath)) {
  console.error('Missing source file: src/index.js');
  process.exit(1);
}

const source = fs.readFileSync(sourcePath, 'utf8');
const missing = expected.filter((token) => !source.includes(token));

if (missing.length > 0) {
  console.error(`Missing expected markers: ${missing.join(', ')}`);
  process.exit(1);
}

console.log('Demo validation passed.');
