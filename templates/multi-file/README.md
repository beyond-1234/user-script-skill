# <project>

Multi-file Userscript built with rollup + rollup-plugin-userscript.

## Commands

- `npm install` — one-time user action (agent must not run it)
- `npm run build` — writes `dist/index.user.js` (metadata header injected, `@grant` auto-appended from GM_* usage)
- `npm run check` — validate metadata → build → smoke

## Layout

- `meta.js` — metadata source of truth (`// ==UserScript==` block); must stay in the project root (`src/index.js` imports it as `../meta.js?userscript-metadata`)
- `src/index.js` — entry
- `src/runtime.js` — logic (config, DOM discovery, SPA observer)

## Rules

- Keep `@grant none` only when no GM_* APIs are used; once GM_* is used, remove `@grant none` (the plugin auto-appends the exact grants).
- Keep `@match` scoped to the target site.
- Avoid valueless metadata lines (e.g. a bare `@noframes`): the plugin pads key widths, so empty values produce trailing spaces in the artifact.
- Plugin usage: official docs at https://github.com/violentmonkey/rollup-plugin-userscript
