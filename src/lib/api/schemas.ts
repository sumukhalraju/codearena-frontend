import { z } from "zod";

export const languageSchema = z.enum(["c", "cpp", "python", "javascript"]);
export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export const roundTypeSchema = z.enum(["syntax", "predict", "logic", "fix"]);
export const roleSchema = z.enum(["player", "setter", "admin"]);

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional().default(""),
    details: z.unknown().optional(),
  }),
});

export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string(),
  role: roleSchema,
  rating: z.number(),
  ratedMatches: z.number(),
  wins: z.number(),
  losses: z.number(),
  draws: z.number(),
});

export const sessionSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number(),
  user: userSchema,
});

export const matchSummarySchema = z.object({
  matchId: z.string(),
  playedAt: z.string(),
  language: languageSchema,
  difficulty: difficultySchema,
  rated: z.boolean(),
  outcome: z.enum(["win", "loss", "draw"]).nullable().optional().default(null),
  score: z.number(),
  opponentScore: z.number(),
  opponentUsername: z.string(),
  ratingDelta: z.number().nullable().optional().default(null),
});

export const historySchema = z.object({
  items: z.array(matchSummarySchema),
  nextCursor: z.string().nullable().optional().default(null),
});

export const profileSchema = z.object({
  username: z.string(),
  displayName: z.string(),
  rating: z.number(),
  wins: z.number(),
  losses: z.number(),
  draws: z.number(),
  ratedMatches: z.number(),
  joinedAt: z.string(),
  recentMatches: z.array(matchSummarySchema),
});

export const leaderboardSchema = z.object({
  items: z.array(
    z.object({
      rank: z.number(),
      username: z.string(),
      displayName: z.string(),
      rating: z.number(),
      wins: z.number(),
      losses: z.number(),
      draws: z.number(),
    }),
  ),
});

const optionSchema = z.object({
  id: z.string(),
  text: z.string(),
});

const testCaseSchema = z.object({
  input: z.string(),
  expectedOutput: z.string(),
});

export const seatSchema = z.object({
  username: z.string(),
  rating: z.number(),
  totalScore: z.number(),
  connected: z.boolean(),
  roundStatus: z.enum(["solving", "judging", "correct", "wrong"]).optional(),
});

export const submissionRowSchema = z.object({
  submissionId: z.string(),
  kind: z.enum(["graded", "sample"]),
  verdict: z.string().nullable().optional().default(null),
  status: z.string(),
  testsPassed: z.number().nullable().optional().default(null),
  testsTotal: z.number().nullable().optional().default(null),
  counted: z.boolean().nullable().optional().default(null),
  receivedAt: z.string().nullable().optional().default(null),
});

export const roundSchema = z.object({
  index: z.number(),
  type: z.string(),
  title: z.string(),
  interaction: z.enum(["edit_code", "choose_answer"]),
  status: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  challengeOrdinal: z.number().optional().default(1),
  roundScore: z.number().optional().default(0),
  challengeSolved: z.boolean().optional().default(false),
  promptMd: z.string(),
  starterCode: z.string().nullable().optional().default(null),
  options: z.array(optionSchema).nullable().optional().default(null),
  submissionsRemaining: z.number(),
  sampleRunsRemaining: z.number().nullable().optional().default(null),
});

export const intermissionSchema = z.object({
  endsAt: z.string(),
  yourScore: z.number(),
  opponentScore: z.number(),
  correctOptionId: z.string().nullable(),
  explanationMd: z.string().nullable(),
});

export const roundResultSchema = z.object({
  index: z.number(),
  type: z.string(),
  title: z.string(),
  yourScore: z.number(),
  opponentScore: z.number(),
  yourTimeMs: z.number().nullable().optional().default(null),
  opponentTimeMs: z.number().nullable().optional().default(null),
  explanationMd: z.string().nullable().optional().default(null),
  correctOptionId: z.string().nullable().optional().default(null),
  yourOptionId: z.string().nullable().optional().default(null),
  opponentOptionId: z.string().nullable().optional().default(null),
  yourBestSource: z.string().nullable().optional().default(null),
  opponentBestSource: z.string().nullable().optional().default(null),
});

export const resultPlayerSchema = z.object({
  username: z.string(),
  outcome: z.enum(["win", "loss", "draw"]).nullable(),
  totalScore: z.number(),
  ratingBefore: z.number(),
  ratingAfter: z.number(),
  ratingDelta: z.number().nullable().optional().default(null),
});

export const matchResultSchema = z.object({
  matchId: z.string(),
  status: z.enum(["final", "void"]),
  rated: z.boolean(),
  endReason: z.string().nullable().optional().default(null),
  language: languageSchema,
  difficulty: difficultySchema,
  you: resultPlayerSchema,
  opponent: resultPlayerSchema,
  rounds: z.array(roundResultSchema),
});

