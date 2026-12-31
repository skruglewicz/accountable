# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: what the product is and does today. Read this first.
- `docs/changes/<branch name>/`: each change's `intent.md` and `plan.md`. Read only the current change's folder; the others are history.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code is written here. Follow it in every change.
- `docs/STATUS.md`: what's done so far

## Checking

`npm run check` runs every check: formatting (Prettier, ruff), lint and complexity (ESLint, ruff), types (tsc, ty), secrets (gitleaks), then `npm test`. Run it before calling a piece of work finished, and fix any failures without weakening a rule, skipping a test or lowering the coverage limit. If a rule doesn't suit the project, ask first.

It takes about four minutes. While working:

- `npm run check:quick` runs the same checks without the end-to-end tests, in under a minute.
- `npm run format` fixes the formatting.
- `npm run test:api`, `npm run test:web` or `npm run test:e2e` runs one part of `npm test`: backend unit (pytest), frontend type check and unit (Vitest), and end-to-end (Playwright, in Chrome). Unit test coverage must be at least 80% on each side.

Hooks run some of this for you. Never skip one or turn it off:

- `git commit` formats the staged files, then runs every check except the tests (`lefthook.yml`).
- In Claude Code, `npm run check:quick` runs at the end of each turn, and sends you back once to fix a failure. Editing `.env` is blocked, and so is any shell command that names it (`.claude/settings.json`).
- Every push to GitHub runs the secret scan, then `npm run check:quick`, on Linux (`.github/workflows/ci.yml`). CI leaves out the end-to-end tests, so run `npm run check` yourself.

## When you finish

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`
