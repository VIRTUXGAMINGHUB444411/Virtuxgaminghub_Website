"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Banknote, Bell, CalendarDays, Download, Gamepad2, Printer, ShoppingBag } from "lucide-react";
import { useHub } from "../client";
import { Empty, Status } from "../ui";
import { categories, dateLabel, duration, isLive, methods, money } from "@/lib/cafe/model";
import { orderLines, periodStart, report, sums, transactionValue } from "@/lib/cafe/report";
import { DatePeriod, DeskAction } from "./common";

function csv(name: string, rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    const source = String(value);
    const safe = typeof value === "string" && /^\s*[=+@-]/.test(source) ? `'${source}` : source;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map(row => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function Summary({ name, value, detail, Icon }: { name: string; value: string | number; detail?: string; Icon?: typeof Activity }) {
  return <article className="kpi"><div className="row-between"><span>{name}</span>{Icon && <Icon size={17} className="accent" />}</div><strong>{value}</strong>{detail && <small>{detail}</small>}</article>;
}
export function DeskOverview() {
  const { data } = useHub();
  const moneyView = data.permissions.includes("billing") || data.permissions.includes("reports");
  const day = report(data, periodStart(data.now, "day"));
  const week = report(data, periodStart(data.now, "week"));
  const month = report(data, periodStart(data.now, "month"));
  const pending = data.orders.filter(entry => entry.status === "Pending");
  const live = data.stations.filter(entry => entry.status === "In use");
  const free = data.stations.filter(entry => entry.status === "Available");
  const bookings = data.bookings.filter(entry => entry.status === "Pending");
  return <div className="stack">
    <div className="kpi-grid">
      <Summary name="Available stations" value={free.length} detail={`${data.stations.filter(entry => entry.active).length} active setups`} Icon={Gamepad2} />
      <Summary name="Live sessions" value={live.length} detail={`${data.stations.filter(entry => entry.status === "Reserved").length} currently reserved`} Icon={Activity} />
      {data.permissions.includes("orders") && <Summary name="Orders to approve" value={pending.length} detail={`${data.orders.filter(entry => ["Approved", "Preparing", "Ready"].includes(entry.status)).length} in kitchen queue`} Icon={ShoppingBag} />}
      {(data.permissions.includes("bookings") || data.permissions.includes("sessions") || moneyView) && <Summary name="Booking requests" value={bookings.length} detail={`${data.bookings.filter(entry => entry.status === "Confirmed" && entry.start > data.now).length} upcoming confirmed`} Icon={CalendarDays} />}
      {moneyView && <><Summary name="Net receipts today" value={money(day.netPaid)} Icon={Banknote} /><Summary name="Net receipts this week" value={money(week.netPaid)} />
        <Summary name="Net receipts this month" value={money(month.netPaid)} /><Summary name="Outstanding invoices" value={money(day.balance)} />
        <Summary name="Gaming sales today" value={money(day.byKind("Gaming"))} /><Summary name="Café sales today" value={money(day.byKind("Food"))} /></>}
      {(data.permissions.includes("customers") || data.permissions.includes("reports")) && <Summary name="Registered customers" value={data.admin.people.filter(entry => entry.role === "Customer").length} />}
      {data.permissions.includes("memberships") && <Summary name="Active passes" value={data.memberships.filter(entry => entry.status === "Active" && entry.expires > data.now).length}
        detail={`${data.memberships.filter(entry => entry.expires <= data.now).length} expired`} />}
      {(data.permissions.includes("loyalty") || data.permissions.includes("reports")) && <Summary name="Stamps issued" value={data.ledger.filter(entry => entry.kind === "Stamps" && entry.delta > 0).reduce((sum, entry) => sum + entry.delta, 0)} />}
    </div>
    <div className="split even"><section className="panel stack"><div className="row-between"><h2>Gaming floor</h2>{data.permissions.includes("stations") && <Link href="/admin?tab=stations" className="text-link">All stations <ArrowUpRight size={15} /></Link>}</div>
      <div className="desk-floor">{data.stations.filter(entry => entry.active).map(entry => <div key={entry.id}><Gamepad2 size={16} /><span>{entry.name}</span><Status>{entry.status}</Status></div>)}</div>
    </section><section className="panel stack"><div className="row-between"><h2>Recent activity</h2><Link href="/admin?tab=notifications" className="text-link"><Bell size={16} /> Alerts</Link></div>
      {data.notices.length ? data.notices.slice(0, 7).map(entry => <div key={entry.id}><strong>{entry.text}</strong><p>{dateLabel(entry.created)}</p></div>) : <Empty>New bookings, orders and session events appear here.</Empty>}
      {moneyView && day.transactions.length > 0 && <><h3>Today’s transactions</h3>{day.transactions.slice(0, 6).map(entry => <div className="row-between" key={entry.id}>
        <span>{entry.method} · {entry.type}</span><strong>{money(transactionValue(entry))}</strong></div>)}</>}
    </section></div>
  </div>;
}
function MetricList({ title, data, asMoney = false }: { title: string; data: [string, number][]; asMoney?: boolean }) {
  return <section className="panel stack"><h2>{title}</h2>{data.length ? data.slice(0, 12).map(([key, value]) =>
    <div className="row-between row-wrap" key={key}><span>{key}</span><strong>{asMoney ? money(value) : Math.round(value * 100) / 100}</strong></div>) : <Empty>No activity for this period.</Empty>}</section>;
}
export function ReportsDesk() {
  const { data } = useHub();
  const [period, setPeriod] = useState("day");
  const start = periodStart(data.now, period);
  const info = report(data, start);
  const staff = new Map(data.admin.people.map(person => [person.id, person.name]));
  const sessions = data.sessions.filter(entry => entry.start >= start);
  const lines = orderLines(data, start);
  const bookingSummary = sums(data.bookings.filter(entry => entry.created >= start), entry => entry.status, () => 1);
  const membershipSummary = sums(data.memberships.filter(entry => entry.start >= start), entry => entry.name, () => 1);
  const membershipExpiry = sums(data.memberships.filter(entry => entry.expires >= start && entry.expires <= data.now), entry => entry.name, () => 1);
  const stationMinutes = sums(sessions.filter(entry => entry.status !== "Cancelled"), entry => entry.label, entry => entry.minutes);
  const gaming = sums(sessions.filter(entry => entry.finished && entry.status !== "Cancelled"), entry => categories[entry.category], entry => entry.total - entry.discount);
  const payments = methods.map(method => [method, info.transactions.filter(entry => entry.method === method).reduce((sum, entry) => sum + transactionValue(entry), 0)] as [string, number]);
  const people = data.admin.people.filter(entry => entry.role === "Customer");
  const newCustomers = people.filter(entry => entry.created >= start).length;
  const returning = new Set([...sessions.map(entry => entry.person), ...info.transactions.map(entry => entry.person)].filter(id => people.some(entry => entry.id === id && entry.created < start))).size;
  const ranks: { title: string; values: [string, number][]; asMoney?: boolean }[] = [
    { title: "Net payments by method", values: payments, asMoney: true },
    { title: "Gaming charges by category", values: gaming, asMoney: true },
    { title: "Popular games by session count", values: sums(sessions, entry => entry.game, () => 1) },
    { title: "Station minutes booked", values: stationMinutes },
    { title: "Popular food by units", values: sums(lines, line => line.name, line => line.quantity) },
    { title: "Food sales by item", values: sums(lines, line => line.name, line => line.price * line.quantity), asMoney: true },
    { title: "Spending by customer", values: sums(info.transactions, entry => staff.get(entry.person) || entry.person || "Walk-in", transactionValue), asMoney: true },
    { title: "Reservations by status", values: bookingSummary },
    { title: "Passes assigned", values: membershipSummary },
    { title: "Passes expired", values: membershipExpiry },
    { title: "Loyalty activity", values: sums(data.ledger.filter(entry => entry.created >= start && entry.kind !== "Minutes"), entry => entry.reason, entry => entry.delta) },
    { title: "Staff actions", values: sums(data.admin.audit.filter(entry => entry.created >= start && entry.actor !== "System"), entry => staff.get(entry.actor) || entry.actor, () => 1) },
  ];
  return <div className="stack report-page"><div className="row-between row-wrap no-print"><DatePeriod period={period} setPeriod={setPeriod} />
    <div className="button-row"><button className="button ghost small" onClick={() => csv(`virtux-${period}-report.csv`, [
      ["Report", "Metric", "Value"], ["Closing", "Net receipts", info.netPaid], ["Closing", "Invoiced sales", info.invoiced], ["Closing", "Refunds", info.refunds],
      ["Closing", "Expenses", info.cost], ["Closing", "Outstanding", info.balance], ["Closing", "Discounts", info.discounts],
      ...ranks.flatMap(group => group.values.map(([label, value]) => [group.title, label, value])),
      ...info.transactions.map(entry => ["Transaction", `${dateLabel(entry.created)} · ${entry.id} · ${entry.method}`, transactionValue(entry)]),
      ...info.expenses.map(entry => ["Expense", `${dateLabel(entry.created)} · ${entry.note}`, entry.amount]),
    ])}><Download size={16} /> Export CSV</button><button className="button ghost small" onClick={() => window.print()}><Printer size={16} /> Print or save PDF</button></div>
  </div>
  <div className="kpi-grid"><Summary name="Net receipts" value={money(info.netPaid)} detail={`${info.transactions.length} payment entries`} Icon={Banknote} />
    <Summary name="Invoiced sales" value={money(info.invoiced)} detail={`${info.invoices.length} finalized invoices`} />
    <Summary name="Outstanding balances" value={money(info.balance)} detail="All invoices" /><Summary name="Refunds" value={money(info.refunds)} />
    <Summary name="Expenses" value={money(info.cost)} /><Summary name="Receipts less expenses" value={money(info.netPaid - info.cost)} />
    <Summary name="Discounts" value={money(info.discounts)} /><Summary name="New customers" value={newCustomers} detail={`${returning} returning customers`} /></div>
  <div className="cards-three">{ranks.map(group => <MetricList key={group.title} title={group.title} data={group.values} asMoney={group.asMoney} />)}</div>
  <section className="panel stack"><h2>End-of-day closing</h2><p>Use the Today period for daily closing. Receipts are recorded when a staff member takes a payment or issues a refund.</p>
    <div className="bill-lines">{payments.map(([method, value]) => <div key={method}><span>{method} net received</span><strong>{money(value)}</strong></div>)}
      <div><span>Expenses</span><strong>{money(info.cost)}</strong></div><div><span>Pending invoice balances</span><strong>{money(info.balance)}</strong></div></div>
  </section></div>;
}
export function NoticesDesk() {
  const { data } = useHub();
  return <section className="panel stack"><div className="row-between"><h2>Staff notifications</h2>
    {data.notices.some(entry => !entry.read) && <DeskAction action="notice.read" label="Mark all read" />}</div>
    {data.notices.length ? data.notices.map(entry => <div className="row-between row-wrap" key={entry.id}><div><strong>{entry.text}</strong><p>{dateLabel(entry.created)}</p></div>{!entry.read && <Status>New</Status>}</div>) :
      <Empty>No staff notifications yet.</Empty>}</section>;
}
