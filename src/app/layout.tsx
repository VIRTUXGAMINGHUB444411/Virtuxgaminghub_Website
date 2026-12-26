import type { Metadata } from "next";
import { Document, icons, siteViewport } from "@virtux/shared/components/Document";
import { Shell } from "@virtux/shared/components/hub/Shell";
import { GoogleTag } from "@/components/GoogleTag";
import { siteName, siteOrigin } from "@/lib/seo";
import "./public-seo.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: siteName,
  icons,
};
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Document head={<GoogleTag />}><Shell>{children}</Shell></Document>;
}
