import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedPage from "../../routes/ProtectedRoute";
import { fakeJwt } from "../helpers/utils";

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedPage>
              <p>secret content</p>
            </ProtectedPage>
          }
        />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedPage", () => {
  it("redirects to /login when there is no token", async () => {
    renderAt("/");
    expect(await screen.findByText("login page")).toBeInTheDocument();
  });

  it("renders children when prd-token holds a decodable JWT", async () => {
    localStorage.setItem("prd-token", fakeJwt());
    renderAt("/");
    expect(await screen.findByText("secret content")).toBeInTheDocument();
  });
});
