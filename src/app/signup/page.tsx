"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { useAuth } from "@/features/auth/auth-context";
import { PublicCard } from "@/features/auth/public-card";
import { formatApiError } from "@/lib/api/client";

const USERNAME = /^[a-z0-9_]{3,20}$/;

export default function SignupPage() {
  const { status, signup } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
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
    <PublicCard title="Sign up">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const name = username.trim().toLowerCase();
          if (!USERNAME.test(name)) {
            setError("Username must be 3–20 characters: a-z, 0-9, underscore.");
            return;
          }
          if (password.length < 10) {
            setError("Password must be at least 10 characters.");
            return;
          }
          if (displayName.trim().length === 0 || displayName.trim().length > 40) {
            setError("Display name must be 1–40 characters.");
            return;
          }
          setPending(true);
          setError(null);
          void signup({
            email: email.trim(),
            username: name,
            displayName: displayName.trim(),
            password,
          })
            .catch((reason: unknown) => setError(formatApiError(reason)))
            .finally(() => setPending(false));
        }}
      >
        <Field label="Email">
          <input className={controlClass} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Field label="Username">
          <input className={controlClass} autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
        </Field>
        <Field label="Display name">
          <input className={controlClass} value={displayName} maxLength={40} onChange={(event) => setDisplayName(event.target.value)} required />
        </Field>
        <Field label="Password">
          <input className={controlClass} type="password" autoComplete="new-password" minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} required />
        </Field>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button type="submit" disabled={pending}>
          Create account
        </Button>
      </form>
      <p className="mt-4 text-sm">
        Already playing?{" "}
        <Link href="/login" className="text-accent underline">
          Login
        </Link>
      </p>
    </PublicCard>
  );
}
