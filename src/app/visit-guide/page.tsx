import Link from "@virtux/shared/components/Link";
import { PageHeading } from "@virtux/shared/components/hub/ui";
import { JsonLd, PublicPage } from "@/components/Seo";
import { absoluteUrl, businessId, pageMetadata, publicPages, socialImage, websiteId } from "@/lib/seo";

export const metadata = pageMetadata("/visit-guide");

const headline = "Your First Visit to VIRTUX Gaming Hub";
const url = absoluteUrl("/visit-guide");

export default function VisitGuidePage() {
  return <PublicPage path="/visit-guide">
    <JsonLd data={{ "@type": "Article", "@id": `${url}#article`, headline, mainEntityOfPage: url,
      description: publicPages["/visit-guide"].description, image: socialImage.url, isPartOf: { "@id": websiteId },
      author: { "@id": businessId }, publisher: { "@id": businessId } }} />
    <article className="site-width page visit-guide">
      <PageHeading title={headline} detail="How to choose a setup, reserve time, check in, and order at the gaming café in Ranaghat." />
      <div className="stack">
        <section className="panel stack"><h2>1. Choose your setup and session</h2>
          <p>Pick a <Link className="text-link" href="/arena">gaming PC or PlayStation 5</Link> based on how you want to play. For a group, decide whether you want separate stations or to share a console. Contact the desk about a particular game, controller, or group setup before booking.</p>
          <p>Compare <Link className="text-link" href="/pricing">hourly rates, fixed-duration packages, and passes</Link>. Check the final rate during booking. The setup, duration, day and time can affect the price.</p>
        </section>
        <section className="panel stack"><h2>2. Reserve and check in</h2>
          <p>Check <Link className="text-link" href="/contact">opening hours and directions</Link> first. When online booking is open, <Link className="text-link" href="/book">sign in and choose a station and time</Link>. Look for the booking confirmation in your player account and have it ready when you arrive.</p>
          <p>At the desk, confirm your station and session length. Staff can start the timer or give you a start QR. If you plan to walk in, ask about availability at the counter. For booking changes or refunds, check the <Link className="text-link" href="/policies">café’s booking policies</Link>.</p>
        </section>
        <section className="panel stack"><h2>3. Order food or drinks</h2>
          <p>Browse the <Link className="text-link" href="/cafe">café menu</Link> in advance. During a gaming session, open Order Food in your player account and select your station. At a café table, ask staff for a dining QR or code, then connect to the table before placing the order.</p>
          <p>Ask the counter about allergens and substitutions. If online ordering is closed, speak to the counter about what is available.</p>
        </section>
        <section className="panel stack"><h2>4. Check out and track rewards</h2>
          <p>Ask the desk to link your visit to your account when you pay. You can view your invoice in the player panel. If the purchase qualifies, check your balance and redemption rules on the <Link className="text-link" href="/rewards">rewards page</Link>.</p>
        </section>
      </div>
    </article>
  </PublicPage>;
}
