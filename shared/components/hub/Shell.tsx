"use client";

import Link from "@virtux/shared/components/Link";
import { comingSoon, opening, service } from "@virtux/shared/lib/services";
import { usePathname } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3, Coffee, Gamepad2, Gift, Map, MapPin, QrCode, Ticket, UserRound } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Desk } from "@virtux/shared/lib/cafe/hours";
import { useDesk, useHub } from "./client";
import { OfferStrip } from "./OfferStrip";
import { WebsitePopup } from "./WebsitePopup";
import { indiaDate, indiaTime } from "@virtux/shared/lib/cafe/model";
import dynamic from "next/dynamic";

// Only the website draws the logo in 3D, so the other services never download three.js.
const Logo3D = dynamic(() => import("../Logo3D").then(module => module.Logo3D), { ssr: false, loading: () => <img src="/icon-64.png" alt="" className="logo-3d" /> });

const nav = [["/#map", "Map"], ["/arena", "Gaming"], ["/pricing", "Passes"], ["/cafe", "Café"], ["/rewards", "Rewards"]];
const dock = [
  { href: "/arena", label: "Gaming", Icon: Gamepad2 }, { href: "/pricing", label: "Passes", Icon: Ticket },
  { href: "/book", label: "Book", Icon: CalendarDays },
  { href: "/cafe", label: "Café", Icon: Coffee }, { href: "/rewards", label: "Rewards", Icon: Gift },
];
// Pages with their own task keep the visitor on it instead of closing with a booking banner.
const focused = ["/coming-soon", "/sign-in", "/sign-out", "/account"];
const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const clockLabel = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};
export function Brand({ name, logo }: { name: string; logo: string }) {
  return <Link className="brand" href="/" aria-label={`${name} home`}>
    <span className="brand-symbol">{service === "www" ? <Logo3D /> : <img src={logo === "/logo.png" || !logo ? "/icon-64.png" : logo} alt="" />}</span>
    <span className="brand-type">{name === "VIRTUX Gaming" ? <>VIRTUX<small>GAMING</small></> : name}</span>
  </Link>;
}
export function MainNav({ links, current }: { links: string[][]; current: string }) {
  const bar = useRef<HTMLElement>(null);
  const [lens, setLens] = useState({ left: 0, width: 0 });
  // One glass lens slides between the links, so it is measured from the selected one.
  useSafeLayoutEffect(() => {
    const measure = () => {
      const link = bar.current?.querySelector<HTMLElement>(".selected");
      setLens(previous => link ? { left: link.offsetLeft, width: link.offsetWidth } : { ...previous, width: 0 });
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(bar.current!);
    return () => resize.disconnect();
  }, [current]);
  return <nav className="site-nav" aria-label="Main navigation" ref={bar}>
    <span className="nav-lens" aria-hidden="true" style={{ width: lens.width, transform: `translateX(${lens.left}px)`, opacity: lens.width ? 1 : 0 }} />
    {links.map(([href, title]) => <Link key={href} href={href} aria-current={href === current ? "page" : undefined} className={href === current ? "selected" : ""}>{title}</Link>)}
  </nav>;
}
export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, online } = useHub();
  const { settings, user } = data;
  const beforeOpening = service === "www" && data.now > 0 && data.now < opening;
  if (pathname === "/") return <>{service === "www" && <><WebsitePopup /><div className="offer-top"><OfferStrip /></div></>}<main id="main" className="experience-home">{children}</main></>;
  // The public website does not read the session, so its button opens the app, which asks for a sign-in if needed.
  const account = service === "www" || user?.role === "Customer" ? "/dashboard" : user ? "/admin" : "/login";
  const accountLabel = comingSoon ? "Login" : service === "www" ? "My account" : !user ? "Sign in" : user.role === "Customer" ? "Account" : "Staff desk";
  return <>
    {service === "www" && <WebsitePopup />}
    <header className="site-header">
      {service === "www" && <OfferStrip />}
      <div className="nav-bar glass">
        <Brand name={settings.name} logo={settings.logo} />
        <MainNav links={nav} current={pathname} />
        <div className="nav-actions">
          <Link className="nav-account nav-map" href="/#map" aria-label="Back to the map"><Map size={19} /></Link>
          <Link className="nav-account" href={account} aria-label={accountLabel}><UserRound size={18} /><span>{accountLabel}</span></Link>
          <Link className="button primary" href="/book">Book a station</Link>
        </div>
      </div>
      {!online && <p className="connection-warning glass" role="status">The live café service is reconnecting.</p>}
      {settings.banner && <div className="site-announcement glass">{settings.banner}</div>}
    </header>
    <main id="main" key={pathname}>{children}</main>
    {!focused.some(path => pathname.startsWith(path)) && <div className="site-width"><section className="last-call">
      <img src="/arena/red-hero.webp" alt="" loading="lazy" />
      <div><h2>Press <i>S</i>tart.</h2><p>{settings.address.split(",").slice(0, 1)}, Ranaghat · {beforeOpening ? "Opening 1 January 2027, 10:00 AM" : `${clockLabel(settings.open)} to ${clockLabel(settings.close)}`}</p></div>
      <div className="button-row"><Link className="button light" href="/book"><CalendarDays size={17} /> Book a station</Link><a className="button ghost" href={settings.maps} target="_blank" rel="noreferrer"><MapPin size={17} /> Directions</a></div>
    </section></div>}
    <footer className="site-footer"><div className="site-width">
      {service === "www" && <div className="footer-sticker" aria-hidden="true"><Logo3D kind="sticker" /></div>}
      <div className="footer-grid">
        <div><Brand name={settings.name} logo={settings.logo} /><p>Gaming, good food and time with your squad in Ranaghat.</p></div>
        <div><strong>Explore</strong><Link href="/arena">Gaming arena</Link><Link href="/book">Book a station</Link><Link href="/pricing">Rates & passes</Link><Link href="/cafe">{comingSoon ? "Café" : "Café menu"}</Link><Link href="/rewards">Rewards</Link><Link href="/gallery">Gallery</Link></div>
        <div><strong>At the café</strong>{!comingSoon && <><Link href="/dine"><QrCode size={15} /> Table ordering</Link><Link href="/dashboard">Player dashboard</Link></>}<Link href="/feedback">Leave feedback</Link><Link href="/about">About VIRTUX</Link></div>
        <div><strong>Find us</strong><p><MapPin size={16} /> {settings.address}</p><p><Clock3 size={16} /> {clockLabel(settings.open)} – {clockLabel(settings.close)}{beforeOpening && ", from 1 January 2027"}</p><a href={settings.maps} target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={15} /></a>{settings.social && <a href={settings.social} target="_blank" rel="noreferrer">Social media <ArrowUpRight size={15} /></a>}</div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.name}</span><Link href="/policies">Policies, refunds & privacy</Link><Link href="/contact">Contact</Link></div>
    </div></footer>
    <nav className="site-dock glass" aria-label="Quick navigation">
      {dock.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={href === pathname ? "page" : undefined} className={href === "/book" ? "dock-book" : href === pathname ? "selected" : ""}><Icon size={20} />{label}</Link>)}
    </nav>
  </>;
}
export function OpenStatus({ desk }: { desk?: Desk }) {
  const { data } = useHub(), live = useDesk(desk ?? "cafe");
  if (desk && data.settings.launched) return <span className={`status-pill ${live.open ? "good" : "dim"}`}><i />{live.label}</span>;
  if (service === "www" && data.now && data.now < opening) return <span className="status-pill wait"><i />Opening 1 January 2027</span>;
  const date = indiaDate(data.now), time = indiaTime(data.now);
  const open = !!data.now && time >= data.settings.open && time < data.settings.close && !data.settings.holidays.split(",").map(value => value.trim()).includes(date);
  return <span className={`status-pill ${open ? "good" : "dim"}`}><i />{data.now ? (open ? "Open now" : "Currently closed") : "Check opening hours"}</span>;
}

/** Runs on every page of the website until staff switch the café on. */
export function LaunchCountdown({ className = "" }: { className?: string }) {
  const { data } = useHub();
  const [now, setNow] = useState(0);
  useEffect(() => { const tick = () => setNow(Date.now()); tick(); const clock = window.setInterval(tick, 1000); return () => clearInterval(clock); }, []);
  if (service !== "www" || data.settings.launched || !now) return null;
  const left = Math.max(0, Math.floor((opening - now) / 1000));
  const parts = [[Math.floor(left / 86400), "d"], [Math.floor(left / 3600) % 24, "h"], [Math.floor(left / 60) % 60, "m"], [left % 60, "s"]] as const;
  return <div className={`launch-bar glass ${className}`} role="timer" aria-label="Time left until VIRTUX Gaming opens">
    <span>{left ? "Opening 1 January 2027 · 10 AM" : "Opening very soon"}</span>
    {left > 0 && <b>{parts.map(([value, unit]) => `${String(value).padStart(2, "0")}${unit}`).join(" ")}</b>}
  </div>;
}
