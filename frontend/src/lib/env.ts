export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000",
  wsBaseUrl: import.meta.env.VITE_WS_BASE_URL ?? "ws://localhost:8000",
};

export const useMocks = (import.meta.env.VITE_USE_MOCKS ?? "false") === "true";
