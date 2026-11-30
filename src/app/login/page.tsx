"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { PublicCard } from "@/features/auth/public-card";
import { useAuth } from "@/features/auth/auth-context";
import { formatApiError } from "@/lib/api/client";

export default function LoginPage() {
  const { status, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  if (status === "loading" || status === "authenticated") {
    return <p className="px-4 py-10 text-muted">Loading…</p>;
  }

  return (
    <PublicCard title="Login">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          setPending(true);
          setError(null);
          void login(email.trim(), password)
            .catch((reason: unknown) => setError(formatApiError(reason)))
            .finally(() => setPending(false));
        }}
      >
        <Field label="Email">
          <input className={controlClass} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Field label="Password">
          <input className={controlClass} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </Field>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button type="submit" disabled={pending}>
          Login
        </Button>
      </form>
      <p className="mt-4 text-sm">
        <Link href="/forgot-password" className="text-accent underline">
          Forgot password
        </Link>
      </p>
      <p className="mt-2 text-sm">
        New here?{" "}
        <Link href="/signup" className="text-accent underline">
          Sign up
        </Link>
      </p>
    </PublicCard>
  );
}
