"use client";

import { useState } from "react";
import Link from "@virtux/shared/components/Link";
import { CalendarDays } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { OpenStatus } from "@virtux/shared/components/hub/Shell";
import { PriceList } from "@virtux/shared/components/hub/PriceList";
import { PageHeading, SectionHeading, ZoneCard, offered } from "@virtux/shared/components/hub/ui";
import { rateFor, type Setup } from "@virtux/shared/lib/cafe/model";

export default function ArenaPage() {
  const { data, ready } = useHub();
  const [setup, setSetup] = useState<Setup>("ps5");
  return <div className="site-width page">
    <PageHeading image="/arena/red-pc.webp" eyebrow={<OpenStatus desk="gaming" />} title={<>Gaming PCs and <i>P</i>S5 in Ranaghat</>}
      detail="Compare RTX gaming PCs with the PlayStation 5 lounge. Choose a setup based on your game, group size, and the time you want to play."
      action={<><Link href="/book" className="button primary"><CalendarDays size={17} /> Book a station</Link><a href="#prices" className="button ghost">Compare session prices</a></>} />
    <div className="arena-grid">{offered.map(type => {
      const stations = data.stations.filter(station => station.category === type && station.active);
      return <ZoneCard key={type} type={type} stations={stations} ready={ready} onPrices={() => setSetup(type === "pc" ? "pc" : "ps5")} rate={Math.min(...stations.map(station => rateFor(station, data.now, data.settings)))} />;
    })}</div>
    <section id="prices" className="section"><SectionHeading title={<>Compare <i>S</i>ession Prices</>} detail="Tap a setup, then see normal, hour basis, limited and unlimited prices one at a time." />
      <PriceList setup={setup} onSetup={setSetup} /></section>
    <section className="panel stack spaced"><h2>Which setup should you book?</h2><p>Choose a PC if you prefer a keyboard and mouse. For a controller session on a shared screen, choose PlayStation 5 and ask the desk which games and controller options are available for your group.</p><div className="button-row"><Link className="text-link" href="/pricing">Compare hourly rates and passes</Link><Link className="text-link" href="/visit-guide">Read the first-visit guide</Link></div></section>
  </div>;
}
