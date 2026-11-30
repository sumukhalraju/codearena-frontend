"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { Paper } from "@/components/paper";
import { useAuth } from "@/features/auth/auth-context";
import { formatApiError } from "@/lib/api/client";
import { patchMe } from "@/lib/api/endpoints";

export function SettingsScreen() {
  const { user, updateUser, logoutAll } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [pending, setPending] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <Paper>
        <h1 className="mb-4 text-2xl font-semibold">Settings</h1>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const next = displayName.trim();
            if (!next || next.length > 40 || pending) return;
            setPending(true);
            setError(null);
            setMessage(null);
            void patchMe(next)
              .then((updated) => {
                updateUser(updated);
                setMessage("Display name saved.");
              })
              .catch((reason: unknown) => setError(formatApiError(reason)))
              .finally(() => setPending(false));
          }}
        >
          <Field label="Display name">
            <input
              className={controlClass}
              value={displayName}
              maxLength={40}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          </Field>
          {error ? <ErrorNote>{error}</ErrorNote> : null}
          {message ? <p className="text-sm">{message}</p> : null}
          <Button type="submit" disabled={pending || displayName.trim().length === 0}>
            Save
          </Button>
        </form>
      </Paper>
      <Paper className="space-y-3">
        <h2 className="text-lg font-semibold">Sessions</h2>
        <p className="text-sm text-[#5c574e]">Log out of every device, including this one.</p>
        <Button
          variant="secondary"
          disabled={logoutPending}
          onClick={() => {
            setLogoutPending(true);
            void logoutAll().catch((reason: unknown) => {
              setError(formatApiError(reason));
              setLogoutPending(false);
            });
          }}
        >
          Log out of all sessions
        </Button>
      </Paper>
    </div>
  );
}
