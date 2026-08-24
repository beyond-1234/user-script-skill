# Real-site demo: add a download action to media cards

## Scenario

This demo simulates a common real-world Userscript task: a user wants a download action added to media cards on a site that renders many cards dynamically.

## Goal

Use the agent workflow to:

- discover the current page
- identify the target card structure
- identify the existing Userscript or source-of-truth
- patch a script with a minimal DOM injection
- build and deploy the artifact
- verify the result in the live browser

## Expected page behavior

The script should:

- detect card-like elements in the page
- insert a stable action button near each item
- use a real download URL or href when present
- avoid duplicate injection on rerender
- survive basic SPA navigation changes

## Acceptance criteria

- page is identified and relevant DOM is inspected
- script matches the correct page scope
- source-of-truth is identified before patching
- build artifact is generated successfully
- script is installed or patched in Tampermonkey
- the action appears in the live page
- clicking the action triggers the expected behavior
- console stays clean after page load
- no duplicated buttons appear after route changes

## Example project structure

```text
examples/real-site-demo/
├── README.md
├── package.json
├── large-project-mode.md
├── scripts/
│   ├── build-demo.js
│   └── validate-demo.js
├── src/
│   └── index.js
├── mock-site/
│   └── index.html
└── dist/
    └── demo.user.js
```

## Local mock site

The mock site is a real HTML document that can be served locally to simulate a dynamic page.

Open:

- [mock-site/index.html](mock-site/index.html)

## Large project mode

For larger Userscript codebases, see:

- [large-project-mode.md](large-project-mode.md)

## Local validation steps

1. serve the mock page locally
2. open it in a browser with Tampermonkey installed
3. install the built artifact from dist/demo.user.js
4. reload the page and validate the injected button
5. test rerender behavior after the simulated delayed DOM update

## Automated UI validation

Use the UI check script to validate the presence of the expected DOM structure and injection markers before opening the browser.

```bash
cd examples/real-site-demo
node ./scripts/ui-check.js
```

This script checks:

- mock page contains the target card markup
- bundle contains the expected injection logic
- core DOM and runtime cues exist for delayed-render validation
