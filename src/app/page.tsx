import Link from "@virtux/shared/components/Link";
import { cafeContact } from "@virtux/shared/lib/contact";
import { PageHeading } from "@virtux/shared/components/hub/ui";
import Experience from "@/components/experience/Experience";
import { JsonLd } from "@/components/Seo";
import { absoluteUrl, businessId, pageMetadata, siteName, socialImage, websiteId } from "@/lib/seo";

export const metadata = pageMetadata("/");

const questions = [
  ["Can I book a PC or PlayStation 5 before I arrive?", "Yes, when online booking is open. Sign in to choose a setup, date and time. If your preferred slot is unavailable or you are planning a group visit, contact the desk."],
  ["Do I need to bring a controller or a headset?", "Ask the desk about the equipment included with your chosen station and any extra controllers or headsets you need. Confirm game availability before travelling if you want to play a specific title."],
  ["Can I visit just for food or coffee?", "Yes. You can visit the café without booking a gaming station. If you are already playing, ask the counter about ordering to your station."],
  ["Where is VIRTUX in Ranaghat?", "VIRTUX is on Srimanta Kundu Lane near Brojoballav Mandir in Ghotokpara, Ranaghat, Nadia, West Bengal 741201."],
];

export default function Home() {
  return <>
    <JsonLd data={{ "@graph": [
      { "@type": "WebSite", "@id": websiteId, name: siteName, alternateName: "VIRTUX Gaming Hub", url: absoluteUrl("/"), publisher: { "@id": businessId } },
      { "@type": ["LocalBusiness", "Organization"], "@id": businessId, name: "VIRTUX Gaming Hub", alternateName: siteName,
        url: absoluteUrl("/"), logo: absoluteUrl("/logo.png"), image: socialImage.url, email: cafeContact.email,
        address: { "@type": "PostalAddress", streetAddress: "Srimanta Kundu Lane, near Brojoballav Mandir, Ghotokpara",
          addressLocality: "Ranaghat", addressRegion: "West Bengal", postalCode: "741201", addressCountry: "IN" },
        hasMap: cafeContact.maps, sameAs: [cafeContact.instagram, cafeContact.facebook] },
      { "@type": "FAQPage", "@id": absoluteUrl("/#visit-faq"), url: absoluteUrl("/"), isPartOf: { "@id": websiteId },
        mainEntity: questions.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
    ] }} />
    <Experience />
    <div className="site-width visit-overview home-information" id="plan-your-visit" tabIndex={-1}>
      <nav className="button-row" aria-label="Visit options"><a className="text-link" href="#map">Back to the interactive map</a></nav>
      <PageHeading title="VIRTUXGAMINGHUB Ranaghat" detail="A local gaming café for PC sessions, PlayStation 5 matches, and a break over food or coffee." />
      <section className="panel stack"><h2>Choose how you want to play</h2>
        <p>Book a gaming PC for keyboard-and-mouse play, or choose PlayStation 5 for a controller session. Solo players can reserve their own seat. If you are coming with friends, check how many stations and controllers you need before paying.</p>
        <div className="button-row"><a className="text-link" href="/arena">Compare PC and PS5 setups</a><a className="text-link" href="/pricing">Check session prices and passes</a><a className="text-link" href="/gallery">See the gallery</a></div>
      </section>
      <section className="panel stack"><h2>Plan your first visit</h2>
        <p>Check the hours and current rates, then choose a setup and time. At the café, show your booking or ask the counter about an available station. Read the first-visit guide for check-in, table QR codes, and café ordering.</p>
        <div className="button-row"><Link className="button primary" href="/book">Book a station</Link><a className="text-link" href="/visit-guide">Read the first-visit guide</a><a className="text-link" href="/contact">Hours and directions</a></div>
      </section>
      <section className="panel stack"><h2>Take a café break</h2>
        <p>Browse the menu for burgers, momos, coffee, mocktails, and desserts. Ask the counter about table ordering or delivery to your active gaming station. Check which purchases earn stamps if you plan to come back.</p>
        <div className="button-row"><a className="text-link" href="/cafe">Browse the café menu</a><a className="text-link" href="/rewards">See how rewards work</a><a className="text-link" href="/about">About VIRTUX</a></div>
      </section>
      <section className="panel stack" id="visit-faq"><h2>Frequently asked questions</h2>
        {questions.map(([question, answer]) => <div key={question}><h3>{question}</h3><p>{answer}</p></div>)}
      </section>
    </div>
  </>;
}
