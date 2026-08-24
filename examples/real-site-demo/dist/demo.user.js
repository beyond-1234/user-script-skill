// ==UserScript==
// @name         Real Site Demo - Media Download Button
// @namespace    http://tampermonkey.net/
// @version      0.1.0
// @description  Adds a download button to media cards on a dynamic page.
// @match        *://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const APP_NAME = 'real-site-demo';
  const CARD_SELECTOR = 'article, .media-card, .item, li, [data-card]';
  const state = { bound: new WeakSet() };

  function findTargets() {
    return Array.from(document.querySelectorAll(CARD_SELECTOR)).filter((node) => {
      const href = node.getAttribute('href') ?? node.getAttribute('data-url') ?? '';
      const childLink = node.querySelector('a[href]');
      return href.length > 0 || Boolean(childLink);
    });
  }

  function createButton(target) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Download';
    button.style.marginLeft = '8px';
    button.style.padding = '4px 8px';
    button.style.borderRadius = '4px';
    button.style.border = '1px solid #d1d5db';
    button.style.cursor = 'pointer';
    button.style.background = '#fff';

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();

      const href = target.getAttribute('href') ?? target.getAttribute('data-url');
      if (!href) {
        console.warn(`[${APP_NAME}] no valid download URL found`);
        return;
      }

      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
    });

    return button;
  }

  function injectButtons() {
    const targets = findTargets();

    for (const target of targets) {
      if (state.bound.has(target)) {
        continue;
      }

      const button = createButton(target);
      const host = target.parentElement ?? target;
      if (host && host.appendChild) {
        host.appendChild(button);
      }

      state.bound.add(target);
    }
  }

  function init() {
    if (!document.body) {
      return;
    }

    injectButtons();
    console.log(`[${APP_NAME}] initialized`);
  }

  const observer = new MutationObserver(() => {
    injectButtons();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  init();
})();
