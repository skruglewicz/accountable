Phases 1 to 3 of `docs/plan.md` are done: the app starts with one command, the backend has all its records, rules and sample data, and the pipeline board works. The other four pages are still empty. Next: phase 4, tables and forms.

## Running it

Install [Node.js](https://nodejs.org) 24 or later and [uv](https://docs.astral.sh/uv) first. The first run needs the internet; after that, nothing does.

- `npm run dev` starts Accountable at http://127.0.0.1:5173
- `npm test` runs every test, on temporary databases
- `npm run seed` replaces all data with the sample data. This is permanent: there's no undo and no backup.

## What works now

- The setup check installs what's missing, and says so if Node.js is too old, uv is missing or a port is taken.
- The database has its five tables, with their limits and links. It's created and filled on the first start and left alone after that.
- The menu opens all five sections. Each page but Pipeline is empty for now.
- **Pipeline:** cards can be dragged to any place in any column, and the totals change as they land. If a save fails, the card goes back with a message. Reopening a won or lost deal asks for a new close date.
- **By keyboard:** Tab to a card, press Space to pick it up, move it with the arrow keys, Home or End, then press Space to drop it or Escape to cancel.
- **Add deal** works from the menu on every page, and from each column at that stage.
- The API under `/api` reads, adds, changes and deletes organizations, contacts, deals and activities. It also gives timelines, the counts for the delete messages, and which deals are late and which follow-ups are overdue. The dashboard's figures come in phase 6.
- The stage rules are in `backend/app/rules.py`, used by adding, editing and moving a deal. Each change is saved whole or not at all, before the app reports success.
- The full sample data: 25 organizations, 60 contacts, 70 deals and 150 activities.
- With 1,000 of each kind of record, each API request took under 60 ms on this computer.
- Ready for later phases: the brand's colors and fonts, money and date formatting, buttons, messages, and the loading, error and empty states.

## Left open

- A database made during phase 1 still holds the few placeholder records, because an existing database is never changed at startup. `npm run seed` replaces them with the full sample data.
- Clicking a card does nothing yet. It opens the deal once deals have a page, in phase 5.
- Phase 1 was checked from a copy of the files in a new folder, because the work wasn't committed. A start from a real clone is in phase 7.
- Mac and Linux are untested.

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
