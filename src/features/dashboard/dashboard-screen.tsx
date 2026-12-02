"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { buttonClass } from "@/components/button";
import { Paper } from "@/components/paper";
import { useAuth } from "@/features/auth/auth-context";
import { getHistory, getLeaderboard, getMe } from "@/lib/api/endpoints";
import { formatApiError } from "@/lib/api/client";
import { difficultyLabel, languageLabel } from "@/lib/labels";

export function DashboardScreen() {
  const { user, updateUser } = useAuth();
  const me = useQuery({ queryKey: ["me"], queryFn: getMe });
  const history = useQuery({ queryKey: ["history", "dashboard"], queryFn: () => getHistory({ limit: 5 }) });
  const board = useQuery({ queryKey: ["leaderboard", 5], queryFn: () => getLeaderboard(5) });

  useEffect(() => {
    if (me.data) updateUser(me.data);
  }, [me.data, updateUser]);

  const current = me.data ?? user;
  if (!current) return null;

  return (
    <div className="arena-dashboard space-y-6"><h1>Match dashboard</h1>
      <div className="flex flex-wrap gap-3">
        <Link href="/play/quick" className={`${buttonClass("primary")} px-5 py-3 text-base`}>
          Quick Match
        </Link>
        <Link href="/lobby/new" className={`${buttonClass("secondary")} text-paper`}>
          Create Lobby
        </Link>
        <Link href="/lobby/join" className={`${buttonClass("secondary")} text-paper`}>
          Join Lobby
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Rating" value={current.rating} />
        <Stat label="Wins" value={current.wins} />
        <Stat label="Losses" value={current.losses} />
        <Stat label="Draws" value={current.draws} />
      </div>
      <Paper>
        <h2 className="mb-3 text-lg font-semibold">Last five matches</h2>
        {history.isLoading ? <p role="status" className="arena-loading">Loading…</p> : null}
        {history.error ? <p role="alert" className="arena-error">{formatApiError(history.error)}</p> : null}
        {history.data && history.data.items.length === 0 ? (
          <p className="arena-empty">No matches yet. Play a quick match to get a rating.</p>
        ) : null}
        {history.data && history.data.items.length > 0 ? (
          <ul className="divide-y divide-black/10">
            {history.data.items.map((match) => (
              <li key={match.matchId} className="py-2">
                <Link href={`/match/${match.matchId}/result`} className="flex flex-wrap items-baseline justify-between gap-2">
                  <span>
                    {match.outcome ?? "—"} vs {match.opponentUsername}
                  </span>
                  <span className="font-mono text-sm tabular-nums">
                    {match.score}–{match.opponentScore} · {languageLabel(match.language)} · {difficultyLabel(match.difficulty)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <Link href="/me/history" className="mt-3 inline-block text-sm text-accent">
          All matches
        </Link>
      </Paper>
      <Paper>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Leaderboard</h2>
          <Link href="/leaderboard" className="text-sm text-accent">
            Full leaderboard
          </Link>
        </div>
        {board.isLoading ? <p role="status" className="arena-loading">Loading…</p> : null}
        {board.error ? <p role="alert" className="arena-error">{formatApiError(board.error)}</p> : null}
        {board.data?.items.length === 0 && <p className="arena-empty">No ranked players yet.</p>}
        <ol className="space-y-2">
          {(board.data?.items ?? []).map((row) => (
            <li key={row.username} className="flex items-baseline justify-between gap-3">
              <span>
                <span className="font-mono tabular-nums">{row.rank}.</span>{" "}
                <Link href={`/players/${row.username}`} className="underline">
                  {row.displayName}
                </Link>{" "}
                <span className="text-[#5c574e]">@{row.username}</span>
              </span>
              <span className="font-mono tabular-nums">{row.rating}</span>
            </li>
          ))}
        </ol>
      </Paper>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Paper className="p-4">
      <p className="text-xs uppercase tracking-wide text-[#5c574e]">{label}</p>
      <p className="font-mono text-2xl tabular-nums">{value}</p>
    </Paper>
  );
}
