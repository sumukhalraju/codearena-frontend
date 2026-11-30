"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Paper } from "@/components/paper";
import { ReconnectBanner } from "@/components/reconnect-banner";
import { clearQueue, useRealtime } from "@/features/match/match-store";
import { formatApiError } from "@/lib/api/client";
import { getQueue, leaveQueue } from "@/lib/api/endpoints";
import { difficultyLabel, languageLabel } from "@/lib/labels";
import { formatWaited } from "@/lib/format";
import { useNow } from "@/lib/time/use-clock";
import { setDesiredSubscription } from "@/lib/ws/client";

const NO_PROBLEM = "The problem bank has no published set for this language and difficulty. Try another, or tell a setter.";

export function QueueScreen() {
  const router = useRouter();
  const { queuePosition, queueError, queueReset } = useRealtime();
  const now = useNow();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enqueuedAt, setEnqueuedAt] = useState<string | null>(null);
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    clearQueue();
    setDesiredSubscription({ kind: "queue" });
    let cancelled = false;
    void getQueue()
      .then((state) => {
        if (cancelled || !state) return;
        setEnqueuedAt(state.enqueuedAt);
        setLabel(`${languageLabel(state.language)} · ${difficultyLabel(state.difficulty)}`);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(formatApiError(reason));
      });
    return () => {
      cancelled = true;
      setDesiredSubscription(null);
    };
  }, []);

  const waited = queuePosition
    ? queuePosition.waitedMs + Math.max(0, now - queuePosition.receivedAt)
    : enqueuedAt
      ? Math.max(0, now - Date.parse(enqueuedAt))
      : 0;

  const queueMessage =
    queueError?.code === "NO_PROBLEM" ? NO_PROBLEM : queueError ? queueError.message : null;

  return (
    <Paper className="space-y-4">
      <ReconnectBanner />
      <h1 className="text-2xl font-semibold">Looking for an opponent</h1>
      <p>Looking for an opponent. You can cancel and come back.</p>
      {label ? <p className="text-sm text-[#5c574e]">{label}</p> : null}
      <p className="font-mono text-4xl tabular-nums">{formatWaited(waited)}</p>
      {queuePosition ? <p className="text-sm text-[#5c574e]">{queuePosition.ahead} ahead</p> : null}
      {queueReset ? <p>The queue was reset. Join again from Quick Match.</p> : null}
      {queueMessage ? <p>{queueMessage}</p> : null}
      {error ? <p className="text-sm text-[#9b1c1c]">{error}</p> : null}
      <Button
        disabled={pending}
        onClick={() => {
          setPending(true);
          void leaveQueue()
            .then(() => router.push("/dashboard"))
            .catch((reason: unknown) => {
              setError(formatApiError(reason));
              setPending(false);
            });
        }}
      >
        Cancel
      </Button>
    </Paper>
  );
}
