"use client";

import { useRealtime } from "@/features/match/match-store";

export function ReconnectBanner() {
  const { connection } = useRealtime();
  if (connection === "open" || connection === "idle") return null;
  return (
    <div role="status" className="rounded-md border border-accent/60 bg-[#2a2118] px-3 py-2 text-sm text-paper">
      Reconnecting
    </div>
  );
}
