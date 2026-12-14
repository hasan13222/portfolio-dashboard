import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";

// The production base URL hard-coded in src/redux/api/baseApi.js. MSW intercepts it in tests.
export const API = "https://portfolio-project-server.vercel.app";

export const server = setupServer();

/** The server's response envelope (see pp_server's sendResponse). */
export const envelope = (data, { statusCode = 201, message = "ok" } = {}) =>
  HttpResponse.json({ success: true, statusCode, message, data }, { status: statusCode });

/**
 * Registers a handler that records every request it receives.
 * Returns the array of `{ method, url, body, headers }` it fills.
 */
export const record = (method, path, respond) => {
  const calls = [];
  server.use(
    http[method.toLowerCase()](`${API}${path}`, async ({ request, params }) => {
      const text = await request.text();
      const body = text ? JSON.parse(text) : undefined;
      const call = { method: request.method, url: new URL(request.url).pathname, body, headers: request.headers, params };
      calls.push(call);
      return respond(call);
    }),
  );
  return calls;
};

/** pp_server's sendAuthResponse: the JWT is a top-level `token`, beside the envelope fields. */
export const loginResponse = (token, user = { email: "admin@example.com" }) =>
  HttpResponse.json({ success: true, statusCode: 200, message: "User Logged In successfully", token, data: user });
