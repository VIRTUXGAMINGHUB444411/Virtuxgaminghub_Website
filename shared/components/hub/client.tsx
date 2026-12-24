"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { initialData } from "@virtux/shared/lib/cafe/seed";
import { clerkAuth, origins, service } from "@virtux/shared/lib/services";
import { deskState, type Desk, type PublicStatus } from "@virtux/shared/lib/cafe/hours";
import type { Snapshot } from "@virtux/shared/lib/cafe/model";

const seed = initialData();
const initial: Snapshot = {
  now: 0, settings: seed.settings, user: null, permissions: [],
  stations: seed.stations.map(station => ({ ...station, status: station.active ? "Available" : "Offline" })),
  products: seed.products, plans: seed.plans, bookings: [], sessions: [], dining: [], orders: [],
  memberships: [], invoices: [], transactions: [], ledger: [], notices: [], reviews: [],
};
/** The café answered and said no. Any other error means the request may never have arrived. */
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
export const offlineError = "This needs the internet. Try again when the connection is back.";
/** Lets the staff desk go on working without a connection. The other services have none. */
export interface Keeper {
  load: () => Promise<Snapshot | null>; keep: (next: Snapshot) => Promise<Snapshot>; view: () => Snapshot | null; forget: () => Promise<void>;
  waiting: () => number; flush: () => Promise<void>;
  run: (action: string, values: Record<string, unknown>, online: boolean) => Promise<{ sent: boolean; value: unknown }>;
}
type ClerkWindow = Window & { Clerk?: { session?: { getToken: () => Promise<string | null> } | null } };
export async function api<T>(url = "/api/cafe", body?: Record<string, unknown>): Promise<T> {
  // A Clerk token lasts a minute. Asking for it first renews the cookie after the page has been asleep.
  if (clerkAuth) await (window as ClerkWindow).Clerk?.session?.getToken().catch(() => null);
  const signal = AbortSignal.timeout(body ? 20000 : 12000);
  const result = await fetch(url, body ? {
    signal,
    method: "POST", headers: { "Content-Type": "application/json", "x-virtux-request": "1" },
    body: JSON.stringify(body),
  } : { cache: "no-store", signal }).catch(() => { throw new Error("No connection to the café service. Try again."); });
  const data = await result.json().catch(() => null);
  if (!result.ok || !data) throw new ApiError(data?.error || "The café service is unavailable. Try again.", result.ok ? 502 : result.status);
  return data as T;
}
type Hub = {
  data: Snapshot; ready: boolean; online: boolean; refresh: () => Promise<void>;
  run: <T = unknown>(action: string, values?: Record<string, unknown>) => Promise<T>;
};
export const HubContext = createContext<Hub | null>(null);
export function HubProvider({ children, keeper }: { children: ReactNode; keeper?: Keeper }) {
  const [data, setData] = useState(initial);
  const [ready, setReady] = useState(false);
  const [online, showOnline] = useState(true);
  const live = useRef(true);
  const setOnline = useCallback((value: boolean) => { live.current = value; showOnline(value); }, []);
  const sequence = useRef(0);
  const loadedAt = useRef(0);
  const version = useRef("");
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    try {
      let next = await api<Snapshot>();
      if (request !== sequence.current) return;
      if (keeper) { next = await keeper.keep(next).catch(() => next); if (request !== sequence.current) return; }
      setData(next);
      setOnline(true);
      loadedAt.current = Date.now();
    } catch {
      if (request !== sequence.current) return;
      setOnline(false);
      const kept = keeper && (keeper.view() ?? await keeper.load().catch(() => null));
      if (kept && request === sequence.current) setData(kept);
    } finally {
      if (request === sequence.current) setReady(true);
    }
  }, [keeper, setOnline]);
  useEffect(() => {
    // The public website is static files: it keeps the built-in café details and only needs the time.
    // `ready` stays false there, so pages never show a live count they cannot know.
    if (service === "www") {
      const tick = () => setData(previous => ({ ...previous, now: Date.now() }));
      // Whether booking and ordering are open is the one live thing it asks the app for, once a minute.
      const status = async () => {
        if (document.visibilityState !== "visible") return;
        try {
          const result = await fetch(`${origins.app}/api/cafe?status`, { signal: AbortSignal.timeout(8000) });
          if (!result.ok) return;
          const { settings } = await result.json() as PublicStatus;
          setData(previous => ({ ...previous, now: Date.now(), settings: { ...previous.settings, ...settings } }));
        } catch { /* The site stays in its safe state: coming soon. */ }
      };
      tick();
      void status();
      const clock = window.setInterval(tick, 15000), poll = window.setInterval(status, 60000);
      window.addEventListener("focus", status);
      return () => { clearInterval(clock); clearInterval(poll); window.removeEventListener("focus", status); };
    }
    // Every two seconds an open screen asks only whether anything changed. The café itself is downloaded
    // again when it did, and once a minute for things that change with the clock.
    let busy = false;
    const check = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const result = await fetch("/api/cafe?version", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        const next = result.ok ? (await result.json() as { version: string }).version : "";
        if (!next) { setOnline(false); return; }
        // Waiting changes go first, so the fresh café already holds them.
        if (keeper?.waiting()) { await keeper.flush(); version.current = ""; }
        if (!live.current || next !== version.current || Date.now() - loadedAt.current > 60000) { version.current = next; await refresh(); }
      } catch { setOnline(false); } finally { busy = false; }
    };
    const wake = () => { loadedAt.current = 0; void check(); };
    const lost = () => setOnline(false);
    void refresh();
    const poll = window.setInterval(check, 2000);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    window.addEventListener("offline", lost);
    // On a slow or missing connection the desk opens with what it last saw.
    const early = keeper && window.setTimeout(() => { if (!loadedAt.current) void keeper.load().then(kept => { if (kept && !loadedAt.current) { setData(kept); setReady(true); } }).catch(() => undefined); }, 1500);
    // Timers still run out while nobody can ask the server.
    const clock = keeper && window.setInterval(() => { const kept = !live.current && keeper.view(); if (kept) setData(kept); }, 20000);
    return () => { clearInterval(poll); clearTimeout(early); clearInterval(clock); window.removeEventListener("focus", wake); window.removeEventListener("online", wake); window.removeEventListener("offline", lost); };
  }, [refresh, keeper, setOnline]);
  const staff = data.permissions.length > 0;
  useEffect(() => {
    if (!staff) return;
    let touched = Date.now();
    const activity = () => {
      if (Date.now() - touched < 60000) return;
      touched = Date.now();
      void api("/api/cafe", { action: "staff.touch" }).catch(refresh);
    };
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    return () => {
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
    };
  }, [refresh, staff]);
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", data.settings.accent);
    if (data.settings.favicon) {
      const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (favicon) favicon.href = data.settings.favicon;
    }
  }, [data.settings.accent, data.settings.favicon]);
  async function run<T>(action: string, values: Record<string, unknown> = {}) {
    if (keeper) {
      const { sent, value } = await keeper.run(action, values, live.current);
      if (sent) await refresh();
      else { const kept = keeper.view(); if (kept) setData(kept); }
      return value as T;
    }
    const result = await api<T>("/api/cafe", { action, requestId: crypto.randomUUID?.() ?? String(Date.now()) + Math.random(), ...values });
    await refresh();
    return result;
  }
  return <HubContext.Provider value={{ data, ready, online, refresh, run }}>{children}</HubContext.Provider>;
}
export const useHub = () => useContext(HubContext)!;

export function useNow(serverTime: number) {
  const [now, setNow] = useState(serverTime);
  useEffect(() => {
    if (!serverTime) return;
    const base = performance.now();
    setNow(serverTime);
    const tick = window.setInterval(() => setNow(serverTime + performance.now() - base), 1000);
    return () => clearInterval(tick);
  }, [serverTime]);
  return now;
}
export function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit<T>(fn: () => Promise<T>, success = "") {
    if (lock.current) return null;
    lock.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await fn();
      setMessage(success);
      return result ?? true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "Please try again.");
      return null;
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return { busy, message, error, submit, setError, setMessage };
}

/** Whether players can book gaming or order food right now, ticking with the clock. */
export function useDesk(desk: Desk) {
  const { data } = useHub();
  const [now, setNow] = useState(0);
  useEffect(() => { const tick = () => setNow(Date.now()); tick(); const clock = window.setInterval(tick, 15000); return () => clearInterval(clock); }, []);
  return deskState(data.settings, desk, now || data.now || Date.now());
}
