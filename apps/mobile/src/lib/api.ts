import { Platform } from "react-native";

const RAW_API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export function getApiUrl(): string {
  return RAW_API_URL.replace(/\/+$/, "");
}

export function absoluteUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${getApiUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type CookieProvider = () => Promise<string | null> | string | null;
type UnauthorizedHandler = () => void;

let getCookieProvider: CookieProvider | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function configureApi(options: {
  getCookie?: CookieProvider;
  onUnauthorized?: UnauthorizedHandler;
}): void {
  if (options.getCookie !== undefined) getCookieProvider = options.getCookie;
  if (options.onUnauthorized !== undefined) unauthorizedHandler = options.onUnauthorized;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers: extraHeaders, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json", ...(extraHeaders ?? {}) };

  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (getCookieProvider) {
    try {
      const cookie = await getCookieProvider();
      if (cookie) headers.Cookie = cookie;
    } catch {
      // Missing storage should not block public requests.
    }
  }

  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path.startsWith("/") ? "" : "/"}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      ...(Platform.OS === "web" ? { credentials: "include" as const } : null),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError(0, "network_error");
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  let data: unknown = null;
  if (isJson) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const text =
      data && typeof data === "object" && "error" in data && typeof (data as { error?: unknown }).error === "string"
        ? (data as { error: string }).error
        : `http_${response.status}`;
    if (response.status === 401 && unauthorizedHandler) unauthorizedHandler();
    throw new ApiError(response.status, text);
  }

  return data as T;
}
