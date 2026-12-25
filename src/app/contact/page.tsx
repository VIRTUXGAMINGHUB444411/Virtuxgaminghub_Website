"use client";

import { opening } from "@virtux/shared/lib/services";
import { cafeContact } from "@virtux/shared/lib/contact";
import Link from "@virtux/shared/components/Link";
import { ArrowUpRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { PageHeading } from "@virtux/shared/components/hub/ui";

export default function ContactPage() {
  const { data: { now, settings } } = useHub();
  return <div className="site-width page"><PageHeading title={<>Find VIRTUX in <i>R</i>anaghat</>} detail={settings.address}
    action={<a className="button primary" href={cafeContact.maps} target="_blank" rel="noreferrer"><MapPin size={17} /> Open Google Maps <ArrowUpRight size={16} /></a>} />
    <div className="cards-three">
      <section className="panel stack"><h2><Clock3 size={21} /> Opening hours</h2><strong>{settings.open} – {settings.close} IST</strong><p>{settings.holidays ? `Closed on ${settings.holidays}.` : now > 0 && now < opening ? "Open daily from 1 January 2027." : "Open daily."}</p></section>
      <section className="panel stack"><h2><Phone size={21} /> Call or WhatsApp</h2><a className="text-link" href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a>
        <a className="text-link" href={`https://wa.me/${settings.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">Message the café <ArrowUpRight size={16} /></a></section>
      <section className="panel stack"><h2><Mail size={21} /> Email the team</h2><a className="text-link" style={{ overflowWrap: "anywhere", display: "block" }} href={`mailto:${cafeContact.email}`}>{cafeContact.email}</a><Link href="/feedback" className="text-link">Send feedback <ArrowUpRight size={16} /></Link></section>
    </div>
    <section className="panel stack spaced"><h2>Plan a visit</h2><p>Look for the VIRTUX shield near Brojoballav Mandir in Ghotokpara. For a group visit, contact the desk with your date, time, and the number of people who want to play.</p><Link href="/visit-guide" className="text-link">First-visit guide <ArrowUpRight size={16} /></Link></section>
    <section className="panel stack spaced"><h2>Café policies</h2><div><strong>Booking changes</strong><p>{settings.cancellation}</p></div><div><strong>Terms</strong><p>{settings.terms}</p></div><div><strong>Privacy</strong><p>{settings.privacy}</p></div><Link href="/policies" className="text-link">Read the full café, refund and privacy policies <ArrowUpRight size={16} /></Link></section>
  </div>;
}
