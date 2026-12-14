import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import router from "../src/routes/Routes";
import App from "../src/App";
import { envelope, record } from "./helpers/server";
import { renderRoutes } from "./helpers/render";

describe("router config", () => {
  it("guards every page under / and leaves /login public", () => {
    const [root, login] = router.routes;
    expect(root.path).toBe("/");
    expect(root.element.type.name).toBe("ProtectedPage");
    expect(root.children.map((r) => (r.index ? "(index)" : r.path))).toEqual([
      "(index)", "/about", "/skills", "/projects", "/education", "/experience",
    ]);
    expect(login.path).toBe("login");
  });
});

describe("MainLayout", () => {
  const routes = [{ path: "/", element: <App />, children: router.routes[0].children }];

  it("links every page in the side menu and renders the page in the outlet", async () => {
    record("GET", "/api/dashboard/summary", () => envelope(null));
    record("GET", "/api/skills", () => envelope([{ _id: "s1", title: "React", type: "fe", description: "d" }]));
    const { router: r } = renderRoutes(routes);
    const user = userEvent.setup();

    const menu = screen.getByRole("menu");
    for (const name of ["Dashboard", "About", "Education", "Experience", "Projects", "Skills"]) {
      expect(within(menu).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();

    await user.click(within(menu).getByRole("link", { name: "Skills" }));
    expect(r.state.location.pathname).toBe("/skills");
    expect(await screen.findByText("React")).toBeInTheDocument();
  });

  it("collapses and expands the side menu", async () => {
    record("GET", "/api/dashboard/summary", () => envelope(null));
    renderRoutes(routes);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "menu-fold" }));
    expect(screen.getByRole("button", { name: "menu-unfold" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "menu-unfold" }));
    expect(screen.getByRole("button", { name: "menu-fold" })).toBeInTheDocument();
  });
});
