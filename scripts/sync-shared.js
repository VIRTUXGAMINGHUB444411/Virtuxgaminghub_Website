// Copies the shared code this site uses into ./shared, so the repository builds without the control room.
// Sign-in, staff and database code is never copied: this repository is public.
const fs = require("node:fs");
const path = require("node:path");
const source = require("../shared-path");

const target = path.resolve(__dirname, "../shared");
const files = [
  "components/Document.tsx", "components/Policies.tsx", "components/Problem.tsx", "lib/legal.ts", "components/Link.tsx", "components/Logo3D.tsx", "lib/shield.ts", "lib/shield3d.ts",
  ...["Account", "DeskBanner", "Maintenance", "Menu", "OfferStrip", "PriceList", "Shell", "WebsitePopup", "client", "ui"].map(name => `components/hub/${name}.tsx`),
  "data/cafeData.ts", "data/pricingData.ts", "lib/services.ts", "lib/contact.ts", "lib/hand.ts", "lib/cafe/model.ts", "lib/cafe/hours.ts", "lib/cafe/seed.ts",
  "styles/globals.css", "tailwind.config.js",
];
if (source !== target) {
  fs.rmSync(target, { recursive: true, force: true });
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    fs.copyFileSync(path.join(source, file), path.join(target, file));
  }
}
