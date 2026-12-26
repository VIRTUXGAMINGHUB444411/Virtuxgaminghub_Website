"use client";

import Link from "@virtux/shared/components/Link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, CalendarDays, Clock3, Gamepad2, Hourglass, Infinity as Endless, MessageCircle, Monitor, Plus, Timer } from "lucide-react";
import { PRICING_RULES } from "@virtux/shared/data/pricingData";
import { duration, endlessDays, money, planPeriods, planSections, rateFor, setupCategory, setups, type Plan, type PlanPeriod, type PlanSection, type Setup, validFor } from "@virtux/shared/lib/cafe/model";
import { standardController } from "@virtux/shared/lib/cafe/seed";
import { comingSoon } from "@virtux/shared/lib/services";
import { useHub } from "./client";
import { Empty, bookLink, sessionPrices } from "./ui";

type Section = "normal" | PlanSection;
const sections: { key: Section; label: string; detail: string; Icon: typeof Timer }[] = [
  { key: "normal", label: "Normal pricing", detail: "Pay for one session", Icon: Timer },
  { key: "hours", label: planSections.hours, detail: "Buy hours, play any day", Icon: Hourglass },
  { key: "limited", label: planSections.limited, detail: "Fixed hours every day", Icon: Clock3 },
  { key: "unlimited", label: planSections.unlimited, detail: "No daily hour limit", Icon: Endless },
];
const setupIcons: Record<Setup, ReactNode> = { ps5: <Gamepad2 size={24} />, ps5Duo: <><Gamepad2 size={24} /><Plus size={14} /><Gamepad2 size={24} /></>, pc: <Monitor size={24} /> };
const hoursText = (hours: number) => `${hours} ${hours === 1 ? "hour" : "hours"}`;

/** What the visitor has tapped: a normal session goes to booking, anything else to a WhatsApp request. */
interface Choice { id: string; name: string; label: string; price: number; minutes?: number; detail?: ReactNode }

