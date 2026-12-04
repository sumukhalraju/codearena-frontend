import { z } from "zod";
import {
  difficultySchema,
  languageSchema,
  lobbySchema,
  matchResultSchema,
  matchSnapshotSchema,
  roundSchema,
  type Lobby,
  type MatchResult,
  type MatchSnapshot,
  type RoundView,
} from "@/lib/api/schemas";

export type OpponentRoundStatus = "solving" | "judging" | "correct" | "wrong";

export type SubmissionFeedback = {
  submissionId: string;
  roundIndex: number;
  kind: "graded" | "sample";
  status: string;
  verdict: string | null;
  counted: boolean | null;
  testsPassed: number | null;
  testsTotal: number | null;
  score: number | null;
  compileStderr: string | null;
  sampleExcerpt: string | null;
};

export type ServerEvent =
  | { type: "hello"; userId: string; serverTime: string }
  | { type: "pong"; sentAt: string; serverTime: string }
  | { type: "match.snapshot"; snapshot: MatchSnapshot }
  | { type: "match.round.started"; round: RoundView; serverTime: string }
  | { type: "match.timer"; roundIndex: number; endsAt: string; serverTime: string }
  | {
      type: "match.opponent.progress";
      roundIndex: number;
      status: OpponentRoundStatus;
      testsPassed: number | null;
      testsTotal: number | null;
      totalScore: number;
    }
  | { type: "match.opponent.connection"; connected: boolean }
  | { type: "submission.result"; feedback: SubmissionFeedback }
  | {
      type: "match.round.ended";
      roundIndex: number;
      yourScore: number;
      opponentScore: number;
      correctOptionId: string | null;
      explanationMd: string | null;
      intermissionEndsAt: string;
    }
  | { type: "match.ended"; result: MatchResult }
  | { type: "queue.position"; ahead: number; waitedMs: number; windowRatingDelta: number | null }
  | {
      type: "queue.matched";
      matchId: string;
      countdownEndsAt: string;
      language: string;
      difficulty: string;
      rated: boolean;
      opponentUsername: string;
    }
  | { type: "queue.reset" }
  | { type: "queue.error"; code: string; message: string }
  | { type: "lobby.state"; lobby: Lobby }
  | { type: "lobby.invite"; code: string; language: string; difficulty: string; hostUsername: string }
  | { type: "error"; code: string; message: string }
  | { type: "unknown"; rawType: string };

export type ParsedFrame =
  | { ok: true; event: ServerEvent; serverTime: string | null }
  | { ok: false; rawType: string | null; reason: string };

const frameSchema = z.object({
  type: z.string(),
  payload: z.unknown(),
});

function readServerTime(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || !("serverTime" in payload)) return null;
  const value = payload.serverTime;
  return typeof value === "string" ? value : null;
}

function nullableNumber(value: number | null | undefined): number | null {
  return value ?? null;
}

function nullableString(value: string | null | undefined): string | null {
  return value ?? null;
}

