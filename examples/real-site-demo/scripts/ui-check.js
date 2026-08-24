const fs = require('fs');
const path = require('path');

const root = __dirname.replace(/\/scripts$/, '');
const targetHtml = path.join(root, 'mock-site', 'index.html');
const targetBundle = path.join(root, 'dist', 'demo.user.js');

function fail(message) {
  console.error(`UI check failed: ${message}`);
  process.exit(1);
}

if (!fs.existsSync(targetHtml)) {
  fail('mock-site/index.html does not exist');
}

if (!fs.existsSync(targetBundle)) {
  fail('dist/demo.user.js does not exist. Please run the build step first.');
}

const html = fs.readFileSync(targetHtml, 'utf8');
const bundle = fs.readFileSync(targetBundle, 'utf8');

const requiredHtmlMarkers = ['media-grid', 'Video 1', 'Video 2', 'Video 3'];
const missingHtmlMarkers = requiredHtmlMarkers.filter((marker) => !html.includes(marker));
if (missingHtmlMarkers.length > 0) {
  fail(`mock page missing required markers: ${missingHtmlMarkers.join(', ')}`);
}

const requiredBundleMarkers = ['MutationObserver', 'Download', '@match', '@run-at'];
const missingBundleMarkers = requiredBundleMarkers.filter((marker) => !bundle.includes(marker));
if (missingBundleMarkers.length > 0) {
  fail(`bundle missing required markers: ${missingBundleMarkers.join(', ')}`);
}

console.log('UI validation checks passed.');
console.log('The mock page includes the expected DOM structure and the generated Userscript includes the expected injection logic.');
