"use client";

import { useParams } from "next/navigation";
import { Shell } from "@/components/shell";
import { ArenaScreen } from "@/features/match/arena";

export default function MatchPage() {
  const params = useParams();
  const raw = params.id;
  const matchId = typeof raw === "string" ? raw : "";
  return (
    <Shell wide>
      <ArenaScreen matchId={matchId} />
    </Shell>
  );
}
