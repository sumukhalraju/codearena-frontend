import { noteServerTime } from "@/lib/time/remaining";
import { apiEmpty, apiJson, apiMaybeJson } from "./client";
import {
  historySchema,
  leaderboardSchema,
  lobbySchema,
  matchResultSchema,
  matchSnapshotSchema,
  okSchema,
  problemListSchema,
  problemSchema,
  profileSchema,
  queueStateSchema,
  referenceQueuedSchema,
  sessionSchema,
  submissionAcceptedSchema,
  submissionDetailSchema,
  ticketSchema,
  userSchema,
  type Difficulty,
  type Language,
  type Lobby,
  type MatchResult,
  type MatchSnapshot,
  type Problem,
  type PublicProfile,
  type QueueState,
  type RoundType,
  type Session,
  type SubmissionAccepted,
  type SubmissionDetail,
  type User,
} from "./schemas";

export type ProblemDraftBody = {
  slug: string;
  language: Language;
  difficulty: Difficulty;
  roundType: RoundType;
  title: string;
  promptMd: string;
  explanationMd: string;
  starterCode?: string;
  options?: { id: string; text: string }[];
  correctOptionId?: string;
  timeLimitMs?: number;
  memoryLimitKb?: number;
  samples?: { input: string; expectedOutput: string }[];
  hidden?: { input: string; expectedOutput: string }[];
};

export function signup(body: {
  email: string;
  username: string;
  displayName: string;
  password: string;
}): Promise<Session> {
  return apiJson("/api/v1/auth/signup", sessionSchema, { method: "POST", body, auth: false });
}

export function login(body: { email: string; password: string }): Promise<Session> {
  return apiJson("/api/v1/auth/login", sessionSchema, { method: "POST", body, auth: false });
}

export function verifyEmail(token: string): Promise<void> {
  return apiEmpty("/api/v1/auth/verify-email", { method: "POST", auth: false, body: { token } });
}

export function logout(): Promise<void> {
  return apiEmpty("/api/v1/auth/logout", { method: "POST", auth: false });
}

export function logoutAll(): Promise<void> {
  return apiEmpty("/api/v1/auth/logout-all", { method: "POST" });
}

export function forgotPassword(email: string): Promise<{ ok: boolean }> {
  return apiJson("/api/v1/auth/forgot-password", okSchema, {
    method: "POST",
    auth: false,
    body: { email },
  });
}

export function resetPassword(token: string, password: string): Promise<void> {
  return apiEmpty("/api/v1/auth/reset-password", {
    method: "POST",
    auth: false,
    body: { token, password },
  });
}

export function getMe(): Promise<User> {
  return apiJson("/api/v1/auth/me", userSchema);
}

export function patchMe(displayName: string): Promise<User> {
  return apiJson("/api/v1/me", userSchema, { method: "PATCH", body: { displayName } });
}

export function getPlayer(username: string): Promise<PublicProfile> {
  return apiJson(`/api/v1/players/${encodeURIComponent(username)}`, profileSchema);
}

export function getHistory(params: { limit: number; cursor?: string }) {
  const search = new URLSearchParams();
  search.set("limit", String(params.limit));
  if (params.cursor) search.set("cursor", params.cursor);
  return apiJson(`/api/v1/me/history?${search.toString()}`, historySchema);
}

export function getLeaderboard(limit: number) {
  return apiJson(`/api/v1/leaderboard?limit=${limit}`, leaderboardSchema);
}

export function joinQueue(language: Language, difficulty: Difficulty): Promise<QueueState> {
  return apiJson("/api/v1/queue", queueStateSchema, {
    method: "POST",
    body: { language, difficulty },
  });
}

export function leaveQueue(): Promise<void> {
  return apiEmpty("/api/v1/queue", { method: "DELETE" });
}

export function getQueue(): Promise<QueueState | null> {
  return apiMaybeJson("/api/v1/queue", queueStateSchema);
}

