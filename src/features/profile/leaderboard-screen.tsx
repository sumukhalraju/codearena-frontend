"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Paper } from "@/components/paper";
import { formatApiError } from "@/lib/api/client";
import { getLeaderboard } from "@/lib/api/endpoints";

export function LeaderboardScreen() {
  const query = useQuery({ queryKey: ["leaderboard", 100], queryFn: () => getLeaderboard(100) });
  return (
    <Paper>
      <h1 className="mb-4 text-2xl font-semibold">Leaderboard</h1>
      {query.isLoading ? <p>Loading…</p> : null}
      {query.error ? <p>{formatApiError(query.error)}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-[#5c574e]">
              <th className="py-2 pr-3 font-medium">Rank</th>
              <th className="py-2 pr-3 font-medium">Player</th>
              <th className="py-2 pr-3 font-medium">Rating</th>
              <th className="py-2 pr-3 font-medium">W</th>
              <th className="py-2 pr-3 font-medium">L</th>
              <th className="py-2 font-medium">D</th>
            </tr>
          </thead>
          <tbody>
            {(query.data?.items ?? []).map((row) => (
              <tr key={row.username} className="border-b border-black/10">
                <td className="py-2 pr-3 font-mono tabular-nums">{row.rank}</td>
                <td className="py-2 pr-3">
                  <Link href={`/players/${row.username}`} className="underline">
                    {row.displayName}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-[#5c574e]">@{row.username}</span>
                </td>
                <td className="py-2 pr-3 font-mono tabular-nums">{row.rating}</td>
                <td className="py-2 pr-3 font-mono tabular-nums">{row.wins}</td>
                <td className="py-2 pr-3 font-mono tabular-nums">{row.losses}</td>
                <td className="py-2 font-mono tabular-nums">{row.draws}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Paper>
  );
}
