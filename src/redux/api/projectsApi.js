import { baseApi } from "./baseApi";

const projectsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Public list: active projects only (what the portfolio site shows).
    getProjects: builder.query({
      query: () => ({
        url: "/api/projects",
        method: "GET",
      }),
      providesTags: ["projects"],
    }),
    // Every project, hidden ones included, in display order. Needs the token.
    getAllProjects: builder.query({
      query: () => ({
        url: "/api/projects/all",
        method: "GET",
      }),
      providesTags: ["projects"],
    }),
    createProjects: builder.mutation({
      query: (payload) => ({
        url: `/api/projects`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["projects"]
    }),
    updateProjects: builder.mutation({
      query: (payload) => ({
        url: `/api/projects/${payload.id}`,
        method: "PATCH",
        body: payload.body,
      }),
      invalidatesTags: ["projects"]
    }),
    toggleProjectActive: builder.mutation({
      query: ({ id, isActive }) => ({
        url: `/api/projects/${id}`,
        method: "PATCH",
        body: { isActive },
      }),
      invalidatesTags: ["projects"]
    }),
    // `ids` must list every project, in the new order.
    reorderProjects: builder.mutation({
      query: (ids) => ({
        url: `/api/projects/reorder`,
        method: "PATCH",
        body: { ids },
      }),
      invalidatesTags: ["projects"]
    }),
    deleteProjects: builder.mutation({
      query: (id) => ({
        url: `/api/projects/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["projects"]
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useGetAllProjectsQuery,
  useCreateProjectsMutation,
  useUpdateProjectsMutation,
  useToggleProjectActiveMutation,
  useReorderProjectsMutation,
  useDeleteProjectsMutation,
} = projectsApi;
