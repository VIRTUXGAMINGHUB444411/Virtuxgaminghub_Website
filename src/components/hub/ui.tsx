"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, CircleAlert, Coffee, Gamepad2, Gauge, Headset, Monitor, Users, Film } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { categories, money, type Category } from "@/lib/cafe/model";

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
export function SectionHeading({ eyebrow, title, detail, href, link }: { eyebrow?: string; title: ReactNode; detail?: string; href?: string; link?: string }) {
  return <div className="section-heading">
    <div>{eyebrow && <div className="eyebrow"><i />{eyebrow}</div>}<h2>{title}</h2>{detail && <p>{detail}</p>}</div>
    {href && <Link className="text-link" href={href}>{link || "View all"} <ArrowUpRight size={17} /></Link>}
  </div>;
}
export function PageHeading({ eyebrow, title, detail, action }: { eyebrow?: string; title: ReactNode; detail?: string; action?: ReactNode }) {
  return <header className="page-heading">
    <div>{eyebrow && <div className="eyebrow"><i />{eyebrow}</div>}<h1>{title}</h1>{detail && <p>{detail}</p>}</div>{action}
  </header>;
}
export function ZoneCard({ type, rate, online, disabled }: { type: Category; rate?: number; online?: number; disabled?: boolean }) {
  const Icon = categoryIcons[type];
  return <article className="zone-card">
    <div className="zone-image"><img src={categoryImages[type]} alt="" /><span className="zone-icon"><Icon size={20} /></span>
      {typeof online === "number" && <span className="status-pill floating"><i />{disabled ? "Offline" : `${online} available`}</span>}
    </div>
    <div className="zone-body"><h3>{categories[type]}</h3><p>{serviceDescriptions[type]}</p>
      <div className="zone-footer"><span>{rate !== undefined && !disabled ? <><strong>{money(rate)}</strong><small> / hour</small></> : "Ask at the desk"}</span>
        {!disabled && <Link href={`/book?category=${type}`} aria-label={`Book ${categories[type]}`} className="arrow-box"><ArrowUpRight size={19} /></Link>}
      </div>
    </div>
  </article>;
}
export function Status({ children }: { children: ReactNode }) {
  const name = String(children).toLowerCase();
  const tone = ["available", "approved", "confirmed", "paid", "running", "active", "served", "resolved", "completed", "enabled"].includes(name)
    ? "good" : ["cancelled", "offline", "rejected", "expired", "maintenance", "no-show", "disabled", "refunded"].includes(name)
    ? "dim" : "wait";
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
