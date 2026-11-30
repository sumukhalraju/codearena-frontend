"use client";

import { useSyncExternalStore } from "react";
import type { Lobby, MatchSnapshot } from "@/lib/api/schemas";
import type { ServerEvent } from "@/lib/ws/events";
import { initialRealtimeState, reduceRealtime, type ConnectionStatus, type RealtimeState } from "./reduce";

const SERVER_SNAPSHOT = initialRealtimeState();
let state: RealtimeState = initialRealtimeState();
const listeners = new Set<() => void>();

function commit(next: RealtimeState): void {
  state = next;
  for (const listener of listeners) listener();
}

export function getRealtimeState(): RealtimeState {
  return state;
}

export function subscribeRealtimeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function dispatchRealtime(event: ServerEvent): void {
  const next = reduceRealtime(state, event);
  if (next !== state) commit(next);
}

export function setConnectionStatus(connection: ConnectionStatus): void {
  if (state.connection === connection) return;
  commit({ ...state, connection });
}

export function replaceSnapshot(snapshot: MatchSnapshot): void {
  dispatchRealtime({ type: "match.snapshot", snapshot });
}

export function replaceLobby(lobby: Lobby): void {
  commit({ ...state, lobby });
}

export function clearSnapshot(matchId: string): void {
  if (state.snapshot?.matchId !== matchId) return;
  commit({ ...state, snapshot: null, lastFeedback: null });
}

export function clearLobby(code: string): void {
  if (state.lobby?.code !== code) return;
  commit({ ...state, lobby: null });
}

export function clearInvite(): void {
  if (!state.invite) return;
  commit({ ...state, invite: null });
}

export function clearQueue(): void {
  commit({ ...state, queuePosition: null, queueError: null, queueReset: false });
}

export function useRealtime(): RealtimeState {
  return useSyncExternalStore(subscribeRealtimeStore, getRealtimeState, () => SERVER_SNAPSHOT);
}
