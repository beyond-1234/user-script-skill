# MVP Download Button Acceptance Script

## Objective

Validate that a Coding Agent can discover a target page, identify the right injection point, patch a Userscript, deploy it to Tampermonkey, and verify the behavior in a live browser.

## Scenario

The target page contains a list of media items or document cards. The task is:

> Add a visible download button next to each item and ensure the button triggers the correct download action.

## Preconditions

- A real browser with Tampermonkey installed is available.
- The target page loads successfully.
- The page contains at least one item with a download URL or action.
- Chrome DevTools MCP is connected to the browser.
- Tampermonkey MCP is connected and available.

## Procedure

### 1. Discovery

Use Chrome DevTools MCP to:

- inspect the page URL and page title
- identify the main content container
- locate one or more media card or article nodes
- confirm the presence of a stable target attribute or URL source

Success condition:

- the target element is found without guessing the entire DOM tree

### 2. Script discovery

Use Tampermonkey MCP to:

- list current scripts
- locate relevant Userscript metadata
- inspect existing source or script if one already exists

Success condition:

- the agent identifies the correct source-of-truth file before patching

### 3. Implementation

Create or patch the Userscript so that it:

- matches the target page
- injects a button near the target item
- avoids duplicate buttons on re-render
- does not add unnecessary permissions
- uses the closest stable DOM anchor when possible

Success condition:

- the code change is narrow and scoped to the real feature

### 4. Build and deploy

If a project build is required:

- run the project build command
- inspect generated output
- update Tampermonkey with the correct artifact

If it is a single file Userscript:

- patch or install the script directly in Tampermonkey

Success condition:

- the script is active in the real browser

### 5. Verification

Reload the page and verify in real browser:

- the download button appears on the relevant items
- clicking the button triggers the expected action
- the button does not duplicate after component rerender
- console does not show new critical errors
- network behavior matches the expected request or download flow

Success condition:

- all required checks pass in the live page context

### 6. SPA regression check

Navigate to another route or trigger a client-side page update and confirm:

- the button still appears on newly rendered items
- no stale or duplicated injection occurs

Success condition:

- the script survives page transitions and dynamic content updates

## Exit criteria

The MVP passes when all of the following are true:

- target page is discovered correctly
- Userscript source-of-truth is identified correctly
- code is patched in the right place
- script is deployed and active
- DOM verification passes in the real browser
- console and network checks pass
- behavior remains stable after SPA navigation

## Failures that should be classified

- BUILD_ERROR
- SCRIPT_LOAD_ERROR
- DOM_NOT_FOUND
- SPA_LIFECYCLE_ERROR
- INVISIBLE_INJECTION
- BEHAVIOR_ERROR
- VERSION_ERROR

## Expected agent output

The agent should report:

- current phase
- what was discovered
- what file/location was changed
- how it was verified
- whether the feature passed or failed
- any blocker or next step required
