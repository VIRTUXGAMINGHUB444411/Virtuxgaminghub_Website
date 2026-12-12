"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Gamepad2, QrCode, ReceiptText, Timer } from "lucide-react";
import { clock, duration, isLive, money, orderBilled, remaining, timeLabel, type Order, type Session } from "@/lib/cafe/model";
import { formValues, useHub, useNow, useSubmit } from "./client";
import { Menu, type OrderAccess } from "./Menu";
import { Empty, Field, Note, PageHeading, Select, Status } from "./ui";

export function OrderHistory({ orders }: { orders: Order[] }) {
  return orders.length ? <div className="stack">{orders.map(order => <div className="row-between row-wrap" key={order.id}>
    <div><strong>{order.label} · {money(order.total)}</strong><p className="inline-small">{order.items.map(item => `${item.quantity}× ${item.name}`).join(", ")}</p><small className="table-id">{order.id}</small></div>
    <Status>{order.status}</Status>
  </div>)}</div> : <Empty>No orders for this visit yet.</Empty>;
}

export function SessionCard({ session }: { session: Session }) {
  const { data, run } = useHub();
  const now = useNow(data.now);
  const form = useSubmit();
  const left = remaining(session, now);
  const orders = data.orders.filter(order => order.source === session.id);
  const food = orders.filter(orderBilled).reduce((sum, order) => sum + order.total, 0);
  const invoice = data.invoices.find(entry => entry.source === session.id);
  return <div className="panel stack">
    <div className="row-between row-wrap"><h2><Timer size={22} /> {session.label}</h2><Status>{session.status}</Status></div>
    <div><p>Time remaining</p><div className="timer" aria-label="Time remaining">{clock(left)}</div></div>
    {session.status === "Running" && left <= 15 * 60000 && left > 0 && <Note message={left <= 5 * 60000 ? "Five minutes or less remaining." : "Fifteen minutes or less remaining."} />}
    <div className="bill-lines">
      <div><span>Purchased time</span><strong>{duration(session.minutes)}</strong></div>
      <div><span>Started</span><strong>{timeLabel(session.start)}</strong></div>
      <div><span>{session.status === "Paused" ? "End time" : "Scheduled end"}</span><strong>{session.status === "Paused" ? "Updates on resume" : timeLabel(session.end)}</strong></div>
      <div><span>Gaming charges</span><strong>{money(session.total - session.discount)}</strong></div>
      <div><span>Approved food</span><strong>{money(food)}</strong></div>
      <div><span>Current subtotal</span><strong className="accent">{money(session.total - session.discount + food)}</strong></div>
    </div>
    {invoice && <Link href={`/receipt/${invoice.id}`} className="text-link"><ReceiptText size={16} /> View invoice</Link>}
    {isLive(session) && (session.extension ? <p>Request for {session.extension} extra minutes is pending.</p> :
      <form className="form" onSubmit={event => { const fields = formValues(event); void form.submit(() => run("session.request", { ...fields, id: session.id }), "Extension requested."); }}>
        <Select name="minutes" label="Request extra time" defaultValue="15">{[5, 10, 15, 30, 60, 120].map(value => <option value={value} key={value}>{duration(value)}</option>)}</Select>
        <Note error={form.error} message={form.message} /><button className="button ghost" disabled={form.busy}><Clock3 size={16} /> Request extension</button>
      </form>)}
  </div>;
}

export function StationVisit({ stationId }: { stationId: string }) {
  const { data, ready, run } = useHub();
  const station = data.stations.find(entry => entry.id === stationId);
  const session = data.sessions.find(entry => entry.person === data.user?.id && entry.station === stationId && isLive(entry));
  if (!station) return <div className="site-width page"><Empty link="/arena" action="See gaming stations">{ready ? "This station QR is unknown." : "Looking up the station…"}</Empty></div>;
  return <div className="site-width page"><PageHeading eyebrow="Station QR" title={station.name} detail="Check your session, send an order to the counter or request extra time."
    action={<Status>{station.status}</Status>} />
    {!data.user ? <div className="panel stack"><p>Sign in to see your live session at this station.</p><Link href={`/login?next=/station/${station.id}`} className="button primary"><Gamepad2 size={18} /> Sign in to connect</Link></div> :
      !session ? <Empty link="/dashboard" action="My player dashboard">Ask a staff member to start a session for your account at this station.</Empty> :
      <><div className="split even"><SessionCard session={session} /><section className="panel stack"><h2>Station orders</h2><OrderHistory orders={data.orders.filter(order => order.source === session.id)} /></section></div>
        {station.qr ? <section className="section"><Menu getAccess={() => run<OrderAccess>("qr.station", { station: stationId })} /></section> :
          <p className="notice error spaced">Ordering is disabled for this station.</p>}</>}
  </div>;
}

export function DiningVisit() {
  const { data, run } = useHub();
  const [access, setAccess] = useState<OrderAccess | null>(null);
  const form = useSubmit();
  const table = data.dining.find(entry => entry.id === access?.source && entry.expires > data.now);
  const visits = data.dining.filter(entry => entry.person === data.user?.id);
  const orders = data.orders.filter(order => visits.some(visit => order.source === visit.id));
  const tableTotal = orders.filter(order => order.source === table?.id && orderBilled(order)).reduce((total, order) => total + order.total, 0);
  const receipts = data.invoices.filter(invoice => visits.some(visit => visit.id === invoice.source));
  return <div className="site-width page"><PageHeading eyebrow="Dining QR" title={<>ORDER AT <em>YOUR TABLE.</em></>}
    detail="Get a dining code from the counter, then choose what to order. Staff confirm each order before it goes to the kitchen."
    action={<Link className="button ghost" href="/cafe"><QrCode size={16} /> Browse the café menu</Link>} />
    {!data.settings.diningQr ? <Empty>Table ordering is currently disabled. Please order at the counter.</Empty> : <div className="stack">
      {!data.user ? <div className="panel stack"><p>Sign in to connect your table and track orders.</p><Link href="/login?next=/dine" className="button primary">Sign in to order <ArrowRight size={16} /></Link></div> :
        <div className="split even">
          <section className="panel stack"><h2>{table ? `Connected to table ${table.table}` : "Connect your table"}</h2>
            <form className="form" onSubmit={async event => {
              const values = formValues(event);
              const result = await form.submit(() => run<OrderAccess>("qr.dining", values), "Dining access confirmed.");
              if (result && typeof result === "object") setAccess(result);
            }}>
              <Field label="Staff-issued dining code" name="code" placeholder="Enter the code from the counter" maxLength={20} required />
              <Note error={form.error} message={form.message} /><button className="button primary" disabled={form.busy}><QrCode size={16} /> Connect table</button>
            </form>
          </section>
          <section className="panel stack"><h2>Table order status</h2><OrderHistory orders={orders} />
            {table && <div className="bill-lines"><div><span>Approved table subtotal</span><strong className="accent">{money(tableTotal)}</strong></div></div>}
            {receipts.map(invoice => <Link key={invoice.id} className="text-link" href={`/receipt/${invoice.id}`}><ReceiptText size={16} /> Invoice {invoice.id}</Link>)}
          </section>
        </div>}
      {table && access && <section className="section"><Menu getAccess={() => Promise.resolve(access)} /></section>}
    </div>}
  </div>;
}
