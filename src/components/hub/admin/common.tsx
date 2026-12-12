"use client";

import type { ReactNode } from "react";
import { formValues, useHub, useSubmit } from "../client";
import { Note, Select } from "../ui";
import { dateLabel, type Profile, type Station } from "@/lib/cafe/model";

export function DeskForm({ action, initial, children, label = "Save changes", success = "Changes saved.", prepare, onDone, reset, className = "form" }: {
  action: string; initial?: Record<string, unknown>; children: ReactNode; label?: string; success?: string;
  prepare?: (values: Record<string, FormDataEntryValue>) => Record<string, unknown> | Promise<Record<string, unknown>>;
  onDone?: (result: Record<string, string>) => void; reset?: boolean; className?: string;
}) {
  const { run } = useHub();
  const form = useSubmit();
  return <form className={className} onSubmit={async event => {
    const values = formValues(event), element = event.currentTarget;
    const result = await form.submit(async () => run<Record<string, string>>(action, { ...initial, ...(prepare ? await prepare(values) : values) }), success);
    if (result && typeof result === "object") { if (reset) element.reset(); onDone?.(result); }
  }}>
    {children}<Note error={form.error} message={form.message} /><button className="button primary small" disabled={form.busy}>{label}</button>
  </form>;
}
export function DeskAction({ label, action, values, danger, confirm, success }: {
  label: string; action: string; values?: Record<string, unknown>; danger?: boolean; confirm?: string; success?: string;
}) {
  const { run } = useHub();
  const form = useSubmit();
  return <div className="desk-action"><button type="button" className={`button small ${danger ? "danger" : "ghost"}`} disabled={form.busy} onClick={() => {
    if (!confirm || window.confirm(confirm)) void form.submit(() => run(action, values), success);
  }}>{label}</button><Note error={form.error} message={form.message} /></div>;
}
export function CustomerOptions({ people, blank = "Select a customer" }: { people: Profile[]; blank?: string }) {
  return <><option value="">{blank}</option>{people.filter(person => person.role === "Customer" && person.active).map(person => <option key={person.id} value={person.id}>{person.name} · {person.id}</option>)}</>;
}
export function StationOptions({ stations, blank = "Choose a station" }: { stations: Station[]; blank?: string }) {
  return <><option value="">{blank}</option>{stations.filter(station => station.active && !station.maintenance).map(station => <option key={station.id} value={station.id}>{station.name}</option>)}</>;
}
export function DatePeriod({ period, setPeriod }: { period: string; setPeriod: (value: string) => void }) {
  return <Select label="Period (IST)" value={period} onChange={event => setPeriod(event.target.value)}>
    <option value="day">Today</option><option value="week">This week</option><option value="month">This month</option><option value="year">This year</option><option value="all">All dates</option>
  </Select>;
}
export const formatAudit = (date: number) => dateLabel(date);
