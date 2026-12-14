import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import Dashboard from "../src/pages/Dashboard";
import About from "../src/pages/About";
import { API, envelope, record, server } from "./helpers/server";
import { renderPage } from "./helpers/render";
import { fill } from "./helpers/listPage";

/**
 * Dashboard and About edit one document each: GET fills the form, Save POSTs the whole form
 * (the server creates the document the first time and updates it after that).
 */
const cases = [
  {
    Page: Dashboard,
    path: "/api/dashboard/summary",
    heading: "Dashboard",
    success: "Summary updated successfully",
    doc: { title: "Hi", subtitle: "Dev", description: "About me", picture: "https://img/me.png" },
    form: { Title: "Hi", Subtitle: "Dev", Description: "About me", Picture: "https://img/me.png" },
    edit: { Title: "Hello" },
    expectBody: { title: "Hello", subtitle: "Dev" },
  },
  {
    Page: About,
    path: "/api/about/personal-details",
    heading: "Personal Details",
    success: "Personal Details updated successfully",
    doc: { name: "Jamil", email: "j@example.com", phone: "1", birthDate: "1995-05-05", nationality: "BD" },
    form: { Name: "Jamil", Email: "j@example.com", Phone: "1", "Birth Date": "1995-05-05", Nationality: "BD" },
    edit: { Name: "J. Hasan", "Birth Date": "1995-06-06" },
    expectBody: { name: "J. Hasan", birthDate: "1995-06-06", email: "j@example.com" },
  },
];

describe.each(cases)("$heading page", ({ Page, path, heading, success, doc, form, edit, expectBody }) => {
  it(`fills the form from GET ${path}`, async () => {
    record("GET", path, () => envelope(doc));
    renderPage(<Page />);
    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    for (const [ph, value] of Object.entries(form)) {
      await waitFor(() => expect(screen.getByPlaceholderText(ph)).toHaveValue(value));
    }
  });

  it(`saves the whole form with POST ${path}, then refetches`, async () => {
    vi.spyOn(console, "log").mockImplementation(() => {}); // About logs the birth date
    const gets = record("GET", path, () => envelope(doc));
    const posts = record("POST", path, ({ body }) => envelope(body));
    renderPage(<Page />);
    await waitFor(() => expect(screen.getByPlaceholderText(Object.keys(form)[0])).toHaveValue(Object.values(form)[0]));

    fill(edit);
    await userEvent.setup().click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].body).toMatchObject(expectBody);
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith(success));
    await waitFor(() => expect(gets).toHaveLength(2));
  });

  it("does not report success when the POST fails", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    record("GET", path, () => envelope(doc));
    server.use(http.post(`${API}${path}`, () => HttpResponse.json({ success: false }, { status: 500 })));
    renderPage(<Page />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Save" }));
    await new Promise((r) => setTimeout(r, 100));
    expect(window.alert).not.toHaveBeenCalled();
  });
});

describe("first run (no document stored yet)", () => {
  it("Dashboard shows an empty form when the server answers data: null", async () => {
    const gets = record("GET", "/api/dashboard/summary", () => envelope(null, { message: "Data not Found" }));
    renderPage(<Dashboard />);
    await waitFor(() => expect(gets).toHaveLength(1));
    expect(screen.getByPlaceholderText("Title")).toHaveValue("");
  });

  // KNOWN BUG: About reads `data?.data.birthDate`, which throws when the server answers
  // `data: null` (no personal details saved yet), so the page crashes on a fresh database.
  it.fails("About shows an empty form when the server answers data: null", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // React logs the crash
    record("GET", "/api/about/personal-details", () => envelope(null, { message: "Data not Found" }));
    renderPage(<About />);
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.getByPlaceholderText("Name")).toHaveValue("");
  });
});
