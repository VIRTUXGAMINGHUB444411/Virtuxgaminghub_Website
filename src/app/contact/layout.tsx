import type { ReactNode } from "react";
import { PublicPage } from "@/components/Seo";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/contact");

export default function Layout({ children }: { children: ReactNode }) {
  return <PublicPage path="/contact">{children}</PublicPage>;
}
