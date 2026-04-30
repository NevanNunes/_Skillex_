const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:8000";

// Auto-derive WebSocket URL from API URL if not explicitly set
const getWsUrl = (apiUrl: string) => {
  if (import.meta.env.VITE_WS_BASE_URL) return import.meta.env.VITE_WS_BASE_URL;
  if (apiUrl.startsWith('https://')) return apiUrl.replace('https://', 'wss://');
  if (apiUrl.startsWith('http://')) return apiUrl.replace('http://', 'ws://');
  return "ws://localhost:8000";
};

export const env = {
  apiBaseUrl: apiBaseUrl,
  wsBaseUrl: getWsUrl(apiBaseUrl),
};

export const useMocks = (import.meta.env.VITE_USE_MOCKS ?? "false") === "true";
