import type { ReactNode } from "react";
import { PublicPage } from "@/components/Seo";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/gallery");

export default function Layout({ children }: { children: ReactNode }) {
  return <PublicPage path="/gallery">{children}</PublicPage>;
}
