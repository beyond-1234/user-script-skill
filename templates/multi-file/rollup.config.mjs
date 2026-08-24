import nodeResolve from '@rollup/plugin-node-resolve';
import userscript from 'rollup-plugin-userscript';

export default {
  input: 'src/index.js',
  output: {
    file: 'dist/index.user.js',
    format: 'iife',
    sourcemap: false,
  },
  // nodeResolve enables imports from node_modules; userscript reads meta.js
  // (imported as '?userscript-metadata') and injects the metadata header plus
  // auto-collected @grant directives. This plugin must come last.
  // Note: rollup-plugin-userscript@1.1.0 crashes on a bare userscript() call
  // (Cannot read properties of undefined 'ignoreAutomaticGrants'); pass {}.
  plugins: [nodeResolve(), userscript({})],
};
