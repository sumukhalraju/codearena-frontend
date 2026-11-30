export function apiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
  return value.replace(/\/$/, "");
}

export function wsBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_WS_BASE_URL ?? "ws://localhost:4000";
  return value.replace(/\/$/, "");
}
