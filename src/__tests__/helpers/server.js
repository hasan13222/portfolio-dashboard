import { setupServer } from "msw/node";

// Same origin as baseApi.js. Every request must be mocked with server.use(...);
// unmocked requests fail the test (see setup.js), so tests never hit production.
export const API = "https://portfolio-project-server.vercel.app";

export const server = setupServer();
