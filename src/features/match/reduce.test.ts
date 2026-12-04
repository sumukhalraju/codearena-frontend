import { describe, expect, it } from "vitest";
import type { MatchSnapshot } from "@/lib/api/schemas";
import { initialRealtimeState, reduceRealtime } from "./reduce";

function liveSnapshot(): MatchSnapshot {
  return {
    matchId: "match-1",
    status: "live",
    origin: "quick",
    rated: true,
    language: "python",
    difficulty: "easy",
    serverTime: "2026-11-09T12:00:00.000Z",
    countdownEndsAt: null,
    you: { username: "tejas_k", rating: 1200, totalScore: 10, connected: true },
    opponent: { username: "srujan_bm", rating: 1200, totalScore: 0, connected: true },
    round: {
      index: 1,
      type: "syntax",
      title: "Find Syntax Error",
      interaction: "edit_code",
      status: "active",
      startsAt: "2026-11-09T12:00:00.000Z",
      endsAt: "2026-11-09T12:01:30.000Z",
      challengeOrdinal: 1,
      roundScore: 0,
      challengeSolved: false,
      promptMd: "Fix it",
      starterCode: "print(1)\n",
      options: null,
      submissionsRemaining: 6,
      sampleRunsRemaining: 20,
    },
    yourSubmissions: [],
    intermission: null,
    result: null,
  };
}

describe("reduceRealtime", () => {
  it("replaces the match on snapshot", () => {
    const next = liveSnapshot();
    next.you = { ...next.you, totalScore: 40 };
    const state = reduceRealtime(initialRealtimeState(), { type: "match.snapshot", snapshot: next });
    expect(state.snapshot?.you.totalScore).toBe(40);
  });

  it("ignores opponent progress until a snapshot exists", () => {
    const state = reduceRealtime(initialRealtimeState(), {
      type: "match.opponent.progress",
      roundIndex: 1,
      status: "correct",
      testsPassed: 3,
      testsTotal: 3,
      totalScore: 80,
    });
    expect(state.snapshot).toBeNull();
  });

  it("applies opponent progress onto the snapshot without inventing other fields", () => {
    const base = reduceRealtime(initialRealtimeState(), { type: "match.snapshot", snapshot: liveSnapshot() });
    const state = reduceRealtime(base, {
      type: "match.opponent.progress",
      roundIndex: 1,
      status: "judging",
      testsPassed: null,
      testsTotal: null,
      totalScore: 25,
    });
    expect(state.snapshot?.opponent.totalScore).toBe(25);
    expect(state.snapshot?.opponent.roundStatus).toBe("judging");
    expect(state.snapshot?.you.totalScore).toBe(10);
  });
});
