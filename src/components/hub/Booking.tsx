"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { api, formValues, useHub, useSubmit } from "./client";
import { Empty, Field, GameCategoryOptions, Note, PageHeading, Select, TextArea, Toggle } from "./ui";
import { categories, duration, indiaDate, indiaTime, money, type Category } from "@/lib/cafe/model";

interface Slot { id: string; name: string; total: number; minimum: number; maximum: number }

export default function BookingScreen() {
  const { data, ready, run } = useHub();
  const search = useSearchParams();
  const existing = data.bookings.find(entry => entry.id === search.get("edit") && entry.person === data.user?.id);
  const preset = search.get("category") as Category;
  const [category, setCategory] = useState<Category>(Object.hasOwn(categories, preset || "") ? preset : "pc");
  const [date, setDate] = useState(search.get("date") || "");
  const [time, setTime] = useState(search.get("time") || "17:00");
  const [minutes, setMinutes] = useState(Number(search.get("minutes")) || 60);
  const [station, setStation] = useState(search.get("station") || "");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [warning, setWarning] = useState("");
  const [checking, setChecking] = useState(false);
  const [reference, setReference] = useState("");
  const form = useSubmit();
  const existingId = existing?.id;
  useEffect(() => {
    if (existing) {
      setDate(indiaDate(existing.start)); setTime(indiaTime(existing.start)); setMinutes(existing.minutes);
      setCategory(data.stations.find(entry => entry.id === existing.station)?.category ?? "pc");
      setStation(existing.station);
    }
    // Reset only when opening a different reservation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingId]);
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setChecking(true);
    setWarning("");
    const params = new URLSearchParams({ availability: "1", category, date, time, minutes: String(minutes), ...(existingId ? { exclude: existingId } : {}) });
    void api<{ stations: Slot[] }>(`/api/cafe?${params}`).then(result => {
      if (cancelled) return;
      setSlots(result.stations);
      setStation(previous => result.stations.some(slot => slot.id === previous) ? previous : result.stations[0]?.id || "");
    }).catch(error => {
      if (cancelled) return;
      setWarning(error.message);
      setSlots([]);
    }).finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, [category, date, time, minutes, existingId, data.user?.id]);
  const returnPath = `/book?${new URLSearchParams({ category, date, time, minutes: String(minutes), station })}`;
  const quote = slots.find(entry => entry.id === station);
  const today = data.now ? indiaDate(data.now) : undefined;
  const selectedUser = data.user?.role === "Customer" ? data.user : null;
  return <div className="site-width page">
    <PageHeading eyebrow="Reservations" title={existing ? <>RESCHEDULE <em>YOUR SLOT.</em></> : <>BOOK YOUR <em>STATION.</em></>}
      detail="Choose your setup, check availability and request a reservation. The café will confirm it in your player dashboard." />
    {reference ? <div className="panel stack"><Note message={`Reservation ${reference} has been sent to the café.`} /><Link className="text-link" href="/dashboard">View my bookings <ArrowRight size={16} /></Link></div> :
      <form className="booking-layout" onSubmit={async event => {
        const values = formValues(event);
        const result = await form.submit(() => run<{ id: string }>(existing ? "booking.edit" : "booking.create", { ...values, id: existing?.id, category, date, time, minutes, station }));
        if (typeof result === "object" && result) setReference(result.id);
      }}>
        <div className="stack">
          <section className="panel stack"><h2><CalendarDays size={22} /> Choose a session</h2>
            <div className="form-grid">
              <Select label="Gaming category" value={category} onChange={event => setCategory(event.target.value as Category)}><GameCategoryOptions /></Select>
              <Field label="Duration in minutes" type="number" min={5} max={1440} step={5} value={minutes || ""} onChange={event => setMinutes(Number(event.target.value))} required />
              <Field label="Date" type="date" min={today} value={date} onChange={event => setDate(event.target.value)} required />
              <Field label="Time (IST)" type="time" value={time} onChange={event => setTime(event.target.value)} required />
            </div>
            <div><h3 className="inline-small">Available stations</h3><div className="spaced">
              {!date ? <Empty>Choose a date to see available stations.</Empty> : checking ? <p>Checking available stations…</p> : warning ? <Note error={warning} /> :
                slots.length ? <div className="steps-radio">{slots.map(slot => <label key={slot.id}>
                  <input type="radio" name="station-choice" value={slot.id} checked={station === slot.id} onChange={() => setStation(slot.id)} /><span>{slot.name}</span><strong>{money(slot.total)}</strong>
                </label>)}</div> : <Empty>No stations are available for this slot. Try a different time, duration or setup.</Empty>}
            </div></div>
          </section>
          <section className="panel stack"><h2>Player details</h2>
            {selectedUser ? <><strong>{selectedUser.name}</strong><Field label="Contact number" name="phone" type="tel" defaultValue={existing?.phone || selectedUser.phone} required />
              <TextArea label="Booking notes" name="notes" defaultValue={existing?.notes} maxLength={500} /></> :
              <p>{ready ? "Sign in with your player account to submit the booking." : "Checking your player account…"}</p>}
          </section>
        </div>
        <aside className="panel stack sticky-card"><h2>Booking summary</h2><div className="bill-lines">
          <div><span>Experience</span><strong>{categories[category]}</strong></div><div><span>Duration</span><strong>{minutes ? duration(minutes) : "—"}</strong></div>
          <div><span>Station</span><strong>{quote?.name || "—"}</strong></div>
          <div><span>Total</span><strong className="accent">{quote ? money(quote.total) : "—"}</strong></div>
        </div>
          {data.settings.advance > 0 && <Toggle name="advance" label={quote ? `Request an advance payment of ${money(quote.total * data.settings.advance / 100)}` : "Ask about paying an advance"} />}
          <Note error={form.error} />
          {selectedUser ? <button className="button primary" disabled={!quote || checking || form.busy}>{existing ? "Request reschedule" : "Request booking"} <ArrowRight size={16} /></button> :
            <Link className="button primary" href={`/login?next=${encodeURIComponent(returnPath)}`}>Sign in to book <ArrowRight size={16} /></Link>}
          <p className="inline-small"><Clock3 size={15} /> {data.settings.cancellation}</p>
        </aside>
      </form>}
  </div>;
}
