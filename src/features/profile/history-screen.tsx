"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/button";
import { Paper } from "@/components/paper";
import { formatApiError } from "@/lib/api/client";
import { getHistory } from "@/lib/api/endpoints";
import { formatWhen, signedDelta } from "@/lib/format";
import { difficultyLabel, languageLabel } from "@/lib/labels";

export function HistoryScreen() {
  const [cursor, setCursor] = useState<string | null>(null);
  const [stack, setStack] = useState<string[]>([]);
  const query = useQuery({
    queryKey: ["history", cursor ?? ""],
    queryFn: () => getHistory(cursor ? { limit: 20, cursor } : { limit: 20 }),
  });
  return (
    <Paper className="space-y-4">
      <h1 className="text-2xl font-semibold">Match history</h1>
      {query.isLoading ? <p>Loading…</p> : null}
      {query.error ? <p>{formatApiError(query.error)}</p> : null}
      {query.data && query.data.items.length === 0 ? <p>No matches yet. Play a quick match to get a rating.</p> : null}
      <ul className="divide-y divide-black/10">
        {(query.data?.items ?? []).map((match) => (
          <li key={match.matchId} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
            <div>
              <Link href={`/match/${match.matchId}/result`} className="underline">
                {match.outcome ?? "—"} vs {match.opponentUsername}
              </Link>
              <p className="text-xs text-[#5c574e]">{formatWhen(match.playedAt)}</p>
            </div>
            <span className="font-mono text-sm tabular-nums">
              {match.score}–{match.opponentScore}
              {match.ratingDelta != null ? ` (${signedDelta(match.ratingDelta)})` : ""} · {languageLabel(match.language)} ·{" "}
              {difficultyLabel(match.difficulty)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-3">
        {stack.length > 0 ? (
          <Button
            variant="secondary"
            onClick={() => {
              const previous = stack[stack.length - 1] ?? null;
              setStack((items) => items.slice(0, -1));
              setCursor(previous);
            }}
          >
            Newer
          </Button>
        ) : null}
        {query.data?.nextCursor ? (
          <Button
            variant="secondary"
            onClick={() => {
              const next = query.data?.nextCursor;
              if (!next) return;
              setStack((items) => [...items, cursor ?? ""]);
              setCursor(next);
            }}
          >
            Older
          </Button>
        ) : null}
      </div>
    </Paper>
  );
}
