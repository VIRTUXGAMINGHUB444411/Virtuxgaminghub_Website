"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Gamepad2, Plus, Timer } from "lucide-react";
import { useHub, useNow } from "../client";
import { Empty, Field, GameCategoryOptions, Select, Status, TextArea, Toggle } from "../ui";
import { categories, clock, dateLabel, duration, indiaDate, indiaTime, isLive, methods, money, remaining, type Booking, type Order, type Session, type Station } from "@/lib/cafe/model";
import { CustomerOptions, DeskAction, DeskForm, StationOptions } from "./common";

function Rates({ station }: { station?: Station }) {
  return <div className="form-grid">
    <Field label="Standard hourly rate (₹)" name="rate" type="number" min="0" step=".01" defaultValue={station?.rate ?? 119} required />
    <Field label="Weekend rate (₹/h, 0 for standard)" name="weekend" type="number" min="0" step=".01" defaultValue={station?.weekend ?? 0} required />
    <Field label="Peak rate (₹/h, 0 for standard)" name="peak" type="number" min="0" step=".01" defaultValue={station?.peak ?? 0} required />
    <Field label="Event or promotional rate (₹/h)" name="promo" type="number" min="0" step=".01" defaultValue={station?.promo ?? 0} required />
    <Field label="Standard packages (minutes:price, comma separated)" name="packages" defaultValue={Object.entries(station?.packages || {}).map(([minutes, price]) => `${minutes}:${price}`).join(", ")} placeholder="30:65, 120:199" />
  </div>;
}
function StationFields({ station }: { station?: Station }) {
  return <>
    <div className="form-grid"><Field label="Station name" name="name" defaultValue={station?.name} required /><Select label="Category" name="category" defaultValue={station?.category ?? "pc"}><GameCategoryOptions /></Select></div>
    <Rates station={station} />
    <div className="form-grid"><Field label="Minimum duration (min)" name="minimum" type="number" defaultValue={station?.minimum ?? 30} min={5} max={720} required />
      <Field label="Maximum duration (min)" name="maximum" type="number" defaultValue={station?.maximum ?? 360} min={5} max={1440} required /></div>
    <div className="toggle-row"><Toggle name="active" label="Active" value={station?.active ?? true} /><Toggle name="maintenance" label="Maintenance" value={station?.maintenance} />
      <Toggle name="qr" label="QR ordering enabled" value={station?.qr ?? true} /></div>
  </>;
}
export function Stations({ prices = false }: { prices?: boolean }) {
  const { data } = useHub();
  const [selected, setSelected] = useState("");
  const station = data.stations.find(entry => entry.id === selected);
  return <div className="split">
    <section className="panel stack"><div className="panel-title"><h2>{prices ? "Station rates" : "Station directory"}</h2>{!prices && <button className="button ghost small" type="button" onClick={() => setSelected("")}><Plus size={14} /> Add station</button>}</div>
      <div className="table-wrap"><table><thead><tr><th>Station</th><th>Category</th><th>Rate</th><th>Status</th><th /></tr></thead><tbody>
        {data.stations.map(entry => <tr key={entry.id}><td><strong>{entry.name}</strong><div className="table-id">{entry.id}</div></td><td>{categories[entry.category]}</td><td>{money(entry.rate)}</td><td><Status>{entry.status}</Status></td>
          <td><button type="button" className="table-action" onClick={() => setSelected(entry.id)}>Edit</button></td></tr>)}</tbody></table></div>
    </section>
    <div className="stack"><section className="panel stack"><h2>{station?.name ?? (prices ? "Edit a rate" : "New station")}</h2>
      {prices && !station ? <Empty>Select a station to adjust its rates.</Empty> : <DeskForm key={selected} action={prices ? "station.price" : "station.save"} initial={{ id: selected }}
        label={station ? "Save station" : "Create station"} reset={!station}>{prices ? <Rates station={station} /> : <StationFields station={station} />}</DeskForm>}
    </section>
    {station && !prices && data.permissions.includes("sessions") && <section className="panel stack"><h2>Usage history</h2>{data.sessions.some(entry => entry.station === station.id) ?
      data.sessions.filter(entry => entry.station === station.id).slice(0, 12).map(entry => <div className="row-between row-wrap" key={entry.id}><div><strong>{entry.name}</strong><p>{dateLabel(entry.start)}</p></div><Status>{entry.status}</Status></div>) :
      <Empty>This station has no sessions yet.</Empty>}</section>}</div>
  </div>;
}
function SessionActions({ entry }: { entry: Session }) {
  const { data } = useHub();
  return <details className="details"><summary>Manage session</summary><div className="stack">
    <DeskForm action="session.adjust" initial={{ id: entry.id }} label="Apply time adjustment"
      prepare={values => ({ ...values, minutes: values.quick && values.quick !== "custom" ? values.quick : values.minutes })}>
      <div className="form-grid"><Select label="Add minutes or choose custom" name="quick" defaultValue={entry.extension ? String(entry.extension) : "15"}>
        {[...new Set([5, 10, 15, 30, 60, entry.extension].filter(Boolean))].map(value => <option key={value} value={value}>+{value} min</option>)}<option value="custom">Custom addition or deduction</option></Select>
        <Field label="Custom minutes (negative to deduct)" name="minutes" type="number" min={-720} max={720} />
        <Field label="Reason" name="reason" required maxLength={300} /></div><Toggle name="complimentary" label="Complimentary change" />
    </DeskForm>
    {entry.extension && <DeskForm action="session.decline" initial={{ id: entry.id }} label="Decline extension"><Field label="Reason" name="reason" required /></DeskForm>}
    <DeskForm action="session.transfer" initial={{ id: entry.id }} label="Transfer session">
      <div className="form-grid"><Select label="New station (optional)" name="station"><StationOptions stations={data.stations} blank="Keep current station" /></Select>
      <Select label="New customer (optional)" name="person"><CustomerOptions people={data.admin.people} blank="Keep current customer" /></Select><Field label="Transfer reason" name="reason" required /></div>
    </DeskForm>
    <DeskForm action="session.discount" initial={{ id: entry.id }} label="Apply discount"><div className="form-grid">
      <Field label="Gaming discount (₹)" name="discount" min="0" step=".01" type="number" defaultValue={entry.discount} required /><Field label="Reason" name="reason" required /></div></DeskForm>
    <DeskForm action={entry.status === "Paused" ? "session.resume" : "session.pause"} initial={{ id: entry.id }} label={entry.status === "Paused" ? "Resume session" : "Pause session"}>
      <Field name="reason" label="Pause or resume reason" required /></DeskForm>
    <DeskForm action="session.end" initial={{ id: entry.id }} label="End session"><Field name="reason" label="End-session reason" defaultValue="Customer checked out" required /></DeskForm>
    <DeskForm action="session.cancel" initial={{ id: entry.id }} label="Cancel session"><Field name="reason" label="Cancellation reason" required /></DeskForm>
  </div></details>;
}
export function Sessions() {
  const { data } = useHub();
  const now = useNow(data.now);
  const [booking, setBooking] = useState("");
  const booked = data.bookings.find(entry => entry.id === booking);
  const active = data.sessions.filter(isLive);
  const previous = data.sessions.filter(entry => !isLive(entry));
  return <div className="stack">
    <div className="split">
      <section className="panel stack"><h2>Live floor</h2>
        {active.length ? active.map(entry => <article className="live-card" key={entry.id}>
          <div className="row-between row-wrap"><div><h3>{entry.label}</h3><p>{entry.name} · {entry.game || categories[entry.category]}</p></div><Status>{entry.status}</Status></div>
          <div className="row-between row-wrap"><div className="timer">{clock(remaining(entry, now))}</div><div><p>Elapsed {clock(Math.max(0, entry.minutes * 60000 - remaining(entry, now)))}</p><p>{money(entry.total - entry.discount)} gaming charges</p></div></div>
          {entry.extension && <p className="notice"><Timer size={17} /> Requested extension · {entry.extension} minutes</p>}
          <SessionActions entry={entry} />
        </article>) : <Empty>There are no active sessions.</Empty>}
      </section>
      <section className="panel stack"><h2><Gamepad2 size={23} /> Start a session</h2>
        <Select label="Confirmed booking (optional)" value={booking} onChange={event => setBooking(event.target.value)}>
          <option value="">New walk-in session</option>{data.bookings.filter(entry => ["Confirmed", "Checked in"].includes(entry.status) && !data.sessions.some(session => session.booking === entry.id)).map(entry =>
            <option key={entry.id} value={entry.id}>{entry.name} · {entry.label} · {dateLabel(entry.start)}</option>)}</Select>
        <DeskForm key={booking} action="session.start" initial={booked ? { booking, station: booked.station, person: booked.person } : {}} label="Start session" reset>
          {booked ? <p>{booked.label} · {booked.name} · {duration(booked.minutes)}</p> : <>
            <Select label="Station" name="station" required><StationOptions stations={data.stations} /></Select>
            <Select label="Player account" name="person"><CustomerOptions people={data.admin.people} blank="Unregistered walk-in" /></Select>
            <Field label="Walk-in name (if no account)" name="name" />
            <Field label="Session minutes" name="minutes" type="number" min={5} max={1440} defaultValue={60} required />
          </>}
          <Field label="Game (optional)" name="game" list="virtux-library" /><datalist id="virtux-library">{["EA FC 25", "Tekken 8", "Valorant", "Counter-Strike 2", "Gran Turismo 7", "Forza Horizon 5", "Cyberpunk 2077"].map(value => <option key={value} value={value} />)}</datalist>
          <Toggle name="wallet" label="Use gaming wallet minutes" />
          <Select label="Use a pass (optional)" name="membership"><option value="">No pass</option>{data.memberships.filter(entry => entry.status === "Active" && entry.expires > now && (!booked || entry.person === booked.person)).map(entry => <option key={entry.id} value={entry.id}>{entry.name} · {data.admin.people.find(person => person.id === entry.person)?.name} · {duration(entry.minutes)}</option>)}</Select>
        </DeskForm>
      </section>
    </div>
    <section className="panel stack"><h2>Session history</h2>{previous.length ? <div className="table-wrap"><table><thead><tr><th>Session</th><th>Player</th><th>Start</th><th>Duration</th><th>Status</th><th>Gaming</th></tr></thead>
      <tbody>{previous.map(entry => <tr key={entry.id}><td><strong>{entry.label}</strong><div className="table-id">{entry.id}</div></td><td>{entry.name}</td><td>{dateLabel(entry.start)}</td><td>{duration(entry.minutes)}</td><td><Status>{entry.status}</Status></td><td>{money(entry.total - entry.discount)}</td></tr>)}</tbody></table></div> : <Empty>Closed sessions will appear here.</Empty>}</section>
  </div>;
}

