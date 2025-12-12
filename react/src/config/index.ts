export const config = {
  pagination: {
    defaultLimit: Number(import.meta.env.VITE_PAGINATION),
  },
  api: {
    baseURL: import.meta.env.VITE_API_URL,
  },
} as const;
