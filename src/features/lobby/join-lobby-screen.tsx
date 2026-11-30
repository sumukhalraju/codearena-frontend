"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { Paper } from "@/components/paper";
import { formatApiError } from "@/lib/api/client";
import { joinLobby } from "@/lib/api/endpoints";

export function JoinLobbyScreen() {
  const router = useRouter();
  const [raw, setRaw] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(): Promise<void> {
    const code = raw.replace(/\s+/g, "").toUpperCase();
    if (code.length !== 6) {
      setError("Enter the 6 character code.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const lobby = await joinLobby(code);
      router.push(`/lobby/${lobby.code}`);
    } catch (reason: unknown) {
      setError(formatApiError(reason));
      setPending(false);
    }
  }

  return (
    <Paper>
      <h1 className="mb-4 text-2xl font-semibold">Join lobby</h1>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!pending) void onSubmit();
        }}
      >
        <Field label="Lobby code">
          <input
            className={`${controlClass} font-mono uppercase tracking-widest`}
            value={raw}
            onChange={(event) => setRaw(event.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button type="submit" disabled={pending}>
          Join
        </Button>
      </form>
    </Paper>
  );
}