const bookingTransitions: Record<string, string[]> = { Pending: ["Confirmed", "Rejected", "Cancelled"], Confirmed: ["Checked in", "Completed", "No-show", "Cancelled"], "Checked in": ["Completed", "Cancelled"] };
export function BookingDesk() {
  const { data } = useHub();
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState("All");
  const booking = data.bookings.find(entry => entry.id === selected);
  const minDate = data.now ? indiaDate(data.now) : undefined;
  return <div className="split">
    <section className="panel stack"><div className="row-between row-wrap"><h2>Reservations</h2><button className="button ghost small" onClick={() => setSelected("")}><Plus size={15} /> New booking</button></div>
      <div className="filter-row">{["All", "Pending", "Confirmed", "Checked in", "Completed", "Cancelled", "No-show", "Rejected"].map(key => <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(key)}>{key}</button>)}</div>
      {data.bookings.some(entry => status === "All" || entry.status === status) ? <div className="table-wrap"><table><thead><tr><th>Player</th><th>Slot</th><th>Status</th><th>Total</th><th /></tr></thead><tbody>
        {data.bookings.filter(entry => status === "All" || entry.status === status).map(entry => <tr key={entry.id}>
          <td><strong>{entry.name}</strong><div className="table-id">{entry.id}</div></td><td>{entry.label}<p>{dateLabel(entry.start)}</p></td><td><Status>{entry.status}</Status></td>
          <td>{money(entry.total)}</td><td><button className="table-action" onClick={() => setSelected(entry.id)}>Manage</button></td></tr>)}</tbody></table></div> : <Empty>No reservations match this view.</Empty>}
    </section>
    <div className="stack">
      {booking && <section className="panel stack"><h2>{booking.name}</h2><p>{booking.phone} · {booking.label} · {duration(booking.minutes)}</p>{booking.notes && <p>{booking.notes}</p>}
        <p>{booking.requestedAdvance ? "Advance requested · " : ""}{money(booking.advance)} advance received</p>
        <div className="button-row">{(bookingTransitions[booking.status] || []).map(next =>
          <DeskAction key={next} label={next === "Checked in" ? "Check in" : next} action="booking.status" values={{ id: booking.id, status: next }} danger={next === "Cancelled" || next === "Rejected"}
            confirm={next === "Cancelled" ? "Cancel this booking?" : undefined} />)}</div>
        {data.permissions.includes("billing") && <BookingAdvance booking={booking} />}
      </section>}
      {(!booking || ["Pending", "Confirmed"].includes(booking.status)) && <section className="panel stack"><h2>{booking ? "Reschedule booking" : "Create a booking"}</h2>
        <DeskForm key={selected} action={booking ? "booking.edit" : "booking.create"} initial={{ id: selected }} label={booking ? "Save booking changes" : "Create reservation"} reset={!booking}>
          {!booking && <><Select label="Player account" name="person"><CustomerOptions people={data.admin.people} blank="Unregistered walk-in" /></Select><Field label="Walk-in name (if no account)" name="name" /></>}
          <Field label="Phone number" name="phone" type="tel" defaultValue={booking?.phone} />
          <Select label="Station" name="station" defaultValue={booking?.station ?? ""} required><StationOptions stations={data.stations} /></Select>
          <div className="form-grid"><Field label="Date" name="date" type="date" min={minDate} defaultValue={booking && indiaDate(booking.start)} required />
            <Field label="Time (IST)" name="time" type="time" defaultValue={booking ? indiaTime(booking.start) : "17:00"} required />
            <Field label="Duration in minutes" name="minutes" type="number" defaultValue={booking?.minutes ?? 60} min={5} max={1440} required /></div>
          <TextArea label="Notes" name="notes" defaultValue={booking?.notes} maxLength={500} />
        </DeskForm>
      </section>}
    </div>
  </div>;
}
export function BookingAdvance({ booking }: { booking: Booking }) {
  return <details className="details"><summary>Advance payment</summary>
    <DeskForm action="booking.advance" initial={{ id: booking.id }} label="Record advance entry">
      <div className="form-grid"><Field label="Amount (₹)" name="amount" type="number" min=".01" step=".01" required />
        <Select label="Payment method" name="method">{methods.map(method => <option key={method}>{method}</option>)}</Select></div>
      <Toggle name="refund" label="Refund advance" /><Field label="Reference or refund reason" name="reason" />
    </DeskForm>
  </details>;
}

