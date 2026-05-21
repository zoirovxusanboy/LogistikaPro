import axios, { AxiosError, AxiosInstance, AxiosResponse } from "axios";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const TOKEN_KEY = "logistika.token";
const USER_KEY = "logistika.user";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setSession(token: string, user: unknown): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser<T = unknown>(): T | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

const client: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (resp) => resp,
  (error: AxiosError<{ detail?: string }>) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      clearSession();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function unwrap<T>(p: Promise<AxiosResponse<T>>): Promise<T> {
  return p.then((r) => r.data).catch((err: AxiosError<{ detail?: string }>) => {
    const detail =
      (err.response?.data as { detail?: string } | undefined)?.detail ||
      err.message ||
      "Tarmoq xatosi";
    throw new ApiError(detail, err.response?.status ?? 0);
  });
}

export const api = {
  get: <T>(url: string, params?: Record<string, unknown>) =>
    unwrap<T>(client.get(url, { params })),
  post: <T>(url: string, data?: unknown) => unwrap<T>(client.post(url, data)),
  patch: <T>(url: string, data?: unknown) => unwrap<T>(client.patch(url, data)),
  delete: <T>(url: string, params?: Record<string, unknown>) =>
    unwrap<T>(client.delete(url, { params })),
  getToken,
};

/**
 * WebSocket URL'ni runtime'da yasaydi.
 * - Agar API_BASE absolyut (http/https) bo'lsa: schemeni ws/wss'ga almashtiradi.
 * - Agar API_BASE nisbiy (`/api/v1`) bo'lsa: window.location'dan host oladi (nginx reverse proxy uchun).
 */
export function getWsUrl(): string {
  if (typeof window === "undefined") return "";
  if (/^https?:/i.test(API_BASE)) {
    return API_BASE.replace(/^http/i, "ws") + "/ws";
  }
  const scheme = window.location.protocol === "https:" ? "wss:" : "ws:";
  const base = API_BASE.startsWith("/") ? API_BASE : "/" + API_BASE;
  return `${scheme}//${window.location.host}${base}/ws`;
}

/** @deprecated `getWsUrl()` ishlating — relative API_BASE bilan ishlaydi. */
export const WS_URL = (() => {
  if (typeof window === "undefined") return "";
  return getWsUrl();
})();

/** Origin (API_BASE'dan /api/v1'ni olib tashlangan host). Static fayllar uchun. */
export const STATIC_BASE = API_BASE.replace(/\/api\/v1\/?$/, "");

/** Backend qaytargan path'ni absolute URL ga aylantiradi. */
export function staticUrl(path: string): string {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  return STATIC_BASE + (path.startsWith("/") ? path : "/" + path);
}

export async function uploadFile(file: File): Promise<{ url: string; filename: string; size: number }> {
  const fd = new FormData();
  fd.append("file", file);
  const token = getToken();
  const res = await fetch(`${API_BASE}/uploads`, {
    method: "POST",
    body: fd,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    let detail = "Yuklab bo'lmadi";
    try {
      const j = await res.json();
      if (j?.detail) detail = j.detail;
    } catch {}
    throw new ApiError(detail, res.status);
  }
  return res.json();
}
