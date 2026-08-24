---
name: user-scripts-skill
description: Guides a coding agent through the complete Tampermonkey Userscript lifecycle — discovering the real page and target DOM, detecting the source-of-truth file, patching with minimal permissions, building artifacts, deploying via Tampermonkey MCP, and verifying behavior in the live browser through Chrome DevTools MCP. This skill should be used when the task involves creating, modifying, deploying, or debugging a Userscript, or when a user requests DOM-injected behavior on a website.
---

# Userscript Agent Skill

## Goal

Build and validate Tampermonkey Userscripts with a Coding Agent using the real browser and runtime, respecting source-of-truth rules; real browser verification is the final authority.

## Delivery modes

### 1. Single-file quick mode

For simple tasks implementable in one file. The file is the source of truth, stays directly deployable, and needs no build — and no tooling at all (no node, no scripts). Start from `templates/vanilla/`.

Self-check without any tooling: verify the metadata block by reading the file (required directives non-empty); syntax is verified for real in the browser during the reload-and-verify step (Workflow step 7) — broken JavaScript surfaces as a script that does not run or a console error (classify as SCRIPT_LOAD_ERROR). Browser verification follows the same checklist as multi-file mode — including visibility checks — see `references/workflow.md`.

### 2. Multi-file scaffold mode

For multi-file, reusable, or validation-heavy tasks. Generate a standardized project with `scripts/scaffold.mjs <name> --match <url> ...` (copies `templates/multi-file/` to `output/<name>/` and pre-fills the metadata block). `npm install` in the generated project is a one-time user action (environment discipline — the agent must not run it); afterwards `npm run check` runs validate → build → smoke and writes `dist/index.user.js`.

### Delivery selection rule

Choose the smallest valid delivery mode: simple one-file task → single-file mode; complex or reusable task → multi-file scaffold mode. Do not default to the scaffold for trivial work.

## Environment gate and degraded mode

Before the full workflow, confirm the environment gate (see `references/mcp-environment.md`): Chrome DevTools MCP reachable, Tampermonkey MCP reachable and connected via the one-time code step, target browser available.

If the gate fails, do not simulate or fake the workflow. Degraded mode:
- ask the user for a plain-language description of the page and behavior; never fabricate inspection evidence
- produce a single-file script from `templates/vanilla/` with minimal scoped metadata; write it to a local `.user.js` file and report the path
- state explicitly that it is unverified in the real browser; the user must install and test it manually

## Tampermonkey MCP connection step

No `tampermonkey_*` tool works until the WebSocket connection between the MCP server and the Tampermonkey Editors extension is live. The user-in-the-loop part is the code paste:

1. Call `tampermonkey_get_connection_code` first (REQUIRED FIRST STEP) and present the one-time code.
2. Ask the user to open the Tampermonkey Editors popup in Chrome → "Local editor via WebSocket" → paste or type the code → confirm.
3. Confirm the connection with `tampermonkey_list` before continuing. A "Not connected to Tampermonkey Editors..." error means the code was not pasted; ask the user to re-check and retry (bounded retries). Codes are one-time and short-lived — generate a fresh one instead of reusing an expired code.
4. If the user cannot connect, treat the environment gate as failed and fall back to degraded mode.

### Automation boundaries