export function createLobby(language: Language, difficulty: Difficulty): Promise<Lobby> {
  return apiJson("/api/v1/lobbies", lobbySchema, {
    method: "POST",
    body: { language, difficulty },
  });
}

export function getLobby(code: string): Promise<Lobby> {
  return apiJson(`/api/v1/lobbies/${encodeURIComponent(code)}`, lobbySchema);
}

export function joinLobby(code: string): Promise<Lobby> {
  return apiJson(`/api/v1/lobbies/${encodeURIComponent(code)}/join`, lobbySchema, { method: "POST" });
}

export function leaveLobby(code: string): Promise<void> {
  return apiEmpty(`/api/v1/lobbies/${encodeURIComponent(code)}/leave`, { method: "POST" });
}

export async function getMatch(id: string): Promise<MatchSnapshot> {
  const snapshot = await apiJson(`/api/v1/matches/${encodeURIComponent(id)}`, matchSnapshotSchema);
  noteServerTime(snapshot.serverTime);
  return snapshot;
}

export function submitCode(
  matchId: string,
  body: { roundIndex: number; kind: "graded" | "sample"; language: Language; source: string },
  idempotencyKey: string,
): Promise<SubmissionAccepted> {
  return apiJson(`/api/v1/matches/${encodeURIComponent(matchId)}/submissions`, submissionAcceptedSchema, {
    method: "POST",
    body,
    idempotencyKey,
  });
}

export function submitChoice(
  matchId: string,
  body: { roundIndex: number; kind: "graded"; optionId: string },
  idempotencyKey: string,
): Promise<SubmissionAccepted> {
  return apiJson(`/api/v1/matches/${encodeURIComponent(matchId)}/submissions`, submissionAcceptedSchema, {
    method: "POST",
    body,
    idempotencyKey,
  });
}

export function getResult(matchId: string): Promise<MatchResult> {
  return apiJson(`/api/v1/matches/${encodeURIComponent(matchId)}/result`, matchResultSchema);
}

export function rematch(matchId: string): Promise<Lobby> {
  return apiJson(`/api/v1/matches/${encodeURIComponent(matchId)}/rematch`, lobbySchema, { method: "POST" });
}

export function createTicket(): Promise<{ ticket: string; expiresIn: number }> {
  return apiJson("/api/v1/realtime/ticket", ticketSchema, { method: "POST" });
}

export function listProblems() {
  return apiJson("/api/v1/problems", problemListSchema);
}

export function getProblem(id: string): Promise<Problem> {
  return apiJson(`/api/v1/problems/${encodeURIComponent(id)}`, problemSchema);
}

export function createProblem(body: ProblemDraftBody): Promise<Problem> {
  return apiJson("/api/v1/setter/problems", problemSchema, { method: "POST", body });
}

export function updateProblem(id: string, body: ProblemDraftBody): Promise<Problem> {
  return apiJson(`/api/v1/setter/problems/${encodeURIComponent(id)}`, problemSchema, {
    method: "PATCH",
    body,
  });
}

export function startReferenceRun(id: string, source: string) {
  return apiJson(`/api/v1/setter/problems/${encodeURIComponent(id)}/reference-run`, referenceQueuedSchema, {
    method: "POST",
    body: { source },
  });
}

export function getReferenceRun(runId: string): Promise<SubmissionDetail> {
  return apiJson(`/api/v1/setter/reference-runs/${encodeURIComponent(runId)}`, submissionDetailSchema);
}

export function publishProblem(id: string): Promise<Problem> {
  return apiJson(`/api/v1/setter/problems/${encodeURIComponent(id)}/publish`, problemSchema, { method: "POST" });
}

export function unpublishProblem(id: string): Promise<Problem> {
  return apiJson(`/api/v1/setter/problems/${encodeURIComponent(id)}/unpublish`, problemSchema, {
    method: "POST",
  });
}
