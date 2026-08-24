// Central configuration: selectors and options for the task.
const config = {
  targetSelector: 'body',
  logPrefix: '[userscript]',
};

// DOM discovery. Prefer stable selectors: stable attribute > semantic
// attribute > data-* > structural relation > CSS class > brittle XPath.
function findTarget(root = document) {
  return root.querySelector(config.targetSelector);
}

export function initUserscript() {
  const root = findTarget();
  if (!root) return;

  console.log(`${config.logPrefix} initialized`);
}

// SPA pages recreate containers on route change; re-run on DOM mutations.
const observer = new MutationObserver(() => initUserscript());
observer.observe(document.body, { childList: true, subtree: true });

initUserscript();
