"use client";

import Link from "@virtux/shared/components/Link";
import { CalendarDays } from "lucide-react";
import { RewardsCard } from "@virtux/shared/components/hub/Account";
import { useHub } from "@virtux/shared/components/hub/client";
import { PageHeading, SectionHeading } from "@virtux/shared/components/hub/ui";
import { money } from "@virtux/shared/lib/cafe/model";

export default function RewardsPage() {
  const { data } = useHub();
  const { settings } = data;
  const earns = [settings.stampGaming && "gaming", settings.stampFood && "food and drinks", settings.stampPass && "passes"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1");
  return <div className="site-width page">
    <div className="split even rewards-top">
      <PageHeading title={<>VIRTUX Gaming Café <i>R</i>ewards</>} detail={`Collect ${settings.rewardSize} stamps and take home ${settings.reward.charAt(0).toLowerCase()}${settings.reward.slice(1)}.`} />
      <RewardsCard />
    </div>
    {settings.loyalty && <section className="section"><SectionHeading title={<>How to Earn and Redeem <i>S</i>tamps</>} />
      <div className="steps">
        <div><h3>Play or eat</h3><p>Book a station or order from the café.{earns && ` Stamps are earned on ${earns}.`}</p></div>
        <div><h3>Show your account</h3><p>Ask the counter to attach the bill to your player account. Every {money(settings.stampThreshold)} paid earns {settings.stampPurchase} {settings.stampPurchase === 1 ? "stamp" : "stamps"}.</p></div>
        <div><h3>Claim the gift</h3><p>When the card is full, redeem it here and show the code at the counter.</p></div>
      </div>
      <p className="spaced"><Link href="/book" className="button primary"><CalendarDays size={17} /> Book and start collecting</Link></p></section>}
    {(settings.campaign || settings.birthdayReward) && <section className="panel stack spaced">
      {settings.campaign && <><h2>Current promotion</h2><p>{settings.campaign}</p></>}
      {settings.birthdayReward && <><h2>Birthday rewards</h2><p>{settings.birthdayReward}</p></>}
    </section>}
  </div>;
}
