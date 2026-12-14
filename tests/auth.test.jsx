import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProtectedPage from "../src/routes/ProtectedRoute";
import Login from "../src/pages/Login";
import { loginResponse, record } from "./helpers/server";
import { fakeJwt, renderRoutes } from "./helpers/render";

const routes = [
  { path: "/", element: <ProtectedPage><p>secret</p></ProtectedPage> },
  { path: "/login", element: <Login /> },
];

describe("ProtectedPage", () => {
  it("redirects to /login without a token", async () => {
    const { router } = renderRoutes(routes);
    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });

  it("renders its children with a decodable 'prd-token'", async () => {
    localStorage.setItem("prd-token", fakeJwt());
    renderRoutes(routes);
    expect(await screen.findByText("secret")).toBeInTheDocument();
  });

  // KNOWN BUG: jwtDecode throws on a malformed token and the page crashes instead of
  // sending the user to /login. It also never checks `exp` or `role`.
  it.fails("redirects to /login when the token is malformed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // React logs the crash
    localStorage.setItem("prd-token", "not-a-jwt");
    const { router } = renderRoutes(routes);
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  });
});

describe("Login", () => {
  it("posts the credentials, stores the token as 'prd-token' and goes to /", async () => {
    const token = fakeJwt();
    const calls = record("POST", "/api/auth/login", () => loginResponse(token));
    const { router } = renderRoutes(routes, "/login");
    const user = userEvent.setup();

    await user.type(screen.getByPlaceholderText("Email"), "admin@example.com");
    await user.type(screen.getByPlaceholderText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].body).toEqual({ email: "admin@example.com", password: "pw" });
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(localStorage.getItem("prd-token")).toBe(token);
    expect(await screen.findByText("secret")).toBeInTheDocument();
  });

  // KNOWN BUG (not testable without an unhandled rejection): on a failed login `loggedIn.data`
  // is undefined, so `loggedIn.data.token` throws inside onFinish and the user sees nothing.
});
