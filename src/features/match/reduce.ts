import type { Lobby, MatchSnapshot, SubmissionRow } from "@/lib/api/schemas";
import type { ServerEvent, SubmissionFeedback } from "@/lib/ws/events";

export type ConnectionStatus = "idle" | "connecting" | "open" | "closed";

export type QueuePosition = {
  ahead: number;
  waitedMs: number;
  windowRatingDelta: number | null;
  receivedAt: number;
};

export type LobbyInvite = {
  code: string;
  language: string;
  difficulty: string;
  hostUsername: string;
};

export type RealtimeState = {
  connection: ConnectionStatus;
  snapshot: MatchSnapshot | null;
  queuePosition: QueuePosition | null;
  queueError: { code: string; message: string } | null;
  queueReset: boolean;
  lobby: Lobby | null;
  invite: LobbyInvite | null;
  lastFeedback: SubmissionFeedback | null;
  notice: string | null;
};

export function initialRealtimeState(): RealtimeState {
  return {
    connection: "idle",
    snapshot: null,
    queuePosition: null,
    queueError: null,
    queueReset: false,
    lobby: null,
    invite: null,
    lastFeedback: null,
    notice: null,
  };
}

function upsertSubmission(rows: readonly SubmissionRow[], row: SubmissionRow): SubmissionRow[] {
  const index = rows.findIndex((item) => item.submissionId === row.submissionId);
  if (index < 0) return [...rows, row];
  const next = rows.slice();
  const previous = next[index];
  if (!previous) return next;
  next[index] = { ...previous, ...row };
  return next;
}

function feedbackRow(feedback: SubmissionFeedback): SubmissionRow {
  return {
    submissionId: feedback.submissionId,
    kind: feedback.kind,
    status: feedback.status,
    verdict: feedback.verdict,
    testsPassed: feedback.testsPassed,
    testsTotal: feedback.testsTotal,
    counted: feedback.counted,
    receivedAt: null,
  };
}

function finished(snapshot: MatchSnapshot): boolean {
  return snapshot.status === "final" || snapshot.status === "void";
}

export function reduceRealtime(state: RealtimeState, event: ServerEvent, now = Date.now()): RealtimeState {
  switch (event.type) {
    case "hello":
    case "pong":
    case "unknown":
    case "queue.matched":
      if (event.type === "queue.matched") {
        return { ...state, queuePosition: null, queueError: null, queueReset: false };
      }
      return state;
    case "match.snapshot": {
      const sameQuestion =
        state.snapshot?.round?.index === event.snapshot.round?.index &&
        state.snapshot?.round?.challengeOrdinal === event.snapshot.round?.challengeOrdinal;
      return {
        ...state,
        snapshot: event.snapshot,
        notice: null,
        lastFeedback: sameQuestion ? state.lastFeedback : null,
      };
    }
    case "match.round.started": {
      if (!state.snapshot || finished(state.snapshot)) return state;
      return {
        ...state,
        lastFeedback: null,
        snapshot: {
          ...state.snapshot,
          status: "live",
          serverTime: event.serverTime,
          intermission: null,
          round: event.round,
          yourSubmissions: [],
        },
      };
    }
    case "match.timer": {
      if (!state.snapshot?.round || finished(state.snapshot)) return state;
      if (state.snapshot.round.index !== event.roundIndex) return state;
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          serverTime: event.serverTime,
          round: { ...state.snapshot.round, endsAt: event.endsAt },
        },
      };
    }
    case "match.opponent.progress": {
      if (!state.snapshot || finished(state.snapshot)) return state;
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          opponent: {
            ...state.snapshot.opponent,
            roundStatus: event.status,
            totalScore: event.totalScore,
          },
        },
      };
    }
    case "match.opponent.connection": {
      if (!state.snapshot || finished(state.snapshot)) return state;
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          opponent: { ...state.snapshot.opponent, connected: event.connected },
        },
      };
    }
    case "submission.result": {
      if (!state.snapshot || finished(state.snapshot)) return state;
      return {
        ...state,
        lastFeedback: event.feedback,
        snapshot: {
          ...state.snapshot,
          yourSubmissions: upsertSubmission(state.snapshot.yourSubmissions, feedbackRow(event.feedback)),
        },
      };
    }
    case "match.round.ended": {
      if (!state.snapshot || finished(state.snapshot)) return state;
      const round = state.snapshot.round;
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          round: round && round.index === event.roundIndex ? { ...round, status: "intermission" } : round,
          intermission: {
            endsAt: event.intermissionEndsAt,
            yourScore: event.yourScore,
            opponentScore: event.opponentScore,
            correctOptionId: event.correctOptionId,
            explanationMd: event.explanationMd,
          },
        },
      };
    }
    case "match.ended": {
      if (!state.snapshot || state.snapshot.matchId !== event.result.matchId) return state;
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          status: event.result.status,
          result: event.result,
          rated: event.result.rated,
        },
      };
    }
    case "queue.position":
      return {
        ...state,
        queueReset: false,
        queuePosition: {
          ahead: event.ahead,
          waitedMs: event.waitedMs,
          windowRatingDelta: event.windowRatingDelta,
          receivedAt: now,
        },
      };
    case "queue.reset":
      return { ...state, queueReset: true, queuePosition: null };
    case "queue.error":
      return { ...state, queueError: { code: event.code, message: event.message } };
    case "lobby.state":
      return { ...state, lobby: event.lobby };
    case "lobby.invite":
      return {
        ...state,
        invite: {
          code: event.code,
          language: event.language,
          difficulty: event.difficulty,
          hostUsername: event.hostUsername,
        },
      };
    case "error":
      return { ...state, notice: event.message };
    default:
      return state;
  }
}
