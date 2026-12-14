---
name: add-content-section
description: Add a new CRUD content section to the dashboard (API endpoints, page, route, sidebar item) following the existing Projects/Skills pattern. Use when the user wants to manage a new kind of portfolio content.
---

Add a new content section named `$ARGUMENTS` (e.g. "certifications"). Use `src/redux/api/projectsApi.js` and `src/pages/Projects.jsx` as the templates. Read them first and mirror their structure exactly.

1. **Tag**: add the lowercase domain name to `tagTypes` in `src/redux/api/baseApi.js`.
2. **API**: create `src/redux/api/<domain>Api.js` using `baseApi.injectEndpoints` with:
   - `get<Domain>` query (GET `/api/<domain>`, `providesTags: ["<domain>"]`)
   - `create<Domain>` mutation (POST, body = payload)
   - `update<Domain>` mutation (PATCH `/api/<domain>/${payload.id}`, body = `payload.body`)
   - `delete<Domain>` mutation (DELETE `/api/<domain>/${id}`)
   - The mutations use `invalidatesTags: ["<domain>"]`. Export the generated hooks.
   - Ask the user to confirm the backend endpoint path and record fields if they aren't known. The backend lives in a separate repo.
3. **Page**: create `src/pages/<Domain>.jsx`, a default-exported arrow component with:
   - an antd `Modal` + `Form` (`Form.useForm`) and `editMode`/`editId` state for create vs. update
   - a list rendered from `data?.data`, keyed by `_id`
4. **Route**: add `{ path: '/<domain>', element: <Domain/> }` as a child of the protected `/` route in `src/routes/Routes.jsx`.
5. **Menu**: add an item with the next numeric `key` and a `<NavLink to="/<domain>">` label in `src/components/layout/MainLayout.jsx`.
6. **Test**: add `src/__tests__/pages/<Domain>.test.jsx` modeled on `src/__tests__/pages/Projects.test.jsx`. It should cover listing via a mocked GET and creating via a mocked POST.
7. Run `npm test`, `npm run lint` and `npm run build`.

Use double quotes and semicolons. Do NOT test create/update/delete against the running app: the API is live production data.
