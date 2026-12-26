Phase 1 of `docs/plan.md` is done: the app starts with one command and shows its empty shell. Next: phase 2, the rules, data and API.

## Running it

Install [Node.js](https://nodejs.org) 24 or later and [uv](https://docs.astral.sh/uv) first. The first run needs the internet; after that, nothing does.

- `npm run dev` starts Accountable at http://127.0.0.1:5173
- `npm test` runs every test, on temporary databases
- `npm run seed` replaces all data with the sample data. This is permanent: there's no undo and no backup.

## What works now

- The setup check installs what's missing, and says so if Node.js is too old, uv is missing or a port is taken.
- The database has its five tables, with their limits and links. It's created and filled on the first start and left alone after that.
- The menu opens all five sections. Each page is empty for now.
- Ready for later phases: the brand's colors and fonts, money and date formatting, buttons, messages, and the loading, error and empty states.

## Left open

- The sample data is a handful of placeholders until phase 2.
- The menu's "Add deal" button comes with its form in phase 3.
- If the page is opened in the second before the backend is ready, its first request will fail. No page asks for data yet; the first one that does needs to try again by itself.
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
