import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "https://portfolio-project-server.vercel.app",
    prepareHeaders: (headers) => {
      // Same key Login saves and ProtectedPage checks. pp_server requires it on every write.
      const token = localStorage.getItem("prd-token");
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["dashboard", "experience", "education", "skills", "projects"],
  endpoints: () => ({}),
});
