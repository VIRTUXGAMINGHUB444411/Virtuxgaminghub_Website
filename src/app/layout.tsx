import type { Metadata } from "next";
import { Document, icons, siteViewport } from "@virtux/shared/components/Document";
import { Shell } from "@virtux/shared/components/hub/Shell";

export const metadata: Metadata = {
  title: { default: "VIRTUX Gaming | Ranaghat", template: "%s | VIRTUX Gaming" },
  description: "Gaming PCs, PlayStation 5 and a café at VIRTUX Gaming, Ranaghat. See the setups, the menu and the prices.",
  icons,
};
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Document><Shell>{children}</Shell></Document>;
}
