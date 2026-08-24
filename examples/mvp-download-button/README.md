# MVP: Add a download button to the current page

## Goal

Given a current page with media or document items, add a visible download button near the target item and make the button work in the real page context.

## Acceptance criteria

- The script loads in Tampermonkey for the target page.
- A download button is injected near the target item.
- The button can be triggered in the real page.
- Console remains free of critical errors.
- The behavior still works after SPA navigation.

## Suggested real-world scenario

A video card or article card includes a URL or action that can be downloaded. The script detects the target element, injects a button, and triggers the relevant download flow.

## Verification checklist

- page URL and target container identified
- button inserted once per item
- click triggers the correct action
- no console errors
- no duplicate button on rerender
- SPA route change keeps button functional
