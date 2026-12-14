"use client";

import Link from "@virtux/shared/components/Link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, MessageCircle } from "lucide-react";
import {
  MEMBERSHIP_LIMITED_MONTHLY, MEMBERSHIP_LIMITED_WEEKLY, MEMBERSHIP_UNLIMITED, PC_SUBSCRIPTIONS, PRICING_RULES,
  PS5_DUO_SUBSCRIPTIONS, PS5_EXTRA_CONTROLLER_RATES, PS5_SUBSCRIPTIONS, type SubscriptionPack,
} from "@virtux/shared/data/pricingData";
import { categories, duration, money, rateFor, type Category } from "@virtux/shared/lib/cafe/model";
import { comingSoon } from "@virtux/shared/lib/services";
import { useHub } from "./client";
import { bookLink, categoryIcons, sessionPrices } from "./ui";

type Tier = "ps5" | "ps5Duo" | "pc";
const tiers: Partial<Record<Category, { key: Tier; label: string; packs: SubscriptionPack[] }[]>> = {
  ps5: [{ key: "ps5", label: "PS5 only", packs: PS5_SUBSCRIPTIONS }, { key: "ps5Duo", label: "With extra controller", packs: PS5_DUO_SUBSCRIPTIONS }],
  pc: [{ key: "pc", label: "Gaming PC", packs: PC_SUBSCRIPTIONS }],
};
const overtime: Partial<Record<Category, string>> = { ps5: PRICING_RULES.overtime.ps5, pc: PRICING_RULES.overtime.pc };

/** What the visitor has tapped: an hourly session goes to booking, anything else to a WhatsApp request. */
interface Pick { id: string; label: string; price: number; minutes?: number }

