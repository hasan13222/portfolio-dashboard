import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import Projects from "../../pages/Projects";
import { API, server } from "../helpers/server";
import { renderWithProviders } from "../helpers/utils";

const project = {
  _id: "p1",
  picture: "https://example.com/p1.png",
  description: "My first project",
  live_link: "https://live.example.com",
  code_link: "https://github.com/example/p1",
};

describe("Projects page", () => {
  it("lists projects from the API", async () => {
    server.use(
      http.get(`${API}/api/projects`, () =>
        HttpResponse.json({ data: [project] })
      )
    );
    renderWithProviders(<Projects />);
    expect(await screen.findByText("My first project")).toBeInTheDocument();
    expect(screen.getByText(/Live Link: https:\/\/live\.example\.com/)).toBeInTheDocument();
  });

  it("creates a project via POST and refetches the list", async () => {
    let created = null;
    server.use(
      http.get(`${API}/api/projects`, () =>
        HttpResponse.json({ data: created ? [created] : [] })
      ),
      http.post(`${API}/api/projects`, async ({ request }) => {
        const body = await request.json();
        created = { _id: "new", ...body };
        return HttpResponse.json({ data: created });
      })
    );
    const user = userEvent.setup();
    renderWithProviders(<Projects />);

    await user.click(screen.getByRole("button", { name: "+ Add Projects" }));
    await user.type(await screen.findByPlaceholderText("Description"), "Brand new");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(created?.description).toBe("Brand new"));
    expect(await screen.findByText("Brand new")).toBeInTheDocument();
  });
});
