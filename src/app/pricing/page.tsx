"use client";
import Link from "@virtux/shared/components/Link";
import { ArrowRight, CalendarDays, MessageCircle } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { Empty, PageHeading, SectionHeading, bookLink, categoryIcons, sessionPrices } from "@virtux/shared/components/hub/ui";
import { categories, duration, money, rateFor, type Category } from "@virtux/shared/lib/cafe/model";

export default function PricingPage() {
  const { data } = useHub();
  const { settings } = data;
  const plans = data.plans.filter(plan => plan.active);
  // Stations of one category that cost the same share a row.
  const rows = (["ps5", "pc", "pro", "sim", "group", "cinema", "vr"] as Category[]).flatMap(type => {
    const groups = new Map<string, typeof data.stations>();
    for (const station of data.stations.filter(entry => entry.active && entry.category === type)) {
      const key = JSON.stringify([station.rate, station.weekend, station.peak, station.promo, station.packages, station.minimum, station.maximum]);
      groups.set(key, [...(groups.get(key) ?? []), station]);
    }
    return [...groups.values()].map(stations => ({ type, stations, split: groups.size > 1 }));
  });
  const ask = (name: string) => `https://wa.me/${settings.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi VIRTUX Gaming, I’d like the ${name}.`)}`;
  return <div className="site-width page">
    <PageHeading image="/arena/red-console.webp" title={<>More <i>P</i>laytime.</>} detail="Play by the hour, or take a pass and keep coming back. Pick a price and you’re one step from your seat."
      action={<><a href="#passes" className="button primary">See passes</a><a href="#hourly" className="button ghost">Hourly rates</a></>} />
    <section id="passes"><SectionHeading title={<>Gaming <i>P</i>asses.</>} detail="Message us to reserve a pass. It’s activated on your player account at the counter." />
      {plans.length ? <div className="pass-grid">{plans.map(plan => <article className="plan-card" key={plan.id}>
        <div className="eyebrow"><span>{plan.kind}</span><span>{plan.days} {plan.days === 1 ? "day" : "days"}</span></div>
        <h3>{plan.name}</h3>
        <p className="plan-for">{duration(plan.minutes)} on {plan.category ? categories[plan.category] : "any setup"}, up to {duration(plan.daily)} a day. {plan.terms}</p>
        <div className="plan-stub"><div className="row-between"><strong className="plan-price">{money(plan.price)}</strong>{plan.minutes > 0 && <small>{money(Math.round(plan.price / plan.minutes * 60))}<br />per hour</small>}</div>
          <a className="button light" href={ask(plan.name)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Get this pass</a></div>
      </article>)}</div> : <Empty link="/book" action="Book by the hour">There are no active passes right now.</Empty>}
    </section>
    <section className="section" id="hourly"><SectionHeading title={<>By the <i>H</i>our.</>} detail="Your final price reflects the station, day and time you choose." />
      <div className="rate-board">{rows.map(({ type, stations, split }) => {
        const Icon = categoryIcons[type], station = stations[0];
        const changes = [station.weekend > 0 && `Weekends ${money(station.weekend)}/hr`, station.peak > 0 && `Peak ${money(station.peak)}/hr`, station.promo > 0 && `Offer ${money(station.promo)}/hr`].filter(Boolean);
        return <div className="rate-row" key={station.id}>
          <div className="rate-name"><Icon /><div><h3>{split ? station.name : categories[type]}</h3><p>{changes.join(" · ") || `${stations.length} ${stations.length === 1 ? "station" : "stations"}`}</p></div></div>
          <div className="rate-times">{sessionPrices(station, rateFor(station, data.now, settings)).map(([minutes, price]) => <Link key={minutes} href={bookLink(type, minutes)}><span>{duration(minutes)}</span><strong>{money(price)}</strong></Link>)}</div>
          <Link className="button ghost" href={bookLink(type)} aria-label={`Book ${categories[type]}`}>Book <ArrowRight size={15} /></Link>
        </div>; })}</div>
      {settings.happy > 0 && <p className="fine">Standard rates currently include a {settings.happy}% discount.</p>}
      <p className="fine"><Link className="text-link" href="/arena#prices"><CalendarDays size={16} /> Hour packs, memberships and extra controllers</Link></p>
    </section>
  </div>;
}
