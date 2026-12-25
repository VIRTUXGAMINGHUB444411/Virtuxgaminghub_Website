import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Coming Soon | VIRTUXGAMINGHUB", robots: { index: false, follow: true } };

export default function ComingSoonPage() {
  return <ComingSoon image="/arena/red-console.webp" detail="Login and online booking are on the way. Have a question before then? Message us."
    message="Hi VIRTUX Gaming, I have a question about the opening." />;
}
