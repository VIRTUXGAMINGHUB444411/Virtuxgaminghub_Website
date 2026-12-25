"use client";

import Link from "@virtux/shared/components/Link";
import { ArrowUpRight, Coffee, Gamepad2 } from "lucide-react";
import { useHub } from "@virtux/shared/components/hub/client";
import { PageHeading } from "@virtux/shared/components/hub/ui";
import dynamic from "next/dynamic";

const Logo3D = dynamic(() => import("@virtux/shared/components/Logo3D").then(module => module.Logo3D), { ssr: false });

export default function AboutPage() {
  const { data } = useHub();
  return <div className="site-width page"><PageHeading title={<>About <i>V</i>IRTUX Gaming Hub</>} detail="A place in Ranaghat to meet your squad, play on a PC or PS5 and grab a bite." />
    <section className="about-emblem">
      <div className="about-emblem-logo"><Logo3D motion="show" label="The VIRTUX Gaming shield in 3D" /></div>
      <div><h2>The <i>S</i>hield.</h2><p>The V is two blades meeting in the middle: the player and the squad. The red gem on top is the moment a round starts. You'll see it on the sign over our door in Ranaghat.</p></div>
    </section>
    <img src="/arena/red-hero.webp" alt="Red ring on a dark stage in VIRTUX’s illustrated arena artwork" className="info-image" />
    <div className="cards-three spaced">
      <section className="panel stack"><Gamepad2 size={24} className="accent" /><h2>The gaming floor</h2><p>Choose a gaming PC or a PlayStation 5. On the gaming floor, your station QR shows your timer and café orders.</p><Link href="/arena" className="text-link">Explore gaming <ArrowUpRight size={16} /></Link></section>
      <section className="panel stack"><Coffee size={24} className="accent" /><h2>The café</h2><p>Take a table or order a snack, coffee or mocktail to your gaming station. The counter confirms your order before it goes to the kitchen.</p><Link href="/cafe" className="text-link">About the café <ArrowUpRight size={16} /></Link></section>
      <section className="panel stack"><Gamepad2 size={24} className="accent" /><h2>The PlayStation lounge</h2><p>Sink into a sofa with a friend, a PS5 and a big screen. Order from the café without leaving your seat.</p><Link href="/book?category=ps5" className="text-link">Book a PS5 <ArrowUpRight size={16} /></Link></section>
    </div>
    <section className="panel stack spaced"><h2>Visiting the café</h2><p>{data.settings.address}</p><Link href="/contact" className="text-link">Hours, contact and policies <ArrowUpRight size={16} /></Link></section>
  </div>;
}
