# Large Userscript project mode

## Trigger conditions

This mode is activated when the Userscript project exceeds the scope of a simple script, especially when any of the following become true:

- source file count grows beyond a few modules
- multiple DOM areas or feature groups are handled
- logic spans several sub-features and utility modules
- generated output and source output start to diverge
- verification requires more than one patch cycle

## Project behavior in large mode

### 1. Enforce source-of-truth control

The agent must confirm which files are canonical. It should not edit generated output unless the build explicitly requires it.

### 2. Use modular ownership

Split the implementation into logical modules, such as:

- dom.ts
- runtime.ts
- config.ts
- api.ts
- storage.ts
- ui.ts

### 3. Read narrow ranges

Instead of reading the full project, the agent should:

- search for symbols or feature names
- read only the relevant file ranges
- patch the specific owner module
- verify the behavior in the browser

### 4. Track runtime lifecycle explicitly

Large projects often fail because startup logic and route changes are treated as the same lifecycle. The agent must separate:

- initial page load
- route changes
- rerender behavior
- MutationObserver updates

### 5. Maintain a regression check

For large projects, verification should include:

- one startup test
- one route-change test
- one console check
- one network check
- one stale injection check

## Special rules

- Prefer small, explicit modules over a single monolithic file.
- Prefer build artifacts generated from source rather than manual edits.
- Keep metadata, selector strategies, and injection logic separately documented.
- Treat browser verification as final acceptance, not build completion.

## Example triggers

A project enters large mode when:

- more than 5 source files exist
- more than one feature group is implemented
- DOM-related code is spread across multiple modules
- the project needs route-aware or MutationObserver-based reinitialization

## Expected outcome

The large-project workflow should keep the feature development stable even as the script grows, without sacrificing the core requirement that the real browser remains the final truth source.