/** Setup first, then the way of paying, then weekly or monthly. Only one group of prices is on screen at a time. */
export function PriceList({ setup, onSetup }: { setup: Setup; onSetup: (setup: Setup) => void }) {
  const { data, ready } = useHub();
  const [section, setSection] = useState<Section>("normal");
  const [period, setPeriod] = useState<PlanPeriod>("Weekly");
  const [picked, setPicked] = useState("");
  useEffect(() => { setPicked(""); }, [setup, section, period]);
  const stationsOf = (key: Setup) => data.stations.filter(station => station.active && station.category === setupCategory[key]);
  const controller = data.settings.controller ?? standardController;
  const normal = (key: Setup): Choice[] => {
    const stations = stationsOf(key);
    if (!stations.length) return [];
    return sessionPrices(stations[0], Math.min(...stations.map(station => rateFor(station, data.now, data.settings)))).flatMap(([minutes, price]) => {
      const extra = key === "ps5Duo" ? controller[minutes] : 0;
      return extra === undefined ? [] : [{ id: `n${minutes}`, name: minutes < 60 ? `${minutes} minutes` : minutes % 60 ? duration(minutes) : hoursText(minutes / 60), label: `${duration(minutes)} session`, price: price + extra, minutes,
        detail: key === "ps5Duo" ? `PS5 ${money(price)} + controller ${money(extra)}` : undefined }];
    });
  };
  const open = (Object.keys(setups) as Setup[]).filter(key => stationsOf(key).length);
  if (!open.length) return null;
  const current = open.includes(setup) ? setup : open[0], timed = section === "limited" || section === "unlimited";
  const plans = section === "normal" ? [] : data.plans.filter(plan => plan.active && plan.setup === current && plan.section === section && (!timed || plan.kind === period)).sort((a, b) => a.minutes - b.minutes);
  const planChoice = (plan: Plan): Choice => {
    const total = plan.minutes / 60, was = plan.oldPrice && plan.oldPrice > plan.price ? <><s>{money(plan.oldPrice)}</s> </> : null;
    return plan.section === "hours" ? { id: plan.id, name: hoursText(total), label: `${total} hour pack`, price: plan.price, detail: <>{was}{money(Math.round(plan.price / total))}/hr{plan.days < endlessDays && ` · ${validFor(plan.days)}`}</> }
      : plan.section === "limited" ? { id: plan.id, name: `${hoursText(plan.daily / 60)} a day`, label: `${period.toLowerCase()} membership, ${hoursText(plan.daily / 60)} a day`, price: plan.price, detail: <>{was}{hoursText(total)} in total{plan.days !== planPeriods[period] && ` · ${validFor(plan.days)}`}</> }
      : { id: plan.id, name: `Unlimited, ${period.toLowerCase()}`, label: `${period.toLowerCase()} unlimited membership`, price: plan.price, detail: <>{was}{validFor(plan.days)}</> };
  };
  const choices = section === "normal" ? normal(current) : plans.map(planChoice);
  const chosen = choices.find(entry => entry.id === picked) ?? (section === "normal" ? choices.find(entry => entry.minutes === 60) : undefined) ?? choices[0];
  const terms = [...new Set(plans.map(plan => plan.terms).filter(Boolean))];
  const stations = stationsOf(current), free = stations.filter(station => station.status === "Available").length;
  const ask = chosen && `https://wa.me/${data.settings.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi VIRTUX Gaming, I’d like the ${chosen.label} for ${setups[current]} (${money(chosen.price)}).`)}`;
  const action = chosen && (chosen.minutes && !comingSoon ? <Link className="button primary" href={bookLink(setupCategory[current], chosen.minutes)}><CalendarDays size={16} /> Book this</Link>
    : <a className="button primary" href={ask} target="_blank" rel="noreferrer"><MessageCircle size={16} /> {chosen.minutes ? "Book on WhatsApp" : "Get this"}</a>);
  const { label: title } = sections.find(entry => entry.key === section)!;

  return <div className="price-layout">
    <div className="price-main">
      <div className="price-setups" role="group" aria-label="Setup">{open.map(key => { const from = Math.min(...normal(key).map(entry => entry.price));
        return <button type="button" key={key} aria-pressed={key === current} onClick={() => onSetup(key)}><span className="price-setup-icon">{setupIcons[key]}</span><b>{setups[key]}</b>{Number.isFinite(from) && <small>From {money(from)}</small>}</button>; })}</div>
      <div className="price-sections" role="group" aria-label={`Kinds of price for ${setups[current]}`}>{sections.map(({ key, label, detail, Icon }) =>
        <button type="button" key={key} aria-pressed={key === section} onClick={() => setSection(key)}><Icon size={18} /><span><b>{label}</b><small>{detail}</small></span></button>)}</div>

      <section className="price-group" aria-live="polite"><div className="row-between row-wrap"><h3>{title}<small>{setups[current]}</small></h3>
        {timed && <div className="filter-row price-switch" role="group" aria-label="Membership period">{(Object.keys(planPeriods) as PlanPeriod[]).map(key => <button type="button" key={key} aria-pressed={key === period} onClick={() => setPeriod(key)}>{key}</button>)}</div>}</div>
        {choices.length ? <div className="price-grid">{choices.map(entry => <button type="button" key={entry.id} className="price" aria-pressed={entry.id === chosen?.id} onClick={() => setPicked(entry.id)}>
          <span>{entry.name}</span><strong>{money(entry.price)}</strong>{entry.detail && <small>{entry.detail}</small>}</button>)}</div> : <Empty>There is nothing in this section right now.</Empty>}
        {section === "normal" && <p className="fine">Running over: {current === "pc" ? PRICING_RULES.overtime.pc : PRICING_RULES.overtime.ps5}.{current === "ps5Duo" && ` The extra controller adds ${PRICING_RULES.overtime.ps5Controller}.`}</p>}
        {section === "normal" && current === "ps5Duo" && <p className="fine">Ask for the extra controller at the counter. It is added to your bill there, not to the online booking total.</p>}
        {terms.map(text => <p className="fine" key={text}>{text}</p>)}
      </section>
    </div>
    {chosen && <aside className="panel stack sticky-card price-pick" aria-live="polite">
      {ready && <span className={`status-pill ${free ? "good" : "dim"}`}><i />{free ? `${free} of ${stations.length} free now` : "All in play"}</span>}
      <div><h3>{setups[current]}</h3><p>{chosen.label.charAt(0).toUpperCase() + chosen.label.slice(1)}</p></div>
      <strong className="ticket-total">{money(chosen.price)}</strong>
      {action}
      <p className="inline-small">{chosen.minutes && comingSoon ? "Tell us the day and time, and we’ll confirm your seat." : chosen.minutes ? "Next you pick the day, start time and station." : "We’ll set it up on your player account at the counter."}</p>
      {!chosen.minutes && !comingSoon && <Link className="text-link" href={bookLink(setupCategory[current])}>Book by the hour instead <ArrowRight size={15} /></Link>}
    </aside>}
    {chosen && <div className="float-bar price-bar glass"><span>{money(chosen.price)}<small>{setups[current]}, {chosen.label}</small></span>{action}</div>}
  </div>;
}
