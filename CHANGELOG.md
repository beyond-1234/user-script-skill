# Changelog

## v1.0.0 (2026-08)

First release. Rollup-based multi-file scaffold + zero-tooling single-file mode.

### Added
- `scripts/scaffold.mjs` — zero-dependency scaffold generating a rollup + rollup-plugin-userscript project (`templates/multi-file/`) with pre-filled metadata.
- `templates/multi-file/` — plain-JS skeleton: metadata in `meta.js` (`// ==UserScript==` block), auto-appended `@grant` from GM_* usage, `dist/index.user.js` output; validate → build → smoke pipeline.
- `templates/vanilla/` — single-file mode with no tooling (metadata checked by reading; syntax verified in-browser).
- README (EN/zh-CN) MCP setup section: extension version requirements, `tampermonkey-mcp` config, `chrome-devtools-mcp` `--auto-connect` guidance.
- `scripts/test-integration.mjs` — integration smoke test (scaffold → validate → build → smoke).

### Fixed
- `rollup-plugin-userscript@1.1.0` bare `userscript()` crash → `userscript({})`.
- `validate-metadata.mjs` nested-directory bug: `readdirSync({recursive:true})` returned basename-only paths, crashing on nested `src/` subdirectories → manual recursive walk.
- `validate-metadata.mjs` false positives: GM_* mentions inside comments/strings no longer flagged as usage.
- Failure taxonomy unified to 7 classes across SKILL.md, README (EN/zh-CN), acceptance.md, mcp-environment.md (incl. HTTP 405 → install-page fallback, `INVISIBLE_INJECTION`).
- Stale-output warnings read the actual artifact name (`dist/*.user.js`), not a hardcoded `index.user.js`.

### Changed
- Multi-file mode: metadata in `meta.js`; `npm install` is a one-time user action (environment discipline).
- Iteration model: patch flow (`tampermonkey_patch` works on every Tampermonkey version) — no dev server needed.
- Visibility verification (`getBoundingClientRect`, hidden-subtree checks), `unsafeWindow` debug-handle convention, SPA entry idempotency and navigation-event guidance added to the workflow.

## v0.1.0 (2026-08)

Initial concept: original project-template (TypeScript, custom regex-based builder) and single-file quick mode.
