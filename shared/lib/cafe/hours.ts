import { indiaDate, indiaTime, type Data, type OfferView, type Plan, type PopupView, type Settings, type Station } from "./model";

/** The two things players can do online: book gaming, and order food. */
export type Desk = "gaming" | "cafe";
export const deskNames: Record<Desk, string> = { gaming: "Gaming bookings", cafe: "Café orders" };
export const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export interface DayHours { open: string; close: string; off: boolean }
/**
 * How one desk takes requests. "auto" follows the week. "open" and "closed" are the staff's own timer,
 * like a delivery app's "go offline for an hour": when `until` passes, the desk goes back to the week.
 * `until` 0 means the choice lasts until staff change it.
 */
export interface DeskHours { mode: "auto" | "open" | "closed"; until: number; days: DayHours[] }
export interface DeskState { open: boolean; soon: boolean; label: string; /** When this answer changes by itself, if known. */ next: number }

const minute = 60000;
export function deskHours(settings: Settings, desk: Desk): DeskHours {
  const saved = settings[desk];
  const days = Array.from({ length: 7 }, (_, day) => ({ open: settings.open, close: settings.close, off: false, ...saved?.days?.[day] }));
  return { mode: saved?.mode ?? "auto", until: saved?.until ?? 0, days };
}
const clockLabel = (time: string) => {
  const [hour, minutes] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minutes).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};
const at = (now: number) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(now);
/** The India time of day `time` on the day that is `days` after `now`'s. */
function moment(now: number, days: number, time: string) {
  const date = indiaDate(now + days * 86400000);
  return Date.parse(`${date}T${time}:00+05:30`);
}
const weekday = (now: number) => new Date(now + 330 * minute).getUTCDay();
const holiday = (settings: Settings, now: number) => settings.holidays.split(",").map(value => value.trim()).includes(indiaDate(now));

/** Whether staff marked the weekday of `time` as closed for this desk. Players cannot reserve such a day in advance either. */
export const dayOff = (settings: Settings, desk: Desk, time: number) => deskHours(settings, desk).days[weekday(time)].off;
/** Whether one desk takes requests now. Before the master switch is on, nothing does. */
export function deskState(settings: Settings, desk: Desk, now: number): DeskState {
  if (!settings.launched) return { open: false, soon: true, label: "Coming soon", next: 0 };
  const hours = deskHours(settings, desk);
  if (hours.mode !== "auto" && (!hours.until || hours.until > now)) {
    const open = hours.mode === "open";
    return { open, soon: false, next: hours.until, label: open ? (hours.until ? `Open until ${at(hours.until)}` : "Open now") : (hours.until ? `Paused until ${at(hours.until)}` : "Closed for now") };
  }
  const today = hours.days[weekday(now)], time = indiaTime(now);
  if (!today.off && !holiday(settings, now) && time >= today.open && time < today.close)
    return { open: true, soon: false, label: `Open until ${clockLabel(today.close)}`, next: moment(now, 0, today.close) };
  for (let ahead = 0; ahead <= 7; ahead++) {
    const when = now + ahead * 86400000, day = hours.days[weekday(when)];
    if (day.off || holiday(settings, when) || (ahead === 0 && time >= day.open)) continue;
    const opens = moment(now, ahead, day.open);
    return { open: false, soon: false, next: opens, label: `Opens ${ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : weekdays[weekday(when)]} at ${clockLabel(day.open)}` };
  }
  return { open: false, soon: false, label: "Closed", next: 0 };
}

/** What everything costs right now, so the website never shows an old price. */
export interface PublicPrices { plans: Plan[]; stations: Station[]; settings: Pick<Settings, "controller" | "peakStart" | "peakEnd" | "happy"> }
export const publicPrices = ({ settings: { controller, peakStart, peakEnd, happy }, plans, stations }: Pick<Data, "settings" | "plans" | "stations">): PublicPrices =>
  ({ plans: plans.filter(entry => entry.active), stations, settings: { controller, peakStart, peakEnd, happy } });
/** The short public answer the website asks for. It carries no personal data. */
export function publicStatus(settings: Settings, now: number, offers: OfferView[] = [], popup: PopupView | null = null, prices?: PublicPrices) {
  const { launched = false, maintenance = false, holidays, open, close } = settings;
  return { now, offers, popup, prices, settings: { launched, maintenance, holidays, open, close, gaming: deskHours(settings, "gaming"), cafe: deskHours(settings, "cafe") } };
}
export type PublicStatus = ReturnType<typeof publicStatus>;
