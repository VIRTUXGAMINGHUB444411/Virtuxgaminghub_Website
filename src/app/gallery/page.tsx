import Link from "@virtux/shared/components/Link";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "@virtux/shared/components/hub/ui";

const images = [
  ["pc", "Gaming PCs", "Illustration of a red-lit desktop PC, monitor and keyboard"],
  ["console", "Console gaming", "Illustration of two white DualSense controllers beside a PlayStation 5"],
  ["bites", "Café bites", "Illustration of a crispy burger with lettuce and seasoned fries"],
  ["drinks", "Café drinks", "Illustration of a tall iced drink beside a cup of coffee with latte art"],
  ["desserts", "Desserts", "Illustration of chocolate cake with melted chocolate and a scoop of ice cream"],
];

export default function GalleryPage() {
  return <div className="site-width page">
    <PageHeading title={<>VIRTUX Gaming <i>G</i>allery</>} detail="Illustrations of the gaming setups, food and drinks at VIRTUX in Ranaghat."
      action={<Link className="button primary" href="/arena">Explore the arena <ArrowUpRight size={16} /></Link>} />
    <div className="zone-grid">{images.map(([name, title, description]) => <article className="zone-card" key={name}>
      <img src={`/arena/red-${name}.webp`} alt={description} loading="lazy" /><div className="zone-body"><h2>{title}</h2></div>
    </article>)}</div>
    <p className="spaced"><Link className="text-link" href="/cafe">Browse the café menu</Link></p>
  </div>;
}
