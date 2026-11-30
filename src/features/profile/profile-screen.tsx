"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Paper } from "@/components/paper";
import { ApiError, formatApiError } from "@/lib/api/client";
import { getPlayer } from "@/lib/api/endpoints";
import { formatWhen, signedDelta } from "@/lib/format";
import { difficultyLabel, languageLabel } from "@/lib/labels";

export function ProfileScreen({ username }: { username: string }) {
  const query = useQuery({
    queryKey: ["player", username],
    queryFn: () => getPlayer(username),
  });
  if (query.error instanceof ApiError && query.error.status === 404) {
    return (
      <Paper>
        <h1 className="text-2xl font-semibold">Player not found</h1>
      </Paper>
    );
  }
  if (query.error) {
    return (
      <Paper>
        <p>{formatApiError(query.error)}</p>
      </Paper>
    );
  }
  if (!query.data) return <p className="text-muted">Loading…</p>;
  const profile = query.data;
  return (
    <div className="space-y-4">
      <Paper className="space-y-2">
        <h1 className="text-3xl font-semibold">{profile.displayName}</h1>
        <p className="font-mono text-muted">@{profile.username}</p>
        <p className="font-mono text-3xl tabular-nums text-[#1c1915]">{profile.rating}</p>
        <p>
          {profile.wins} wins · {profile.losses} losses · {profile.draws} draws · {profile.ratedMatches} rated
        </p>
        <p className="text-sm text-[#5c574e]">Joined {formatWhen(profile.joinedAt)}</p>
      </Paper>
      <Paper>
        <h2 className="mb-3 text-lg font-semibold">Recent matches</h2>
        {profile.recentMatches.length === 0 ? <p>No matches yet.</p> : null}
        <ul className="divide-y divide-black/10">
          {profile.recentMatches.map((match) => (
            <li key={match.matchId} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
              <Link href={`/match/${match.matchId}/result`} className="underline">
                {match.outcome ?? "—"} vs {match.opponentUsername}
              </Link>
              <span className="font-mono text-sm tabular-nums">
                {match.score}–{match.opponentScore}
                {match.ratingDelta != null ? ` (${signedDelta(match.ratingDelta)})` : ""} · {languageLabel(match.language)} ·{" "}
                {difficultyLabel(match.difficulty)}
              </span>
            </li>
          ))}
        </ul>
      </Paper>
    </div>
  );
}
