import type { ReactNode } from "react";
import { PublicPage } from "@/components/Seo";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/rewards");

export default function Layout({ children }: { children: ReactNode }) {
  return <PublicPage path="/rewards">{children}</PublicPage>;
}
