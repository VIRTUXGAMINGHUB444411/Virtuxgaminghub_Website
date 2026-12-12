import type { Metadata, Viewport } from "next";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import { HubProvider } from "@/components/hub/client";
import { Shell } from "@/components/hub/Shell";

export const metadata: Metadata = {
  title: { default: "Vertex Gaming | Ranaghat", template: "%s | Vertex Gaming" },
  description: "Book gaming PCs, PlayStation 5, racing and more at Ranaghat’s Vertex Gaming. Order from the café and earn rewards as you play.",
  icons: { icon: "/icon-64.png", apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#090808" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><HubProvider><Shell>{children}</Shell></HubProvider></body></html>;
}
