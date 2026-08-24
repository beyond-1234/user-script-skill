// Entry point. The metadata block lives in ../meta.js (imported with the
// ?userscript-metadata suffix): rollup-plugin-userscript reads that file at
// build time and injects it into the bundle — the import adds no runtime code.
import '../meta.js?userscript-metadata';
import { initUserscript } from './runtime.js';

initUserscript();
