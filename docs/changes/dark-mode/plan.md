# Plan: dark mode

The outcome is in `docs/changes/dark-mode/intent.md`. The requirement (R50) and every color are in `docs/spec.md`, under "Dark mode". No new dependencies.

**How it works:** each color gets a name for its job, such as `panel` or `ink`, with a light value and a dark one, both in `index.css`. The switch sets `data-mode="dark"` on the page's `<html>` element, and the dark values take over. Components never ask which mode is on.

## Files that change

**New**

- `frontend/src/lib/mode.ts`: reads the current mode, changes it and remembers it in the browser
- `frontend/src/components/mode-switch.tsx`, with `mode-switch.test.tsx`: the sun and moon switch
- `e2e/mode.spec.ts`: the browser tests
- `docs/changes/dark-mode/`: four screenshots, `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`

**Edited**

- `frontend/src/index.css`: the color names, and the only place with dark values
- `frontend/index.html`: a few lines that apply the remembered mode before anything is drawn, and a direct link to `index.css`
- `frontend/src/main.tsx`: no longer loads `index.css`, because the page does
- `frontend/src/components/layout.tsx`: the switch, to the left of "Add deal"
- `frontend/src/lib/stages.ts`: the Won colors
- `frontend/src/colors.test.ts`: contrast in both modes
- The components and pages that use a color whose job changes: the board, dashboard, records and `ui` folders, `panel.tsx`, `states.tsx` and `pages/dashboard.tsx`. Only color names change there.
- `docs/STATUS.md`, and the tick boxes here

**Not touched:** the backend, the database, `package.json` and the `brand` skill.

## Order of work

### Phase 1: Name colors by their job

Nothing should look different at the end of this phase.

- [x] Before any edit, take light mode screenshots of every section, a record page, a form, a delete question, a message and a chart tooltip, to compare with later. Keep them outside the repo.
- [x] Add the job names to `index.css` with today's values:
  - `panel`, `ink`, `muted` and `soft` (buttons pointed at, grid lines, the space for a card)
  - `selected` and `on-selected` (menu item, filter, switch, messages, tooltips)
  - `won` and `on-won`, `lifted` (a card pointed at or dragged), `backdrop` and `delete`
- [x] Move the components to those names. Fixed colors keep theirs: Midnight text on Sea Green, Marigold, Coral and Sea Mist, and white on Cerulean, Slate and the delete button.
- [x] Give the tick in the follow-up checkbox its own Midnight color. It takes the page's text color today, which would turn pale on Sea Green.
- [x] Take the screenshots again and compare them pixel by pixel. Fix any difference.

### Phase 2: Dark values

- [x] Write the contrast tests for dark mode first, and see them fail.
- [x] Add one `[data-mode='dark']` block to `index.css` with the spec's values, including `color-scheme: dark` for scrollbars, date pickers and drop-down lists.
- [x] Turn dark mode on by hand and look at every screen from phase 1, plus loading, error and empty states, a late badge, a form error and a card being dragged.

### Phase 3: The switch

- [x] Write the switch's unit tests and `e2e/mode.spec.ts` first, and see them fail.
- [x] Build `mode.ts` and the switch: two buttons in a group named "Color mode", called "Light mode" and "Dark mode", each saying whether it's on.
- [x] Apply the remembered mode in `index.html` before the page is drawn, and link `index.css` there so the styles are ready too.
- [x] Keep the browser's own bar in step by reading the `page` color, so its value isn't written twice.
- [x] Check that the menu fits on one line at 1280 pixels wide.

### Phase 4: Finish

- [x] Review every screen in both modes with the `brand` and `web-design-guidelines` skills, and fix what they find.
- [x] Repeat the light mode comparison from phase 1, ignoring only the menu row, where the switch is new.
- [x] Run `npm run check` until it passes.
- [x] Save the four screenshots, at 1440 by 900 with the sample data.
- [x] Update `docs/STATUS.md`.

Commits are left to you, at the end of each phase if you like.

## Risks

- **Light mode changes by accident.** Phase 1 touches about 25 files. It comes first, on its own, and the pixel comparison catches slips.
- **One color, two jobs.** Midnight is both the text color and the text on Sea Green, and `#C81E4A` is both error text and the delete button. A wrong swap is unreadable in one mode only. The contrast tests cover each pair by job.
- **A flash of light mode.** `npm run dev` adds the styles with JavaScript, after the page first appears, so remembering the mode early isn't enough. Linking `index.css` from `index.html` should fix it. If the link breaks Tailwind or live reloading, stop and rethink before building on it.
- **Charts.** Recharts takes colors as settings, not class names. They already use the named colors, so they should follow, but the dots, grid lines and tooltips need checking by eye.
- **The faint highlight.** Deep Teal has only 1.5:1 contrast with the dark page, so the selected menu item, filter and switch are quiet. This follows the spec. Moving them to Sea Mist later would need its own color name, because messages and tooltips share this one.
- **Tailwind's `dark:` prefix** follows the device's setting by default, which the intent rules out. Don't use it.

## Proof

**Unit tests (Vitest)**

- `colors.test.ts`, for both modes:
  - `ink`, `muted` and each small text color reach 4.5:1 on the page and on panels
  - in dark mode, `ink` and `muted` also reach it on a lifted card
  - so does the text on the main button, delete button, selected items, late badge and Won header
  - every color named for a job has a dark value, so none is forgotten
- `mode-switch.test.tsx`:
  - the app starts in light mode, with "Light mode" marked as on
  - choosing dark changes the page, marks "Dark mode" as on and remembers it
  - choosing light goes back, and remembers that
  - the switch starts at the mode the page was opened in

**End-to-end tests (Playwright, `e2e/mode.spec.ts`)**

- The app opens in light mode, even when the device asks for dark.
- The switch turns on dark mode, and it's still on after a reload and in all five sections.
- The switch works by keyboard alone.
- With the app's code held back, a reload in dark mode already has the dark page color, so light never shows first.
- In dark mode, a panel, a dialog, a message, a chart's marks and the Won column have their dark colors.

**By hand**

- The light mode comparison shows no difference outside the menu row.
- The four screenshots are saved and looked at.
- `npm run check` passes, with the output shown.
