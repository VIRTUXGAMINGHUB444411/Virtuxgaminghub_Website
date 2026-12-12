"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, Gift } from "lucide-react";
import { RewardsCard, RewardHistory } from "@/components/hub/Account";
import { useHub } from "@/components/hub/client";
import { PageHeading } from "@/components/hub/ui";

export default function RewardsPage() {
  const { data } = useHub();
  return <div className="site-width page"><PageHeading eyebrow="Vertex rewards" title={<>PLAY. EAT. <em>GET REWARDED.</em></>} detail="Use your account at the café to keep all your eligible stamps and redeemed gifts in one place." />
    <div className="split even"><RewardsCard />{data.user ? <RewardHistory /> : <section className="panel stack">
      <h2><Gift size={20} /> How to collect</h2>
      <p>Sign in before your visit and ask the counter to attach the bill to your player account. You’ll see eligible stamps after payment is recorded.</p>
      <p>Redeem a gift once your card has enough stamps. Show your redemption code at the counter.</p>
      <Link href="/book" className="text-link"><CalendarDays size={17} /> Plan a gaming session <ArrowUpRight size={16} /></Link></section>}</div>
    {(data.settings.campaign || data.settings.birthdayReward) && <section className="panel stack spaced">
      {data.settings.campaign && <><h2>Current promotion</h2><p>{data.settings.campaign}</p></>}
      {data.settings.birthdayReward && <><h2>Birthday rewards</h2><p>{data.settings.birthdayReward}</p></>}
    </section>}
  </div>;
}
