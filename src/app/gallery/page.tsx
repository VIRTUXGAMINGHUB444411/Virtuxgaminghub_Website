import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "@/components/hub/ui";

const images = [
  ["pc", "Gaming PCs"], ["console", "Console gaming"], ["racing", "Racing simulators"],
  ["bites", "Café bites"], ["drinks", "Café drinks"], ["desserts", "Desserts"],
];
export default function GalleryPage() {
  return <div className="site-width page"><PageHeading eyebrow="Vertex gallery" title={<>AROUND <em>THE HUB.</em></>} detail="Illustrations of the gaming and café experiences at Vertex."
    action={<Link className="button primary" href="/arena">Explore the arena <ArrowUpRight size={16} /></Link>} />
    <div className="zone-grid">{images.map(([name, title]) => <article className="zone-card" key={name}><div className="zone-image"><img src={`/arena/red-${name}.webp`} alt={title} /></div><div className="zone-body"><h3>{title}</h3></div></article>)}</div>
  </div>;
}
