import { describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { baseApi } from "../src/redux/api/baseApi";
import { store as appStore } from "../src/redux/store";
// Each file injects its endpoints into baseApi as a side effect.
import "../src/redux/api/aboutApi";
import "../src/redux/api/dashboardApi";
import "../src/redux/api/educationApi";
import "../src/redux/api/experienceApi";
import "../src/redux/api/loginApi";
import "../src/redux/api/projectsApi";
import "../src/redux/api/skillsApi";
import { API, envelope, loginResponse, record, server } from "./helpers/server";
import { makeStore } from "./helpers/render";

const ep = baseApi.endpoints;

/** Runs one endpoint against a fresh store and returns the result. */
const run = async (store, endpoint, arg) => {
  const result = await store.dispatch(endpoint.initiate(arg));
  return result;
};

describe("store", () => {
  it("mounts the RTK Query reducer under baseApi", () => {
    expect(appStore.getState()).toHaveProperty("baseApi");
  });
});

// The server routes these hit are pinned by pp_server's tests; keep the two in step.
const listModules = [
  { name: "education", get: "getEducation", create: "createEducation", update: "updateEducation", del: "deleteEducation" },
  { name: "experience", get: "getExperience", create: "createExperience", update: "updateExperience", del: "deleteExperience" },
  { name: "skills", get: "getSkills", create: "createSkills", update: "updateSkills", del: "deleteSkills" },
  { name: "projects", get: "getProjects", create: "createProjects", update: "updateProjects", del: "deleteProjects" },
];

describe.each(listModules)("/api/$name endpoints", ({ name, get, create, update, del }) => {
  const path = `/api/${name}`;

  it(`${get} GETs ${path}`, async () => {
    const calls = record("GET", path, () => envelope([{ _id: "1" }]));
    const res = await run(makeStore(), ep[get]);
    expect(calls).toHaveLength(1);
    expect(res.data.data).toEqual([{ _id: "1" }]);
  });

  it(`${create} POSTs the payload to ${path}`, async () => {
    const calls = record("POST", path, ({ body }) => envelope({ _id: "1", ...body }));
    await run(makeStore(), ep[create], { a: 1 });
    expect(calls[0]).toMatchObject({ method: "POST", body: { a: 1 } });
  });

  it(`${update} PATCHes ${path}/:id with payload.body`, async () => {
    const calls = record("PATCH", `${path}/:id`, () => envelope({ _id: "x1" }, { statusCode: 200 }));
    await run(makeStore(), ep[update], { id: "x1", body: { a: 2 } });
    expect(calls[0]).toMatchObject({ method: "PATCH", url: `${path}/x1`, body: { a: 2 } });
  });

  it(`${del} DELETEs ${path}/:id`, async () => {
    const calls = record("DELETE", `${path}/:id`, () => envelope({ _id: "x1" }, { statusCode: 200 }));
    await run(makeStore(), ep[del], "x1");
    expect(calls[0]).toMatchObject({ method: "DELETE", url: `${path}/x1` });
  });

  it.each([create, update, del])("%s refetches the list", async (mutation) => {
    const gets = record("GET", path, () => envelope([]));
    record("POST", path, () => envelope({}));
    record("PATCH", `${path}/:id`, () => envelope({}, { statusCode: 200 }));
    record("DELETE", `${path}/:id`, () => envelope({}, { statusCode: 200 }));

    const store = makeStore();
    const sub = store.dispatch(ep[get].initiate());
    await sub;
    await store.dispatch(ep[mutation].initiate(mutation === del ? "x1" : { id: "x1", body: {} }));
    await vi.waitFor(() => expect(gets).toHaveLength(2));
    sub.unsubscribe();
  });
});

describe("projects visibility and order endpoints", () => {
  const all = [{ _id: "a" }, { _id: "b" }, { _id: "c" }];

  it("getAllProjects GETs /api/projects/all", async () => {
    const calls = record("GET", "/api/projects/all", () => envelope(all));
    const res = await run(makeStore(), ep.getAllProjects);
    expect(calls).toHaveLength(1);
    expect(res.data.data).toEqual(all);
  });

  it("toggleProjectActive PATCHes { isActive } to /api/projects/:id and refetches", async () => {
    const gets = record("GET", "/api/projects/all", () => envelope(all));
    const calls = record("PATCH", "/api/projects/:id", () => envelope({ _id: "b" }, { statusCode: 200 }));

    const store = makeStore();
    const sub = store.dispatch(ep.getAllProjects.initiate());
    await sub;
    await store.dispatch(ep.toggleProjectActive.initiate({ id: "b", isActive: false }));
    expect(calls[0]).toMatchObject({ method: "PATCH", url: "/api/projects/b", body: { isActive: false } });
    await vi.waitFor(() => expect(gets).toHaveLength(2));
    sub.unsubscribe();
  });

  it("reorderProjects PATCHes { ids } to /api/projects/reorder and refetches", async () => {
    const gets = record("GET", "/api/projects/all", () => envelope(all));
    const calls = record("PATCH", "/api/projects/reorder", () => envelope(all, { statusCode: 200 }));

    const store = makeStore();
    const sub = store.dispatch(ep.getAllProjects.initiate());
    await sub;
    await store.dispatch(ep.reorderProjects.initiate(["c", "a", "b"]));
    expect(calls[0]).toMatchObject({ method: "PATCH", url: "/api/projects/reorder", body: { ids: ["c", "a", "b"] } });
    await vi.waitFor(() => expect(gets).toHaveLength(2));
    sub.unsubscribe();
  });
});

describe.each([
  { path: "/api/about/personal-details", get: "getAbout", create: "createAbout" },
  { path: "/api/dashboard/summary", get: "getSummary", create: "createSummary" },
])("$path endpoints", ({ path, get, create }) => {
  it(`${get} GETs and ${create} POSTs, then the GET refetches`, async () => {
    const gets = record("GET", path, () => envelope({ title: "t" }));
    const posts = record("POST", path, ({ body }) => envelope(body));

    const store = makeStore();
    const sub = store.dispatch(ep[get].initiate());
    expect((await sub).data.data).toEqual({ title: "t" });

    await store.dispatch(ep[create].initiate({ title: "new" }));
    expect(posts[0].body).toEqual({ title: "new" });
    await vi.waitFor(() => expect(gets).toHaveLength(2));
    sub.unsubscribe();
  });
});

describe("login endpoint", () => {
  it("POSTs credentials to /api/auth/login", async () => {
    const calls = record("POST", "/api/auth/login", () => loginResponse("t"));
    const res = await run(makeStore(), ep.login, { email: "a@b.c", password: "pw" });
    expect(calls[0].body).toEqual({ email: "a@b.c", password: "pw" });
    expect(res.data.token).toBe("t");
  });

  it("surfaces a failed login as `error`, not `data`", async () => {
    server.use(http.post(`${API}/api/auth/login`, () => HttpResponse.json({ success: false }, { status: 401 })));
    const res = await run(makeStore(), ep.login, {});
    expect(res.data).toBeUndefined();
    expect(res.error.status).toBe(401);
  });
});

describe("auth header", () => {
  it("sends no header without a token", async () => {
    const calls = record("GET", "/api/education", () => envelope([]));
    await run(makeStore(), ep.getEducation);
    expect(calls[0].headers.get("authorization")).toBeNull();
  });

  // pp_server requires this header on every POST/PATCH/DELETE.
  it("sends the token that Login saved ('prd-token') as a Bearer header", async () => {
    localStorage.setItem("prd-token", "abc");
    const calls = record("GET", "/api/education", () => envelope([]));
    await run(makeStore(), ep.getEducation);
    expect(calls[0].headers.get("authorization")).toBe("Bearer abc");
  });

  it("sends the token on writes too", async () => {
    localStorage.setItem("prd-token", "abc");
    const calls = record("DELETE", "/api/education/:id", () => envelope(null));
    await run(makeStore(), ep.deleteEducation, "1");
    expect(calls[0].headers.get("authorization")).toBe("Bearer abc");
  });

  it("ignores the old 'token' key", async () => {
    localStorage.setItem("token", "stale");
    const calls = record("GET", "/api/education", () => envelope([]));
    await run(makeStore(), ep.getEducation);
    expect(calls[0].headers.get("authorization")).toBeNull();
  });
});
