import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import Projects from "../../../pages/Projects";
import { API, server } from "../../helpers/server";
import { fakeJwt, renderWithProviders } from "../../helpers/utils";

describe("baseApi auth header", () => {
  function captureAuthHeader() {
    const seen = { value: undefined };
    server.use(
      http.get(`${API}/api/projects`, ({ request }) => {
        seen.value = request.headers.get("authorization");
        return HttpResponse.json({ data: [{ _id: "p1", description: "loaded" }] });
      })
    );
    return seen;
  }

  it("sends the token saved by Login (prd-token) as a Bearer header", async () => {
    const token = fakeJwt();
    localStorage.setItem("prd-token", token);
    const seen = captureAuthHeader();
    renderWithProviders(<Projects />);
    await screen.findByText("loaded");
    expect(seen.value).toBe(`Bearer ${token}`);
  });

  it("sends no authorization header when logged out", async () => {
    const seen = captureAuthHeader();
    renderWithProviders(<Projects />);
    await screen.findByText("loaded");
    expect(seen.value).toBeNull();
  });
});
