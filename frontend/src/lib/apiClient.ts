import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "@/stores/auth";
import { env, useMocks } from "@/lib/env";
import type { ApiError, AuthTokens } from "@/types/api";
import { mockAdapter } from "@/services/mock/mockAdapter";

const baseURL = env.apiBaseUrl || "http://mock.skillex.local";

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

if (useMocks) {
  apiClient.defaults.adapter = mockAdapter as never;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().tokens?.access;
  if (token && config.headers) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  config.headers.set("ngrok-skip-browser-warning", "true");
  return config;
});

let refreshPromise: Promise<AuthTokens | null> | null = null;

async function refreshAccessToken(): Promise<AuthTokens | null> {
  const { tokens, setTokens, logout } = useAuthStore.getState();
  if (!tokens?.refresh) {
    logout();
    return null;
  }
  try {
    const res = await axios.post(
      `${baseURL}/api/auth/refresh/`,
      { refresh: tokens.refresh },
      { adapter: useMocks ? (mockAdapter as never) : undefined },
    );
    const next: AuthTokens = {
      access: res.data.access,
      refresh: res.data.refresh ?? tokens.refresh,
    };
    setTokens(next);
    return next;
  } catch {
    logout();
    return null;
  }
}

apiClient.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !original.url?.includes("/auth/")) {
      original._retry = true;
      refreshPromise = refreshPromise ?? refreshAccessToken();
      const newTokens = await refreshPromise;
      refreshPromise = null;
      if (newTokens) {
        original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${newTokens.access}` } as never;
        return apiClient.request(original);
      }
    }

    return Promise.reject(normalizeError(error));
  },
);

export function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Record<string, unknown> | undefined;
    const status = error.response?.status;
    if (data && typeof data === "object") {
      const detail = (data.detail as string | undefined) ?? (data.message as string | undefined);
      const fieldErrors: Record<string, string[] | string> = {};
      Object.entries(data).forEach(([k, v]) => {
        if (k === "detail" || k === "message") return;
        if (Array.isArray(v) || typeof v === "string") fieldErrors[k] = v as string[] | string;
      });
      return {
        detail: detail ?? error.message,
        status,
        fieldErrors: Object.keys(fieldErrors).length ? fieldErrors : undefined,
      };
    }
    return { detail: error.message, status };
  }
  return { detail: (error as Error)?.message ?? "Unknown error" };
}
