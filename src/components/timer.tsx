import { formatClock, isEndingSoon } from "@/lib/time/remaining";

export function Timer({ remaining, warn = true }: { remaining: number | null; warn?: boolean }) {
  if (remaining == null) {
    return <span className="font-mono text-4xl tabular-nums text-muted">—</span>;
  }
  return (
    <div className="flex items-baseline gap-3">
      <span className="font-mono text-4xl tabular-nums text-paper">{formatClock(remaining)}</span>
      {warn && isEndingSoon(remaining) ? (
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">Ending</span>
      ) : null}
    </div>
  );
}
