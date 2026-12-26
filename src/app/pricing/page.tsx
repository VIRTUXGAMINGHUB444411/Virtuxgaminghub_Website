"use client";
import { useState } from "react";
import Link from "@virtux/shared/components/Link";
import { CalendarDays, MessageCircle } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { PriceList } from "@virtux/shared/components/hub/PriceList";
import { PageHeading, SectionHeading } from "@virtux/shared/components/hub/ui";
import { categories, duration, money, type Setup } from "@virtux/shared/lib/cafe/model";

export default function PricingPage() {
  const { data } = useHub();
  const { settings } = data;
  const [setup, setSetup] = useState<Setup>("ps5");
  // Everything on the price sheet is in the list above; these are the café's own extra passes.
  const special = data.plans.filter(plan => plan.active && !plan.section);
  const ask = (name: string) => `https://wa.me/${settings.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi VIRTUX Gaming, I’d like the ${name}.`)}`;
  return <div className="site-width page">
    <PageHeading image="/arena/red-console.webp" title={<>Gaming Prices and <i>P</i>asses in Ranaghat</>} detail="Choose PS5, PS5 with an extra controller, or PC. Then see normal, hour basis, limited and unlimited prices one at a time."
      action={<><a href="#passes" className="button primary">See prices</a>{special.length > 0 && <a href="#special" className="button ghost">Special passes</a>}</>} />
    <section id="passes"><SectionHeading title={<>Pick your <i>S</i>etup</>} detail="Tap a setup, then the way you want to pay." />
      <PriceList setup={setup} onSetup={setSetup} />
      {settings.happy > 0 && <p className="fine">Standard rates currently include a {settings.happy}% discount.</p>}
      <p className="fine"><Link className="text-link" href="/arena"><CalendarDays size={16} /> Compare the gaming setups</Link></p>
    </section>
    {special.length > 0 && <section className="section" id="special"><SectionHeading title={<>Special <i>P</i>asses</>} detail="Message us to reserve a pass. It’s activated on your player account at the counter." />
      <div className="pass-grid">{special.map(plan => <article className="plan-card" key={plan.id}>
        <div className="eyebrow"><span>{plan.kind}</span><span>{plan.days} {plan.days === 1 ? "day" : "days"}</span></div>
        <h3>{plan.name}</h3>
        <p className="plan-for">{duration(plan.minutes)} on {plan.category ? categories[plan.category] : "any setup"}, up to {duration(plan.daily)} a day. {plan.terms}</p>
        <div className="plan-stub"><div className="row-between"><strong className="plan-price">{money(plan.price)}</strong>{plan.minutes > 0 && <small>{money(Math.round(plan.price / plan.minutes * 60))}<br />per hour</small>}</div>
          <a className="button light" href={ask(plan.name)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Get this pass</a></div>
      </article>)}</div>
    </section>}
  </div>;
}
