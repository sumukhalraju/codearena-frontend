import { createTicket } from "@/lib/api/endpoints";
import { wsBaseUrl } from "@/lib/config";
import { sleep } from "@/lib/sleep";
import { noteServerTime } from "@/lib/time/remaining";
import { parseServerFrame, type ServerEvent } from "./events";

export type DesiredSubscription =
  | { kind: "match"; matchId: string }
  | { kind: "queue" }
  | { kind: "lobby"; code: string }
  | null;

export type ConnectionStatus = "idle" | "connecting" | "open" | "closed";

const eventListeners = new Set<(event: ServerEvent) => void>();
const statusListeners = new Set<(status: ConnectionStatus) => void>();

let desired: DesiredSubscription = null;
let active = false;
let generation = 0;
let helloSeen = false;
let current: WebSocket | null = null;
let closeWait: (() => void) | null = null;
let pingTimer: number | null = null;
let watchdog: number | null = null;
let awaitingPongSince: number | null = null;

export function onServerEvent(listener: (event: ServerEvent) => void): () => void {
  eventListeners.add(listener);
  return () => eventListeners.delete(listener);
}

export function onConnectionStatus(listener: (status: ConnectionStatus) => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

function emitStatus(status: ConnectionStatus): void {
  for (const listener of statusListeners) listener(status);
}

function emitEvent(event: ServerEvent): void {
  for (const listener of eventListeners) listener(event);
}

function jitterMs(): number {
  return 200 + Math.random() * 1_800;
}

function send(message: { type: string; payload: unknown }): void {
  if (!current || current.readyState !== WebSocket.OPEN) return;
  current.send(JSON.stringify(message));
}

function sendSubscription(): void {
  if (!desired) return;
  if (desired.kind === "match") {
    send({ type: "match.join", payload: { matchId: desired.matchId } });
    return;
  }
  if (desired.kind === "queue") {
    send({ type: "queue.watch", payload: {} });
    return;
  }
  send({ type: "lobby.join", payload: { code: desired.code } });
}

export function setDesiredSubscription(next: DesiredSubscription): void {
  const previous = desired;
  desired = next;
  if (!helloSeen) return;
  if (previous?.kind === "match" && (next?.kind !== "match" || next.matchId !== previous.matchId)) {
    send({ type: "match.leave", payload: { matchId: previous.matchId } });
  }
  sendSubscription();
}

export function resyncSubscription(): void {
  if (helloSeen) sendSubscription();
}

function stopTimers(): void {
  if (pingTimer != null) window.clearInterval(pingTimer);
  if (watchdog != null) window.clearInterval(watchdog);
  pingTimer = null;
  watchdog = null;
  awaitingPongSince = null;
}

function startPing(): void {
  stopTimers();
  pingTimer = window.setInterval(() => {
    const sentAt = new Date().toISOString();
    if (awaitingPongSince == null) awaitingPongSince = Date.now();
    send({ type: "ping", payload: { sentAt } });
  }, 5_000);
  watchdog = window.setInterval(() => {
    if (awaitingPongSince != null && Date.now() - awaitingPongSince > 15_000) {
      current?.close();
    }
  }, 1_000);
}

function teardown(): void {
  stopTimers();
  helloSeen = false;
  const ws = current;
  current = null;
  const resolve = closeWait;
  closeWait = null;
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    ws.close();
  }
  resolve?.();
}

function handleFrame(text: string): void {
  const receivedAt = Date.now();
  let json: unknown;
  try {
    json = JSON.parse(text) as unknown;
  } catch {
    console.warn("realtime frame was not json");
    resyncSubscription();
    return;
  }
  const parsed = parseServerFrame(json);
  if (!parsed.ok) {
    console.warn("realtime payload failed validation", parsed.rawType, parsed.reason);
    resyncSubscription();
    return;
  }
  if (parsed.serverTime) noteServerTime(parsed.serverTime, receivedAt);
  if (parsed.event.type === "hello") {
    helloSeen = true;
    emitStatus("open");
    sendSubscription();
    startPing();
  }
  if (parsed.event.type === "pong") awaitingPongSince = null;
  if (parsed.event.type === "unknown") return;
  emitEvent(parsed.event);
}

async function connectOnce(gen: number): Promise<void> {
  const ticket = await createTicket();
  if (!active || gen !== generation) return;
  const url = `${wsBaseUrl()}/ws/v1?ticket=${encodeURIComponent(ticket.ticket)}`;
  await new Promise<void>((resolve) => {
    closeWait = resolve;
    const ws = new WebSocket(url);
    current = ws;
    helloSeen = false;
    const helloTimer = window.setTimeout(() => {
      if (!helloSeen) ws.close();
    }, 15_000);
    ws.onmessage = (event) => {
      if (typeof event.data === "string") handleFrame(event.data);
    };
    ws.onclose = () => {
      window.clearTimeout(helloTimer);
      if (current === ws) current = null;
      helloSeen = false;
      stopTimers();
      resolve();
    };
    ws.onerror = () => {
      ws.close();
    };
  });
  closeWait = null;
}

async function loop(gen: number): Promise<void> {
  while (active && gen === generation) {
    emitStatus("connecting");
    try {
      await connectOnce(gen);
    } catch (error) {
      console.warn("realtime connection failed", error);
    }
    if (!active || gen !== generation) break;
    emitStatus("closed");
    await sleep(jitterMs());
  }
}

export function startRealtime(): void {
  if (active) return;
  active = true;
  const gen = ++generation;
  void loop(gen);
}

export function stopRealtime(): void {
  active = false;
  generation += 1;
  teardown();
  emitStatus("idle");
}
