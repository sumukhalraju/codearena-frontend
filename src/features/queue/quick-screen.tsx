"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Paper } from "@/components/paper";
import { ApiError, formatApiError } from "@/lib/api/client";
import { joinQueue } from "@/lib/api/endpoints";
import { difficultyLabel } from "@/lib/labels";
import type { Difficulty, Language } from "@/lib/api/schemas";
import { SetupForm } from "./setup-form";

export function QuickScreen() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(language: Language, difficulty: Difficulty): Promise<void> {
    setPending(true);
    setError(null);
    try {
      await joinQueue(language, difficulty);
      router.push("/play/queue");
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.code === "QUEUE_BLOCKED_DIFFICULTY") {
        setError(`Your rating can no longer play rated ${difficultyLabel(difficulty)}. Choose a harder queue, or use a lobby.`);
      } else if (reason instanceof ApiError && reason.code === "QUEUE_ALREADY") {
        router.push("/play/queue");
      } else {
        setError(formatApiError(reason));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Paper>
      <h1 className="mb-4 text-2xl font-semibold">Quick Match</h1>
      <SetupForm submitLabel="Find an opponent" pending={pending} error={error} onSubmit={(language, difficulty) => void onSubmit(language, difficulty)} />
    </Paper>
  );
}