export const matchSnapshotSchema = z.object({
  matchId: z.string(),
  status: z.enum(["countdown", "live", "final", "void"]),
  origin: z.string(),
  rated: z.boolean(),
  language: languageSchema,
  difficulty: difficultySchema,
  serverTime: z.string(),
  countdownEndsAt: z.string().nullable().optional().default(null),
  you: seatSchema,
  opponent: seatSchema,
  round: roundSchema.nullable().optional().default(null),
  yourSubmissions: z.array(submissionRowSchema).optional().default([]),
  intermission: intermissionSchema.nullable().optional().default(null),
  result: matchResultSchema.nullable().optional().default(null),
});

export const queueStateSchema = z.object({
  language: languageSchema,
  difficulty: difficultySchema,
  enqueuedAt: z.string(),
  rating: z.number(),
});

export const lobbySchema = z.object({
  code: z.string(),
  language: languageSchema,
  difficulty: difficultySchema,
  status: z.enum(["open", "countdown", "started", "cancelled", "expired"]),
  hostUsername: z.string(),
  players: z.array(z.object({ username: z.string() })),
  expiresAt: z.string(),
  matchId: z.string().nullable().optional().default(null),
  countdownEndsAt: z.string().nullable().optional().default(null),
});

export const submissionAcceptedSchema = z.object({
  submissionId: z.string(),
  status: z.string(),
  kind: z.enum(["graded", "sample"]),
  verdict: z.string().nullable().optional().default(null),
  counted: z.boolean().nullable().optional().default(null),
  score: z.number().nullable().optional().default(null),
  correct: z.boolean().nullable().optional().default(null),
  testsPassed: z.number().nullable().optional().default(null),
  testsTotal: z.number().nullable().optional().default(null),
  compileStderr: z.string().nullable().optional().default(null),
  sampleExcerpt: z.string().nullable().optional().default(null),
});

export const ticketSchema = z.object({
  ticket: z.string(),
  expiresIn: z.number(),
});

export const problemSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  language: languageSchema,
  difficulty: difficultySchema,
  roundType: roundTypeSchema,
});

export const problemListSchema = z.object({
  items: z.array(problemSummarySchema),
});

export const problemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  language: languageSchema,
  difficulty: difficultySchema,
  roundType: roundTypeSchema,
  title: z.string(),
  promptMd: z.string(),
  starterCode: z.string().nullable().optional().default(null),
  explanationMd: z.string(),
  options: z.array(optionSchema).optional().default([]),
  correctOptionId: z.string().nullable().optional().default(null),
  timeLimitMs: z.number().nullable().optional().default(null),
  memoryLimitKb: z.number().nullable().optional().default(null),
  samples: z.array(testCaseSchema).optional().default([]),
  hidden: z.array(testCaseSchema).optional().default([]),
  isPublished: z.boolean(),
  referencePassedAt: z.string().nullable().optional().default(null),
});

export const referenceQueuedSchema = z.object({
  runId: z.string(),
  status: z.string(),
});

export const submissionDetailSchema = z.object({
  submissionId: z.string(),
  status: z.string(),
  kind: z.string(),
  verdict: z.string().nullable().optional().default(null),
  counted: z.boolean().nullable().optional().default(null),
  testsPassed: z.number().nullable().optional().default(null),
  testsTotal: z.number().nullable().optional().default(null),
  source: z.string().nullable().optional().default(null),
  compileStderr: z.string().nullable().optional().default(null),
  sampleExcerpt: z.string().nullable().optional().default(null),
});

export const okSchema = z.object({ ok: z.boolean() });

export type Language = z.infer<typeof languageSchema>;
export type Difficulty = z.infer<typeof difficultySchema>;
export type RoundType = z.infer<typeof roundTypeSchema>;
export type User = z.infer<typeof userSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type MatchSummary = z.infer<typeof matchSummarySchema>;
export type PublicProfile = z.infer<typeof profileSchema>;
export type Leaderboard = z.infer<typeof leaderboardSchema>;
export type MatchSnapshot = z.infer<typeof matchSnapshotSchema>;
export type RoundView = z.infer<typeof roundSchema>;
export type SubmissionRow = z.infer<typeof submissionRowSchema>;
export type MatchResult = z.infer<typeof matchResultSchema>;
export type RoundResult = z.infer<typeof roundResultSchema>;
export type QueueState = z.infer<typeof queueStateSchema>;
export type Lobby = z.infer<typeof lobbySchema>;
export type SubmissionAccepted = z.infer<typeof submissionAcceptedSchema>;
export type Problem = z.infer<typeof problemSchema>;
export type ProblemSummary = z.infer<typeof problemSummarySchema>;
export type SubmissionDetail = z.infer<typeof submissionDetailSchema>;
export type SeatView = z.infer<typeof seatSchema>;
