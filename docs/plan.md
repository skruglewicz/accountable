# Plan: building the Accountable MVP

Seven phases, each ending with something that works and can be checked. The requirements (R numbers) are in `docs/spec.md`, the layout is `docs/mockups/chosen.html`, and the look follows the `brand` skill.

## How each phase runs

- Build one phase per fresh session. Start by reading this plan, `docs/spec.md`, `docs/TECH_STACK.md` and `docs/STATUS.md`. For a phase with screens, also read the `brand` skill and look at the chosen mockup.
- Write the tests along with the code they cover, starting with the test for any rule or figure.
- Check the current documentation before first using a library, especially TanStack Table 9, React Router 8 and TypeScript 7.
- If something in the spec turns out to be wrong or unworkable, stop and ask. Don't quietly build something else.

**A phase is done when:**

1. Every box in the phase is ticked, here in this file.
2. `npm test` passes in full.
3. Its screens have been used and looked at in a real browser, with no errors in the console.
4. `docs/STATUS.md` says what now works and anything left open.

Then stop, so the work can be looked at and committed as "Build: phase 1", "Build: phase 2" and so on.

## Phase 1: Foundations

**Goal:** a fresh clone starts with one command and shows the empty shell of the app. Covers R45, R46, R48 and the menu in R1.

- [ ] Root `package.json` with the npm workspace and the `dev`, `test` and `seed` scripts; `pyproject.toml` and `uv.lock`
- [ ] A setup check that runs before `npm run dev`, using only Node itself: installs what's missing, and says plainly if Node.js or uv is missing or a port is taken
- [ ] The backend, listening only on `127.0.0.1` and refusing other host names, with a setting for the database file, the ports and the date treated as today
- [ ] All five tables with their limits and links, including `PRAGMA foreign_keys=ON` on each connection
- [ ] A new database is created and filled at startup, and an existing one is left alone. A handful of placeholder records is enough until phase 2.
- [ ] The frontend with the brand's colors, darker text shades and stored fonts, the top menu, and an empty page at each section's address
- [ ] Shared parts: money and date formatting, loading, error and empty states, and messages
- [ ] pytest, Vitest and Playwright running from `npm test`, on temporary databases and their own ports. The two unit suites run side by side, then the browser tests.

**Check:** clone into a new folder and run `npm run dev`. Every menu item opens, the fonts load with the network off, and changes to the database survive a restart.

## Phase 2: Rules, data and API

**Goal:** everything the app knows and decides, working and tested before any screen depends on it. Covers R6 to R11, R20 to R26, R37 (what counts as overdue), R41 to R44 and R47.

- [ ] Read, add, change and delete for organizations, contacts and deals, with a message for each invalid field
- [ ] The stage rules in one place, used by adding, editing and moving a deal: probability, timeline entry, close date, reopening, main contact becomes a customer, and furthest stage
- [ ] `POST /deals/{id}/move`, with card order saved in the same transaction as the stage change
- [ ] Activities and follow-ups, and the timelines for contacts and deals
- [ ] Counts for the delete messages, and deletions that match the table in the spec
- [ ] Late deals and overdue follow-ups, tested the day before, on and after the date
- [ ] The full sample data, with stage histories that agree with each deal
- [ ] `npm run seed`, which also works while the app is running
- [ ] A test-only data set with 1,000 of each kind of record

**Check:** each stage rule is tested through every route that can trigger it. A move that fails halfway leaves nothing changed. The sample data passes tests for R42 to R44.

## Phase 3: Pipeline board

**Goal:** the riskiest screen, built early. Covers R5 for the board, R26 to R31 and the board part of R49.

- [ ] **First, a bare board with 1,000 cards**, drawing only the cards in view, with dragging measured in the browser. If it stutters, stop and decide what to do before going further.
- [ ] The board as in the chosen mockup: solid stage headers, cards with a probability bar, "Late" badges, and totals for each column and the board
- [ ] Dragging to any place in any column, by mouse and by keyboard, including to cards not yet in view
- [ ] Totals that change as the card lands, and a card that goes back with a message if the save fails
- [ ] The question that asks for a new expected close date when a deal is reopened
- [ ] The shared deal form, opened from the menu's "Add deal" and from each column at that stage

**Check:** browser tests for moving up, down, across, to Won, to Lost and back to open, each followed by a refresh. The bare board's measurements are written in `docs/STATUS.md`.

## Phase 4: Tables and forms

**Goal:** every organization, contact and deal can be found, added, changed and deleted. Covers R2 to R4, R7 to R10 in the forms, R12 to R15 and R41.

- [ ] One shared table: search, sorting, 50 rows to a page, and all of it kept in the address
- [ ] Organizations, Contacts and Deals tables with the columns in the spec
- [ ] The contact status filter with its counts, working together with search
- [ ] Organization and contact forms, and editing with the deal form from phase 3
- [ ] The delete question, with the record's name and real counts

**Check:** for each table, a browser test adds, finds, sorts, edits and deletes a record, and the result is still there after a refresh. Blanks sort last, and stages sort in pipeline order.

## Phase 5: Record pages and timelines

**Goal:** open any record and see everything about it. Covers R1 and R16 to R20.

- [ ] Pages for an organization, a contact and a deal, with their linked records, edit and delete
- [ ] The timeline, newest first, with stage changes that can't be edited
- [ ] Logging, editing and deleting a note, call or email, with an optional follow-up date
- [ ] Marking a follow-up done and not done
- [ ] A clear page for a record that doesn't exist, and links to records from the tables and the board

**Check:** a contact's timeline shows activities and stage changes from the deals where they're the main contact, each naming its deal. Back returns to the same search and page of the table.

## Phase 6: Dashboard

**Goal:** the landing page, correct first and then beautiful. Covers R32 to R40.

- [ ] `GET /dashboard`, with every figure tested against a small set of deals worked out by hand
- [ ] The opening sentence, with wording for none, one and several follow-ups, overdue or due today
- [ ] The headline figures, the revenue line chart, the deals won bar chart, open pipeline by stage and the sales funnel, as in the chosen mockup
- [ ] Follow-ups with "Show all" and "Recently done", which can be marked done and not done
- [ ] Recent activity
- [ ] Figures that refresh when the page is opened or the window regains focus, and sensible charts when there's no data

**Check:** in the browser, winning a deal changes the figures and charts, and adding a follow-up changes the list. The board and the dashboard show the same open pipeline and expected revenue.

## Phase 7: Finish and prove it

**Goal:** all eight success criteria in `docs/intent.md` met, with evidence. Covers R5 and R49 everywhere.

- [ ] Speed measured on every page with 1,000 of each kind of record
- [ ] Every action done by keyboard alone, and motion off when the computer asks for less
- [ ] A review with the `web-design-guidelines` skill, with the findings fixed
- [ ] Every screen compared with the chosen mockup and the `brand` skill at 1280, 1440 and 1920 pixels wide
- [ ] A full walkthrough in a real browser as a salesperson: every section and every action, with a clean console
- [ ] A start from a fresh clone, then use with the network off
- [ ] `docs/STATUS.md` with how to start, reset and test the app, and a warning that resetting and deleting are permanent

**Check:** go through the success criteria table at the end of `docs/spec.md` line by line, and note in `docs/STATUS.md` how each one was shown to be met.

## Known limits

- The build computer runs Windows. Starting on Mac and Linux stays unproven until someone tries it there.
- The everyday tables arrive after the pipeline board, because the board carries the most technical risk.
