"use client";

import Link from "@virtux/shared/components/Link";
import { Clock3, MapPin, QrCode } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { Menu } from "@virtux/shared/components/hub/Menu";
import { OpenStatus, clockLabel } from "@virtux/shared/components/hub/Shell";

export default function CafePage() {
  const { data: { settings } } = useHub();
  return <div className="site-width page">
    <header className="cafe-head">
      <div className="cafe-photos"><img src="/arena/red-bites.webp" alt="" /><img src="/arena/red-drinks.webp" alt="" /><img src="/arena/red-desserts.webp" alt="" /></div>
      <div className="cafe-title">
        <div><h1>VIRTUX <i>C</i>afé</h1><p>Coffee, mocktails, momos, burgers, desserts and squad combos</p></div>
        <div className="button-row"><a href="#menu" className="button primary">See the menu</a><Link href="/dine" className="button ghost"><QrCode size={17} /> Order from my account</Link></div>
      </div>
      <div className="cafe-facts"><OpenStatus desk="cafe" /><span><Clock3 size={15} /> {clockLabel(settings.open)} to {clockLabel(settings.close)}</span><a href={settings.maps} target="_blank" rel="noreferrer"><MapPin size={15} /> {settings.address.split(",")[0]}, Ranaghat</a></div>
    </header>
    <Menu />
  </div>;
}
