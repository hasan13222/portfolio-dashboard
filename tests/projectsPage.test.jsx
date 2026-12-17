import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import Projects from "../src/pages/Projects";
import { API, envelope, record, server } from "./helpers/server";
import { renderPage } from "./helpers/render";

const ALL = "/api/projects/all";
const projects = [
  { _id: "a", name: "Alpha", picture: "https://img/a.png", description: "A desc", live_link: "https://a", isActive: true, order: 0 },
  { _id: "b", name: "Beta", picture: "https://img/b.png", description: "B desc", live_link: "https://b", isActive: false, order: 1 },
  // Saved before isActive existed: counts as active.
  { _id: "c", name: "Gamma", picture: "https://img/c.png", description: "C desc", live_link: "https://c", order: 2 },
];

const setup = (items = projects) => {
  const gets = record("GET", ALL, () => envelope(items));
  renderPage(<Projects />);
  return { gets, user: userEvent.setup() };
};
const cards = () => screen.getAllByTestId("project-card");
const card = (name) => cards().find((c) => within(c).queryByText(name));
const names = () => cards().map((c) => c.querySelector("strong").textContent);

describe("Projects page: visibility and order", () => {
  it("shows every project, marking the hidden ones", async () => {
    setup();
    await screen.findByText("Alpha");
    expect(names()).toEqual(["Alpha", "Beta", "Gamma"]);

    expect(within(card("Alpha")).getByRole("switch", { name: "Active" })).toBeChecked();
    expect(within(card("Beta")).getByRole("switch", { name: "Active" })).not.toBeChecked();
    expect(within(card("Gamma")).getByRole("switch", { name: "Active" })).toBeChecked();

    expect(within(card("Beta")).getByText("Hidden on site")).toBeInTheDocument();
    expect(within(card("Alpha")).queryByText("Hidden on site")).not.toBeInTheDocument();
    expect(card("Beta")).toHaveStyle({ opacity: "0.55" });
  });

  it("hides a project with PATCH { isActive: false }, then refetches", async () => {
    const { gets, user } = setup();
    const patches = record("PATCH", "/api/projects/:id", () => envelope({}, { statusCode: 200 }));

    await screen.findByText("Alpha");
    await user.click(within(card("Alpha")).getByRole("switch", { name: "Active" }));

    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ url: "/api/projects/a", body: { isActive: false } });
    await waitFor(() => expect(gets).toHaveLength(2));
    expect(window.alert).not.toHaveBeenCalled();
  });

  it("shows a hidden project again with PATCH { isActive: true }", async () => {
    const { user } = setup();
    const patches = record("PATCH", "/api/projects/:id", () => envelope({}, { statusCode: 200 }));

    await screen.findByText("Beta");
    await user.click(within(card("Beta")).getByRole("switch", { name: "Active" }));
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ url: "/api/projects/b", body: { isActive: true } });
  });

  it("reports a failed visibility change", async () => {
    const { user } = setup();
    server.use(http.patch(`${API}/api/projects/:id`, () => HttpResponse.json({ success: false }, { status: 401 })));

    await screen.findByText("Alpha");
    await user.click(within(card("Alpha")).getByRole("switch", { name: "Active" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Could not change the project's visibility"));
  });

  it("disables Move up on the first card and Move down on the last", async () => {
    setup();
    await screen.findByText("Alpha");
    expect(within(card("Alpha")).getByRole("button", { name: "Move up" })).toBeDisabled();
    expect(within(card("Alpha")).getByRole("button", { name: "Move down" })).toBeEnabled();
    expect(within(card("Gamma")).getByRole("button", { name: "Move up" })).toBeEnabled();
    expect(within(card("Gamma")).getByRole("button", { name: "Move down" })).toBeDisabled();
  });

  it("Move down sends every id in the new order, then shows the refetched list", async () => {
    let stored = projects;
    const gets = record("GET", ALL, () => envelope(stored));
    renderPage(<Projects />);
    const user = userEvent.setup();
    const reorders = record("PATCH", "/api/projects/reorder", ({ body }) => {
      stored = body.ids.map((id) => projects.find((p) => p._id === id));
      return envelope(stored, { statusCode: 200 });
    });

    await screen.findByText("Alpha");
    await user.click(within(card("Alpha")).getByRole("button", { name: "Move down" }));

    await waitFor(() => expect(reorders).toHaveLength(1));
    expect(reorders[0].body).toEqual({ ids: ["b", "a", "c"] });
    await waitFor(() => expect(gets).toHaveLength(2));
    await waitFor(() => expect(names()).toEqual(["Beta", "Alpha", "Gamma"]));
    expect(window.alert).not.toHaveBeenCalled();
  });

  it("Move up swaps with the previous card", async () => {
    const { user } = setup();
    const reorders = record("PATCH", "/api/projects/reorder", ({ body }) =>
      envelope(body.ids.map((id) => projects.find((p) => p._id === id)), { statusCode: 200 }),
    );

    await screen.findByText("Gamma");
    await user.click(within(card("Gamma")).getByRole("button", { name: "Move up" }));
    await waitFor(() => expect(reorders).toHaveLength(1));
    expect(reorders[0].body).toEqual({ ids: ["a", "c", "b"] });
  });

  it("a refused reorder keeps the order and says so", async () => {
    const { user } = setup();
    server.use(http.patch(`${API}/api/projects/reorder`, () => HttpResponse.json({ success: false }, { status: 400 })));

    await screen.findByText("Alpha");
    await user.click(within(card("Alpha")).getByRole("button", { name: "Move down" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Could not reorder the projects"));
    expect(names()).toEqual(["Alpha", "Beta", "Gamma"]);
  });
});

describe("Projects page: features", () => {
  const withFeatures = { ...projects[0], features: "Cart_b Stripe payments" };
  const featureInputs = () => screen.queryAllByPlaceholderText(/^Feature \d+$/);
  const featureValues = () => featureInputs().map((i) => i.value);

  it("lists a project's features on its card", async () => {
    setup([withFeatures, projects[1]]);
    await screen.findByText("Alpha");
    const list = within(card("Alpha")).getByRole("list", { name: "Features" });
    expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Cart", "Stripe payments"]);
    // A project with no features shows no list.
    expect(within(card("Beta")).queryByRole("list", { name: "Features" })).not.toBeInTheDocument();
  });

  it("adds a project with features joined by _b in the POST body", async () => {
    const { user } = setup();
    const posts = record("POST", "/api/projects", ({ body }) => envelope({ _id: "new", ...body }));

    await user.click(screen.getByRole("button", { name: "+ Add Projects" }));
    const dialog = await screen.findByRole("dialog");
    expect(featureInputs()).toHaveLength(0);

    await user.click(within(dialog).getByRole("button", { name: /Add feature/ }));
    await user.click(within(dialog).getByRole("button", { name: /Add feature/ }));
    await user.click(within(dialog).getByRole("button", { name: /Add feature/ }));
    const [first, second] = featureInputs();
    await user.type(first, "Dark mode");
    await user.type(second, "Search");
    // The third stays blank and is dropped.

    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].body.features).toBe("Dark mode_b Search");
  });

  it("sends an empty features string when none were added", async () => {
    const { user } = setup();
    const posts = record("POST", "/api/projects", ({ body }) => envelope({ _id: "new", ...body }));

    await user.click(screen.getByRole("button", { name: "+ Add Projects" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].body.features).toBe("");
  });

  it("prefills the edit form with one input per feature and PATCHes the edited list", async () => {
    const { user } = setup([withFeatures]);
    const patches = record("PATCH", "/api/projects/:id", () => envelope(withFeatures, { statusCode: 200 }));

    await user.click(await screen.findByRole("button", { name: "edit" }));
    const dialog = await screen.findByRole("dialog");
    expect(featureValues()).toEqual(["Cart", "Stripe payments"]);

    await user.click(within(dialog).getByRole("button", { name: "Remove feature 1" }));
    await user.click(within(dialog).getByRole("button", { name: /Add feature/ }));
    await user.type(featureInputs()[1], "Admin dashboard");
    expect(featureValues()).toEqual(["Stripe payments", "Admin dashboard"]);

    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ url: "/api/projects/a", body: { features: "Stripe payments_b Admin dashboard" } });
  });

  it("starts the add form with no features after editing a project that had some", async () => {
    const { user } = setup([withFeatures]);

    await user.click(await screen.findByRole("button", { name: "edit" }));
    const dialog = await screen.findByRole("dialog");
    expect(featureInputs()).toHaveLength(2);
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "+ Add Projects" }));
    await screen.findByRole("dialog");
    expect(featureInputs()).toHaveLength(0);
    expect(screen.getByPlaceholderText("Name")).toHaveValue("");
  });
});
