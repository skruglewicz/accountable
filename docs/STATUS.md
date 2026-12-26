The MVP is designed and planned. No app code has been written yet. Next: phase 1 of `docs/plan.md`.

- Moved the brand guidelines into the `brand` project skill (`.claude/skills/brand/SKILL.md`).
- Installed the `web-design-guidelines` skill from `vercel-labs/agent-skills` for UI reviews.
- Clarified `docs/intent.md` after an interview: users, closing and deleting rules, funnel, stage probabilities, follow-ups and data size.
- Wrote `docs/spec.md`, the requirements and design for the MVP, and added its libraries to `docs/TECH_STACK.md`. Its five open questions are decided.
- Made three mockups of the dashboard and pipeline in `docs/mockups/`, each with screenshots: `1-flow.html`, `2-today.html` and `3-blocks.html`. Chose mockup 2's dashboard with mockup 3's menu and pipeline, combined in `docs/mockups/chosen.html`.
- Wrote `docs/plan.md`, the build in seven phases, and added `.gitattributes` so every text file uses LF line endings.
- Rearranged `docs/plan.md` into four sections: Files that change, Order of work, Risks and Proof. The seven phases are the same; Proof lists every unit and end-to-end test. Checked it against all 49 requirements in the spec and added the tests that were missing.
- Reviewed the project structure before phase 1 and updated the layout in `docs/spec.md` and `docs/plan.md`: named the missing backend files, grouped the frontend components, and kept each test tool to its own folders.
