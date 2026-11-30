"use client";

import { useRemaining } from "@/lib/time/use-clock";

export function CountdownOverlay({ endsAt }: { endsAt: string }) {
  const remaining = useRemaining(endsAt);
  const seconds = Math.max(0, Math.ceil((remaining ?? 0) / 1000));
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-ink/95 px-6 text-center text-paper">
      <p className="text-xl">Both players ready</p>
      <p key={seconds} className="digit-pop mt-4 font-mono text-7xl tabular-nums">
        {seconds}
      </p>
    </div>
  );
}
