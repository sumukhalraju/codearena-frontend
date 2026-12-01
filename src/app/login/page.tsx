"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Banner, ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { PublicCard } from "@/features/auth/public-card";
import { useAuth } from "@/features/auth/auth-context";
import { formatApiError } from "@/lib/api/client";
import { verifyEmail } from "@/lib/api/endpoints";

export default function LoginPage() {
  const { status, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (verificationStarted.current) return;
    const token = new URLSearchParams(window.location.search).get("verify");
    if (!token) return;
    verificationStarted.current = true;
    let active = true;
    void verifyEmail(token)
      .then(() => { if (active) setNotice("Email verified. You can sign in now."); })
      .catch((reason: unknown) => { if (active) setError(formatApiError(reason)); })
      .finally(() => {
        if (!active) return;
        const url = new URL(window.location.href);
        url.searchParams.delete("verify");
        window.history.replaceState({}, "", url);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  if (status === "loading" || status === "authenticated") {
    return <p className="px-4 py-10 text-muted">Loading…</p>;
  }

  return (
    <PublicCard title="Login">
      {notice ? <Banner>{notice}</Banner> : null}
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
      <p className="mt-2 text-sm text-muted">If verification is enabled, open the link sent to your email to activate your account.</p>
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
