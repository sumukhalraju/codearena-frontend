"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { buttonClass } from "@/components/button";
import { Paper } from "@/components/paper";
import { useAuth } from "@/features/auth/auth-context";

export default function HomePage() {
  const { status } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  if (status !== "anonymous") {
    return <p className="px-4 py-10 text-muted">Loading…</p>;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-12">
      <p className="mb-3 text-sm uppercase tracking-[0.2em] text-muted">CodeArena</p>
      <h1 className="max-w-xl text-4xl font-semibold leading-tight">A four-round coding battle, one opponent, one clock.</h1>
      <Paper className="mt-8 space-y-4">
        <p>
          You and another player get the same four short rounds: fix a syntax error, predict the output, name the logical bug,
          then fix the program. The server keeps the score and the rating.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup" className={buttonClass("primary")}>
            Sign up
          </Link>
          <Link href="/login" className={buttonClass("secondary")}>
            Login
          </Link>
        </div>
      </Paper>
    </main>
  );
}