export function PriceList({ type, onType }: { type: Category; onType: (type: Category) => void }) {
  const { data, ready } = useHub();
  const [pick, setPick] = useState<Pick | null>(null);
  const [tierKey, setTierKey] = useState<Tier>("ps5");
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  useEffect(() => { setPick(null); }, [type]);
  const open = (["ps5", "pc", "pro", "sim", "group", "cinema", "vr"] as Category[]).filter(key => data.stations.some(station => station.active && station.category === key));
  const stations = data.stations.filter(station => station.active && station.category === type);
  if (!stations.length) return null;
  const hourly = sessionPrices(stations[0], Math.min(...stations.map(station => rateFor(station, data.now, data.settings))));
  const tier = tiers[type]?.find(entry => entry.key === tierKey) ?? tiers[type]?.[0];
  const limited = tier && (period === "weekly" ? MEMBERSHIP_LIMITED_WEEKLY : MEMBERSHIP_LIMITED_MONTHLY)[tier.key];
  const setup = tier?.key === "ps5Duo" ? `${categories[type]} + 1 extra controller` : categories[type];
  const first = hourly.find(([minutes]) => minutes === 60) ?? hourly[0];
  const chosen: Pick = pick ?? { id: `h${first[0]}`, label: duration(first[0]), price: first[1], minutes: first[0] };
  const ask = `https://wa.me/${data.settings.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi VIRTUX Gaming, I’d like the ${chosen.label} for ${setup} (${money(chosen.price)}).`)}`;
  const free = stations.filter(station => station.status === "Available").length;
  const action = chosen.minutes && !comingSoon ? <Link className="button primary" href={bookLink(type, chosen.minutes)}><CalendarDays size={16} /> Book this</Link> :
    <a className="button primary" href={ask} target="_blank" rel="noreferrer"><MessageCircle size={16} /> {chosen.minutes ? "Book on WhatsApp" : "Get this"}</a>;
  const option = (entry: Pick, name: string, detail?: React.ReactNode) => <button type="button" key={entry.id} className="price" aria-pressed={chosen.id === entry.id} onClick={() => setPick(entry)}>
    <span>{name}</span><strong>{money(entry.price)}</strong>{detail && <small>{detail}</small>}</button>;

  return <div className="price-layout">
    <div className="price-main">
      <div className="filter-row price-tabs" aria-label="Setup">{open.map(key => { const Icon = categoryIcons[key];
        return <button type="button" key={key} aria-pressed={type === key} onClick={() => onType(key)}><Icon size={16} /> {categories[key]}</button>; })}</div>

      <section className="price-group"><h3>Play by the hour</h3>
        <div className="price-grid">{hourly.map(([minutes, price]) => option({ id: `h${minutes}`, label: duration(minutes), price, minutes }, duration(minutes)))}</div>
        {type === "cinema" && <p className="fine">{PRICING_RULES.movieRules}</p>}
        {overtime[type] && <p className="fine">Running over: {overtime[type]}.</p>}
      </section>

      {type === "ps5" && <section className="price-group"><h3>Extra controller</h3>
        <dl className="addon">{PS5_EXTRA_CONTROLLER_RATES.map(rate => <div key={rate.duration}><dt>{rate.duration}</dt><dd>+{money(rate.price)}</dd></div>)}</dl>
        <p className="fine">Ask for it at the counter. It’s added to your bill there, not to the online booking total. Running over: {PRICING_RULES.overtime.ps5Controller}.</p>
      </section>}

      {tier && limited && <>
        {tiers[type]!.length > 1 && <div className="filter-row price-switch" aria-label="Controllers">{tiers[type]!.map(entry => <button type="button" key={entry.key} aria-pressed={tier.key === entry.key} onClick={() => { setTierKey(entry.key); setPick(null); }}>{entry.label}</button>)}</div>}
        <section className="price-group"><h3>Hour packs{tiers[type]!.length > 1 && <small>{tier.label}</small>}</h3>
          <div className="price-grid">{tier.packs.map(pack => option({ id: `p${tier.key}${pack.hours}`, label: `${pack.hours} hour pack`, price: pack.price }, `${pack.hours} hours`,
            <>{pack.oldPrice > pack.price && <><s>{money(pack.oldPrice)}</s> </>}{money(Math.round(pack.price / pack.hours))}/hr</>))}</div></section>
        <section className="price-group"><div className="row-between row-wrap"><h3>Memberships{tiers[type]!.length > 1 && <small>{tier.label}</small>}</h3>
          <div className="filter-row price-switch" aria-label="Membership period">{(["weekly", "monthly"] as const).map(key => <button type="button" key={key} aria-pressed={period === key} onClick={() => { setPeriod(key); setPick(null); }}>{key === "weekly" ? "Weekly" : "Monthly"}</button>)}</div></div>
          <div className="price-grid">
            {limited.map(entry => option({ id: `m${period}${tier.key}${entry.hoursPerDay}`, label: `${period} membership, ${entry.hoursPerDay}h a day`, price: entry.price }, `${entry.hoursPerDay}h a day`, `${entry.totalHours} hours`))}
            {option({ id: `u${period}${tier.key}`, label: `${period} unlimited membership`, price: MEMBERSHIP_UNLIMITED[period][tier.key] }, "Unlimited", period === "weekly" ? "7 days" : "30 days")}
          </div>
          <p className="fine">Hours a day: {PRICING_RULES.limitedDisclaimer}</p>
          <p className="fine">Unlimited: {PRICING_RULES.unlimitedDisclaimer}</p>
        </section>
      </>}
    </div>
    <aside className="panel stack sticky-card price-pick" aria-live="polite">
      {ready && <span className={`status-pill ${free ? "good" : "dim"}`}><i />{free ? `${free} of ${stations.length} free now` : "All in play"}</span>}
      <div><h3>{chosen.minutes ? categories[type] : setup}</h3><p>{chosen.label.charAt(0).toUpperCase() + chosen.label.slice(1)}</p></div>
      <strong className="ticket-total">{money(chosen.price)}</strong>
      {action}
      <p className="inline-small">{chosen.minutes && comingSoon ? "Tell us the day and time, and we’ll confirm your seat." : chosen.minutes ? "Next you pick the day, start time and station." : "We’ll set it up on your player account at the counter."}</p>
      {!chosen.minutes && !comingSoon && <Link className="text-link" href={bookLink(type)}>Book by the hour instead <ArrowRight size={15} /></Link>}
    </aside>
    <div className="float-bar price-bar glass"><span>{money(chosen.price)}<small>{categories[type]}, {chosen.label}</small></span>{action}</div>
  </div>;
}
