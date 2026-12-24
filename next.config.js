const path = require("node:path");
const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");
const shared = require("./shared-path");

const site = {
  NEXT_PUBLIC_WWW_URL: "http://localhost:3000", NEXT_PUBLIC_AUTH_URL: "http://localhost:3001",
  NEXT_PUBLIC_APP_URL: "http://localhost:3002", NEXT_PUBLIC_ADMIN_URL: "http://localhost:3003",
};
// A push to main makes Cloudflare build this repository and put it live. That build has no settings of its own,
// so it uses the real addresses, the same ones the control room's deploy script sets.
const live = !!process.env.WORKERS_CI;
if (live) for (const [name, key] of [["WWW", "www"], ["AUTH", "auth"], ["APP", "app"], ["ADMIN", "admin"]]) site[`NEXT_PUBLIC_${name}_URL`] = `https://${key}.virtuxgaminghub.com`;
// The addresses in public/_redirects, which only Cloudflare reads.
const later = ["/login", "/book", "/dashboard", "/dine", "/admin", "/station/:id*", "/receipt/:id*"];

/** Static files in ./out. Response headers live in public/_headers. */
module.exports = phase => ({
  reactStrictMode: true,
  devIndicators: false,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  experimental: { externalDir: true },
  outputFileTracingRoot: shared.startsWith(__dirname + path.sep) ? __dirname : path.resolve(__dirname, ".."),
  env: {
    NEXT_PUBLIC_SERVICE: "www", NEXT_PUBLIC_OPEN: process.env.NEXT_PUBLIC_OPEN || (live ? "1" : ""),
    ...Object.fromEntries(Object.entries(site).map(([name, local]) => [name, (process.env[name] || local).replace(/\/$/, "")])),
  },
  webpack: config => {
    config.resolve.alias["@"] = path.resolve(__dirname, "src");
    config.resolve.alias["@virtux/shared"] = shared;
    return config;
  },
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? { redirects: async () => later.map(source => ({ source, destination: "/coming-soon", permanent: false })) }
    : { output: "export" }),
});
