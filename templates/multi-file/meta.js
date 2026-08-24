// Metadata source of truth. rollup-plugin-userscript reads this block at
// build time and injects it into dist/index.user.js. It also auto-appends
// @grant directives for every GM_* / unsafeWindow API used in src/.
//
// Location contract: meta.js must stay in the project root. src/index.js
// references it as '../meta.js?userscript-metadata'; moving it (e.g. into
// src/) breaks the build with a misleading error.
//
// Avoid valueless metadata lines (e.g. a bare @noframes with no value): the
// plugin pads key widths, so empty values produce trailing spaces in the
// artifact.
//
// Note: keep `@grant none` only when the script uses no GM_* APIs. Once the
// code calls GM_* APIs, remove `@grant none` and (optionally) declare the
// needed grants here — the plugin dedupes and appends them.
//
// ==UserScript==
// @name         __NAME__
// @namespace    __NAMESPACE__
// @version      __VERSION__
// @description  __DESCRIPTION__
// @match        __MATCH__
// @grant        none
// @run-at       document-idle
// ==/UserScript==
