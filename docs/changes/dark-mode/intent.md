# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

Answered by the product owner:

- **The toggle** is a two-part switch in the top menu: sun and moon side by side, with the current mode highlighted.
- **The Won stage** is Sea Mist `#CDD8DB` with Midnight text in dark mode, because Midnight would nearly disappear on the dark page.
- **The selected menu item, pop-up messages and chart tooltips**, also Midnight today, become a quiet dark teal in dark mode, slightly lighter than the page, with pale text. This is one new surface color, Deep Teal `#0E4356` in `docs/spec.md`.

Assumed, so correct these if they're wrong:

- The choice is remembered in the browser, not the database, so a different browser starts in light mode.
- The page and panels use the `brand` skill's dark colors: page `#04232E`, black panels, Sea Mist text.
- `docs/spec.md` is updated on the same branch: it lists dark mode as not included and describes the screens as light mode only.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
