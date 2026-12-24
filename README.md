# VIRTUX Gaming

VIRTUX is a gaming café website and operations desk for Ranaghat. This folder holds the public site. Player accounts, QR pages and the staff desk run as sibling services on the same local SQLite database.

## Coming soon

This site ships first, as static files. Login, booking, the café and feedback open a coming-soon page with a countdown to 1 January 2027, 10:00 AM IST. The date is `opening` in the shared `lib/services.ts`; its wording is also written out in the pages. The switch is `comingSoon` in the same file; feedback and live availability also need the café API before it is turned off. `public/_redirects` sends old links to the sign-in page, the player app and the staff desk.

A push to `main` makes Cloudflare build this repository and put it live, with the real addresses and the switch on (`WORKERS_CI` in `next.config.js`).

## Deploy

Cloudflare builds from Git: build command `npm run build`, deploy command `npx wrangler deploy`. The site is written to `./out`. `./shared` is a copy made by `npm run build` from the private control room, so run a build there before committing.

## Run locally

This is the public website only. Sign-in, the player app and the staff desk are separate services in the parent folder, and shared code is in `../packages/shared`. Run everything from the parent folder with `npm install` and `npm run dev`; see [its README](../README.md).

## Workflows

- Players can browse equipment, game titles, café items and pass prices, get live booking quotes, request reservations, and see invoices, order status, gaming minutes and rewards.
- Staff can run the live floor, manage arrivals, move or extend sessions, issue table codes, approve orders, update menu availability and stock, manage customers and staff, and assign passes. Session changes, wallet adjustments and refunds record a reason and actor.
- In **QR management**, enter an address that phones at the café can reach before printing QR codes. A code pointing to `localhost` only works on the computer hosting it. For a local LAN preview, start Next with `--hostname 0.0.0.0` and use the host’s LAN address. Station orders need a signed-in customer bound to that station’s active session. Dining orders use a staff-issued code.
- Staff can combine served orders and gaming time on an invoice, accept split or partial payments, record refunds, and print A4, 58 mm, or 80 mm receipts and kitchen tickets. Use the browser’s Save as PDF option for a receipt or report PDF.
- **Settings** controls business information, billing, loyalty and QR rules. Check the seeded station, pass and promotion values before using them with customers. The VR station is initially offline.
- The owner can download a SQLite backup in **Settings**. The snapshot excludes active login, QR and verification credentials. To restore offline, stop the server, preserve the current data directory, and place the backup as `cafe.sqlite` in a clean data directory configured through `VIRTUX_DATA_DIR`.

## Optional provider configuration

Store configuration in the server environment or in an ignored `.env.local` file. Customer contact verification and payment links appear when their respective providers are configured.

| Environment variables | Capability |
| --- | --- |
| `VIRTUX_RESEND_API_KEY`, `VIRTUX_EMAIL_FROM` | Email verification, password reset for verified customer addresses, and staff-triggered invoice summaries |
| `VIRTUX_TWILIO_ACCOUNT`, `VIRTUX_TWILIO_TOKEN`, `VIRTUX_TWILIO_SERVICE` | Phone verification through Twilio Verify |
| `VIRTUX_RAZORPAY_KEY_ID`, `VIRTUX_RAZORPAY_KEY_SECRET`, `VIRTUX_RAZORPAY_WEBHOOK_SECRET` | Online invoice and configured booking-advance checkout |

For Razorpay, subscribe to `payment.captured` at `/api/cafe/webhook` on your public HTTPS deployment. Configure automatic capture in Razorpay and verify a test-mode checkout before accepting live transactions. Cash, UPI and card collected at the café can be recorded by staff without provider setup.

