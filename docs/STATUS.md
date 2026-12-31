The MVP is finished: all seven phases of `docs/changes/mvp/plan.md` are done, and all eight success criteria in `docs/changes/mvp/intent.md` are met. How each was shown is [below](#success-criteria).

## Running it

**Install these first**, then open a new terminal so it finds them:

- [Node.js](https://nodejs.org) 24 or later. The installer for the LTS version is the simplest choice.
- [uv](https://docs.astral.sh/uv/getting-started/installation/), which also gets the right Python for you.

**Then, in the project's folder:**

- `npm run dev` starts Accountable. Open http://127.0.0.1:5173 in a browser. The first start installs what's needed, which takes a minute or two and needs the internet. After that, nothing does. Press Ctrl+C in the terminal to stop it.
- `npm run seed` resets the data: it replaces everything with the sample data, whether or not the app is running.
- `npm test` runs every test, on databases of their own, so your data isn't touched. It takes about four minutes, and needs Google Chrome.
- `npm run check` runs every check, then every test. It also needs [gitleaks](https://github.com/gitleaks/gitleaks): `winget install -e --id Gitleaks.Gitleaks` on Windows, or `brew install gitleaks` on a Mac. `npm run check:quick` leaves out the browser tests, and `npm run format` fixes the formatting.

**Resetting and deleting are permanent.** There's no undo and no backup. To keep a copy of your data, stop the app and copy `backend/data/accountable.db` somewhere safe.

## What works now

- The setup check installs what's missing, and says so if Node.js is too old, uv is missing or a port is taken.
- The database has its five tables, with their limits and links. It's created and filled on the first start and left alone after that.
- The menu opens all five sections.
- **Light and dark mode:** a sun and moon switch in the menu changes every page. The app starts in light mode, and the choice is remembered in that browser.
- **Dashboard:** opens with a sentence on the follow-ups that are overdue or due today. It shows revenue and deals won this month against last month, open pipeline, expected revenue, twelve months of wins as a line and as bars, open pipeline by stage, the sales funnel, and the ten latest activities and stage changes. It's up to date each time it's opened or the window regains focus.
- **Follow-ups on the dashboard:** overdue first, eight at a time with "Show all". One marked done stays, crossed out, until you leave the page. "Recently done" lists the last ten, to mark any not done again.
- **Organizations, Contacts and Deals** are tables with search, sorting and 50 rows to a page. Contacts can also be filtered by status, and each count follows the search. All of it is kept in the address, so refresh and Back return to the same view.
- **Forms** add and edit each kind of record. Errors show beside their fields, and a failed save keeps what was typed. Editing sends only what changed, so it doesn't undo a change made elsewhere in the meantime, with one rare exception under [Left open](#left-open). Back, a refresh or closing the tab asks first if something typed would be lost.
- **Deleting** asks first, names the record, and gives the real counts of what else is affected. It's permanent: there's no undo and no backup.
- **Record pages:** every organization, contact and deal has its own page and address, with its details, the records it's linked to, edit and delete. Names in the tables and cards on the board open them. A record that doesn't exist says so, and leads back to its table.
- **Timelines:** a contact's or a deal's page shows its activities and stage changes, newest first. A contact's includes those of the deals where they're the main contact, each naming its deal. Notes, calls and emails can be added, edited and deleted there, with an optional follow-up date that can be marked done and not done. Stage changes can't be changed.
- **Pipeline:** cards can be dragged to any place in any column, and the totals change as they land. If a save fails, the card goes back with a message. Reopening a won or lost deal asks for a new close date.
- **By keyboard:** everything works without the mouse, and motion is off when the computer asks for less. On the board, Tab to a card, press Enter to open its deal, or Space to pick it up, move it with the arrow keys, Home or End, then press Space to drop it or Escape to cancel.
- **Add deal** works from the menu on every page, and from each column at that stage.
- The API under `/api` reads, adds, changes and deletes organizations, contacts, deals and activities. It also gives timelines, the counts for the delete messages, and which deals are late and which follow-ups are overdue. `GET /api/dashboard` gives everything on the dashboard, worked out in `backend/app/dashboard.py`.
- The stage rules are in `backend/app/rules.py`, used by adding, editing and moving a deal. Each change is saved whole or not at all, before the app reports success.
- The full sample data: 25 organizations, 60 contacts, 70 deals and 150 activities.
- With 1,000 of each kind of record, each API request took under 60 ms on this computer.

## Left open

- Editing a deal can still undo a change made in another window while the form was open, in one rare case: a new main contact is chosen, the organization is left empty, and the other window had filled it in. The form has to send the empty organization, or the backend would fill in the contact's own (`dealChanges` in `frontend/src/lib/deal-form.ts`).
- A database made during phase 1 still holds the few placeholder records, because an existing database is never changed at startup. `npm run seed` replaces them with the full sample data.
- Mac is untested. CI is set up to run every check but the end-to-end tests on Linux, but the app hasn't been tried there by hand.
- If the browser blocks storage, choosing a mode changes the page but not the switch, which still shows the old mode (`changeMode` in `frontend/src/lib/mode.ts`, called by `mode-switch.tsx`). Found by reading the code, not reproduced.
- In dark mode, a card being moved is the same Deep Teal as the space it would land in, so the two blend together. A fix changes a color in `docs/spec.md` too.
- The tables have no migration tool yet. Add Alembic before the first change to them, or existing data could stop opening.

## Ideas for later
- Dashboard redesign: use three columns, left, middle and right, and keep every panel, as in `docs/mockups/new-dashboard.jpg`.
- Dashboard redesign: "Follow-ups" fills the left column, from top to bottom, and lists every follow-up, with a vertical scroll bar when they don't all fit. This replaces "Show all".
- Dashboard redesign: "Revenue won this month", with the other three headline figures, spans the top of the middle and right columns.
- Dashboard redesign: "Revenue won by month" spans the middle and right columns, under the headline figures.
- Dashboard redesign: "Recent activity" goes in the right column, under "Revenue won by month".
- Dashboard redesign: "Deals won by month" goes in the middle column, under "Revenue won by month".
- Dashboard redesign: "Open pipeline by stage" goes in the middle column, under "Deals won by month".
- Dashboard redesign: "Sales funnel" goes in the middle column, under "Open pipeline by stage".

## Success criteria

The eight in `docs/changes/mvp/intent.md`, with how each was shown to be met on 27 Dec 2026, on Windows 11 with Chrome.

| Criterion | How it was shown |
|---|---|
| 1. Starts with one command | A fresh clone started with `npm run dev` and opened on the dashboard, with sample data on every screen. `start.spec`, `test_startup` and `test_seed` |
| 2. Add, find, sort, edit, delete | Done by hand in the clone, and still there after a restart. The reset brought the sample data back. `tables.spec`, `forms.spec`, `test_records`, `test_delete` |
| 3. Filter and linked records | Walkthrough, `tables.spec`, `records.spec` |
| 4. Pipeline and stage rules | A deal was dragged through Proposal, Won, Negotiation and Lost, with the totals, dates and contact's status checked. `pipeline.spec`, `test_stage_rules`, `test_move` |
| 5. Timelines and follow-ups | A call logged with a follow-up for today appeared in the timeline and on the dashboard, and was marked done. `timeline.spec`, `test_activities`, `test_dates` |
| 6. Dashboard matches the data | Winning a $27,500 deal raised revenue won by exactly that. `dashboard.spec`, and `test_dashboard` against deals worked out by hand |
| 7. Sharp and on brand | Every screen compared with the chosen mockup and the brand at 1280, 1440 and 1920 pixels wide, a `web-design-guidelines` review with its findings fixed, and no problems found by the axe accessibility checker |
| 8. Used end to end | The walkthrough: 32 steps of a salesperson's work in a visible Chrome window, driven by a script, each screen checked by eye, with nothing in the console |

## History

- Moved the brand guidelines into the `brand` project skill (`.claude/skills/brand/SKILL.md`).
- Installed the `web-design-guidelines` skill from `vercel-labs/agent-skills` for UI reviews.
- Clarified `docs/intent.md` after an interview: users, closing and deleting rules, funnel, stage probabilities, follow-ups and data size.
- Wrote `docs/spec.md`, the requirements and design for the MVP, and added its libraries to `docs/TECH_STACK.md`. Its five open questions are decided.
- Made three mockups of the dashboard and pipeline in `docs/mockups/`, each with screenshots: `1-flow.html`, `2-today.html` and `3-blocks.html`. Chose mockup 2's dashboard with mockup 3's menu and pipeline, combined in `docs/mockups/chosen.html`.
- Wrote `docs/plan.md`, the build in seven phases, and added `.gitattributes` so every text file uses LF line endings.
- Rearranged `docs/plan.md` into four sections: Files that change, Order of work, Risks and Proof. The seven phases are the same; Proof lists every unit and end-to-end test. Checked it against all 49 requirements in the spec and added the tests that were missing.
- Reviewed the project structure before phase 1 and updated the layout in `docs/spec.md` and `docs/plan.md`: named the missing backend files, grouped the frontend components, and kept each test tool to its own folders.
- Built phase 1, with 43 backend, 43 frontend and 4 browser tests. Checked by hand from a new folder: the first start, a second start with the ports taken, a restart that kept a change, a reset while running, and every page with no console errors and no requests to the internet.
- Built phase 2, with 358 backend tests. Choices the spec left open, for the screens that follow:
  - Invalid input returns `detail` and `fields`, with one message for each field.
  - A deal added as Won or Lost with no close date closes today.
  - Choosing a main contact fills in an empty organization in the backend too, unless the request includes the organization.
  - A won or lost deal sent with any other probability is refused, not corrected.
  - An activity can't be moved to a different contact or deal.
  - A deal's value can be at most $1,000,000,000.
- Built phase 3, with 365 backend, 100 frontend and 19 browser tests.
  - **Dragging, measured in Chrome with 1,000 deals.** The bare board was measured first, then the finished one, with the same result: a steady 60 frames a second (16.7 ms each) while dragging up, down, across and scrolling at the edge. The worst single frame was 50 ms, seen once or not at all in a run, usually as a card was picked up. The board opened in under 250 ms. All 1,000 deals in one column did as well, with fewer than 10 cards drawn. `e2e/speed.spec.ts` keeps checking this.
  - `@dnd-kit/sortable` isn't used. `@dnd-kit/core` does the dragging, and the landing place is worked out from TanStack Virtual's measurements, so it also works for cards that aren't drawn.
  - Fixed four faults found in a review of phase 2: numbers in quotes, and a close date of 0, were accepted as dates; a time in the year 1 caused a server error; and a won or lost deal couldn't be edited or moved if the computer's date went back.
  - Pages ask again by themselves for a few seconds if the backend isn't ready yet.
- Built phase 4, with 365 backend, 179 frontend and 43 browser tests.
  - **Speed, measured in Chrome with 1,000 of each kind of record.** Each table opened in under 450 ms, and searching or sorting took under 90 ms. `e2e/speed.spec.ts` keeps checking this.
  - TanStack Table 9 does the searching, filtering, counting and sorting. The page of rows is cut from its result, because the page number comes from the address.
  - Search covers text columns only, not numbers or dates. Numbers sort largest first on the first click, and everything else from the start.
  - In the deal form, moving a saved deal to Won or Lost dates it today, even if it was late. Choosing its saved stage again brings back its own probability and date.
  - Fixed a fault from phase 3: closing a form lost the keyboard's place. It now goes back to the button that opened the form.
- Built phase 5, with 365 backend, 208 frontend and 65 browser tests. The backend needed no changes.
  - **Speed, measured in Chrome with 1,000 of each kind of record.** Each record page opened in under 400 ms, including a contact with 500 timeline entries. A long timeline starts with its latest 50 entries and a button to show them all, because drawing all 500 took close to a second. `e2e/speed.spec.ts` keeps checking this.
  - Deleting a record from its page opens its table, and Back doesn't return to the record that's gone.
  - An activity has no name, so the question before deleting one quotes its description.
  - The form shows the time to the minute, but a time left alone keeps its seconds, so entries made within the same minute stay in order.
  - Fixed a fault from phase 4: two quick clicks on a table, such as a status and then a heading, could lose the first one.
- Built phase 6, with 377 backend, 238 frontend and 77 browser tests.
  - **Speed, measured in Chrome with 1,000 of each kind of record.** The dashboard opened in 400 ms, and "Show all" drew over 300 follow-ups in 137 ms. `e2e/speed.spec.ts` keeps checking this.
  - Recharts draws the two monthly charts. The stage bars and the funnel are plain page elements, like the bars on the board's cards, because they have no axes.
  - The monthly charts also have a table with exact amounts for screen readers. Pointing at a month shows its amount, and so do the arrow keys on the revenue chart.
  - Above 24 wins in a month, the bars are solid, because a block for each deal would be too thin to count.
  - Every page, not only the dashboard, now refreshes when the window regains focus. Before, only switching browser tabs did that.
  - The browser tests' server has a cache of its own, so `npm test` also runs while the app is open.
  - Fixed a fault from phase 5: a record's edit form, left open while the record was changed in another window, could undo that change when saved.
- Built phase 7, with 377 backend, 238 frontend and 86 browser tests.
  - **Speed, measured in Chrome with 1,000 of each kind of record.** Every page opened in under 450 ms (the limit is 1 second). Sorting took at most 110 ms and searching at most 42 ms (the limit is 200 ms). Dragging a card held 60 frames a second, with no slow frames.
  - **Keyboard.** Browser tests now cover every kind of action without the mouse, and that nothing moves when the computer asks for less motion. They found one fault: when a save or a deletion failed, the keyboard lost its place. Fixed.
  - **Review.** Also fixed: something typed in a form was lost without warning on Back or a refresh; the question on reopening a deal didn't go to the missing date; "Loading" and the search boxes now end in "…"; and panel titles sat lower than in the mockup.
  - **Review, left as they are.** Headings aren't in title case and dates aren't in the computer's own format, because the spec and the brand settle both. The dashboard's "Show all" and "Recently done" aren't in the address, because the list starts afresh each time it's opened (R38). A card on the board is a button, not a link, so it can't be opened in a new tab; the deal's name in the table can.
  - **Offline.** The clone was started again with downloads blocked for its programs, and used in a Chrome that could reach only this computer. The computer's own network stayed on. Every section and the fonts worked, and nothing asked for the internet.
- Checked that `npm test` runs all three suites and fails if any test fails, by planting a failing test in each in turn, and added it to `AGENTS.md`.
- Compared the dashboard and pipeline with `docs/mockups/chosen.html` again, this time by measuring matching parts at 1280, 1440 and 1920 pixels wide, and fixed the small differences in spacing, line height, icon size and weight. Names on the dashboard are now underlined only when pointed at, as in the mockup. Left on purpose: the darker red on late badges (the spec sets it), all six board columns fitting at 1280, and more room for large amounts on the revenue axis and at the end of the funnel.
- Reviewed the MVP against `main` with `docs/REVIEW.md`. It found nothing Important, and five nits:
  1. Fixed: a follow-up already done stayed done when given a new date, so it never came back to the dashboard. A new date now clears "done" (R11 in the spec says so too).
  2. Fixed: in the deal form, choosing another stage and then going back lost a probability or close date that had been typed. Both now come back.
  3. Fixed, but for one rare case under [Left open](#left-open): changing a deal's main contact or stage could undo a change to its organization or close date made in another window. Those are now sent only if they were changed, or if the change of stage sets the date. A new stage still sets the probability, as R21 says.
  4. Fixed: `docs/TECH_STACK.md` and `docs/spec.md` listed `@dnd-kit/sortable`, which isn't used.
  5. Fixed: an address with a record id of more than 20 digits was cut short, and could open a different record. It now says the record doesn't exist.
- Reviewed those fixes too, and fixed a fault in the second: for a deal being added, going between Won and Lost no longer put today in place of an empty or future close date.
- Reorganized the docs for future changes: the MVP's intent and plan moved to `docs/changes/mvp/`, and `docs/spec.md` now describes the whole product and is the authority on it. Entries above use the old paths.
- Added `docs/STANDARDS.md`, the coding standards, and reviews now check changes against it.
- Added `npm run check`, `npm run check:quick` and `npm run format`, and fixed what the checks found without changing what the app does. The code was reformatted throughout.
  - Unit test coverage is 99% on the backend and 88% or more on the frontend, with a minimum of 80%. The board had almost none, so it gained unit tests for moving cards by keyboard, reopening a deal, and a move that fails to save.
- Added three hooks: one formats and checks each commit, one runs `npm run check:quick` when Claude Code finishes a turn, and one stops Claude Code editing `.env`. The last two are scripts in `scripts/`, turned on in `.claude/settings.json`.
- Added CI in `.github/workflows/ci.yml`: every push to GitHub is scanned for secrets, then runs `npm run check`.
- Added `docs/IMPROVE.md`, the steps for improving the harness at the end of each change, and `AGENTS.md` now says when to follow it.
- Added dark mode, planned in `docs/changes/dark-mode/`, with screenshots of the dashboard and pipeline in both modes. It has 379 backend, 324 frontend and 92 browser tests.
  - Colors are named by their job in `frontend/src/index.css`, each with a light and a dark value. A unit test checks the contrast in both modes, and that no color is missing its dark value.
  - `index.html` applies the remembered mode and links `index.css` itself, so a page opened in dark mode never shows light mode first. Live reload and a production build still work.
  - Light mode was compared pixel by pixel on 27 screens before and after. Apart from the switch, the only differences were faint ones in the smoothing of rounded edges, which go away when the switch is hidden.
- Reviewed dark mode against `main` with `docs/REVIEW.md`. It found nothing Important, and two nits, both under [Left open](#left-open): the switch when storage is blocked, and the color of a card being moved.
- Improved the harness after dark mode. Screens left wrong after a failure had now come up twice (the keyboard's place in phase 7 of the MVP, the switch here), so `docs/REVIEW.md` asks reviewers to check for it. `docs/IMPROVE.md` now has each round record its findings here, so repeats can be found.
- Added two Claude Code subagents in `.claude/agents/`, both on Sonnet: `reviewer`, which reviews a branch against `docs/REVIEW.md` and only reads, and `ui-check`, which checks the running app in the browser with the Playwright MCP server and saves screenshots in `.playwright-mcp/ui-check/`.
- Changed CI to run `npm run check:quick` instead of `npm run check`, so it leaves out the end-to-end tests, and removed the step that uploaded the Playwright report.
