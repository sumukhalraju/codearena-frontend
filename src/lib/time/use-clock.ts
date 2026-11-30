"use client";

import { useEffect, useState } from "react";
import { remainingUntil } from "./remaining";

export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function useRemaining(endsAt: string | null): number | null {
  const now = useNow();
  if (endsAt == null) return null;
  return remainingUntil(endsAt, now);
}