const orderTransitions: Partial<Record<Order["status"], string[]>> = {
  Pending: ["Rejected", "Cancelled"], Approved: ["Preparing", "Cancelled"], Preparing: ["Ready", "Cancelled"], Ready: ["Served"],
};
export function OrdersDesk() {
  const { data } = useHub();
  const kitchen = data.user.role === "Kitchen Staff";
  const [filter, setFilter] = useState(kitchen ? "Kitchen queue" : "Pending");
  const items = data.orders.filter(order => (filter === "All" || (filter === "Kitchen queue" ? ["Approved", "Preparing", "Ready"].includes(order.status) : order.status === filter)) &&
    (!kitchen || ["Approved", "Preparing", "Ready", "Served"].includes(order.status)));
  return <div className="stack">
    <div className="filter-row">{(kitchen ? ["Kitchen queue", "Served"] : ["All", "Pending", "Kitchen queue", "Approved", "Preparing", "Ready", "Served", "Rejected", "Cancelled"]).map(key =>
      <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{key}</button>)}</div>
    {items.length ? items.map(order => <article className="panel stack" key={order.id}>
      <div className="row-between row-wrap"><div><h2>{order.label}</h2><p>{order.name} · {dateLabel(order.created)}</p><small className="table-id">{order.id} · {order.person}</small></div><Status>{order.status}</Status></div>
      <div className="bill-lines">{order.items.map((item, index) => <div key={index}><span>{item.quantity} × {item.name}{item.variant ? ` · ${item.variant}` : ""}</span><strong>{money(item.quantity * item.price)}</strong></div>)}<div><span>Order total</span><strong>{money(order.total)}</strong></div></div>
      {order.notes && <p>Instructions · {order.notes}</p>}
      {order.approvedAt && <p>Approved {dateLabel(order.approvedAt)} by {data.admin.people.find(person => person.id === order.approvedBy)?.name || order.approvedBy}.</p>}
      {order.status === "Pending" && !kitchen && <details className="details"><summary>Review quantities and approve</summary>
        <DeskForm action="order.status" initial={{ id: order.id, status: "Approved" }} label="Approve and send to kitchen"
          prepare={values => ({ quantity: order.items.map((_, index) => values[`qty${index}`]) })}>
          <div className="form-grid">{order.items.map((item, index) => <Field key={index} label={item.name} name={`qty${index}`} type="number" min={0} max={item.quantity} defaultValue={item.quantity} required />)}</div>
        </DeskForm></details>}
      <div className="button-row">{(orderTransitions[order.status] || []).filter(next => !kitchen || ["Preparing", "Ready", "Served"].includes(next)).map(next => <DeskAction key={next}
        label={next === "Preparing" ? "Start preparing" : `Mark ${next.toLowerCase()}`} action="order.status" values={{ id: order.id, status: next }} danger={["Cancelled", "Rejected"].includes(next)} />)}
        {order.approvedAt && <Link className="button ghost small" href={`/receipt/kitchen-${order.id}`}>Kitchen ticket <ArrowUpRight size={15} /></Link>}
      </div>
    </article>) : <Empty>No orders match this queue.</Empty>}
  </div>;
}