The connection is initiated by the Tampermonkey Editors extension (extension → MCP WebSocket server); only its service worker can reach Tampermonkey's script storage, and Chrome blocks CDP access to packed extension popups and service workers. So:
- the code paste is always a manual user action — do not try to drive the popup or `chrome-extension://` pages via Chrome DevTools MCP (this includes Tampermonkey's install confirmation page, whose Install button must be clicked by the user)
- do not impersonate the WebSocket client from a page context to fake `isConnected`: commands would still time out because no real extension processes them

## Tampermonkey version gate and fallback deployment

| MCP tool | Requires |
|---|---|
| `tampermonkey_list`, `tampermonkey_get` | Tampermonkey Editors 1.0.6+ |
| `tampermonkey_patch` (update) | Tampermonkey Editors 1.0.6+ |
| `tampermonkey_put` (create) | Editors 1.0.6+ **and Tampermonkey extension 5.6+** |
| `tampermonkey_delete` | Editors 1.0.6+ **and Tampermonkey extension 5.6+** |

Determine the Tampermonkey extension version before deploying (ask the user to read it from `chrome://extensions` or the dashboard; never guess). If below 5.6 — or `tampermonkey_put`/`tampermonkey_delete` fail with a version-requirement error **or HTTP 405** (the server does not support the method, which is unrelated to the extension version) — deploy in low-version mode. The install-page fallback is safe on every Tampermonkey version: when in doubt, fall back instead of guessing the cause.

- **CREATE**: build the artifact to a local `.user.js`; open the script install page by navigating the browser to that URL via Chrome DevTools MCP (local HTTP server URL if one is running, else `file://`). Ask the user to click Install/安装 — that click is the user's only action; the content is already on the page, never ask them to paste it. Do NOT end the reply there: poll `tampermonkey_list` every few seconds for the script's `@name`/`@namespace` (bounded wait, e.g. 2–3 min), then automatically reload the target page and verify. Once the install is confirmed, close the agent-opened install page tab before continuing. If it never appears, report a blocker (confirm the click, check the install page) before deciding next steps.
- **UPDATE**: `tampermonkey_patch` still works on old versions — prefer it. If unavailable, open the same `.user.js` URL; a matching `@name`/`@namespace` shows an update dialog — click Update/更新 (or ask the user).
- **DELETE**: open the Tampermonkey dashboard and remove via UI, or ask the user.

## Iteration model: patch flow

The default iteration loop is entirely agent-side and click-free for the user:

1. edit the source (or scaffold `src/`) file
2. build if needed (`npm run build` in multi-file scaffold mode)
3. `tampermonkey_patch` with the new artifact — works on every Tampermonkey version (it only requires Tampermonkey Editors 1.0.6+)
4. reload the target page via Chrome DevTools MCP
5. verify, repeat until done

No dev server, no long-running services, and no `@grant *` deviations: verification always runs under the real metadata permissions. The install-page fallback is reserved for the cases MCP cannot cover — CREATE on Tampermonkey < 5.6 and DELETE — never for routine updates.

## Bundled resources

- `scripts/scaffold.mjs` — zero-dependency scaffold for multi-file mode (see Delivery modes).
- `templates/multi-file/` — rollup + rollup-plugin-userscript skeleton: metadata in `meta.js` (a `// ==UserScript==` block), auto-appended `@grant` for GM_* usage, output `dist/index.user.js`.
- `templates/vanilla/` — single-file starting point; pure JavaScript with no tooling required.
- `examples/` — acceptance scenario (`mvp-download-button`) and runnable demo (`real-site-demo`).
- `references/` — `workflow.md` (phase execution details) and `mcp-environment.md` (readiness checklist).

## Workflow

1. Discover the current page and identify the real target DOM or behavior (URL, title, page type: static / SPA / iframe / shadow DOM / mixed).
2. Discover existing Userscripts via Tampermonkey MCP and determine the source of truth.
3. Verify metadata, permissions, and injection lifecycle assumptions before changing code.
4. Prefer minimal permissions and the narrowest valid scope; patch the smallest correct change in the real source file.
5. Build or prepare the artifact only after the source is confirmed.
6. Complete the Tampermonkey MCP connection step, then update Tampermonkey with the generated script (respecting the version gate).
7. Reload the real page and verify DOM, console, and network behavior in-browser; reproduce the user-visible effect.
8. If verification fails, classify the failure and iterate with a bounded retry loop (default 3 iterations).
9. Do not silently modify generated artifacts when source files exist.

## Operating rules

- Use Chrome DevTools MCP for page discovery, DOM inspection, console, network, and browser interaction; use Tampermonkey MCP for script inventory and content.
- Establish the Tampermonkey MCP connection first (one-time code pasted by the user); no `tampermonkey_*` tool works before that.
- Create/delete via MCP require the Tampermonkey extension to be 5.6+; below that, use the install-page fallback and continue automatically.
- Keep permissions minimal: avoid broad `@connect`, broad grants, or wide `@match` unless required.
- Detect source-of-truth before editing; never patch dist output when source files exist.
- Treat SPA pages as dynamic: initial page load ≠ script lifecycle; keep every entry point idempotent and re-run ALL entry points on route changes (not just the main one); prefer navigation events (yt-navigate-finish, popstate, history API) over scanning — high-frequency full-page polling is an anti-pattern.
- Verify visibility, not just existence: after injection check `getBoundingClientRect()` dimensions > 0 and no hidden ancestor (display:none / [hidden] / visibility:hidden). Hidden duplicate subtrees are common (miniplayers, off-screen templates) — do not trust the first querySelector hit.
- Limit context consumption: search first, read narrow ranges, patch targeted sections, verify aggressively.
- Manage the tabs the agent opens: track every page created during the task (target page, install page, debug pages), close each as soon as its purpose is done, and never close tabs that existed before the task (the user's tabs).
- Bounded retries: default 3 iterations before reporting a blocker.
- The browser is the authority: local build success is necessary but not sufficient.

## Failure handling

Classify failures with evidence, apply the smallest fix, re-verify:

- BUILD_ERROR — fix the failing build step.
- SCRIPT_LOAD_ERROR — confirm install state, metadata, and `@match` conditions.
- DOM_NOT_FOUND — re-discover the page and adjust selectors; do not patch blindly.
- SPA_LIFECYCLE_ERROR — verify rerender timing; use stable containers or MutationObserver re-init.
- INVISIBLE_INJECTION — node exists but has zero size or sits inside a hidden subtree (display:none / [hidden] / visibility:hidden): check computed style + `getBoundingClientRect()`, re-target a visible container, and re-verify.
- BEHAVIOR_ERROR — compare actual DOM behavior to expected and fix the root cause.
- VERSION_ERROR — Tampermonkey below 5.6: switch to the install-page fallback (open install page, user clicks Install, agent polls `tampermonkey_list` and continues).

## Required output schema

Brief structured status updates:

```text
Phase: Verify
Observed: button appears and click fires expected action, console clean
Changed: src/runtime.js
Verified: browser DOM + console + interaction pass
Next: none
```

## Definition of done

Full mode: target DOM discovered, source of truth patched, artifact built (scaffold mode) or file directly deployable (single-file mode), script installed/active via Tampermonkey MCP or install-page fallback, page reload confirms the user-visible effect, console free of critical errors, SPA lifecycle verified if dynamic.

Degraded mode: single-file script generated from the user's description, valid scoped metadata, local path reported, unverified status communicated. No full-mode criterion may be claimed.

## Minimal reference set

- workflow.md
- mcp-environment.md
