export function remainingMs(
  endsAt: string | number,
  serverTime: string | number,
  clientNow: number,
  clientNowAtReceipt: number,
): number {
  const end = toEpochMs(endsAt);
  const server = toEpochMs(serverTime);
  const offset = server - clientNowAtReceipt;
  return end - (clientNow + offset);
}

function toEpochMs(value: string | number): number {
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

let offsetMs = 0;

export function noteServerTime(serverTime: string, clientNow = Date.now()): void {
  const server = Date.parse(serverTime);
  if (Number.isNaN(server)) return;
  offsetMs = server - clientNow;
}

export function getOffsetMs(): number {
  return offsetMs;
}

export function remainingUntil(endsAt: string, clientNow = Date.now()): number {
  const end = Date.parse(endsAt);
  if (Number.isNaN(end)) return 0;
  return end - (clientNow + offsetMs);
}

export function formatClock(remaining: number): string {
  const seconds = Math.ceil(Math.max(0, remaining) / 1000);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

export function isEndingSoon(remaining: number): boolean {
  return remaining < 10_000;
}
