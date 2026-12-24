"use client";

import { useState } from "react";
import Link from "@virtux/shared/components/Link";
import { CalendarDays } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { OpenStatus } from "@virtux/shared/components/hub/Shell";
import { PriceList } from "@virtux/shared/components/hub/PriceList";
import { PageHeading, SectionHeading, ZoneCard, offered } from "@virtux/shared/components/hub/ui";
import { rateFor, type Category } from "@virtux/shared/lib/cafe/model";

export default function ArenaPage() {
  const { data, ready } = useHub();
  const [setup, setSetup] = useState<Category>("ps5");
  return <div className="site-width page">
    <PageHeading image="/arena/red-pc.webp" eyebrow={<OpenStatus desk="gaming" />} title={<>Pick your <i>S</i>ide.</>}
      detail="Six gaming PCs or the PlayStation 5 lounge. Compare the setups, check the prices and choose your seat."
      action={<><Link href="/book" className="button primary"><CalendarDays size={17} /> Book a station</Link><a href="#prices" className="button ghost">See all prices</a></>} />
    <div className="arena-grid">{offered.map(type => {
      const stations = data.stations.filter(station => station.category === type && station.active);
      return <ZoneCard key={type} type={type} stations={stations} ready={ready} onPrices={() => setSetup(type)} rate={Math.min(...stations.map(station => rateFor(station, data.now, data.settings)))} />;
    })}</div>
    <section id="prices" className="section"><SectionHeading title={<>Every <i>P</i>rice.</>} detail="Choose a setup, tap what suits you and see the price." />
      <PriceList type={setup} onType={setSetup} /></section>
  </div>;
}
