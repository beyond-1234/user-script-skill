const fs = require('fs');
const path = require('path');

const root = __dirname.replace(/\/scripts$/, '');
const sourcePath = path.join(root, 'src', 'index.js');
const distDir = path.join(root, 'dist');
const outputPath = path.join(distDir, 'demo.user.js');

if (!fs.existsSync(sourcePath)) {
  console.error('Missing source file: src/index.js');
  process.exit(1);
}

const source = fs.readFileSync(sourcePath, 'utf8');
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outputPath, source, 'utf8');
console.log(`Built demo bundle: ${outputPath}`);
