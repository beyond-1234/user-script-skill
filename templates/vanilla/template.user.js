// ==UserScript==
// @name         Template Userscript
// @namespace    http://tampermonkey.net/
// @version      0.1.0
// @description  Minimal placeholder userscript template.
// @match        *://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const SAFE_SELECTOR = 'body';

  const findTarget = () => document.querySelector(SAFE_SELECTOR);

  const init = () => {
    const root = findTarget();
    if (!root) return;

    console.log('[userscript-template] initialized');
  };

  const observer = new MutationObserver(() => {
    init();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  init();
})();
