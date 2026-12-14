# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Admin dashboard (CMS) for editing a separate portfolio backend. React 18 + Vite, plain JavaScript/JSX (no TypeScript), Ant Design 5, Redux Toolkit Query, react-router-dom v7. npm.

## Verifying changes
- Run `npm test` (Vitest + React Testing Library, jsdom), `npm run lint`, and `npm run build`.
- All tests live in `src/__tests__/`, mirroring `src/` (e.g. `src/pages/Projects.jsx` → `src/__tests__/pages/Projects.test.jsx`). Never put test files next to source; Vitest only runs `src/__tests__/**/*.test.{js,jsx}`. Render through `renderWithProviders` in `src/__tests__/helpers/utils.jsx`, which creates a fresh store per test and wraps it in a MemoryRouter.
- Mock the API with MSW: ``server.use(http.get(`${API}/api/...`, ...))`` from `src/__tests__/helpers/server.js`. Any unmocked request fails the test by design, which keeps tests away from the production API.
- `src/__tests__/helpers/setup.js` stubs `matchMedia`, `getComputedStyle` (for antd) and `window.alert`.

## Backend: production only
- `baseUrl` in `src/redux/api/baseApi.js` is hardcoded to the **live production API** (`https://portfolio-project-server.vercel.app`). There is no local backend and no `.env`.
- When running `npm run dev` to test, never create, update, or delete records. Mutations hit real portfolio data. Read-only browsing is fine.
- Responses are wrapped: read `res.data`. Records are keyed by `_id` (Mongo).

## Patterns
- Every content area follows the same shape. Copy an existing one (e.g. Projects) rather than inventing a new structure:
  - `src/redux/api/<domain>Api.js` uses `baseApi.injectEndpoints(...)`, with `providesTags`/`invalidatesTags` using the domain tag. Every tag must also be listed in `tagTypes` in `baseApi.js`.
  - `src/pages/<Domain>.jsx` owns an antd `Modal` + `Form` (`Form.useForm`), with `editMode`/`editId` state to switch between create and update.
  - Add a route in `src/routes/Routes.jsx` (child of the protected `/` route) and a menu item in `src/components/layout/MainLayout.jsx`.
- No Redux slices. The store only holds the RTK Query reducer.
- Styling is antd components + inline `style={{}}`. Tailwind is **not** installed (the classes in `ProtectedRoute.jsx` do nothing).
- Code style: double quotes and semicolons (match `src/`). Default-exported arrow-function components. Relative imports (no path aliases).

## Auth
- Login stores the JWT in `localStorage["prd-token"]`. `ProtectedRoute.jsx` only checks that the token decodes (no expiry check, no logout).

## Known bugs (don't copy these patterns; fix only when asked)
- `aboutApi.js` uses the tag `"about"`, which is missing from `tagTypes`.
- `Login.jsx` reads `loggedIn.data.token` before checking that `data` exists, so a failed login throws.
