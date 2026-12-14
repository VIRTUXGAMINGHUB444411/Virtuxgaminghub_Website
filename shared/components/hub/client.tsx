"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { initialData } from "@virtux/shared/lib/cafe/seed";
import { clerkAuth, service } from "@virtux/shared/lib/services";
import type { Snapshot } from "@virtux/shared/lib/cafe/model";

const seed = initialData();
const initial: Snapshot = {
  now: 0, settings: seed.settings, user: null, permissions: [],
  stations: seed.stations.map(station => ({ ...station, status: station.active ? "Available" : "Offline" })),
  products: seed.products, plans: seed.plans, bookings: [], sessions: [], dining: [], orders: [],
  memberships: [], invoices: [], transactions: [], ledger: [], notices: [], reviews: [],
};
type ClerkWindow = Window & { Clerk?: { session?: { getToken: () => Promise<string | null> } | null } };
export async function api<T>(url = "/api/cafe", body?: Record<string, unknown>): Promise<T> {
  // A Clerk token lasts a minute. Asking for it first renews the cookie after the page has been asleep.
  if (clerkAuth) await (window as ClerkWindow).Clerk?.session?.getToken().catch(() => null);
  const result = await fetch(url, body ? {
    method: "POST", headers: { "Content-Type": "application/json", "x-virtux-request": "1" },
    body: JSON.stringify(body),
  } : { cache: "no-store" });
  const data = await result.json().catch(() => null);
  if (!result.ok || !data) throw new Error(data?.error || "The café service is unavailable. Try again.");
  return data as T;
}
type Hub = {
  data: Snapshot; ready: boolean; online: boolean; refresh: () => Promise<void>;
  run: <T = unknown>(action: string, values?: Record<string, unknown>) => Promise<T>;
};
const HubContext = createContext<Hub | null>(null);
export function HubProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial);
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const sequence = useRef(0);
  const loadedAt = useRef(0);
  const version = useRef("");
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const next = await api<Snapshot>();
      if (request !== sequence.current) return;
      setData(next);
      setOnline(true);
      loadedAt.current = Date.now();
    } catch {
      if (request === sequence.current) setOnline(false);
    } finally {
      if (request === sequence.current) setReady(true);
    }
  }, []);
  useEffect(() => {
    // The public website is static files: it keeps the built-in café details and only needs the time.
    // `ready` stays false there, so pages never show a live count they cannot know.
    if (service === "www") {
      const tick = () => setData(previous => ({ ...previous, now: Date.now() }));
      tick();
      const clock = window.setInterval(tick, 60000);
      return () => clearInterval(clock);
    }
    // Every two seconds an open screen asks only whether anything changed. The café itself is downloaded
    // again when it did, and once a minute for things that change with the clock.
    let busy = false;
    const check = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const result = await fetch("/api/cafe?version", { cache: "no-store" });
        const next = result.ok ? (await result.json() as { version: string }).version : "";
        if (!next) setOnline(false);
        else if (next !== version.current || Date.now() - loadedAt.current > 60000) { version.current = next; await refresh(); }
      } catch { setOnline(false); } finally { busy = false; }
    };
    const wake = () => { loadedAt.current = 0; void check(); };
    void refresh();
    const poll = window.setInterval(check, 2000);
    window.addEventListener("focus", wake);
    return () => { clearInterval(poll); window.removeEventListener("focus", wake); };
  }, [refresh]);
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
