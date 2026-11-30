"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Paper } from "@/components/paper";
import { formatApiError } from "@/lib/api/client";
import { createLobby } from "@/lib/api/endpoints";
import type { Difficulty, Language } from "@/lib/api/schemas";
import { SetupForm } from "@/features/queue/setup-form";

export function NewLobbyScreen() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(language: Language, difficulty: Difficulty): Promise<void> {
    setPending(true);
    setError(null);
    try {
      const lobby = await createLobby(language, difficulty);
      router.push(`/lobby/${lobby.code}`);
    } catch (reason: unknown) {
      setError(formatApiError(reason));
      setPending(false);
    }
  }

  return (
    <Paper>
      <h1 className="mb-4 text-2xl font-semibold">Create lobby</h1>
      <SetupForm
        submitLabel="Create lobby"
        pending={pending}
        error={error}
        onSubmit={(language, difficulty) => void onSubmit(language, difficulty)}
      />
    </Paper>
  );
}
