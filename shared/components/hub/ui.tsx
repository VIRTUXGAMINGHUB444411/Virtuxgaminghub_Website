"use client";

import Link from "@virtux/shared/components/Link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, CircleAlert, Coffee, Gamepad2, Gauge, Headset, Monitor, Users, Film } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { categories, duration, money, type Category, type Station } from "@virtux/shared/lib/cafe/model";

/** The setups the café offers, in the order they are shown. */
export const offered: Category[] = ["ps5", "pc"];
export const categoryIcons = { pc: Monitor, pro: Monitor, ps5: Gamepad2, sim: Gauge, vr: Headset, group: Users, cinema: Film };
export const categoryImages: Record<Category, string> = {
  pc: "/arena/red-pc.webp", pro: "/arena/red-pc.webp", ps5: "/arena/red-console.webp", sim: "/arena/red-racing.webp",
  vr: "/arena/red-hero.webp", group: "/arena/red-console.webp", cinema: "/arena/red-hero.webp",
};
export const menuImages = { drinks: "/arena/red-drinks.webp", snacks: "/arena/red-bites.webp", cakes: "/arena/red-desserts.webp", combos: "/arena/red-bites.webp" };
export const menuNames = { drinks: "Drinks", snacks: "Bites", cakes: "Desserts", combos: "Combos" };
export const serviceDescriptions: Record<Category, string> = {
  pc: "RTX rigs, high-refresh monitors and mechanical keyboards for ranked nights and LAN sessions.",
  pro: "RTX 4070 and flagship 4090 rigs built for high frame rates and demanding games.",
  ps5: "4K displays and DualSense controllers for EA FC, Tekken, Spider-Man and more.",
  sim: "A Logitech G29 force-feedback wheel, pedals and a dedicated racing seat.",
  vr: "Virtual reality station. Check the arena page for live availability.",
  group: "Local multiplayer with room for your squad and a second controller.",
  cinema: "A private lounge with a 150-inch screen and Dolby surround sound.",
};
export function SectionHeading({ title, detail, href, link }: { title: ReactNode; detail?: string; href?: string; link?: string }) {
  return <div className="section-heading">
    <div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
    {href && <Link className="text-link" href={href}>{link || "View all"} <ArrowUpRight size={17} /></Link>}
  </div>;
}
/** Titles open with one script capital, e.g. <>Pick your <i>S</i>ide</>, like the home journey. */
export function PageHeading({ eyebrow, title, detail, action, image }: { eyebrow?: ReactNode; title: ReactNode; detail?: string; action?: ReactNode; image?: string }) {
  if (image) return <header className="page-heading hero">
    <img className="hero-image" src={image} alt="" />
    <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{detail && <p>{detail}</p>}{action && <div className="button-row">{action}</div>}</div>
  </header>;
  return <header className="page-heading">
    <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{detail && <p>{detail}</p>}</div>{action}
  </header>;
}
export const bookLink = (type: Category, minutes?: number) => `/book?category=${type}${minutes ? `&minutes=${minutes}` : ""}`;
/** Session lengths and prices shared by a category, so each one can link straight to booking. */
export function sessionPrices(station: Station, hourly: number) {
  const prices = new Map<number, number>();
  if (station.minimum <= 60) prices.set(60, hourly);
  for (const [minutes, price] of Object.entries(station.packages || {})) {
    if (Number(minutes) >= station.minimum && Number(minutes) <= station.maximum) prices.set(Number(minutes), price);
  }
  return [...prices].sort((left, right) => left[0] - right[0]);
}
export function ZoneCard({ type, stations, rate, ready, onPrices }: { onPrices: () => void; type: Category; stations: (Station & { status: string })[]; rate: number; ready: boolean }) {
  const Icon = categoryIcons[type];
  const free = stations.filter(station => station.status === "Available").length;
  return <article className={`zone-card ${["pro", "group"].includes(type) ? "mirror" : ""} ${["group", "cinema", "vr"].includes(type) ? "compact" : ""}`}>
    <img src={categoryImages[type]} alt="" />
    <div className="zone-top"><span className="zone-icon"><Icon size={20} /></span>
      {(ready || !stations.length) && <Status tone={free ? "good" : "dim"}>{!stations.length ? "Not open yet" : free ? `${free} of ${stations.length} free now` : "All in play"}</Status>}</div>
    <div className="zone-body"><h2>{categories[type]}</h2><p>{stations.length ? serviceDescriptions[type] : "Ask at the desk about the virtual reality station."}</p>
      {stations.length > 0 && <div className="time-chips" aria-label={`Book ${categories[type]} by session length`}>
        {sessionPrices(stations[0], rate).map(([minutes, price]) => <Link key={minutes} href={bookLink(type, minutes)}>{duration(minutes)} <span>{money(price)}</span></Link>)}</div>}
      {stations.length > 0 && <div className="zone-foot"><span className="zone-price"><strong>{money(rate)}</strong> / hour<a href="#prices" onClick={onPrices} aria-label={`All prices for ${categories[type]}`}>All prices</a></span>
        <Link href={bookLink(type)} className="button primary" aria-label={`Book ${categories[type]}`}>Book now <ArrowRight size={16} /></Link></div>}
    </div>
  </article>;
}
export function Status({ children, tone: given }: { children: ReactNode; tone?: "good" | "wait" | "dim" }) {
  const name = String(children).toLowerCase();
  const tone = given ?? (["available", "approved", "confirmed", "paid", "running", "active", "served", "resolved", "completed", "enabled"].includes(name)
    ? "good" : ["cancelled", "offline", "rejected", "expired", "maintenance", "no-show", "disabled", "refunded"].includes(name)
    ? "dim" : "wait");
  return <span className={`status-pill ${tone}`}><i />{children}</span>;
}
export function Note({ error, message }: { error?: string; message?: string }) {
  if (!error && !message) return null;
  return <div className={`notice ${error ? "error" : ""}`} role={error ? "alert" : "status"}>{error ? <CircleAlert size={17} /> : <Check size={17} />}{error || message}</div>;
}
export function Empty({ children, link, action }: { children: ReactNode; link?: string; action?: string }) {
  return <div className="empty"><Coffee size={22} /><p>{children}</p>{link && <Link href={link} className="text-link">{action} <ArrowRight size={15} /></Link>}</div>;
}
export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="field"><span>{label}</span><input {...props} /></label>;
}
export function Select({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="field"><span>{label}</span><span className="select-wrap"><select {...props}>{children}</select><ChevronDown size={15} /></span></label>;
}
export function TextArea({ label, name, defaultValue, required, maxLength = 1600 }: { label: string; name: string; defaultValue?: string; required?: boolean; maxLength?: number }) {
  return <label className="field"><span>{label}</span><textarea name={name} defaultValue={defaultValue} required={required} maxLength={maxLength} rows={3} /></label>;
}
export function Toggle({ label, name, value }: { label: string; name: string; value?: boolean }) {
  return <label className="toggle"><input type="checkbox" name={name} defaultChecked={value} />{label}</label>;
}
export function GameCategoryOptions({ any }: { any?: boolean }) {
  return <>{any && <option value="">All categories</option>}{Object.entries(categories).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</>;
}
