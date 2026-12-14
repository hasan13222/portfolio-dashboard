import { render } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { baseApi } from "../../src/redux/api/baseApi";

// A fresh store per test, so RTK Query's cache never leaks between tests.
export const makeStore = () =>
  configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (gDM) => gDM().concat(baseApi.middleware),
  });

/** Renders `routes` (react-router objects) at `path` inside a fresh store. */
export const renderRoutes = (routes, path = "/") => {
  const store = makeStore();
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(
    // No antd animations: jsdom never fires animationend, so closing modals would hang.
    <ConfigProvider theme={{ token: { motion: false } }}>
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>
    </ConfigProvider>,
  );
  return { ...utils, store, router };
};

/** Renders a single page component at "/". */
export const renderPage = (element) => renderRoutes([{ path: "/", element }]);

/** A JWT that jwt-decode accepts. The signature is not checked client-side. */
export const fakeJwt = (payload = { email: "admin@example.com", role: "admin" }) => {
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64(payload)}.signature`;
};
