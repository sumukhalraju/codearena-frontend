"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { PublicCard } from "@/features/auth/public-card";
import { ApiError, formatApiError } from "@/lib/api/client";
import { forgotPassword } from "@/lib/api/endpoints";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <PublicCard title="Check your email">
        <p>If an account exists, a link is on its way.</p>
        <p className="mt-4 text-sm">
          <Link href="/login" className="text-accent underline">
            Back to login
          </Link>
        </p>
      </PublicCard>
    );
  }

  return (
    <PublicCard title="Forgot password">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          setPending(true);
          setError(null);
          void forgotPassword(email.trim())
            .then(() => setDone(true))
            .catch((reason: unknown) => {
              if (reason instanceof ApiError && reason.status !== 429 && reason.status !== 0) {
                setDone(true);
                return;
              }
              setError(formatApiError(reason));
            })
            .finally(() => setPending(false));
        }}
      >
        <Field label="Email">
          <input className={controlClass} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button type="submit" disabled={pending}>
          Send link
        </Button>
      </form>
    </PublicCard>
  );
}
