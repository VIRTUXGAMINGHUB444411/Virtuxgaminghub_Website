import type { ReactNode } from "react";
import { JsonLd, PublicPage } from "@/components/Seo";
import { absoluteUrl, businessId, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/arena");

export default function Layout({ children }: { children: ReactNode }) {
  const url = absoluteUrl("/arena#prices");
  return <PublicPage path="/arena">
    <JsonLd data={{ "@type": "WebApplication", "@id": url, url, name: "VIRTUX Session Price Finder",
      description: "Compare available session lengths and prices for PC and PlayStation 5 gaming in Ranaghat.",
      applicationCategory: "UtilitiesApplication", operatingSystem: "Any", browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true, publisher: { "@id": businessId } }} />
    {children}
  </PublicPage>;
}
