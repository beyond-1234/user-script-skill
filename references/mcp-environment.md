# MCP environment readiness checklist

Run before the first end-to-end run and whenever verification fails unexpectedly. The skill's workflow assumes two MCP servers and a real browser; this document defines how to confirm they are actually connected.

## Prerequisites

- a real browser with Tampermonkey installed and enabled
- Chrome DevTools MCP configured for that browser
- Tampermonkey MCP configured and connected
- the target website accessible from the browser

## 1. Chrome DevTools MCP connectivity

Open the target page and read the URL/title; query a known stable element; inspect the console when needed. If the page differs from expectations, verify both MCP servers target the same browser profile (the one with Tampermonkey) before blaming the script.

## 2. Tampermonkey MCP connectivity

| Check | How | Expected | Failure path |
|---|---|---|---|
| Connection code | call `tampermonkey_get_connection_code`, show the one-time code, have the user paste it into the Tampermonkey Editors popup ("Local editor via WebSocket") | user pastes it; a follow-up list call succeeds | "Not connected to Tampermonkey Editors...": code not pasted yet or expired — get a fresh code and retry; if impossible, the environment gate fails |
| Script listing | call list | inventory (possibly empty) without error | extension disabled or MCP server not running |
| Script read | read the script to be patched | metadata and body returned | distinguish "no such script" from "MCP broken" by listing first |

## 3. Tampermonkey extension version gate

| Check | How | Expected | Failure path |
|---|---|---|---|
| Extension version | ask the user to read it from `chrome://extensions` or the dashboard; never guess | version known (e.g. 5.6+) | unknown or < 5.6: low-version mode — create/delete via the install page; list/get/patch still work |
| Create/delete capability | if < 5.6, do not call `tampermonkey_put`/`tampermonkey_delete` | create via the install page | version error or HTTP 405: use the install-page fallback (safe on every version) |

## 4. Page match assumptions

- Confirm the target page matches the script's `@match`; confirm `@run-at` timing matches when the target DOM appears (static vs lazy vs SPA).
- For iframe targets, confirm `@noframes` is not excluding the relevant frame.

## Environment failure classes

| Symptom | Likely cause | Action |
|---|---|---|
| `tampermonkey_list` says "Not connected to Tampermonkey Editors" | code not pasted or expired | get a fresh code, have the user paste it in the popup, retry |
| put/delete fail with a version error or HTTP 405 | extension too old, or server does not support the method (405 is unrelated to version) | fall back to the install page — safe on every version: open it, user clicks Install, agent polls list and continues |
| User clicked Install but the script is not in list | install page error or click did not land | confirm the click, check the install page; re-open the `.user.js` URL and retry once |
| Browser connects but page differs from expectation | multiple browser profiles or wrong target | point both MCPs at the same browser instance |

## When to run this checklist

- before the first benchmark or demo run
- whenever a SCRIPT_LOAD_ERROR or BEHAVIOR_ERROR cannot be explained by the script content itself
- after switching browsers, profiles, or MCP server configurations

## Degraded mode when the gate fails

If any readiness check fails and cannot be resolved, do not simulate the workflow. Fall back to degraded mode (SKILL.md "Environment gate and degraded mode"): collect the user's plain-language description, produce a single-file script from `../templates/vanilla/` with minimal scoped metadata, write it to a local `.user.js` file, report the path, and state explicitly that it is unverified in the real browser.
