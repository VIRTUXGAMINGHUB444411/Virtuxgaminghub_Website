import type { Metadata } from "next";

export const siteOrigin = "https://virtuxgaminghub.com";
export const siteName = "VIRTUXGAMINGHUB";
export const absoluteUrl = (path: string) => new URL(path, siteOrigin).href;
export const socialImage = {
  url: absoluteUrl("/brand/social-preview.jpg"),
  width: 1200,
  height: 630,
  alt: "VIRTUX Gaming signboard",
};

export const publicPages = {
  "/": {
    label: "Home",
    title: "Gaming Hub in Ranaghat",
    description: "Visit VIRTUXGAMINGHUB Ranaghat for gaming PCs, PlayStation 5 sessions and café food. Compare setups, check rates, and plan a solo visit or squad outing.",
  },
  "/about": {
    label: "About",
    title: "About Our Ranaghat Gaming Café",
    description: "Meet VIRTUXGAMINGHUB, a gaming café in Ranaghat. Learn how the PC floor, PlayStation lounge and café fit together, then see where and when to visit.",
  },
  "/arena": {
    label: "Gaming arena",
    title: "Gaming PCs & PS5 in Ranaghat",
    description: "Compare gaming PCs and PlayStation 5 setups at VIRTUXGAMINGHUB Ranaghat. See station options and session lengths, then check prices before you book.",
  },
  "/cafe": {
    label: "Café menu",
    title: "Ranaghat Gaming Café Menu",
    description: "Browse the café menu at VIRTUXGAMINGHUB Ranaghat for coffee, mocktails, momos, burgers and desserts. See prices and find out how to order during a visit.",
  },
  "/contact": {
    label: "Contact",
    title: "Ranaghat Location, Hours & Contact",
    description: "Find VIRTUXGAMINGHUB in Ranaghat, Nadia. Check the gaming café address and opening hours, get directions on Google Maps, or contact the team for help.",
  },
  "/gallery": {
    label: "Gallery",
    title: "Ranaghat Gaming Café Gallery",
    description: "Explore VIRTUXGAMINGHUB Ranaghat through illustrations of gaming PCs, PlayStation controllers, café drinks and food. Browse the gallery to plan your visit.",
  },
  "/policies": {
    label: "Policies",
    title: "Booking, Refund & Privacy Policies",
    description: "Read VIRTUXGAMINGHUB Ranaghat’s gaming café policies on reservations, cancellations, refunds, equipment use and privacy. Review the rules before booking.",
  },
  "/pricing": {
    label: "Prices and passes",
    title: "Gaming Prices & Passes in Ranaghat",
    description: "Check PC and PS5 gaming prices at VIRTUXGAMINGHUB Ranaghat. Compare hourly rates, timed packages and multi-visit passes, then choose a session that fits.",
  },
  "/rewards": {
    label: "Rewards",
    title: "Gaming Café Rewards in Ranaghat",
    description: "See how VIRTUXGAMINGHUB Ranaghat’s gaming café rewards work. Learn how to earn stamps on eligible purchases, track your balance and redeem a gift.",
  },
  "/visit-guide": {
    label: "First-visit guide",
    title: "First Visit to a Ranaghat Gaming Café",
    description: "Plan your first visit to VIRTUXGAMINGHUB Ranaghat. Choose a gaming PC or PS5, check rates and hours, and learn how booking, check-in and café orders work.",
  },
} as const;

export type PublicPath = keyof typeof publicPages;

export function pageMetadata(path: PublicPath): Metadata {
  const page = publicPages[path];
  const title = `${page.title} | ${siteName}`;
  return {
    title,
    description: page.description,
    alternates: { canonical: absoluteUrl(path) },
    robots: { index: true, follow: true },
    openGraph: { type: path === "/visit-guide" ? "article" : "website", title, description: page.description,
      url: absoluteUrl(path), siteName, locale: "en_IN", images: [socialImage] },
    twitter: { card: "summary_large_image", title, description: page.description, images: [socialImage] },
  };
}

export const businessId = absoluteUrl("/#business");
export const websiteId = absoluteUrl("/#website");
