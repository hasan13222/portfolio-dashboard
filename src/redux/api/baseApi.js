import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "https://portfolio-project-server.vercel.app",
    prepareHeaders: (headers) => {
      const token = localStorage.getItem("prd-token");

      // If we have a token set in state, let's assume that we should be passing it.
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["dashboard", "experience", "education", "skills", "projects"],
  endpoints: () => ({}),
});
