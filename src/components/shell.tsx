"use client";

import { ArenaNavigation } from "./arena-navigation";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/features/auth/auth-context";
import { clearInvite, useRealtime } from "@/features/match/match-store";
import { ApiError, formatApiError } from "@/lib/api/client";
import { joinLobby } from "@/lib/api/endpoints";
import { Button } from "./button";

export function Shell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  if (status !== "authenticated" || user == null) {
    return <p className="px-4 py-10 text-muted">Loading…</p>;
  }

  return (
    <div className="arena-layout"><ArenaNavigation /><div className="arena-content">
      <header className="border-b border-white/10">
        <div className={`mx-auto flex flex-wrap items-center gap-3 px-4 py-3 ${wide ? "max-w-6xl" : "max-w-5xl"}`}>
          <Link href="/dashboard" className="font-semibold">
            CodeArena
          </Link>
          <span className="rounded-full border border-muted/50 px-2 py-0.5 font-mono text-sm tabular-nums">{user.rating}</span>
          <Link href={`/players/${user.username}`} className="text-sm text-paper">
            {user.username}
          </Link>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
            {user.role === "setter" || user.role === "admin" ? (
              <Link href="/setter/problems" className="text-muted hover:text-paper">
                Problems
              </Link>
            ) : null}
            <Link href="/me/settings" className="text-muted hover:text-paper">
              Settings
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <InviteBanner self={user.username} />
      <main className={`mx-auto px-4 py-6 ${wide ? "max-w-6xl" : "max-w-5xl"}`}>{children}</main></div>
    </div>
  );
}

function LogoutButton() {
  const { logout } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        variant="secondary"
        className="text-paper"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setError(null);
          void logout()
            .catch((reason: unknown) => setError(formatApiError(reason)))
            .finally(() => setPending(false));
        }}
      >
        Log out
      </Button>
      {error ? <span className="text-xs text-accent">{error}</span> : null}
    </span>
  );
}

function InviteBanner({ self }: { self: string }) {
  const { invite } = useRealtime();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  if (!invite || invite.hostUsername === self) return null;
  return (
    <div className="border-b border-accent/40 bg-[#2a2118] px-4 py-2 text-sm text-paper">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
        <p>
          {invite.hostUsername} invited you to a rematch. Code <span className="font-mono">{invite.code}</span>.
        </p>
        <button
          type="button"
          className="text-accent underline"
          onClick={() => {
            setError(null);
            void joinLobby(invite.code)
              .then(() => {
                clearInvite();
                router.push(`/lobby/${invite.code}`);
              })
              .catch((reason: unknown) => {
                if (reason instanceof ApiError && reason.status === 409) {
                  clearInvite();
                  router.push(`/lobby/${invite.code}`);
                  return;
                }
                setError(formatApiError(reason));
              });
          }}
        >
          Join
        </button>
        <button type="button" className="text-muted underline" onClick={() => clearInvite()}>
          Dismiss
        </button>
        {error ? <span>{error}</span> : null}
      </div>
    </div>
  );
}
