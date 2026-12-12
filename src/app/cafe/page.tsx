"use client";

import Link from "next/link";
import { QrCode } from "lucide-react";
import { Menu } from "@/components/hub/Menu";
import { PageHeading } from "@/components/hub/ui";

export default function CafePage() {
  return <div className="site-width page"><PageHeading eyebrow="Vertex Café" title={<>GEAR UP. <em>FUEL UP.</em></>} detail="Browse snacks, café drinks, desserts and combos. Order from a gaming station or a dining table while you’re here."
    action={<Link href="/dine" className="button ghost"><QrCode size={17} /> Table ordering</Link>} /><Menu /></div>;
}
