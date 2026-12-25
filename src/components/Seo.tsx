import Link from "next/link";
import type { ReactNode } from "react";
import { absoluteUrl, publicPages, type PublicPath } from "@/lib/seo";

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
  }} />;
}

export function PublicPage({ path, children }: { path: Exclude<PublicPath, "/">; children: ReactNode }) {
  const trail = [{ name: "Home", path: "/" }, { name: publicPages[path].label, path }];
  return <>
    <nav className="site-width site-breadcrumb" aria-label="Breadcrumb">
      <ol><li><Link href="/">Home</Link></li><li aria-current="page">{trail[1].name}</li></ol>
    </nav>
    <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: absoluteUrl(path),
    })) }} />
    {children}
  </>;
}
