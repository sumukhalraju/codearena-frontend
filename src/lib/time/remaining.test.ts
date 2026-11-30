import { describe, expect, it } from "vitest";
import { formatClock, isEndingSoon, remainingMs } from "./remaining";

describe("remainingMs", () => {
  it("subtracts the offset measured when serverTime arrived", () => {
    const serverTime = Date.parse("2026-11-09T12:00:00.000Z");
    const clientNowAtReceipt = serverTime - 250;
    const endsAt = serverTime + 10_000;
    const clientNow = clientNowAtReceipt + 1_000;
    expect(remainingMs(endsAt, serverTime, clientNow, clientNowAtReceipt)).toBe(9_000);
  });

  it("accepts ISO timestamps", () => {
    const serverTime = "2026-11-09T12:00:00.000Z";
    const endsAt = "2026-11-09T12:00:10.000Z";
    const clientNowAtReceipt = Date.parse(serverTime);
    const clientNow = clientNowAtReceipt + 500;
    expect(remainingMs(endsAt, serverTime, clientNow, clientNowAtReceipt)).toBe(9_500);
  });
});

describe("formatClock", () => {
  it("shows 0:00 at and below zero", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(-40)).toBe("0:00");
  });

  it("rounds up partial seconds", () => {
    expect(formatClock(1_001)).toBe("0:02");
    expect(formatClock(61_000)).toBe("1:01");
  });
});

describe("isEndingSoon", () => {
  it("is true under ten seconds", () => {
    expect(isEndingSoon(9_999)).toBe(true);
    expect(isEndingSoon(10_000)).toBe(false);
  });
});
