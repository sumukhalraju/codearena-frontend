"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { PublicCard } from "@/features/auth/public-card";
import { formatApiError } from "@/lib/api/client";
import { resetPassword } from "@/lib/api/endpoints";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Loading…</p>}>
      <ResetForm />
    </Suspense>
  );
}

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <PublicCard title="Reset password">
        <p>This reset link is missing a token.</p>
      </PublicCard>
    );
  }

  if (done) {
    return (
      <PublicCard title="Password updated">
        <Link href="/login" className="text-accent underline">
          Login
        </Link>
      </PublicCard>
    );
  }

  return (
    <PublicCard title="Reset password">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          if (password.length < 10) {
            setError("Password must be at least 10 characters.");
            return;
          }
          setPending(true);
          setError(null);
          void resetPassword(token, password)
            .then(() => setDone(true))
            .catch((reason: unknown) => setError(formatApiError(reason)))
            .finally(() => setPending(false));
        }}
      >
        <Field label="New password">
          <input className={controlClass} type="password" autoComplete="new-password" minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} required />
        </Field>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button type="submit" disabled={pending}>
          Save password
        </Button>
      </form>
    </PublicCard>
  );
}