export function parseServerFrame(raw: unknown): ParsedFrame {
  const frame = frameSchema.safeParse(raw);
  if (!frame.success) return { ok: false, rawType: null, reason: "frame" };
  const { type, payload } = frame.data;
  const serverTime = readServerTime(payload);
  const fail = (reason: string): ParsedFrame => ({ ok: false, rawType: type, reason });

  switch (type) {
    case "hello": {
      const parsed = z.object({ userId: z.string(), serverTime: z.string() }).safeParse(payload);
      if (!parsed.success) return fail("hello");
      return { ok: true, serverTime: parsed.data.serverTime, event: { type, ...parsed.data } };
    }
    case "pong": {
      const parsed = z.object({ sentAt: z.string(), serverTime: z.string() }).safeParse(payload);
      if (!parsed.success) return fail("pong");
      return { ok: true, serverTime: parsed.data.serverTime, event: { type, ...parsed.data } };
    }
    case "match.snapshot": {
      const parsed = matchSnapshotSchema.safeParse(payload);
      if (!parsed.success) return fail(parsed.error.issues.map((issue) => issue.path.join(".")).join(",") || "snapshot");
      return {
        ok: true,
        serverTime: parsed.data.serverTime,
        event: { type, snapshot: parsed.data },
      };
    }
    case "match.round.started": {
      const parsed = z
        .object({
          roundIndex: z.number().optional(),
          index: z.number().optional(),
          type: z.string(),
          title: z.string(),
          interaction: z.enum(["edit_code", "choose_answer"]),
          status: z.string().optional(),
          startsAt: z.string(),
          endsAt: z.string(),
          challengeOrdinal: z.number().optional(),
          roundScore: z.number().optional(),
          challengeSolved: z.boolean().optional(),
          serverTime: z.string(),
          promptMd: z.string().optional(),
          starterCode: z.string().nullable().optional(),
          options: z.array(z.object({ id: z.string(), text: z.string() })).nullable().optional(),
          submissionsRemaining: z.number().optional(),
          sampleRunsRemaining: z.number().nullable().optional(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("round.started");
      const index = parsed.data.roundIndex ?? parsed.data.index;
      if (index == null) return fail("round.started.index");
      const round: RoundView = roundSchema.parse({
        index,
        type: parsed.data.type,
        title: parsed.data.title,
        interaction: parsed.data.interaction,
        status: parsed.data.status ?? "active",
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        challengeOrdinal: parsed.data.challengeOrdinal ?? 1,
        roundScore: parsed.data.roundScore ?? 0,
        challengeSolved: parsed.data.challengeSolved ?? false,
        promptMd: parsed.data.promptMd ?? "",
        starterCode: parsed.data.starterCode ?? null,
        options: parsed.data.options ?? null,
        submissionsRemaining: parsed.data.submissionsRemaining ?? 0,
        sampleRunsRemaining: parsed.data.sampleRunsRemaining ?? null,
      });
      return { ok: true, serverTime: parsed.data.serverTime, event: { type, round, serverTime: parsed.data.serverTime } };
    }
    case "match.timer": {
      const parsed = z.object({ roundIndex: z.number(), endsAt: z.string(), serverTime: z.string() }).safeParse(payload);
      if (!parsed.success) return fail("timer");
      return { ok: true, serverTime: parsed.data.serverTime, event: { type, ...parsed.data } };
    }
    case "match.opponent.progress": {
      const parsed = z
        .object({
          roundIndex: z.number(),
          status: z.enum(["solving", "judging", "correct", "wrong"]),
          testsPassed: z.number().nullable().optional(),
          testsTotal: z.number().nullable().optional(),
          totalScore: z.number(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("progress");
      return {
        ok: true,
        serverTime,
        event: {
          type,
          roundIndex: parsed.data.roundIndex,
          status: parsed.data.status,
          testsPassed: nullableNumber(parsed.data.testsPassed),
          testsTotal: nullableNumber(parsed.data.testsTotal),
          totalScore: parsed.data.totalScore,
        },
      };
    }
    case "match.opponent.connection": {
      const parsed = z.object({ connected: z.boolean() }).safeParse(payload);
      if (!parsed.success) return fail("connection");
      return { ok: true, serverTime, event: { type, connected: parsed.data.connected } };
    }
    case "submission.result": {
      const parsed = z
        .object({
          submissionId: z.string(),
          roundIndex: z.number(),
          kind: z.enum(["graded", "sample"]),
          status: z.string(),
          verdict: z.string().nullable().optional(),
          counted: z.boolean().nullable().optional(),
          testsPassed: z.number().nullable().optional(),
          testsTotal: z.number().nullable().optional(),
          score: z.number().nullable().optional(),
          compileStderr: z.string().nullable().optional(),
          sampleExcerpt: z.string().nullable().optional(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("submission.result");
      const feedback: SubmissionFeedback = {
        submissionId: parsed.data.submissionId,
        roundIndex: parsed.data.roundIndex,
        kind: parsed.data.kind,
        status: parsed.data.status,
        verdict: nullableString(parsed.data.verdict),
        counted: parsed.data.counted ?? null,
        testsPassed: nullableNumber(parsed.data.testsPassed),
        testsTotal: nullableNumber(parsed.data.testsTotal),
        score: nullableNumber(parsed.data.score),
        compileStderr: nullableString(parsed.data.compileStderr),
        sampleExcerpt: nullableString(parsed.data.sampleExcerpt),
      };
      return { ok: true, serverTime, event: { type, feedback } };
    }
    case "match.round.ended": {
      const parsed = z
        .object({
          roundIndex: z.number(),
          yourScore: z.number(),
          opponentScore: z.number(),
          correctOptionId: z.string().nullable().optional(),
          explanationMd: z.string().nullable().optional(),
          intermissionEndsAt: z.string(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("round.ended");
      return {
        ok: true,
        serverTime,
        event: {
          type,
          roundIndex: parsed.data.roundIndex,
          yourScore: parsed.data.yourScore,
          opponentScore: parsed.data.opponentScore,
          correctOptionId: nullableString(parsed.data.correctOptionId),
          explanationMd: nullableString(parsed.data.explanationMd),
          intermissionEndsAt: parsed.data.intermissionEndsAt,
        },
      };
    }
    case "match.ended": {
      const parsed = matchResultSchema.safeParse(payload);
      if (!parsed.success) return fail("match.ended");
      return { ok: true, serverTime, event: { type, result: parsed.data } };
    }
    case "queue.position": {
      const parsed = z
        .object({
          ahead: z.number(),
          waitedMs: z.number(),
          windowRatingDelta: z.number().nullable().optional(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("queue.position");
      return {
        ok: true,
        serverTime,
        event: {
          type,
          ahead: parsed.data.ahead,
          waitedMs: parsed.data.waitedMs,
          windowRatingDelta: nullableNumber(parsed.data.windowRatingDelta),
        },
      };
    }
    case "queue.matched": {
      const parsed = z
        .object({
          matchId: z.string(),
          countdownEndsAt: z.string(),
          language: languageSchema,
          difficulty: difficultySchema,
          rated: z.boolean(),
          opponentUsername: z.string(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("queue.matched");
      return { ok: true, serverTime, event: { type, ...parsed.data } };
    }
    case "queue.reset":
      return { ok: true, serverTime, event: { type: "queue.reset" } };
    case "queue.error": {
      const parsed = z.object({ code: z.string(), message: z.string() }).safeParse(payload);
      if (!parsed.success) return fail("queue.error");
      return { ok: true, serverTime, event: { type, ...parsed.data } };
    }
    case "lobby.state": {
      const parsed = lobbySchema.safeParse(payload);
      if (!parsed.success) return fail("lobby.state");
      return { ok: true, serverTime, event: { type, lobby: parsed.data } };
    }
    case "lobby.invite": {
      const parsed = z
        .object({
          code: z.string(),
          language: z.string(),
          difficulty: z.string(),
          hostUsername: z.string(),
        })
        .safeParse(payload);
      if (!parsed.success) return fail("lobby.invite");
      return { ok: true, serverTime, event: { type, ...parsed.data } };
    }
    case "error": {
      const parsed = z.object({ code: z.string(), message: z.string() }).safeParse(payload);
      if (!parsed.success) return fail("error");
      return { ok: true, serverTime, event: { type, ...parsed.data } };
    }
    default:
      return { ok: true, serverTime, event: { type: "unknown", rawType: type } };
  }
}

export function eventNeedsSnapshot(event: ServerEvent): boolean {
  return (
    event.type === "match.round.started" ||
    event.type === "match.timer" ||
    event.type === "match.opponent.progress" ||
    event.type === "match.opponent.connection" ||
    event.type === "submission.result" ||
    event.type === "match.round.ended" ||
    event.type === "match.ended"
  );
}
