"use client";

import type { ReactNode } from "react";
import { Gift, MapPin, MessageCircle, Phone } from "lucide-react";
import { opening } from "@virtux/shared/lib/services";
import Link from "@virtux/shared/components/Link";
import { useHub } from "@virtux/shared/components/hub/client";
import { clockLabel } from "@virtux/shared/components/hub/Shell";
import { PageHeading } from "@virtux/shared/components/hub/ui";
import { useCountdown } from "./useCountdown";

function Countdown() {
  const { left, parts } = useCountdown();
  return <section className="panel opening">
    <div className="opening-date"><h2>{left === 0 ? "The day is here." : "Opening 1 January 2027"}</h2><p>10:00 AM, VIRTUX Gaming, Ranaghat</p></div>
    {left !== 0 && <div className="countdown" role="timer" aria-label="Time left until 1 January 2027, 10:00 AM">
      {parts.map(({ name, value }) => <div key={name}><strong>{value}</strong><span>{name}</span></div>)}</div>}
    <p className="surprise"><Gift size={22} /><span><strong>A big surprise is waiting that day.</strong> Come by and find out what it is.</span></p>
  </section>;
}

export function ComingSoon({ image, title = <>Coming <i>S</i>oon.</>, detail, message }: { image: string; title?: ReactNode; detail: string; message: string }) {
  const { data: { now, settings } } = useHub();
  return <div className="site-width page">
    <PageHeading image={image} title={title} detail={detail}
      action={<><a className="button primary" href={`https://wa.me/${settings.phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Message us on WhatsApp</a>
        <Link className="button ghost" href="/pricing">See prices</Link></>} />
    <Countdown />
    <section className="panel stack spaced"><h2>Find us</h2>
      <p>{settings.address}</p><p>{clockLabel(settings.open)} to {clockLabel(settings.close)}, every day{now > 0 && now < opening && " from 1 January 2027"}</p>
      <div className="button-row row-wrap"><a className="button ghost" href={`tel:${settings.phone.replace(/\s/g, "")}`}><Phone size={16} /> {settings.phone}</a>
        <a className="button ghost" href={settings.maps} target="_blank" rel="noreferrer"><MapPin size={16} /> Directions</a></div>
    </section>
  </div>;
}
