import type { MetadataRoute } from "next";
import { absoluteUrl, publicPages } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.keys(publicPages).map(path => ({ url: absoluteUrl(path) }));
}
