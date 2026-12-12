"use client";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, CreditCard } from "lucide-react";
import { useHub } from "@/components/hub/client";
import { Empty, PageHeading, SectionHeading, categoryIcons } from "@/components/hub/ui";
import { categories, duration, money } from "@/lib/cafe/model";

export default function PricingPage() {
  const { data } = useHub();
  const order = ["pc", "pro", "ps5", "sim", "group", "cinema", "vr"];
  const stations = data.stations.filter(entry => entry.active).sort((left, right) => order.indexOf(left.category) - order.indexOf(right.category));
  return <div className="site-width page">
    <PageHeading eyebrow="Rates & memberships" title={<>PLAN YOUR <em>PLAYTIME.</em></>} detail="Compare hourly rates and passes. Your booking quote reflects the station, date and time you choose."
      action={<Link href="/book" className="button primary"><CalendarDays size={16} /> Check a slot</Link>} />
    <div className="panel"><div className="panel-title"><h2>Gaming station rates</h2><CreditCard size={20} className="accent" /></div>
      <div className="table-wrap"><table><thead><tr><th>Station</th><th>Standard / hr</th><th>Weekend / hr</th><th>Peak / hr</th><th>Offer / hr</th><th>Standard packages</th><th>Minimum</th></tr></thead>
        <tbody>{stations.map(station => { const Icon = categoryIcons[station.category]; return <tr key={station.id}>
          <td><Link className="text-link" href={`/book?category=${station.category}`}><Icon size={16} /> {station.name}</Link></td>
          <td>{money(station.rate)}</td><td>{station.weekend ? money(station.weekend) : "Standard"}</td><td>{station.peak ? money(station.peak) : "Standard"}</td>
          <td>{station.promo ? money(station.promo) : "—"}</td><td>{Object.entries(station.packages || {}).map(([minutes, rate]) => `${duration(Number(minutes))} ${money(rate)}`).join(" · ") || "—"}</td><td>{duration(station.minimum)}</td></tr>; })}</tbody></table></div>
      {data.settings.happy > 0 && <p className="spaced">Standard rates currently include a {data.settings.happy}% discount.</p>}
    </div>
    <section className="section" id="passes"><SectionHeading eyebrow="Daily, weekly & monthly" title={<>GAMING <em>PASSES.</em></>} detail="Pass validity and included gaming minutes are tracked separately. Ask at the counter to activate a pass." />
      {!data.plans.filter(plan => plan.active).length && <Empty>There are no active passes right now.</Empty>}
      <div className="cards-three">{data.plans.filter(plan => plan.active).map(plan => <article className="plan-card" key={plan.id}>
        <div className="eyebrow"><i /> {plan.kind}</div><h3>{plan.name}</h3><strong className="plan-price">{money(plan.price)}</strong>
        <p><Clock3 size={15} /> {duration(plan.minutes)} included · {plan.days} {plan.days === 1 ? "day" : "days"} valid</p>
        <p>{plan.category ? categories[plan.category] : "Any category"} · up to {duration(plan.daily)} per day</p>
        <p className="inline-small">{plan.terms}</p><Link href="/contact" className="text-link">Ask about this pass <ArrowUpRight size={15} /></Link>
      </article>)}</div>
    </section>
    <Link className="text-link spaced" href="/cafe">See food and beverage prices <ArrowUpRight size={17} /></Link>
  </div>;
}
