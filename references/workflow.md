# Workflow operating details

Operational details for the phases defined in SKILL.md. Focus is on what is not common knowledge: the Tampermonkey MCP specifics.

## Analyze: connection before inventory

- Complete the Tampermonkey MCP connection step (one-time code pasted by the user, confirmed by a successful list call), then list installed scripts and match by @match plus @name before assuming a new script is needed.
- Resolve the source of truth by checking which file the build imports (rollup.config.mjs entry / scaffold), not by modification time alone.
- Summarize the metadata contract in one line, e.g. `@match *://site.example/* @grant none @run-at document-idle`.
- State explicitly why the patch belongs in the source file before writing code.

## Implement: minimal diffs

- Patch the smallest code region; avoid speculative refactors.
- Reuse the scaffold's `src/runtime.js` helpers (`findTarget`, `initUserscript`) rather than duplicating injection logic.
- Keep metadata edits (in `meta.js`) and DOM edits (in `src/`) in separate, reviewable diffs.
- Single-file quick mode: the file itself is the source of truth; keep it directly deployable (valid metadata block).

## Build: validate before deploying

- The generated project builds with rollup + rollup-plugin-userscript: metadata lives in `meta.js` (a `// ==UserScript==` block); the plugin injects it into the artifact and auto-appends `@grant` for GM_* / unsafeWindow usage in `src/`. See the plugin's official README for plugin usage.
- `npm install` in the generated project is a one-time user action (environment discipline); `npm run build` fails until it is done.
- Run in order: `npm run validate:metadata` (also checks source-of-truth sanity), `npm run build`, `npm run smoke`.
- Keep `@grant none` only when the script uses no GM_* APIs; once GM_* is used, remove `@grant none` and declare the needed grants (the plugin dedupes/appends them).
- Confirm the metadata header survived the build intact and still matches the intended page scope.
- The scaffold is plain JavaScript. For TypeScript/JSX, add `@rollup/plugin-typescript` (+ babel for JSX) to `rollup.config.mjs` — note that @rollup/plugin-typescript also requires `tslib` — or compile in the user's own project and deploy the artifact.

## Deploy: Tampermonkey MCP specifics

- The default iteration loop is patch-based: build (`npm run build` in scaffold mode) → `tampermonkey_patch` → CDP reload → verify. Patching works on every Tampermonkey version (it only requires Editors 1.0.6+), so routine updates never require the user to click anything; no dev server is needed.
- Complete the connection step before any deploy action: call `tampermonkey_get_connection_code`, present the code, wait for the user to paste it in the Editors popup; confirm with `tampermonkey_list`. A "Not connected to Tampermonkey Editors" error means the code was not pasted yet — get a fresh code and retry.
- Check the Tampermonkey extension version before choosing the channel: `tampermonkey_put`/`tampermonkey_delete` need the extension to be 5.6+ (Editors 1.0.6+ is not enough); list/get/patch work on older versions.
- Prefer patching the existing relevant script over creating duplicates; create once, then patch for every subsequent change.
- Low-version create fallback: open the `.user.js` URL in the browser so Tampermonkey shows its install page; the user only clicks Install (never paste content; CDP cannot click extension pages). Do not end the turn there — poll `tampermonkey_list` for the script's `@name`/`@namespace` (every few seconds, bounded 2–3 min), then reload and verify automatically. If never found, ask the user to confirm the click and check the install page.
- Low-version update fallback: `tampermonkey_patch` is preferred; if unavailable, opening the `.user.js` URL shows an update dialog for a matching name/namespace.
- Low-version delete fallback: open the Tampermonkey dashboard and remove via UI, or ask the user.
- If `tampermonkey_put`/`tampermonkey_delete` fail with a version error OR HTTP 405, use the install-page fallback — it is safe on every version; do not guess the cause.
- Never edit the script inside the browser runtime as if it were the source of truth; the local project remains canonical.

## Verify: browser evidence

- Reload the real page, then check in order: script present and enabled; target nodes injected and placed; console clean of critical errors (filter for the script's own log lines); network consistent when the feature fetches data.
- Check visibility, not just existence: `rect = el.getBoundingClientRect()`, require `rect.width > 0 && rect.height > 0`, and confirm no ancestor is `display:none` / `[hidden]` / `visibility:hidden`. Hidden duplicate subtrees are common (miniplayer, off-screen templates) — the first querySelector hit is not necessarily the visible one. Take a screenshot as final evidence.
- Debug handles: the userscript sandbox's `window` is not the page window, so a handle set on `window` is invisible to the DevTools page context. Expose one on `unsafeWindow` (requires `@grant unsafeWindow`) for verification, and remove it plus the grant before release.
- Interact with the feature and confirm the user-visible effect, not just DOM presence.
- For SPA pages, navigate to another route and confirm the feature re-establishes without duplication.

## Tab hygiene

- Prefer reusing an already-open target tab over creating a new one; only open a new tab when navigation would destroy needed state (e.g. the `.user.js` install page, a separate target page).
- Track every tab the agent opened during the task (target page loads, install page, scratch pages). Close each one as soon as its purpose is done: close the install page tab right after `tampermonkey_list` confirms the install, close a scratch target tab after verification finishes.
- Never close tabs that existed before the task started — the user's tabs, the Tampermonkey dashboard, the extension popup. Only close tabs the agent itself created.
- Before the final reply, confirm no blank or leftover tabs from this task remain; if a tab might be useful to the user, leave it and say so instead of silently closing it.

## Recover: classify and retry

- Map the observed symptom to one taxonomy class in SKILL.md using evidence, not presumed cause.
- Apply the smallest corrective action for that class; re-verify after each retry; stop at the bounded limit and report evidence plus the last attempted fix.
