"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { CountdownOverlay } from "@/components/countdown";
import { Paper } from "@/components/paper";
import { ReconnectBanner } from "@/components/reconnect-banner";
import { clearLobby, replaceLobby, useRealtime } from "@/features/match/match-store";
import { ApiError, formatApiError } from "@/lib/api/client";
import { getLobby, leaveLobby } from "@/lib/api/endpoints";
import { difficultyLabel, languageLabel } from "@/lib/labels";
import { useRemaining } from "@/lib/time/use-clock";
import { setDesiredSubscription } from "@/lib/ws/client";

export function LobbyScreen({ code }: { code: string }) {
  const router = useRouter();
  const { lobby } = useRealtime();
  const current = lobby?.code === code ? lobby : null;
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const remaining = useRemaining(current?.countdownEndsAt ?? null);

  useEffect(() => {
    setDesiredSubscription({ kind: "lobby", code });
    let cancelled = false;
    void getLobby(code)
      .then((next) => {
        if (!cancelled) replaceLobby(next);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        if (reason instanceof ApiError && (reason.status === 404 || reason.status === 403)) {
          setMissing(true);
          return;
        }
        setError(formatApiError(reason));
      });
    return () => {
      cancelled = true;
      setDesiredSubscription(null);
      clearLobby(code);
    };
  }, [code]);

  useEffect(() => {
    if (!current?.matchId) return;
    if (current.status === "started" || (current.countdownEndsAt && remaining != null && remaining <= 0)) {
      router.push(`/match/${current.matchId}`);
    }
  }, [current, remaining, router]);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (missing) {
    return (
      <Paper>
        <h1 className="text-2xl font-semibold">Lobby not found</h1>
      </Paper>
    );
  }

  return (
    <div className="space-y-4">
      <ReconnectBanner />
      <Paper className="space-y-4">
        <p className="text-sm uppercase tracking-wide text-[#5c574e]">Lobby code</p>
        <p className="font-mono text-5xl tracking-[0.25em]">{code}</p>
        <Button variant="secondary" onClick={() => void copy()}>
          {copied ? "Copied" : "Copy"}
        </Button>
        {current ? (
          <>
            <p>
              {languageLabel(current.language)} · {difficultyLabel(current.difficulty)} · {current.status}
            </p>
            <ul className="space-y-1">
              {current.players.map((player) => (
                <li key={player.username} className="font-mono">
                  {player.username}
                  {player.username === current.hostUsername ? " · host" : ""}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>{error ?? "Loading lobby…"}</p>
        )}
        {current?.status === "open" ? <p>Waiting for an opponent.</p> : null}
        {current?.status === "cancelled" || current?.status === "expired" ? <p>This lobby is closed.</p> : null}
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => {
            setPending(true);
            void leaveLobby(code)
              .then(() => router.push("/dashboard"))
              .catch((reason: unknown) => {
                setError(formatApiError(reason));
                setPending(false);
              });
          }}
        >
          Leave
        </Button>
      </Paper>
      {current?.status === "countdown" && current.countdownEndsAt ? <CountdownOverlay endsAt={current.countdownEndsAt} /> : null}
    </div>
  );
}
