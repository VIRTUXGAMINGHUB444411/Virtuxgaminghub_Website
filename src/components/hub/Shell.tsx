"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3, MapPin, Menu, QrCode, UserRound, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useHub } from "./client";
import { indiaDate, indiaTime } from "@/lib/cafe/model";

const nav = [
  ["/", "Home"], ["/arena", "Gaming"], ["/pricing", "Pricing"], ["/cafe", "Café menu"], ["/rewards", "Rewards"],
];
const displayName = (name: string) => name === "Virtux Gaming Hub" ? "Vertex Gaming" : name;
export function Brand({ name, logo }: { name: string; logo: string }) {
  return <Link className="brand" href="/" aria-label={displayName(name)}>
    <span className="brand-symbol"><img src={logo === "/logo.png" || !logo ? "/icon-64.png" : logo} alt="" /></span>
    <span className="brand-type">{displayName(name) === "Vertex Gaming" ? <>VERTEX<small>GAMING</small></> : name}</span>
  </Link>;
}
export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, online } = useHub();
  const { settings, user } = data;
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  if (pathname === "/") return <main id="main" className="experience-home">{children}</main>;
  if (pathname === "/admin" || pathname.startsWith("/receipt/")) return <>{children}</>;
  const hours = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
  };
  return <>
    <header className="site-header"><div className="site-width nav-inner">
      <Brand name={settings.name} logo={settings.logo} />
      <nav className={open ? "site-nav open" : "site-nav"} aria-label="Main navigation">
        {nav.map(([href, title]) => <Link key={href} href={href} className={(href === pathname || (href === "/arena" && pathname === "/gallery")) ? "selected" : ""}>{title}</Link>)}
      </nav>
      <div className="nav-actions">
        <Link className="nav-account" href={user ? (user.role === "Customer" ? "/dashboard" : "/admin") : "/login"}><UserRound size={17} /><span>{user ? (user.role === "Customer" ? "My account" : "Staff desk") : "Sign in"}</span></Link>
        <Link className="button primary header-book" href="/book"><CalendarDays size={16} /> Book a station</Link>
        <button type="button" className="icon-button mobile-menu" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={21} /> : <Menu size={21} />}</button>
      </div>
    </div></header>
    {!online && <p className="connection-warning" role="status">The live café service is reconnecting.</p>}
    {settings.banner && <div className="site-announcement">{settings.banner}</div>}
    <main id="main">{children}</main>
    <footer className="site-footer"><div className="site-width">
      <div className="footer-grid">
        <div><Brand name={settings.name} logo={settings.logo} /><p>Gaming, good food and time with your squad in Ranaghat.</p></div>
        <div><strong>Explore</strong><Link href="/arena">Gaming arena</Link><Link href="/gallery">Gallery</Link><Link href="/book">Book a station</Link><Link href="/pricing">Rates & passes</Link><Link href="/cafe">Café menu</Link></div>
        <div><strong>At the café</strong><Link href="/dine"><QrCode size={15} /> Table ordering</Link><Link href="/dashboard">Player dashboard</Link><Link href="/feedback">Leave feedback</Link><Link href="/admin">Staff access</Link></div>
        <div><strong>Find us</strong><p><MapPin size={16} /> {settings.address}</p><p><Clock3 size={16} /> {hours(settings.open)} – {hours(settings.close)}</p><a href={settings.maps} target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={15} /></a>{settings.social && <a href={settings.social} target="_blank" rel="noreferrer">Social media <ArrowUpRight size={15} /></a>}</div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {displayName(settings.name)}</span><Link href="/contact">Contact & café policies</Link></div>
    </div></footer>
  </>;
}
export function OpenStatus() {
  const { data } = useHub();
  const date = indiaDate(data.now), time = indiaTime(data.now);
  const open = !!data.now && time >= data.settings.open && time < data.settings.close && !data.settings.holidays.split(",").map(value => value.trim()).includes(date);
  return <span className={`status-pill ${open ? "good" : "dim"}`}><i />{data.now ? (open ? "Open now" : "Currently closed") : "Check opening hours"}</span>;
}
