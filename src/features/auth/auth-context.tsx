"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setAccessToken } from "@/lib/auth/token";
import { onAuthLost, refreshSession } from "@/lib/api/client";
import { login as loginRequest, logout as logoutRequest, logoutAll as logoutAllRequest, signup as signupRequest } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/schemas";
import { startRealtime, stopRealtime } from "@/lib/ws/client";

type Status = "loading" | "anonymous" | "authenticated";

type AuthContextValue = {
  status: Status;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (input: { email: string; username: string; displayName: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  updateUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);

  const adopt = useCallback((next: User, token: string) => {
    setAccessToken(token);
    setUser(next);
    setStatus("authenticated");
    startRealtime();
  }, []);

  const clearLocal = useCallback(() => {
    setAccessToken(null);
    stopRealtime();
    setUser(null);
    setStatus("anonymous");
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const next = await refreshSession();
      if (cancelled) return;
      if (next) {
        setUser(next);
        setStatus("authenticated");
        startRealtime();
      } else {
        setUser(null);
        setStatus("anonymous");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => onAuthLost(clearLocal), [clearLocal]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await loginRequest({ email, password });
      adopt(session.user, session.accessToken);
      router.push("/dashboard");
    },
    [adopt, router],
  );

  const signup = useCallback(
    async (input: { email: string; username: string; displayName: string; password: string }) => {
      const session = await signupRequest(input);
      adopt(session.user, session.accessToken);
      router.push("/dashboard");
    },
    [adopt, router],
  );

  const logout = useCallback(async () => {
    await logoutRequest();
    clearLocal();
    router.push("/");
  }, [clearLocal, router]);

  const logoutAll = useCallback(async () => {
    await logoutAllRequest();
    clearLocal();
    router.push("/login");
  }, [clearLocal, router]);

  const updateUser = useCallback((next: User) => {
    setUser(next);
    setStatus("authenticated");
  }, []);

  const value = useMemo(
    () => ({ status, user, login, signup, logout, logoutAll, updateUser }),
    [status, user, login, signup, logout, logoutAll, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
