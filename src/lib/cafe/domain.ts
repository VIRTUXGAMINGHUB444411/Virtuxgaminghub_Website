import { db, digest, id, ownProfile, profile, secret } from "./db";
import {
  allowed, categories, indiaDate, indiaTime, isLive, money, orderBilled, paid, rateFor,
  type Booking, type Data, type Invoice, type Ledger, type Person, type Session, type Snapshot, type Station,
} from "./model";

export class CafeError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export function requireValue(condition: unknown, message: string, status?: number): asserts condition {
  if (!condition) throw new CafeError(message, status);
}
export type Input = Record<string, unknown>;
export function str(input: Input, key: string, max = 250) {
  const value = input[key] ?? "";
  requireValue(typeof value === "string" && value.length <= max, `Enter a valid ${key}.`);
  return value.trim();
}
export function num(input: Input, key: string, min: number, max: number, whole = true) {
  const raw = input[key];
  const value = typeof raw === "number" || (typeof raw === "string" && raw.trim()) ? Number(raw) : NaN;
  requireValue(Number.isFinite(value) && value >= min && value <= max && (!whole || Number.isInteger(value)), `Enter ${key} between ${min} and ${max}.`);
  return value;
}
export function flag(input: Input, key: string) { return input[key] === true || input[key] === "on"; }
export const round = (value: number) => Math.round(value * 100) / 100;
export const minute = 60000;
export const day = 86400000;
export function find<T extends { id: string }>(entries: T[], key: string, label: string) {
  const entry = entries.find(value => value.id === key);
  requireValue(entry, `${label} could not be found.`, 404);
  return entry;
}
export function notice(data: Data, person: string, text: string, now: number) {
  if (person && data.settings.notifications) data.notices.unshift({ id: id("N"), person, text, created: now, read: false });
}
export function staffNotice(data: Data, area: string, text: string, now: number) {
  data.people.filter(entry => entry.active && allowed(entry, area) && (area !== "orders" || entry.role !== "Kitchen Staff")).forEach(entry => notice(data, entry.id, text, now));
}
export function audit(data: Data, actor: string, action: string, detail: string, now: number) {
  data.audit.unshift({ id: id("LOG"), actor, action, detail, created: now });
}
export function ledger(data: Data, person: Person, kind: Ledger["kind"], delta: number, reason: string, actor: string, now: number, source?: string) {
  if (kind === "Minutes") {
    requireValue(person.minutes + delta >= 0, "There are insufficient wallet minutes.");
    person.minutes += delta;
    if (delta > 0 && !source) person.purchased += delta;
  }
  if (kind === "Stamps") person.stamps += delta;
  data.ledger.unshift({ id: id("L"), person: person.id, kind, delta, reason, actor, created: now, source });
}
export function finish(data: Data, session: Session, status: Session["status"], now: number) {
  session.status = status;
  session.finished = status === "Expired" ? session.end : now;
  if (session.booking) {
    const booking = data.bookings.find(entry => entry.id === session.booking);
    if (booking?.status === "Checked in") booking.status = status === "Cancelled" ? "Cancelled" : "Completed";
  }
  db().prepare("DELETE FROM qr_access WHERE source = ?").run(session.id);
  notice(data, session.person, status === "Expired" ? `Your session at ${session.label} has expired.` : `Your session at ${session.label} is ${status.toLowerCase()}.`, now);
}
export function sweep(data: Data, now: number) {
  for (const session of data.sessions) {
    if (session.status !== "Running") continue;
    const left = session.end - now;
    if (left <= 0) {
      finish(data, session, "Expired", now);
      audit(data, "System", "Session expired", session.id, now);
      continue;
    }
    const threshold = [5, 15].find(value => left <= value * minute && !session.reminders.includes(value));
    if (threshold && (threshold === 5 || !session.reminders.includes(5))) {
      session.reminders.push(threshold);
      notice(data, session.person, `${threshold} minutes or less remain at ${session.label}.`, now);
      if (threshold === 5) staffNotice(data, "sessions", `${session.label} has 5 minutes or less remaining.`, now);
    }
  }
  for (const entry of data.memberships) {
    if (entry.status !== "Active" || entry.expires > now + day) continue;
    const expired = entry.expires <= now;
    const message = expired ? `${entry.name} has expired (${entry.id}).` : `${entry.name} expires within 24 hours (${entry.id}).`;
    if (!data.notices.some(notice => notice.person === entry.person && notice.text === message)) notice(data, entry.person, message, now);
  }
}
export const activeBooking = (booking: Booking) => ["Pending", "Confirmed", "Checked in"].includes(booking.status);
export const overlaps = (start: number, end: number, nextStart: number, nextEnd: number) => start < nextEnd && end > nextStart;
export const usable = (station: Station) => station.active && !station.maintenance;
export function slotAvailable(data: Data, station: Station, start: number, minutes: number, now: number, ignoreBooking = "", ignoreSession = "") {
  const end = start + minutes * minute;
  return usable(station) && !data.bookings.some(booking => booking.id !== ignoreBooking && booking.station === station.id &&
    activeBooking(booking) && overlaps(start, end, booking.start, booking.start + booking.minutes * minute)) &&
    !data.sessions.some(session => session.id !== ignoreSession && session.station === station.id && isLive(session) &&
      overlaps(start, end, now, session.status === "Paused" ? now + (session.remaining || 0) : session.end));
}
export function bookingPrice(data: Data, station: Station, start: number, minutes: number, discount = 0) {
  const rate = rateFor(station, start, data.settings);
  const packageRate = rate === station.rate ? station.packages?.[minutes] : undefined;
  return round((packageRate ?? rate * minutes / 60) * (100 - discount) / 100);
}
export function stationStatus(data: Data, station: Station, now: number) {
  if (!station.active) return "Offline";
  if (station.maintenance) return "Maintenance";
  if (data.sessions.some(session => session.station === station.id && isLive(session))) return "In use";
  if (data.bookings.some(booking => booking.station === station.id && activeBooking(booking) && booking.start <= now && booking.start + booking.minutes * minute > now)) return "Reserved";
  return "Available";
}
export function snapshot(data: Data, user: Person | null, now: number): Snapshot {
  const can = (...areas: string[]) => areas.some(area => allowed(user, area));
  const owns = (entry: { person: string }) => !!user && entry.person === user.id;
  const staff = !!user && user.role !== "Customer" && !user.mustReset;
  const view = <T extends { person: string }>(entries: T[], ...areas: string[]) => staff && can(...areas) ? entries : entries.filter(owns);
  return {
    now, settings: data.settings, user: user ? ownProfile(user) : null,
    permissions: staff ? ["dashboard", "stations", "sessions", "customers", "bookings", "menu", "orders", "wallet", "memberships", "pricing", "billing", "loyalty", "feedback", "staff", "reports", "qr", "settings", "audit"].filter(area => can(area)) : [],
    stations: data.stations.map(station => ({ ...station, status: stationStatus(data, station, now) })),
    products: staff && can("menu", "pricing") ? data.products : data.products.filter(entry => !entry.archived),
    plans: staff && can("memberships", "pricing") ? data.plans : data.plans.filter(entry => entry.active),
    bookings: view(data.bookings, "bookings", "sessions", "billing", "customers", "reports"),
    sessions: view(data.sessions, "sessions", "billing", "customers", "reports"),
    dining: view(data.dining, "qr", "billing").map(({ code: _, ...entry }) => entry),
    orders: view(data.orders, "orders", "billing", "customers", "menu", "reports").filter(entry => user?.role !== "Kitchen Staff" || orderBilled(entry)),
    memberships: view(data.memberships, "memberships", "customers", "sessions", "reports"),
    invoices: view(data.invoices, "billing", "customers", "reports"),
    transactions: view(data.transactions, "billing", "customers", "reports"),
    ledger: view(data.ledger, "wallet", "loyalty", "customers", "memberships", "reports"),
    notices: user ? data.notices.filter(owns).slice(0, 100) : [],
    reviews: staff && can("feedback", "reports") ? data.reviews.map(entry => entry.name === "Anonymous" && !owns(entry) ? { ...entry, person: "" } : entry) : data.reviews.filter(review => review.public || owns(review)).map(review => owns(review) ? review : { ...review, person: "" }),
    ...(staff ? { admin: {
      people: data.people.filter(entry => entry.role === "Customer"
        ? can("customers", "sessions", "bookings", "wallet", "memberships", "loyalty", "billing", "reports", "qr")
        : can("staff")).map(entry => can("customers", "staff") ? profile(entry) : {
          ...profile(entry), email: "", phone: "", birthday: "", photo: "", address: "", notes: "", shift: "",
        }),
      audit: can("audit") ? data.audit.slice(0, 1000) : [],
      expenses: can("reports", "billing") ? data.expenses : [],
    } } : {}),
  };
}
export function customer(data: Data, key: string) {
  const entry = find(data.people, key, "Customer");
  requireValue(entry.role === "Customer" && entry.active, "Choose an active customer.");
  return entry;
}
export function durationInput(input: Input, station: Station) {
  return num(input, "minutes", station.minimum, station.maximum);
}
export function bookingStart(input: Input, data: Data, minutes: number, now: number) {
  const dayText = str(input, "date", 10), time = str(input, "time", 5);
  requireValue(/^\d{4}-\d{2}-\d{2}$/.test(dayText) && /^\d{2}:\d{2}$/.test(time), "Choose a booking date and time.");
  const start = Date.parse(`${dayText}T${time}:00+05:30`);
  requireValue(Number.isFinite(start) && indiaDate(start) === dayText && indiaTime(start) === time &&
    start >= now - minute && start < now + data.settings.bookingDays * day, "Choose a valid future booking within the reservation window.");
  const end = start + minutes * minute;
  requireValue(indiaDate(end) === dayText && time >= data.settings.open && indiaTime(end) <= data.settings.close &&
    !data.settings.holidays.split(",").map(date => date.trim()).includes(dayText), "This slot is outside café opening hours.");
  return start;
}
export function invoiceStamps(data: Data, invoice: Invoice, now: number, actor: string) {
  if (!invoice.stampThreshold || !invoice.stampSpend) return;
  const amount = paid(invoice, data.transactions);
  const eligible = invoice.total ? round(invoice.stampSpend * Math.min(1, amount / invoice.total)) : 0;
  const fullyPaidOnce = data.ledger.some(entry => entry.source === invoice.id && entry.kind === "Stamps");
  const desired = amount >= invoice.total || fullyPaidOnce
    ? Math.floor(eligible / invoice.stampThreshold) * invoice.stampPurchase : 0;
  const previous = data.ledger.filter(entry => entry.source === invoice.id && entry.kind === "Stamps").reduce((sum, entry) => sum + entry.delta, 0);
  const gain = desired - previous;
  const entry = data.people.find(person => person.id === invoice.person);
  if (!gain || !entry) return;
  ledger(data, entry, "Stamps", gain, gain > 0 ? "Eligible paid purchase" : "Refund adjustment", actor, now, invoice.id);
  notice(data, entry.id, gain > 0 ? `You earned ${gain} stamp${gain === 1 ? "" : "s"} on ${invoice.id}.` : `Your stamp balance changed after a refund on ${invoice.id}.`, now);
  if (gain > 0 && entry.stamps >= data.settings.rewardSize && entry.stamps - gain < data.settings.rewardSize) notice(data, entry.id, "A loyalty reward is ready to redeem.", now);
}
export function authorizeStation(data: Data, user: Person, stationId: string, now: number) {
  const station = find(data.stations, stationId, "Station");
  requireValue(usable(station) && station.qr, "Ordering has been disabled for this station.", 403);
  const session = data.sessions.find(entry => entry.person === user.id && entry.station === station.id && isLive(entry));
  requireValue(session, "You need an active session at this station.", 403);
  return session;
}
export function grantQr(data: Data, user: Person, source: string, now: number, until: number) {
  const token = secret();
  db().prepare("DELETE FROM qr_access WHERE expires <= ?").run(now);
  db().prepare("INSERT INTO qr_access VALUES (?, ?, ?, ?)").run(digest(token), user.id, source, Math.min(until, now + data.settings.qrMinutes * minute));
  return token;
}
export function validImage(value: string) {
  return !value || /^\/(?!\/)[a-z0-9/_ .-]+$/i.test(value) || /^https:\/\//i.test(value) || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}
export function category(input: Input, key = "category", optional = false) {
  const value = str(input, key);
  requireValue((optional && !value) || Object.hasOwn(categories, value), "Choose a valid gaming category.");
  return value as keyof typeof categories;
}
