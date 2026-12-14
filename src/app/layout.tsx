import type { Metadata } from "next";
import { Document, icons, siteViewport } from "@virtux/shared/components/Document";
import { Shell } from "@virtux/shared/components/hub/Shell";

export const metadata: Metadata = {
  title: { default: "VIRTUX Gaming | Ranaghat", template: "%s | VIRTUX Gaming" },
  description: "Gaming PCs, PlayStation 5, sim racing and a private cinema at VIRTUX Gaming, Ranaghat. See the setups, games and prices.",
  icons,
};
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Document><Shell>{children}</Shell></Document>;
}
