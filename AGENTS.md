# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: what the product is and does today. Read this first.
- `docs/changes/<branch name>/`: each change's `intent.md` and `plan.md`. Read only the current change's folder; the others are history.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Testing

`npm test` runs every test: backend unit (pytest), frontend type check and unit (Vitest), then end-to-end (Playwright, in Chrome). It fails if any of them fail. Run it before calling a piece of work finished, and fix any failures.

It takes about four minutes. While working, run one part: `npm run test:api`, `npm run test:web` or `npm run test:e2e`.

## When you finish

Update `docs/STATUS.md` when you finish a piece of work
