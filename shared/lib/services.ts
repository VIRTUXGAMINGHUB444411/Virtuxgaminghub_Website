export type Service = "www" | "auth" | "app" | "admin";

// Written out in full because Next.js only inlines literal process.env names.
export const origins: Record<Service, string> = {
  www: process.env.NEXT_PUBLIC_WWW_URL!,
  auth: process.env.NEXT_PUBLIC_AUTH_URL!,
  app: process.env.NEXT_PUBLIC_APP_URL!,
  admin: process.env.NEXT_PUBLIC_ADMIN_URL!,
};
export const service = process.env.NEXT_PUBLIC_SERVICE as Service;
/** Clerk handles sign-in once its key is set. Without it the local sign-in is used. */
export const clerkAuth = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
/** The café first opens its doors at this moment. */
export const opening = Date.parse("2027-01-01T10:00:00+05:30");
/** The public website ships first. Until NEXT_PUBLIC_OPEN is "1", its links to the other services open /coming-soon. */
export const comingSoon = service === "www" && process.env.NEXT_PUBLIC_OPEN !== "1";

const owners: [RegExp, Service][] = [
  [/^\/(sign-in|sign-out|continue|account)$/, "auth"],
  [/^\/(dashboard|book|dine|feedback)$|^\/(station|start|q)(\/|$)/, "app"],
];

/** The full address of a page, whichever service it belongs to. */
export function address(path: string): string {
  const [pathname] = path.split(/[?#]/);
  if (pathname === "/login") {
    const next = new URLSearchParams(path.split("?")[1]).get("next");
    return `${origins.auth}/sign-in${next ? `?return_to=${encodeURIComponent(address(next))}` : ""}`;
  }
  if (pathname === "/admin") return `${origins.admin}/${path.slice(pathname.length)}`;
  // Staff print receipts from the desk, players open their own in the app.
  if (pathname.startsWith("/receipt/")) return origins[service === "admin" ? "admin" : "app"] + path;
  return origins[owners.find(([pattern]) => pattern.test(pathname))?.[1] ?? "www"] + path;
}
/** The same address, kept relative when the page belongs to this service. */
export function link(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const target = address(path), own = origins[service];
  return target.startsWith(`${own}/`) ? target.slice(own.length) : comingSoon && path !== "/feedback" ? "/coming-soon" : target;
}
/** Where a visitor may be sent after signing in. Anything outside the four services is dropped. */
export function safeReturn(value: string | null | undefined) {
  if (!value) return "";
  let target: URL;
  try { target = new URL(value); } catch { return ""; }
  return [origins.www, origins.app, origins.admin].includes(target.origin) && !target.username && !target.password ? target.href : "";
}
export const signInAddress = (path: string) => `${origins.auth}/sign-in?return_to=${encodeURIComponent(address(path))}`;
