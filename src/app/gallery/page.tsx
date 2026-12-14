import Link from "@virtux/shared/components/Link";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "@virtux/shared/components/hub/ui";

const images = [
  ["pc", "Gaming PCs"], ["console", "Console gaming"], ["racing", "Racing simulators"],
  ["bites", "Café bites"], ["drinks", "Café drinks"], ["desserts", "Desserts"],
];
export default function GalleryPage() {
  return <div className="site-width page"><PageHeading title={<>Around the <i>H</i>ub.</>} detail="Illustrations of the gaming and café experiences at VIRTUX."
    action={<Link className="button primary" href="/arena">Explore the arena <ArrowUpRight size={16} /></Link>} />
    <div className="zone-grid">{images.map(([name, title]) => <article className="zone-card" key={name}><img src={`/arena/red-${name}.webp`} alt="" /><div className="zone-body"><h3>{title}</h3></div></article>)}</div>
  </div>;
}
