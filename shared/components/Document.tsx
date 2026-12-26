import type { Viewport } from "next";
import type { ComponentType, ReactNode } from "react";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-ext-500.css";
import "@fontsource/inter/latin-ext-600.css";
import "@fontsource/newsreader/latin-300.css";
import "@fontsource/newsreader/latin-ext-300.css";
import "@fontsource/pinyon-script/latin-400.css";
import "@fontsource/google-sans-code/latin-500.css";
import "../styles/globals.css";
import { HubProvider } from "./hub/client";
import { Maintenance } from "./hub/Maintenance";

export const icons = { icon: "/icon-64.png", apple: "/apple-touch-icon.png" };
export const siteViewport: Viewport = { themeColor: "#070405", viewportFit: "cover" };

/** The page frame every service shares: fonts, styles and live café data. */
export function Document({ children, head, Provider = HubProvider }: { children: ReactNode; /** Goes first in <head>. */ head?: ReactNode; Provider?: ComponentType<{ children: ReactNode }> }) {
  return <html lang="en">{head && <head>{head}</head>}<body><Provider><Maintenance>{children}</Maintenance></Provider></body></html>;
}
