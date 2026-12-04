"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CountdownOverlay } from "@/components/countdown";
import { CodeEditor } from "@/components/code-editor";
import { ErrorNote } from "@/components/banner";
import { MarkdownText } from "@/components/markdown-text";
import { Paper } from "@/components/paper";
import { ReconnectBanner } from "@/components/reconnect-banner";
import { Button } from "@/components/button";
import { Timer } from "@/components/timer";
import { ApiError, formatApiError } from "@/lib/api/client";
import { getMatch, submitChoice, submitCode } from "@/lib/api/endpoints";
import type { MatchSnapshot, SubmissionAccepted } from "@/lib/api/schemas";
import { monacoLanguage } from "@/lib/labels";
import { useRemaining } from "@/lib/time/use-clock";
import type { SubmissionFeedback } from "@/lib/ws/events";
import { setDesiredSubscription } from "@/lib/ws/client";
import { clearSnapshot, dispatchRealtime, replaceSnapshot, useRealtime } from "./match-store";

export function ArenaScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const { snapshot, connection, notice } = useRealtime();
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setDesiredSubscription({ kind: "match", matchId });
    return () => {
      setDesiredSubscription(null);
      clearSnapshot(matchId);
    };
  }, [matchId]);

  useEffect(() => {
    let cancelled = false;
    setMissing(false);
    setLoadError(null);
    void getMatch(matchId)
      .then((next) => {
        if (!cancelled) replaceSnapshot(next);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 404) {
          setMissing(true);
          return;
        }
        setLoadError(formatApiError(error));
      });
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  const status = snapshot?.matchId === matchId ? snapshot.status : null;

  useEffect(() => {
    if (connection === "open") return;
    if (status === "final" || status === "void") return;
    if (missing) return;
    let cancelled = false;
    const pull = () => {
      void getMatch(matchId)
        .then((next) => {
          if (!cancelled) replaceSnapshot(next);
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          if (error instanceof ApiError && error.status === 404) setMissing(true);
        });
    };
    const id = window.setInterval(pull, 3_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [connection, matchId, missing, status]);

  useEffect(() => {
    if (!snapshot || snapshot.matchId !== matchId) return;
    if (snapshot.status === "final" || snapshot.status === "void") {
      router.replace(`/match/${matchId}/result`);
    }
  }, [snapshot, matchId, router]);

  if (missing) {
    return (
      <Paper>
        <h1 className="text-2xl font-semibold">Match not found</h1>
      </Paper>
    );
  }

  if (!snapshot || snapshot.matchId !== matchId) {
    return (
      <div className="space-y-3">
        <ReconnectBanner />
        <p className="text-muted">{loadError ?? "Loading match…"}</p>
      </div>
    );
  }

  return <ArenaBody matchId={matchId} notice={notice} />;
}

function ArenaBody({ matchId, notice }: { matchId: string; notice: string | null }) {
  const { snapshot } = useRealtime();
  if (!snapshot || snapshot.matchId !== matchId) return null;
  const round = snapshot.round;
  const intermission = snapshot.intermission;
  const endsAt = intermission?.endsAt ?? round?.endsAt ?? snapshot.countdownEndsAt;
  const remaining = useRemaining(endsAt);
  const showCountdown = snapshot.status === "countdown" && snapshot.countdownEndsAt != null;
  const opponent = snapshot.opponent;
  const statusWord = opponent.roundStatus ?? null;

  return (
    <div className="space-y-4">
      <ReconnectBanner />
      {notice ? <p className="text-sm text-muted">{notice}</p> : null}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">
            {round ? `Round ${round.index} of 4 · ${round.title}` : "Match"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {opponent.username}: {statusWord ? `${statusWord} · ` : ""}
            {opponent.connected ? "connected" : "disconnected"}
          </p>
          {opponent.connected ? null : (
            <p className="text-sm text-paper">Opponent disconnected. The clock keeps running.</p>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-6">
          <Timer remaining={remaining} warn={Boolean(round && !intermission && snapshot.status === "live")} />
          <p className="font-mono text-lg tabular-nums">
            You {snapshot.you.totalScore}
            <span className="mx-3 text-muted">·</span>
            {opponent.username} {opponent.totalScore}
          </p>
        </div>
      </header>
      {showCountdown && snapshot.countdownEndsAt ? <CountdownOverlay endsAt={snapshot.countdownEndsAt} /> : null}
      {intermission ? <Intermission roundOptions={round?.options ?? null} intermission={intermission} /> : null}
      {round ? <RoundPane matchId={matchId} /> : snapshot.status === "live" ? <p className="text-muted">Waiting for the round.</p> : null}
    </div>
  );
}

function Intermission({
  intermission,
  roundOptions,
}: {
  intermission: NonNullable<MatchSnapshot["intermission"]>;
  roundOptions: { id: string; text: string }[] | null;
}) {
  const correct = intermission.correctOptionId
    ? roundOptions?.find((option) => option.id === intermission.correctOptionId)
    : null;
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-labelledby="intermission-title">
      <Paper className="w-full max-w-lg space-y-3">
        <h2 id="intermission-title" tabIndex={-1} className="text-xl font-semibold">
          Round score
        </h2>
        <p className="font-mono text-2xl tabular-nums">
          You {intermission.yourScore}
          <span className="mx-3 text-[#5c574e]">·</span>
          Opponent {intermission.opponentScore}
        </p>
        {intermission.correctOptionId ? (
          <p>Correct answer: {correct ? correct.text : intermission.correctOptionId}</p>
        ) : null}
        {intermission.explanationMd ? <MarkdownText text={intermission.explanationMd} /> : null}
      </Paper>
    </div>
  );
}

function RoundPane({ matchId }: { matchId: string }) {
  const { snapshot, lastFeedback } = useRealtime();
  const round = snapshot?.matchId === matchId ? snapshot.round : null;
  const [source, setSource] = useState(round?.starterCode ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingKind, setPendingKind] = useState<"graded" | "sample" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [heldGradedId, setHeldGradedId] = useState<string | null>(null);
  const [choiceLocked, setChoiceLocked] = useState(false);
  const gradedKey = useRef<string | null>(null);
  const gradedBody = useRef("");
  const sampleKey = useRef<string | null>(null);
  const sampleBody = useRef("");
  const firstOptionRef = useRef<HTMLButtonElement>(null);
  const seenQuestion = useRef<string | null>(null);

  useEffect(() => {
    if (!round) return;
    const questionKey = `${round.index}:${round.challengeOrdinal}`;
    if (seenQuestion.current !== questionKey) {
      seenQuestion.current = questionKey;
      setSource(round.starterCode ?? "");
      setSelectedId(null);
      setHeldGradedId(null);
      setChoiceLocked(false);
      setError(null);
      gradedKey.current = null;
      gradedBody.current = "";
      sampleKey.current = null;
      sampleBody.current = "";
    }
  }, [round]);

  useEffect(() => {
    if (round?.interaction === "choose_answer") firstOptionRef.current?.focus();
  }, [round?.index, round?.challengeOrdinal, round?.interaction]);

  useEffect(() => {
    if (!heldGradedId || !snapshot) return;
    if (snapshot.yourSubmissions.some((row) => row.submissionId === heldGradedId)) {
      setHeldGradedId(null);
    }
  }, [heldGradedId, snapshot]);

  if (!snapshot || !round || snapshot.matchId !== matchId) return null;

  const gradedInFlight =
    pendingKind === "graded" ||
    heldGradedId != null ||
    choiceLocked ||
    snapshot.yourSubmissions.some((row) => row.kind === "graded" && (row.status === "queued" || row.status === "running"));
  const submitDisabled =
    round.submissionsRemaining === 0 ||
    round.challengeSolved ||
    round.status !== "active" ||
    gradedInFlight ||
    (round.interaction === "choose_answer" && selectedId == null);

  function keyFor(kind: "graded" | "sample", body: string): string {
    const keyRef = kind === "graded" ? gradedKey : sampleKey;
    const bodyRef = kind === "graded" ? gradedBody : sampleBody;
    if (!keyRef.current || bodyRef.current !== body) {
      keyRef.current = crypto.randomUUID();
      bodyRef.current = body;
    }
    return keyRef.current;
  }

  function clearKey(kind: "graded" | "sample"): void {
    if (kind === "graded") {
      gradedKey.current = null;
      gradedBody.current = "";
      return;
    }
    sampleKey.current = null;
    sampleBody.current = "";
  }

  function applyAccepted(kind: "graded" | "sample", accepted: SubmissionAccepted, roundIndex: number): void {
    const feedback: SubmissionFeedback = {
      submissionId: accepted.submissionId,
      roundIndex,
      kind,
      status: accepted.status,
      verdict: accepted.verdict,
      counted: accepted.counted,
      testsPassed: accepted.testsPassed,
      testsTotal: accepted.testsTotal,
      score: accepted.score,
      compileStderr: accepted.compileStderr,
      sampleExcerpt: accepted.sampleExcerpt,
    };
    dispatchRealtime({ type: "submission.result", feedback });
    if (kind === "graded") setHeldGradedId(accepted.submissionId);
  }

  async function send(kind: "graded" | "sample"): Promise<void> {
    if (!round || snapshot == null) return;
    if (kind === "graded" && submitDisabled) return;
    if (kind === "sample" && (round.status !== "active" || pendingKind != null)) return;
    const body =
      round.interaction === "choose_answer"
        ? JSON.stringify({ roundIndex: round.index, kind: "graded", optionId: selectedId })
        : JSON.stringify({ roundIndex: round.index, kind, language: snapshot.language, source });
    const idempotencyKey = keyFor(kind, body);
    setPendingKind(kind);
    setError(null);
    try {
      const accepted =
        round.interaction === "choose_answer"
          ? await submitChoice(matchId, { roundIndex: round.index, kind: "graded", optionId: selectedId ?? "" }, idempotencyKey)
          : await submitCode(
              matchId,
              { roundIndex: round.index, kind, language: snapshot.language, source },
              idempotencyKey,
            );
      applyAccepted(kind, accepted, round.index);
      if (kind === "graded" && round.interaction === "choose_answer") setChoiceLocked(true);
      clearKey(kind);
    } catch (reason: unknown) {
      const keep = reason instanceof ApiError ? reason.status === 0 || reason.status === 429 || reason.status >= 500 : true;
      if (!keep) clearKey(kind);
      setError(formatApiError(reason, "submit"));
    } finally {
      setPendingKind(null);
    }
  }

  const feedback = lastFeedback && lastFeedback.roundIndex === round.index ? lastFeedback : null;
  const readOnly = round.status !== "active" || snapshot.intermission != null || round.challengeSolved || round.submissionsRemaining === 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Paper className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[#5c574e]">
          <span>Question {round.challengeOrdinal}</span>
          <span>Round score {round.roundScore}</span>
        </div>
        <MarkdownText text={round.promptMd} />
        {round.starterCode ? (
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-[#1c1915] p-3 font-mono text-xs text-paper">{round.starterCode}</pre>
        ) : null}
      </Paper>
      <Paper className="space-y-4">
        {round.interaction === "choose_answer" ? (
          <div className="grid gap-3">
            {(round.options ?? []).map((option, index) => (
              <button
                key={option.id}
                ref={index === 0 ? firstOptionRef : undefined}
                type="button"
                disabled={round.status !== "active" || gradedInFlight || round.submissionsRemaining === 0}
                onClick={() => setSelectedId(option.id)}
                className={`rounded-md border px-4 py-4 text-left text-lg ${
                  selectedId === option.id ? "border-accent bg-accent/10" : "border-black/15"
                }`}
              >
                {option.text}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-medium" id="solution-label">
              Your solution
            </p>
            <CodeEditor
              key={round.index}
              value={source}
              language={monacoLanguage(snapshot.language)}
              readOnly={readOnly}
              onChange={setSource}
              onSubmit={() => {
                void send("graded");
              }}
            />
            <p className="text-xs text-[#5c574e]">Ctrl+Enter or Cmd+Enter submits.</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {round.interaction === "edit_code" ? (
            <Button
              variant="secondary"
              disabled={round.status !== "active" || pendingKind != null || round.sampleRunsRemaining === 0}
              onClick={() => {
                void send("sample");
              }}
            >
              Run sample
            </Button>
          ) : null}
          <Button
            disabled={submitDisabled}
            onClick={() => {
              void send("graded");
            }}
          >
            Submit
          </Button>
          <span className="font-mono text-xs tabular-nums text-[#5c574e]">
            {round.submissionsRemaining} left
            {round.sampleRunsRemaining != null ? ` · ${round.sampleRunsRemaining} samples` : ""}
          </span>
        </div>
        {round.challengeSolved && round.submissionsRemaining === 0 ? (
          <p className="text-sm text-[#5c574e]">You solved every available question. Waiting for the shared round timer.</p>
        ) : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {feedback ? <FeedbackBlock feedback={feedback} /> : null}
      </Paper>
    </div>
  );
}

function FeedbackBlock({ feedback }: { feedback: SubmissionFeedback }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-mono">
        {feedback.kind} · {feedback.status}
        {feedback.verdict ? ` · ${feedback.verdict}` : ""}
        {feedback.testsTotal != null ? ` · ${feedback.testsPassed ?? 0}/${feedback.testsTotal}` : ""}
        {feedback.score != null ? ` · score ${feedback.score}` : ""}
      </p>
      {feedback.compileStderr ? (
        <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-[#1c1915] p-3 font-mono text-xs text-paper">{feedback.compileStderr}</pre>
      ) : null}
      {feedback.sampleExcerpt ? (
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded bg-[#1c1915] p-3 font-mono text-xs text-paper">{feedback.sampleExcerpt}</pre>
      ) : null}
    </div>
  );
}
