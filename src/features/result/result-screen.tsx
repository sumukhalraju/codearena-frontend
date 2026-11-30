"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/button";
import { CodeView } from "@/components/code-view";
import { ErrorNote } from "@/components/banner";
import { MarkdownText } from "@/components/markdown-text";
import { Paper } from "@/components/paper";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, formatApiError } from "@/lib/api/client";
import { getPlayer, getResult, rematch } from "@/lib/api/endpoints";
import type { MatchResult } from "@/lib/api/schemas";
import { formatDuration, signedDelta } from "@/lib/format";
import { difficultyLabel, languageLabel } from "@/lib/labels";

export function ResultScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const query = useQuery({
    queryKey: ["result", matchId],
    queryFn: () => getResult(matchId),
    retry: false,
  });

  const notFound = query.error instanceof ApiError && query.error.status === 404;
  const stillGoing = query.error instanceof ApiError && query.error.status === 409;
  useEffect(() => {
    if (stillGoing) router.replace(`/match/${matchId}`);
  }, [stillGoing, matchId, router]);

  if (notFound) {
    return (
      <Paper>
        <h1 className="text-2xl font-semibold">Match not found</h1>
      </Paper>
    );
  }
  if (stillGoing) {
    return <p className="text-muted">Loading…</p>;
  }
  if (query.error) {
    return (
      <Paper>
        <ErrorNote>{formatApiError(query.error)}</ErrorNote>
      </Paper>
    );
  }
  if (!query.data) return <p className="text-muted">Loading…</p>;
  return <ResultBody result={query.data} />;
}

function ResultBody({ result }: { result: MatchResult }) {
  const { user } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const youQuery = useQuery({
    queryKey: ["player", result.you.username],
    queryFn: () => getPlayer(result.you.username),
  });
  const opponentQuery = useQuery({
    queryKey: ["player", result.opponent.username],
    queryFn: () => getPlayer(result.opponent.username),
  });
  const youDisplay =
    (user && user.username === result.you.username ? user.displayName : null) ??
    youQuery.data?.displayName ??
    result.you.username;
  const opponentName = opponentQuery.data?.displayName ?? result.opponent.username;

  return (
    <div className="space-y-4">
      <Paper className="space-y-3">
        {result.status === "void" && result.endReason === "void_early" ? (
          <p>Opponent left before the match started. Rating was not changed.</p>
        ) : null}
        {result.status === "void" && result.endReason !== "void_early" ? (
          <p>This match was void. Rating was not changed.</p>
        ) : null}
        {result.status === "final" ? (
          <h1 className="text-3xl font-semibold">{winnerLabel(result, youDisplay, opponentName)}</h1>
        ) : (
          <h1 className="text-3xl font-semibold">Void</h1>
        )}
        <p className="font-mono text-lg tabular-nums">
          {result.you.totalScore} – {result.opponent.totalScore}
        </p>
        <p className="font-mono text-lg tabular-nums">{ratingLine(result)}</p>
        <p className="text-sm text-[#5c574e]">
          {languageLabel(result.language)} · {difficultyLabel(result.difficulty)}
          {result.rated ? "" : " · unrated"}
        </p>
      </Paper>
      <Paper className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-[#5c574e]">
              <th className="py-2 pr-3 font-medium">Round</th>
              <th className="py-2 pr-3 font-medium">You</th>
              <th className="py-2 pr-3 font-medium">Opponent</th>
              <th className="py-2 font-medium">Your time</th>
            </tr>
          </thead>
          <tbody>
            {result.rounds.map((round) => (
              <tr key={round.index} className="border-b border-black/10 align-top">
                <td className="py-3 pr-3">
                  <p>{round.title}</p>
                  {round.yourBestSource != null || round.opponentBestSource != null || round.explanationMd ? (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-accent">Review source</summary>
                      <div className="mt-2 space-y-3">
                        {round.explanationMd ? <MarkdownText text={round.explanationMd} /> : null}
                        {round.yourBestSource != null ? <CodeView label="Your solution" code={round.yourBestSource} /> : null}
                        {round.opponentBestSource != null ? (
                          <CodeView label="Opponent solution" code={round.opponentBestSource} />
                        ) : null}
                      </div>
                    </details>
                  ) : null}
                </td>
                <td className="py-3 pr-3 font-mono tabular-nums">{round.yourScore}</td>
                <td className="py-3 pr-3 font-mono tabular-nums">{round.opponentScore}</td>
                <td className="py-3 font-mono tabular-nums">{formatDuration(round.yourTimeMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Paper>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="flex flex-wrap gap-3">
        <Link href="/dashboard" className={buttonClass("secondary") + " text-paper"}>
          Back to dashboard
        </Link>
        <Button
          disabled={pending}
          onClick={() => {
            setPending(true);
            setError(null);
            void rematch(result.matchId)
              .then((lobby) => router.push(`/lobby/${lobby.code}`))
              .catch((reason: unknown) => {
                setError(formatApiError(reason));
                setPending(false);
              });
          }}
        >
          Rematch
        </Button>
      </div>
    </div>
  );
}

function winnerLabel(result: MatchResult, youName: string, opponentName: string): string {
  if (result.you.outcome === "draw" || result.opponent.outcome === "draw") return "Draw";
  if (result.you.outcome === "win") return youName;
  if (result.opponent.outcome === "win") return opponentName;
  return "Draw";
}

function ratingLine(result: MatchResult): string {
  if (!result.rated || result.status === "void") return "Unrated";
  const delta = result.you.ratingDelta ?? result.you.ratingAfter - result.you.ratingBefore;
  return `${result.you.ratingBefore} → ${result.you.ratingAfter} (${signedDelta(delta)})`;
}
