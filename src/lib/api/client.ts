import { z } from "zod";
import { getAccessToken, setAccessToken } from "@/lib/auth/token";
import { apiBaseUrl } from "@/lib/config";
import { errorEnvelopeSchema, sessionSchema, type User } from "./schemas";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;
  readonly retryAfter: number | null;

  constructor(
    status: number,
    code: string,
    message: string,
    requestId: string,
    retryAfter: number | null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }
}

export function formatApiError(error: unknown, kind: "general" | "submit" = "general"): string {
  if (error instanceof ApiError && error.status === 429) {
    return `Too many attempts. Wait ${error.retryAfter ?? 1} seconds.`;
  }
  if (kind === "submit") {
    const retryable = !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
    if (retryable) return "The server could not do that. Your last submit is safe to retry.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server could not do that. Your last submit is safe to retry.";
  }
  if (error instanceof ApiError && error.message) return error.message;
  return "Could not reach the server.";
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

type Options = {
  method?: Method;
  body?: unknown;
  auth?: boolean;
  idempotencyKey?: string;
  retryOnUnauthorized?: boolean;
};

const authLostListeners = new Set<() => void>();
let refreshInFlight: Promise<User | null> | null = null;

export function onAuthLost(listener: () => void): () => void {
  authLostListeners.add(listener);
  return () => authLostListeners.delete(listener);
}

function notifyAuthLost(): void {
  setAccessToken(null);
  for (const listener of authLostListeners) listener();
}

export function refreshSession(): Promise<User | null> {
  if (!refreshInFlight) {
    refreshInFlight = doRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function doRefresh(): Promise<User | null> {
  try {
    const response = await fetch(`${apiBaseUrl()}/api/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "X-Request-Id": crypto.randomUUID() },
    });
    if (!response.ok) {
      setAccessToken(null);
      return null;
    }
    const json: unknown = await response.json();
    const parsed = sessionSchema.safeParse(json);
    if (!parsed.success) {
      setAccessToken(null);
      return null;
    }
    setAccessToken(parsed.data.accessToken);
    return parsed.data.user;
  } catch {
    setAccessToken(null);
    return null;
  }
}

function parseRetryAfter(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));
  const when = Date.parse(header);
  if (Number.isNaN(when)) return null;
  return Math.max(0, Math.ceil((when - Date.now()) / 1000));
}

async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = parseRetryAfter(response.headers.get("Retry-After"));
  const requestId = response.headers.get("X-Request-Id") ?? "";
  const fallback =
    response.status >= 500
      ? "The server could not do that. Your last submit is safe to retry."
      : "The server could not do that.";
  try {
    const json: unknown = await response.json();
    const parsed = errorEnvelopeSchema.safeParse(json);
    if (parsed.success) {
      const message = response.status >= 500 ? fallback : parsed.data.error.message;
      return new ApiError(
        response.status,
        parsed.data.error.code,
        message,
        parsed.data.error.requestId || requestId,
        retryAfter,
      );
    }
  } catch {
    // Non-JSON error bodies still become ApiError.
  }
  return new ApiError(response.status, `HTTP_${response.status}`, fallback, requestId, retryAfter);
}

async function send(path: string, options: Options): Promise<Response> {
  const headers = new Headers();
  headers.set("X-Request-Id", crypto.randomUUID());
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  const useAuth = options.auth !== false;
  if (useAuth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.idempotencyKey) headers.set("Idempotency-Key", options.idempotencyKey);
  const method = options.method ?? (options.body === undefined ? "GET" : "POST");
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method,
      headers,
      credentials: "include",
      body: options.body === undefined ? null : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach the server.", "", null);
  }
  if (response.status === 401 && useAuth && options.retryOnUnauthorized !== false) {
    const user = await refreshSession();
    if (user) return send(path, { ...options, retryOnUnauthorized: false });
    notifyAuthLost();
  }
  if (!response.ok) throw await toApiError(response);
  return response;
}

function parseBody<S extends z.ZodTypeAny>(schema: S, json: unknown, path: string): z.infer<S> {
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    console.warn("response failed validation", path, parsed.error.issues);
    throw new ApiError(200, "BAD_RESPONSE", "The server returned something this app could not read.", "", null);
  }
  return parsed.data;
}

export async function apiJson<S extends z.ZodTypeAny>(
  path: string,
  schema: S,
  options: Options = {},
): Promise<z.infer<S>> {
  const response = await send(path, options);
  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text) as unknown;
    } catch {
      throw new ApiError(response.status, "BAD_RESPONSE", "The server returned something this app could not read.", "", null);
    }
  }
  return parseBody(schema, json, path);
}

export async function apiEmpty(path: string, options: Options = {}): Promise<void> {
  await send(path, options);
}

export async function apiMaybeJson<S extends z.ZodTypeAny>(
  path: string,
  schema: S,
  options: Options = {},
): Promise<z.infer<S> | null> {
  const response = await send(path, options);
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  let json: unknown;
  try {
    json = JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(response.status, "BAD_RESPONSE", "The server returned something this app could not read.", "", null);
  }
  return parseBody(schema, json, path);
}
