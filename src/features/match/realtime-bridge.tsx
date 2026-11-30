"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onConnectionStatus, onServerEvent, resyncSubscription } from "@/lib/ws/client";
import { eventNeedsSnapshot } from "@/lib/ws/events";
import { dispatchRealtime, getRealtimeState, setConnectionStatus } from "./match-store";

export function RealtimeBridge() {
  const router = useRouter();
  useEffect(() => {
    const stopStatus = onConnectionStatus(setConnectionStatus);
    const stopEvents = onServerEvent((event) => {
      if (eventNeedsSnapshot(event) && getRealtimeState().snapshot == null) {
        resyncSubscription();
        return;
      }
      dispatchRealtime(event);
      if (typeof window === "undefined") return;
      const path = window.location.pathname;
      if (event.type === "queue.matched") {
        router.push(`/match/${event.matchId}`);
      }
      if (event.type === "match.ended" && path === `/match/${event.result.matchId}`) {
        router.push(`/match/${event.result.matchId}/result`);
      }
      if (
        event.type === "match.snapshot" &&
        (event.snapshot.status === "final" || event.snapshot.status === "void") &&
        path === `/match/${event.snapshot.matchId}`
      ) {
        router.push(`/match/${event.snapshot.matchId}/result`);
      }
    });
    return () => {
      stopStatus();
      stopEvents();
    };
  }, [router]);
  return null;
}
