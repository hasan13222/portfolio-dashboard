---
name: verify
description: Verify dashboard changes by running the Vitest suite, ESLint and a production Vite build. Use after making code changes, before reporting work as done.
---

1. Run `npm test`. Every test must pass. If you changed a page or API file that has no test, add a `*.test.jsx` next to it. Use `renderWithProviders` (`src/test/utils.jsx`) and MSW handlers (`src/test/server.js`).
2. Run `npm run lint`. Report every error. Warnings from `react-refresh/only-export-components` are acceptable but should be mentioned.
3. Run `npm run build`. It must succeed. The ">500 kB chunk" warning was already there and is expected.
4. If everything passes, say so plainly. If something fails, fix the failures the current change introduced and re-run. Point out failures that already existed separately rather than fixing them silently.

Do not click through create/edit/delete flows in `npm run dev`: the app talks to the live production API. Exercise mutations in tests with MSW instead.
