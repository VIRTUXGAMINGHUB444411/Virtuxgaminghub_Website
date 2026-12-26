"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { initialData } from "@virtux/shared/lib/cafe/seed";
import { clerkAuth, origins, service } from "@virtux/shared/lib/services";
import { isLive } from "@virtux/shared/lib/cafe/model";
import { deskState, type Desk, type PublicStatus } from "@virtux/shared/lib/cafe/hours";
import type { Snapshot } from "@virtux/shared/lib/cafe/model";

const seed = initialData();
const initial: Snapshot = {
  now: 0, settings: seed.settings, user: null, permissions: [],
  stations: seed.stations.map(station => ({ ...station, status: station.active ? "Available" : "Offline" })),
  products: seed.products, plans: seed.plans, bookings: [], sessions: [], dining: [], orders: [],
  memberships: [], invoices: [], transactions: [], ledger: [], notices: [], reviews: [], offers: [], coupons: [],
};
/** The café answered and said no. Any other error means the request may never have arrived. */
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
export const offlineError = "This needs the internet. Try again when the connection is back.";
/** Lets the staff desk go on working without a connection. The other services have none. */
export interface Keeper {
  load: () => Promise<Snapshot | null>; keep: (next: Snapshot) => Promise<Snapshot>; view: () => Snapshot | null; /** Whether what it holds is recent enough to show before the server answers. */ recent: () => boolean; forget: () => Promise<void>;
  waiting: () => number; flush: () => Promise<void>;
  run: (action: string, values: Record<string, unknown>, online: boolean) => Promise<{ sent: boolean; value: unknown }>;
  /** Called when a change waits to be sent right away. */ onWaiting?: () => void;
}
type ClerkWindow = Window & { Clerk?: { loaded?: boolean; session?: { getToken: (options?: { skipCache?: boolean }) => Promise<string | null> } | null } };
const clerk = () => (window as ClerkWindow).Clerk;
const wait = (time: number) => new Promise<null>(resolve => setTimeout(resolve, time, null));
/** When the Clerk session cookie of this page runs out, in milliseconds. 0 without one. */
function tokenEnd() {
  const token = document.cookie.match(/(?:^|; )__session=([^;]+)/)?.[1];
  try { return Number(JSON.parse(atob(token!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp) * 1000 || 0; } catch { return 0; }
}
/**
 * A Clerk token lasts a minute, and a page that was asleep or came from this device's own storage holds an old one.
 * The server would take that for "signed out", so the request waits until Clerk has renewed it, but never for long.
 */
async function freshToken(force = false) {
  if (!clerkAuth || !navigator.onLine) return;
  if (!force && tokenEnd() > Date.now() + 8000) return;
  // Clerk notes on every VIRTUX address whether somebody is signed in at all.
  if (!/(?:^|; )__client_uat(?:_[\w-]+)?=[1-9]/.test(document.cookie)) return;
  for (let waited = 0; !clerk()?.loaded && waited < 6000; waited += 100) await wait(100);
  await Promise.race([clerk()?.session?.getToken(force ? { skipCache: true } : undefined).catch(() => null), wait(5000)]);
}
export async function api<T>(url = "/api/cafe", body?: Record<string, unknown>, force = false): Promise<T> {
  await freshToken(force);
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
/** Whether something on this screen moves with the clock or waits for an answer. */
const moving = (view: Snapshot) => view.sessions.some(isLive) || view.orders.some(entry => ["Pending", "Approved", "Preparing", "Ready"].includes(entry.status))
  || view.bookings.some(entry => entry.status === "Pending" || (["Confirmed", "Checked in"].includes(entry.status) && Math.abs(entry.start - view.now) < 7200000))
  || !!view.admin?.campaigns.some(({ offer }) => offer?.live && !offer.stopped && !offer.announced && offer.start - view.now < 600000);
export const HubContext = createContext<Hub | null>(null);
export function HubProvider({ children, keeper }: { children: ReactNode; keeper?: Keeper }) {
  const [data, setData] = useState(initial);
  const latest = useRef(data);
  latest.current = data;
  const [ready, setReady] = useState(false);
  const [online, showOnline] = useState(true);
  const live = useRef(true);
  const setOnline = useCallback((value: boolean) => { live.current = value; showOnline(value); }, []);
  const sequence = useRef(0);
  const loadedAt = useRef(0);
  const version = useRef("");
  const changing = useRef(false);
  const missed = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    try {
      let next = await api<Snapshot>();
      // Clerk says somebody is signed in and the café does not see them: ask once more with a new token before believing it.
      if (!next.user && clerk()?.session) next = await api<Snapshot>("/api/cafe", undefined, true);
      if (request !== sequence.current) return;
      version.current = next.version ?? "";
      changing.current = moving(next);
      if (keeper) { next = await keeper.keep(next).catch(() => next); if (request !== sequence.current) return; }
      setData(next);
      setOnline(true);
      missed.current = 0;
      loadedAt.current = Date.now();
    } catch {
      if (request !== sequence.current) return;
      // Whatever was wrong, the next look starts from nothing.
      version.current = "";
      // One slow answer is not a lost connection; the page keeps what it has and asks again in a moment.
      if (loadedAt.current && navigator.onLine && ++missed.current < 2) return;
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
      // Whether booking and ordering are open, and the running offers, are the live things it asks the app for.
      let asked = 0;
      const status = async () => {
        if (document.visibilityState !== "visible" || Date.now() - asked < 30000) return;
        asked = Date.now();
        try {
          const result = await fetch(`${origins.app}/api/cafe?status`, { signal: AbortSignal.timeout(8000) });
          if (!result.ok) return;
          const { settings, offers = [], popup = null, prices } = await result.json() as PublicStatus;
          setData(previous => ({ ...previous, now: Date.now(), offers, popup, settings: { ...previous.settings, ...settings, ...prices?.settings },
            ...(prices ? { plans: prices.plans, stations: prices.stations.map(station => ({ ...station, status: station.active ? "Available" : "Offline" })) } : {}) }));
        } catch { /* The site stays in its safe state: coming soon. */ }
      };
      tick();
      void status();
      const clock = window.setInterval(tick, 15000), poll = window.setInterval(status, 60000);
      window.addEventListener("focus", status);
      document.addEventListener("visibilitychange", status);
      return () => { clearInterval(clock); clearInterval(poll); window.removeEventListener("focus", status); document.removeEventListener("visibilitychange", status); };
    }
    // An open screen asks only whether anything changed and gets the café itself only when it did. It asks often
    // while somebody uses it or something is running, seldom otherwise, and never in the background.
    let busy = false, used = Date.now(), timer = 0, stopped = false;
    const ask = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        // Waiting changes go first, so the fresh café already holds them.
        if (keeper?.waiting() && navigator.onLine) { await keeper.flush(); version.current = ""; }
        // Things that change with the clock need a new look now and then, even when nobody changed anything.
        const old = Date.now() - loadedAt.current > (changing.current ? 60000 : 300000);
        if (old || !live.current || !version.current) { await refresh(); return; }
        const result = await fetch(`/api/cafe?version`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
        const next = result.ok ? (await result.json() as { version: string }).version : "";
        if (!next) throw new Error();
        missed.current = 0;
        if (next !== version.current) await refresh();
      } catch {
        // One slow answer is not a lost connection.
        if (++missed.current > 1) setOnline(false);
      } finally { busy = false; }
    };
    const pace = () => {
      if (!live.current) return 6000;
      const inUse = Date.now() - used < 120000;
      if (keeper) return inUse ? 5000 : 10000;
      if (service === "auth") return 120000;
      return changing.current ? 6000 : inUse ? 20000 : 45000;
    };
    const again = () => { clearTimeout(timer); if (!stopped) timer = window.setTimeout(() => void ask().finally(again), pace()); };
    const now = () => { clearTimeout(timer); void ask().finally(again); };
    const wake = () => { if (document.visibilityState === "visible") { used = Date.now(); now(); } };
    const touch = () => { const rested = Date.now() - used > 120000; used = Date.now(); if (rested) now(); };
    const lost = () => setOnline(false);
    if (keeper) keeper.onWaiting = now;
    // The desk opens at once with what this device last saw; the server's answer replaces it a moment later.
    const showKept = async () => {
      if (!keeper) return;
      const kept = await keeper.load().catch(() => null);
      if (!kept) return;
      if (!keeper.recent()) await wait(1500);
      if (!loadedAt.current && !stopped) { setData(kept); setReady(true); }
    };
    void showKept();
    void refresh().finally(again);
    window.addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("offline", lost);
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    // The time on the page goes on without asking the server, except when a session has just run out.
    const clock = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (!live.current) { const kept = keeper?.view(); if (kept) setData(kept); return; }
      if (!loadedAt.current) return;
      if (latest.current.sessions.some(entry => entry.status === "Running" && entry.end <= latest.current.now + 20000)) void refresh();
      else setData(previous => ({ ...previous, now: previous.now + 20000 }));
    }, 20000);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); window.removeEventListener("focus", wake); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); window.removeEventListener("offline", lost); window.removeEventListener("pointerdown", touch); window.removeEventListener("keydown", touch); };
  }, [refresh, keeper, setOnline]);
  const staff = data.permissions.length > 0, idle = data.settings.maxIdle;
  useEffect(() => {
    if (!staff) return;
    let touched = Date.now();
    const activity = () => {
      // Each note is a request and a write, so it is sent a few times per idle period, not every minute.
      if (Date.now() - touched < Math.min(240000, idle * 12000)) return;
      touched = Date.now();
      void api("/api/cafe", { action: "staff.touch" }).catch(refresh);
    };
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    return () => {
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
    };
  }, [refresh, staff, idle]);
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
    const result = await api<T>("/api/cafe", { action, requestId: crypto.randomUUID?.() ?? String(Date.now()) + Math.random(), ...values }).catch(error => {
      // Staff closed the desk, or somebody was faster: show how things are now, next to the reason.
      if (error instanceof ApiError && [409, 423].includes(error.status)) void refresh();
      throw error;
    });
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
  // The café's own time counts, also on a phone or a till whose clock is wrong.
  useEffect(() => {
    if (!data.now) return;
    const ahead = data.now - Date.now(), tick = () => setNow(Date.now() + ahead);
    tick();
    const clock = window.setInterval(tick, 5000);
    return () => clearInterval(clock);
  }, [data.now]);
  return deskState(data.settings, desk, now || data.now || Date.now());
}
