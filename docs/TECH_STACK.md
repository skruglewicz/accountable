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
- **Drag and drop:** `@dnd-kit/core` and `@dnd-kit/sortable`
- **Forms:** React Hook Form, Zod
- **Icons and messages:** Lucide, Sonner
- **Fonts, stored with the app so it works offline:** Fontsource
- **Starting both servers:** concurrently

TanStack Table 9, React Router 8 and TypeScript 7 are recent major versions, so check their current documentation before using them.

For now it runs locally. Node.js and uv must be installed first, and the first run needs the internet to download packages. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.
