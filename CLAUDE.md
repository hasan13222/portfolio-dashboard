# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The admin dashboard for the portfolio: a Vite + React 18 SPA (plain JS/JSX, no TypeScript) where the owner logs in and edits every section the public site shows. Two other repos sit next to this one:
- **pp_server** (Express + Mongoose) is the API. This app talks only to it.
- **portfolio** (Next.js) is the public site that reads the same data.

**The API contract belongs to pp_server.** Its `CLAUDE.md` and tests pin the response shape (`{ success, statusCode, message, data }`; login adds a top-level `token`). If you change a URL, method or body here, check it against pp_server, and change both repos together.

## Commands

```bash
npm run dev            # Vite dev server on :5173 (talks to the PRODUCTION API, see below)
npm run build          # vite build -> dist/
npm run lint           # ESLint 9 flat config (eslint.config.js) over src/ and tests/
npm test               # Vitest + jsdom, offline (MSW fakes the API)
npm run test:coverage  # same, with coverage thresholds
npx vitest run tests/listPages.test.jsx -t "Skills"   # one file / one test name
```

**Testing rules:**
- Before finishing a task that changes code, run `npm run lint` and `npm test`, and fix any failures. CI (`.github/workflows/ci.yml`) runs lint, `test:coverage` and build on every PR and push to `main`.
- Tests live in `tests/`. `tests/setup.js` starts an MSW server with `onUnhandledRequest: "error"`: every request a test makes needs a handler (`record(...)` in `tests/helpers/server.js`), and nothing ever reaches the real API. Never remove that guard.
- Render with `renderPage` / `renderRoutes` from `tests/helpers/render.jsx`: they give each test a fresh Redux store (so RTK Query's cache can't leak between tests) and turn antd animations off (jsdom never ends them, so modals would never close).
- The four list pages (Education, Experience, Skills, Projects) share one contract suite, `describeListPage` in `tests/helpers/listPage.jsx`. A new list page gets a `describeListPage(...)` call in `tests/listPages.test.jsx`; a new endpoint gets a case in `tests/api.test.js`.
- A feature or bug fix isn't done without tests. For a bug fix, first add a test that reproduces it.
- Coverage thresholds are in `vitest.config.js`. Don't lower them to make CI pass; write the missing tests.
- Known bugs are pinned as `it.fails(...)` with a `KNOWN BUG` comment. When you fix one, turn it into a plain `it(...)`.

## Architecture

- `src/main.jsx`: Redux `Provider` + `RouterProvider`. `src/routes/Routes.jsx`: every page lives under `/`, wrapped in `ProtectedPage`; `/login` is public.
- `ProtectedPage` (`src/routes/ProtectedRoute.jsx`) only checks that `localStorage["prd-token"]` decodes as a JWT (no signature, expiry or role check; real auth would have to be on the server).
- `App.jsx` renders `MainLayout` (antd `Layout` + side `Menu` of `NavLink`s + `<Outlet/>`).
- **Auth token:** `Login` saves the JWT as `localStorage["prd-token"]`; `ProtectedPage` checks it and `baseApi` sends it as `Authorization: Bearer ...` on every request. pp_server answers 401 to any POST/PATCH/DELETE without it.
- **Data:** RTK Query. `src/redux/api/baseApi.js` holds the base URL and tag types; each `*Api.js` file calls `baseApi.injectEndpoints` and exports hooks. Queries `providesTags` and mutations `invalidatesTags` one tag per resource, so a save refetches its list.
- **Base URL is hard-coded** to `https://portfolio-project-server.vercel.app`: `npm run dev` reads and writes production data. There is no env var for it yet.
- **List pages** (`src/pages/{Education,Experience,Skills,Projects}.jsx`) are near-copies: a list of cards from GET, an antd `Modal` + `Form` shared by add (POST) and edit (PATCH `{ id, body }`), and a delete button (DELETE `id`). Success is reported with `window.alert`.
- **Projects page** also hides/shows and reorders. It lists from `GET /api/projects/all` (token; every project, hidden included), not the public `GET /api/projects` (active only, which the portfolio site reads). Each card has an "Active" `Switch` (`toggleProjectActive` → `PATCH /api/projects/:id { isActive }`) and Move up / Move down buttons (`reorderProjects` → `PATCH /api/projects/reorder { ids }`, every id in the new order). Reorder updates the cache at once, keeps the server's returned list on success, and on failure rolls back and refetches. A project with no `isActive` counts as active. The public site caches for 10 minutes, so changes show there with a delay.
- **Single-document pages** (`Dashboard.jsx` -> `/api/dashboard/summary`, `About.jsx` -> `/api/about/personal-details`): GET fills the form, Save POSTs the whole form.
- Dates are `<Input type="date">` strings formatted with `moment(...).format("YYYY-MM-DD")`.

## Known bugs (pinned by tests)

- A malformed `prd-token` crashes `ProtectedPage` (`jwtDecode` throws) instead of redirecting to `/login`.
- On a failed login `Login` reads `loggedIn.data.token` with `data` undefined and throws; the user sees nothing. (Not pinned: it surfaces as an unhandled rejection.)
- List pages' edit branch checks `if (updated)` (always truthy), so a failed PATCH still alerts success and closes the modal. Since pp_server requires auth, a rejected edit (401) also shows as a success.
- `About` crashes when the server has no document yet (`data: null` -> `data?.data.birthDate`).
- Experience `end_date` comes back from the server as an array (`["Present"]`, see pp_server), which `moment` turns into "Invalid date" in the edit form. (Not pinned yet.)

## Git workflow

- **Never commit or push automatically.** Before any `git commit`, `git push` or `gh pr create`, stop, show what will be committed or pushed, and ask the user for explicit consent. Approval for one commit or push does not carry over to the next.
- **Never merge.** Do not run `git merge`, `gh pr merge`, or any API/MCP call that merges a branch or pull request. The user merges themselves. When work is ready, say so and leave the merge to them.
- A global PreToolUse hook (`~/.claude/hooks/block-merge.sh`) enforces the no-merge rule, and the user-level `~/.claude/settings.json` requires a permission prompt for `git commit`, `git push` and `gh pr create`.