Provider references [Razorpay checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps), [Razorpay webhooks](https://razorpay.com/docs/webhooks/validate-test), [Resend email](https://resend.com/docs/api-reference/emails/send-email), and [Twilio Verify](https://www.twilio.com/docs/verify/api/verification).

The app is single-location. The current implementation includes in-app notifications and on-demand backups. Multi-branch support, scheduled messages or backups, and automated fraud monitoring are outside the current build.

## Visual design

The public VIRTUX Gaming experience is based on the [Why Zero reference](https://why.zero.university/). Draw a circle on the ice, tap the center, or press Enter to open the story. Scroll or use the arrow keys to move forward and back. The dock menu includes replay and direct access to the map. Story XP is local to the animation and does not affect the café rewards ledger.

The WebGL renderer, gestures and synthesized Web Audio cues live in `src/components/experience/`. The rig in `public/models/hand.glb` is the generic left hand from @webxr-input-profiles/assets 1.0.20 with its MIT notice in `public/models/hand-LICENSE.md`. The app articulates and shades this mesh at runtime. The public display name is VIRTUX Gaming. The stored business name is updated from the old default on first read; existing invoices keep the name they were issued under. Leaving the home journey remembers the scroll position and map view, so Back (or a link to `/`) returns to the same place without the entrance; `/#map` opens the map directly.

The built-in ImageGen tool produced the grayscale refraction map in `public/arena/frost.webp` with this prompt.

> Use case: photorealistic-natural. Asset type: full frame 16:9 monochrome PBR texture map for a WebGL shader. Precisely overhead scan of one continuous translucent charcoal-grey sheet of natural lake ice, subtle marbled semi-transparent cloudy frost and cloudy crystal bloom patches, faint milky wisps, tiny frozen bubbles, powdery scuffed ice grain and a handful of delicate, long, irregular hairline white fissures at different depths under the surface. Real, tactile, fine details, like the scratched ice in a skating rink. Muted medium-grey, full tonal range from dark slate to silver, with minimal contrast on large scales, light veins towards edges, quiet center. Neutral diffuse even lighting, flat edge to edge. Pure grayscale. No objects, no hand, no typography, no design, no central point or impact, no broken glass pattern, no horizon, no borders, no snowflakes, no light source, no vignette. Landscape 16:9.

The earlier supporting raster artwork was generated with the built-in ImageGen tool and saved under `public/arena/`. Prompts used for the three source images follow.

- **Entrance background. Use case: photorealistic cinematic environmental key art for a full-bleed landing screen for Virtux Gaming Hub. Ultra-wide 16:9 scene, black industrial subterranean esports arena with a giant thin incomplete crimson ring made from electrically glowing ribbons and ember fragments, ring centered at 68% horizontally and 45% vertically. The very center of the ring is dark and almost empty to support an independently added 3D metal emblem. Moody suspended heat and carbon dust, red edge lighting and sparse long red rails receding in perspective, arc segment burns brightest on upper right and outer edge. Left 43% of image mostly clean matte charcoal black negative space with extremely subtle tonal texture for website text. Near blacks make up 75% of the frame, plus rich deep crimson and dark wine, with off-white pinprick reflection only if essential. Pure black and red design, absolutely no purple, blue, green or orange, no text, logos, people, typography, interface or illustration. Convincing black steel and red volumetric heat, visually layered, high-end AAA title screen photography/render aesthetic.
- **Gaming catalog. Photorealistic editorial esports triptych, exactly three equal-width panels with straight edges at thirds, no gutters, 3:1 total aspect ratio. Panel 1 a black premium glass tower gaming PC and monitor on a dark desk with striking crimson fan illumination, keyboard and black walls. Panel 2 two off-white next-gen game controllers dramatic close up on black stone with deep red rim, console body behind. Panel 3 gloved-free racing simulator steering wheel and bucket seat with crimson edge lights and a large road monitor beyond, simple neutral monochrome road. Consistent charcoal black and carmine red studio colors, dramatic grain and high-end sports gear realism. Each is a complete independent shot with main subjects inside each third. Absolutely no purple, blue, text, logos, numbers, watermark, or decorative interface.
- **Café catalog. Premium gaming cafe food photography as EXACTLY three equal-width tiled panels, perfectly straight edges at the thirds, no margins, 3:1 total aspect ratio. Left panel dramatic close-up crispy chicken burger and peri peri fries on charcoal paper. Middle panel a ruby cherry mocktail with ice, condensation and tiny fresh mint leaf in black space beside a cappuccino. Right panel decadent molten chocolate lava cake and a scoop of vanilla ice cream with elegant natural surface detail. Black tabletops and subtly crimson side light in all panels, real appetizing food colors, heavily dark textures, close hero-style compositions. No logos, lettering, people, borders or watermarks. Each independent photo center its subject within its own third.
