This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL (except `PRAGMA foreign_keys=ON`, which SQLite needs on each connection), and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well. The MVP uses:

- **Styling and accessible parts:** Tailwind CSS 4, shadcn/ui on Radix
- **Pages and addresses:** React Router
- **Loading and saving data:** TanStack Query
- **Tables and long lists:** TanStack Table, TanStack Virtual
- **Charts:** Recharts
- **Drag and drop:** `@dnd-kit/core`
- **Forms:** React Hook Form, Zod
- **Icons and messages:** Lucide, Sonner
- **Fonts, stored with the app so it works offline:** Fontsource
- **Starting both servers:** concurrently

TanStack Table 9, React Router 8 and TypeScript 7 are recent major versions, so check their current documentation before using them.

For now it runs locally. Node.js and uv must be installed first, and the first run needs the internet to download packages. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails, or if unit test coverage is under 80%
- `npm run check` runs the formatting, lint, type and secret checks, then `npm test`
- `npm run check:quick` does the same without the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The checks use:

- **Formatting:** Prettier for the frontend, ruff for the backend
- **Lint:** ESLint with the recommended TypeScript, React Hooks and accessibility rules, and ruff. No function may have a cyclomatic complexity above 15.
- **Types:** tsc (TypeScript 7) for the frontend, ty for the backend
- **Secrets:** gitleaks, which is installed separately. It scans git's history and the files on disk, apart from `.env` and downloaded libraries.
- **Git hook:** lefthook, which formats the staged files, adds the result to the commit, then runs the checks. `npm install` sets it up.
- **CI:** GitHub Actions, on every push to any branch. It scans for secrets first, then runs `npm run check` on Linux. If a check fails, the run has the Playwright report to download.

The repo root has TypeScript 6 as well, only because typescript-eslint can't read code with TypeScript 7 yet. `package.json` also tells `eslint-plugin-jsx-a11y` to accept ESLint 10, which it works with but doesn't list yet. Remove each once it's no longer needed.

The tests use a database of their own, so running them never changes your data.
