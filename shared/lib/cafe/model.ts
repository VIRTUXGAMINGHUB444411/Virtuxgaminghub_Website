import type { CafeItem } from "@virtux/shared/data/cafeData";
import type { Consent } from "../legal";
import type { DeskHours } from "./hours";

export const categories = {
  pc: "Gaming PC", pro: "High-end PC", ps5: "PlayStation 5", sim: "Sim Racing",
  vr: "VR Gaming", group: "Multiplayer", cinema: "Private Cinema",
} as const;
export type Category = keyof typeof categories;
export const staffRoles = ["Owner", "Manager", "Cashier", "Gaming Operator", "Kitchen Staff", "Receptionist"] as const;
export type StaffRole = typeof staffRoles[number];
export type Role = "Customer" | StaffRole;

export interface Person {
  id: string; clerkId?: string; name: string; email: string; phone: string; birthday: string; photo: string; address: string;
  role: Role; active: boolean; created: number; password: string; minutes: number; purchased: number;
  emailVerified?: boolean; phoneVerified?: boolean; mfaSecret?: string; mfaLast?: number; recovery?: string[];
  stamps: number; notes: string; discount: number; shift: string; lastLogin?: number; mustReset?: boolean;
  /** The policies this player accepted. Missing when they never did, or took it back. */
  consent?: Consent;
  /** When the player asked for their account to be erased. */
  erasure?: number;
  /** The profile pictures this person uploaded, at most `photoRules.perPerson`. `photo` is the one in use. */
  photos?: string[];
  /** An exclusive frame the café gave this player. It wins over the ring they earned. */
  frame?: FrameId;
}
/** The ten exclusive frames. How each one looks and moves is in styles/frames.css. */
export const frames = [
  { id: "inferno", name: "Inferno", about: "Red fire that flickers" }, { id: "royal", name: "Royal Violet", about: "Two purple rings, turning against each other" },
  { id: "venom", name: "Venom", about: "Toxic green segments" }, { id: "bloodmoon", name: "Blood Moon", about: "A crimson crescent that circles" },
  { id: "frost", name: "Frostbite", about: "Ice-blue spikes" }, { id: "solar", name: "Solar Flare", about: "Amber rays that breathe" },
  { id: "neon", name: "Neon Rose", about: "Two pink neon tubes" }, { id: "prism", name: "Prism", about: "Every colour, always moving" },
  { id: "phantom", name: "Phantom", about: "Black ring with red sparks in orbit" }, { id: "cyber", name: "Cyber Pulse", about: "Cyan circuit with a racing light" },
] as const;
export type FrameId = typeof frames[number]["id"];
/** Cloudflare R2 keeps 10 GB without charge. The café is warned at 8 GB and uploads stop before the free part ends. */
export const photoRules = { perPerson: 3, personBytes: 2 * 1024 * 1024, staffBytes: 3 * 1024 * 1024, warnBytes: 8e9, freeBytes: 10e9 };
/** How many photos one account may upload in an hour. */
export const defaultPhotoLimit = { player: 6, staff: 120 };
/** What is stored in R2. `mail` is the mailbox's own part; the free 10 GB are for both. `warned` is the last level, in GB, staff heard about. */
export interface StorageCount { bytes: number; files: number; mail: number; at: number; mailAt: number; warned: number }
export const photoGroups = { profiles: "Profile pictures", menu: "Food & menu", campaigns: "Campaigns & offers", cafe: "Café & other" } as const;
export type PhotoGroup = keyof typeof photoGroups;
export interface GalleryPhoto { photo: string; size: number; at: number; group: PhotoGroup; /** Where it is shown. Empty when nothing uses it. */ use: string; /** Whose upload it is. */ owner?: string }
export type Profile = Omit<Person, "clerkId" | "password" | "mfaSecret" | "mfaLast" | "recovery"> & { mfaEnabled: boolean };
export interface Station {
  id: string; name: string; category: Category; rate: number; weekend: number; peak: number; promo: number;
  packages?: Record<string, number>; minimum: number; maximum: number; active: boolean; maintenance: boolean; qr: boolean;
}
export const bookingStates = ["Pending", "Confirmed", "Checked in", "Completed", "Cancelled", "No-show", "Rejected"] as const;
export interface Booking {
  id: string; person: string; name: string; phone: string; station: string; label: string; start: number;
  minutes: number; total: number; notes: string; status: typeof bookingStates[number]; created: number;
  advance: number; advanceMethod?: PaymentMethod; requestedAdvance?: boolean;
}
export const orderStates = ["Pending", "Approved", "Preparing", "Ready", "Served", "Rejected", "Cancelled"] as const;
export interface OrderLine { id: string; name: string; quantity: number; price: number; variant?: string }
export interface Order {
  id: string; person: string; name: string; source: string; label: string; items: OrderLine[]; notes: string;
  created: number; status: typeof orderStates[number]; total: number; approvedAt?: number; approvedBy?: string;
  /** When staff expect the food to be ready. */
  readyAt?: number; cookedAt?: number; servedAt?: number;
}
export interface Product extends CafeItem {
  available: boolean; stock: number | null; lowStock: number; photo: string; variants: string; archived?: boolean; prep?: number;
}
export interface Session {
  id: string; person: string; name: string; station: string; label: string; category: Category;
  status: "Running" | "Paused" | "Ended" | "Expired" | "Cancelled"; start: number; end: number;
  remaining?: number; minutes: number; rate: number; total: number; discount: number; finished?: number;
  booking?: string; fundedMinutes?: number; complimentaryMinutes?: number; extension?: number; /** When the player asked staff to stop the timer. */ stopAsked?: number; reminders: number[]; wallet?: boolean; membership?: string; game?: string;
}
/** Lets one player start one session by scanning it. Only the digest of the code is kept. */
export interface StartPass {
  id: string; code: string; station: string; label: string; minutes: number; person: string; name: string; booking: string;
  wallet: boolean; membership: string; game: string; actor: string; created: number; expires: number; used: string;
}
export interface Dining { id: string; table: string; expires: number; code: string; qrCode?: string; person: string; created: number }
/** The three things a price can be for. Everything on the price list belongs to one of them. */
export const setups = { ps5: "PS5", ps5Duo: "PS5 + controller", pc: "Gaming PC" } as const;
export type Setup = keyof typeof setups;
export const setupCategory: Record<Setup, "ps5" | "pc"> = { ps5: "ps5", ps5Duo: "ps5", pc: "pc" };
/** The kinds of price that are sold as a pass. Normal prices belong to the stations. */
export const planSections = { hours: "Hour basis", limited: "Limited", unlimited: "Unlimited" } as const;
export type PlanSection = keyof typeof planSections;
export const planPeriods = { Weekly: 7, Monthly: 30 } as const;
export type PlanPeriod = keyof typeof planPeriods;
/** Passes that run this long are shown without an end date. */
export const endlessDays = 3650;
export const validFor = (days: number) => days >= endlessDays ? "No end date" : `${days} ${days === 1 ? "day" : "days"}`;
export interface Plan {
  id: string; name: string; kind: string; days: number; minutes: number; daily: number; price: number;
  category: Category | ""; stations: string; terms: string; active: boolean;
  /** Its place on the price list. A pass without one is shown apart, as a special pass. */
  setup?: Setup; section?: PlanSection; /** Shown crossed out when it is higher than the price. */ oldPrice?: number;
}
export interface Membership {
  id: string; person: string; plan: string; name: string; start: number; expires: number;
  minutes: number; included: number; daily: number; category: Category | ""; stations: string; status: "Active" | "Suspended" | "Cancelled"; unlimited?: boolean;
}
export const passLeft = (pass: Pick<Membership, "minutes" | "unlimited">) => pass.unlimited ? "Unlimited" : `${duration(pass.minutes)} remaining`;
export const passEnds = (pass: Pick<Membership, "start" | "expires">) => pass.expires - pass.start >= endlessDays * 86400000 ? "No end date" : `Valid until ${dateLabel(pass.expires)}`;
export const methods = ["Cash", "UPI", "Card", "Online"] as const;
export type PaymentMethod = typeof methods[number];
export interface InvoiceLine { name: string; amount: number; kind: "Gaming" | "Food" | "Pass" | "Other" }
export interface Invoice {
  id: string; person: string; name: string; label: string; source: string; created: number; lines: InvoiceLine[];
  subtotal: number; discount: number; tax: number; service: number; total: number; stampSpend: number;
  stampThreshold: number; stampPurchase: number; stampDiscounted: boolean;
  cafe: string; address: string; phone: string; taxId: string; /** The name of the coupon that is part of the discount. */ coupon?: string;
}
export interface Transaction {
  id: string; invoice: string; person: string; created: number; amount: number;
  method: PaymentMethod; type: "Payment" | "Refund" | "Advance"; reference: string;
}
export interface Ledger {
  id: string; person: string; kind: "Minutes" | "Stamps" | "Reward";
  delta: number; claimedAt?: number; reason: string; actor: string; created: number; source?: string;
}
export interface Feedback {
  id: string; person: string; name: string; rating: number; category: string; comment: string;
  created: number; status: "Open" | "Resolved"; reply: string; public: boolean; scores: Record<string, number>;
}
export interface Notice {
  id: string; person: string; text: string; created: number; read: boolean;
  /** Set when staff sent it as a campaign. `until` keeps it on the player's overview. */
  campaign?: string; title?: string; link?: string; photo?: string; until?: number;
}
export interface Campaign {
  id: string; title: string; text: string; link: string; photo: string; audience: string; actor: string; created: number;
  people: number; phones: number; delivered: number; until?: number;
  /** Set when players can register for it. Without this it is only a message. */
  offer?: Offer;
  /** Set when it is a discount that players keep in their account. */
  coupon?: Coupon;
}
export const offerStates = ["Registered", "Confirmed", "Completed", "Declined"] as const;
export interface OfferEntry { person: string; at: number; status: typeof offerStates[number]; updated: number; actor?: string }
export interface Offer {
  start: number; end: number; limit: number; live: boolean; /** When staff switched it off before its time. */ stopped?: number;
  /** When the players were told. */ announced?: number; entries: OfferEntry[];
}
export type OfferState = "Draft" | "Scheduled" | "Live" | "Full" | "Ended";
/** A declined registration gives its place back. */
export const offerTaken = (offer: Offer) => offer.entries.filter(entry => entry.status !== "Declined").length;
export const offerState = (offer: Offer, now: number): OfferState => offer.stopped || (offer.live && offer.end <= now) ? "Ended" : !offer.live ? "Draft"
  : offer.start > now ? "Scheduled" : offerTaken(offer) >= offer.limit ? "Full" : "Live";
export interface OfferView {
  id: string; title: string; text: string; photo: string; start: number; end: number; limit: number; left: number; state: OfferState;
  mine?: Pick<OfferEntry, "status" | "at" | "updated">;
}
export interface CouponHolder { person: string; at: number; used?: number; /** The bill it was used on, and what it took off. */ invoice?: string; saved?: number }
export interface Coupon {
  kind: "percent" | "amount"; value: number; /** The most a percentage may take off. 0 means no limit. */ cap: number; /** The smallest bill it works on. */ minimum: number;
  end: number; limit: number; stopped?: number; holders: CouponHolder[];
}
export type CouponState = "Active" | "Full" | "Ended";
export const couponState = (coupon: Coupon, now: number): CouponState => coupon.stopped || coupon.end <= now ? "Ended" : coupon.holders.length >= coupon.limit ? "Full" : "Active";
export const couponWorth = (coupon: Pick<Coupon, "kind" | "value" | "cap">) => coupon.kind === "amount" ? `${money(coupon.value)} off` : `${coupon.value}% off${coupon.cap ? `, up to ${money(coupon.cap)}` : ""}`;
export const couponDiscount = (coupon: Pick<Coupon, "kind" | "value" | "cap">, bill: number) =>
  Math.round(Math.min(bill, coupon.kind === "amount" ? coupon.value : Math.min(bill * coupon.value / 100, coupon.cap || Infinity)) * 100) / 100;
/** A coupon as its owner sees it. */
export interface CouponView { id: string; title: string; text: string; worth: string; minimum: number; end: number; at: number; used?: number; ready: boolean }
/** The message that opens over the website. `updated` changes when staff rewrite it or switch it on again. */
export interface Popup { on: boolean; title: string; text: string; button: string; /** The coupon it gives away, or empty. */ coupon: string; updated: number }
export interface PopupView { id: string; title: string; text: string; button: string; coupon?: { id: string; worth: string; minimum: number; end: number } }
/** A browser that agreed to notifications. `offers` is the player's own choice about campaigns. */
export interface Device { id: string; person: string; endpoint: string; p256dh: string; auth: string; offers: boolean; created: number }
/** Where a campaign may lead. Only pages of our own. */
export const campaignLinks: Record<string, string> = {
  "/dine": "Food menu", "/book": "Book a station", "/pricing#passes": "Passes", "/dashboard?tab=Rewards": "Rewards", "/dashboard?tab=Notifications": "Notifications",
};
export const campaignAudiences: Record<string, string> = { all: "All players", passes: "Players with an active pass", quiet: "Not visited for 30 days", stamps: "Stamp card nearly full", one: "One player" };
export interface Audit { id: string; actor: string; action: string; detail: string; created: number }
export interface Expense { id: string; note: string; created: number; amount: number; method: PaymentMethod }
/** A printed QR code holds only /q/<id>. Where that leads is kept here, so staff can change it at any time. */
export interface QrLink { id: string; name: string; target: string; active: boolean; updated: number }
export const defaultRateLimit = { enabled: true, requests: 60, blockSeconds: 60 };
export const rateLimitWindowSeconds = 5;

export interface Settings {
  rateLimit?: typeof defaultRateLimit; photoLimit?: typeof defaultPhotoLimit; storage?: StorageCount;
  name: string; logo: string; favicon: string; banner: string; accent: string; address: string; phone: string;
  email: string; social: string; maps: string; open: string; close: string; holidays: string;
  currency: "INR"; timezone: "Asia/Kolkata"; terms: string; privacy: string; cancellation: string;
  cancelHours: number; bookingDays: number; advance: number; tax: number; taxId: string; service: number; invoicePrefix: string;
  printer: "A4" | "58mm" | "80mm"; diningQr: boolean; qrMinutes: number; maxIdle: number;
  stampThreshold: number; stampPurchase: number; rewardSize: number; reward: string; rewardDays: number; loyalty: boolean;
  stampGaming: boolean; stampFood: boolean; stampPass: boolean; stampDiscounted: boolean;
  campaign: string; birthdayReward: string; notifications: boolean; peakStart: number; peakEnd: number; happy: number; links?: QrLink[];
  /** What one extra controller costs, by minutes. Without it the built-in prices apply. */
  controller?: Record<string, number>; /** Set once the price list is stored with the passes, so that a deleted price stays deleted. */ priceList?: boolean;
  /** The one switch that opens online booking, ordering, rewards and passes. Off until the café opens. */
  launched?: boolean; /** Everything public shows only a maintenance notice. */ maintenance?: boolean; gaming?: DeskHours; cafe?: DeskHours; popup?: Popup;
}
/** A signed-in browser. The id is a token digest, or the Clerk session id. */
export interface Login { id: string; person: string; expires: number; touched: number }
export interface Challenge { id: string; code: string; expires: number }
/** The answer to a request that must not run twice. */
export interface SavedRequest { id: string; response: string; created: number }
export interface QrAccess { id: string; person: string; source: string; expires: number }
export interface GatewayOrder { id: string; person: string; source: string; kind: string; amount: number; created: number; payment?: string }
export interface Data {
  settings: Settings; people: Person[]; stations: Station[]; products: Product[]; bookings: Booking[];
  sessions: Session[]; dining: Dining[]; passes: StartPass[]; orders: Order[]; plans: Plan[]; memberships: Membership[];
  invoices: Invoice[]; transactions: Transaction[]; ledger: Ledger[]; reviews: Feedback[];
  notices: Notice[]; audit: Audit[]; expenses: Expense[]; campaigns: Campaign[]; invoiceSequence: number;
  // Kept by the server only. A snapshot never includes these.
  logins: Login[]; challenges: Challenge[]; requests: SavedRequest[]; devices: Device[]; qrAccess: QrAccess[]; gatewayOrders: GatewayOrder[];
}
export interface Snapshot {
  now: number; /** Says which state of the café this is. */ version?: string; settings: Settings; integrations?: { email: boolean; sms: boolean; payments: boolean; push?: string }; user: Profile | null; permissions: string[];
  stations: (Station & { status: string })[]; products: Product[]; plans: Plan[];
  bookings: Booking[]; sessions: Session[]; dining: Omit<Dining, "code" | "qrCode">[]; orders: Order[];
  memberships: Membership[]; invoices: Invoice[]; transactions: Transaction[]; ledger: Ledger[];
  notices: Notice[]; reviews: Feedback[]; offers: OfferView[]; coupons: CouponView[]; /** Only the public website gets this. */ popup?: PopupView | null;
  admin?: { founder: string; campaigns: Campaign[]; reach: { person: string; offers: boolean }[]; passes: Omit<StartPass, "code">[]; people: Profile[]; audit: Audit[]; expenses: Expense[] };
}

export const permissions: Record<StaffRole, string[]> = {
  Owner: ["launch", "dashboard", "stations", "sessions", "customers", "bookings", "menu", "orders", "wallet", "memberships", "pricing", "billing", "loyalty", "feedback", "staff", "reports", "qr", "campaigns", "mail", "settings", "backup", "audit", "rate-limits", "gallery"],
  Manager: ["launch", "dashboard", "stations", "sessions", "customers", "bookings", "menu", "orders", "wallet", "memberships", "pricing", "billing", "loyalty", "feedback", "reports", "qr", "campaigns", "mail", "audit", "gallery"],
  Cashier: ["dashboard", "billing", "orders", "reports"],
  "Gaming Operator": ["dashboard", "stations", "sessions", "qr"],
  "Kitchen Staff": ["dashboard", "orders"],
  Receptionist: ["dashboard", "customers", "bookings", "qr"],
};
export const allowed = (person: Pick<Person, "role"> | null, area: string) =>
  !!person && person.role !== "Customer" && permissions[person.role].includes(area);
/** Every QR code of the café: dining, one for each station, and the ones staff added. */
export function qrCodes(settings: Settings, stations: Pick<Station, "id" | "name">[]): (QrLink & { fixed: boolean; home: string })[] {
  const links = settings.links ?? [];
  const fixed = [{ id: "dine", name: "Common dining QR", home: "/dine" }, ...stations.map(entry => ({ id: entry.id, name: entry.name, home: `/station/${entry.id}` }))];
  return [...fixed.map(entry => ({ target: entry.home, active: true, updated: 0, ...links.find(link => link.id === entry.id), ...entry, fixed: true })),
    ...links.filter(link => !fixed.some(entry => entry.id === link.id)).map(link => ({ ...link, fixed: false, home: "" }))];
}
/** An erased account keeps its row so old bills still add up, but nobody can edit it or fill it in again. */
export const erasedMail = "@erased.invalid";
export const isErased = (entry: Pick<Person, "email">) => entry.email.endsWith(erasedMail);
export const isLive = (session: Session) => session.status === "Running" || session.status === "Paused";
export const remaining = (session: Session, now: number) =>
  session.status === "Paused" ? session.remaining ?? 0 : session.status === "Running" ? Math.max(0, session.end - now) : 0;
export const orderBilled = (order: Order) => ["Approved", "Preparing", "Ready", "Served"].includes(order.status);
/** Add-ons are written by staff as "Extra cheese +30". The part after the plus is added to the price. */
export const variantList = (variants: string) => variants.split(",").map(value => value.trim()).filter(Boolean);
/** Minutes a kitchen usually needs: the slowest dish, or a quarter of an hour when nobody has said. */
export const prepMinutes = (items: { id: string }[], products: Product[]) => Math.max(0, ...items.map(item => products.find(product => product.id === item.id)?.prep ?? 0)) || 15;
export const variantPrice = (variant: string) => Number(variant.match(/\+\s*₹?\s*(\d+(?:\.\d{1,2})?)$/)?.[1] ?? 0);
export const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: amount % 1 ? 2 : 0, minimumFractionDigits: 0,
}).format(amount);
export const indiaDate = (time: number) => new Date(time + 330 * 60000).toISOString().slice(0, 10);
export const indiaTime = (time: number) => new Date(time + 330 * 60000).toISOString().slice(11, 16);
export const dateLabel = (time: number) => new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
}).format(time);
export const timeLabel = (time: number) => new Intl.DateTimeFormat("en-IN", {
  hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
}).format(time);
export const duration = (minutes: number) => minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ""}`;
export const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(value => String(value).padStart(2, "0")).join(":");
};
export function rateFor(station: Station, timestamp: number, settings: Settings) {
  const time = new Date(timestamp + 330 * 60000);
  const hour = time.getUTCHours();
  if (station.promo > 0) return station.promo;
  if (station.peak > 0 && hour >= settings.peakStart && hour < settings.peakEnd) return station.peak;
  if (station.weekend > 0 && [0, 6].includes(time.getUTCDay())) return station.weekend;
  return Math.round(station.rate * (100 - settings.happy) / 100 * 100) / 100;
}
/** Rings around a player's picture, earned by what they paid in their current 30 days, in rupees. */
export const tiers = [{ id: "silver", name: "Silver", from: 1000 }, { id: "gold", name: "Gold", from: 3000 }, { id: "platinum", name: "Platinum", from: 5000 }] as const;
export const tierFor = (spent: number) => tiers.findLast(entry => spent >= entry.from);
/** Money received from one person, less refunds. Unpaid bills do not count. */
export const netPaid = (person: string, transactions: Transaction[]) => Math.round(transactions
  .filter(entry => entry.person === person).reduce((sum, entry) => sum + (entry.type === "Refund" ? -entry.amount : entry.amount), 0) * 100) / 100;
/** Every account has its own 30 day periods, counted from the day it was opened. The ring starts again with each one. */
export const ringDays = 30;
export function ringPeriod(created: number, now: number) {
  const length = ringDays * 86400000, start = created + Math.max(0, Math.floor((now - created) / length)) * length;
  return { start, end: start + length };
}
export const ringPaid = (person: Pick<Person, "id" | "created">, transactions: Transaction[], now: number) => {
  const { start } = ringPeriod(person.created, now);
  return Math.max(0, netPaid(person.id, transactions.filter(entry => entry.created >= start)));
};
/** What one person paid in each block of `months` calendar months (1, 6 or 12), newest first, in India time. */
export function paidByPeriod(person: string, transactions: Transaction[], months: 1 | 6 | 12) {
  const mine = transactions.filter(entry => entry.person === person), blocks = new Map<string, Transaction[]>();
  for (const entry of mine) {
    const [year, month] = indiaDate(entry.created).split("-").map(Number), first = Math.floor((month - 1) / months) * months + 1;
    const key = `${year}-${String(first).padStart(2, "0")}`;
    blocks.set(key, [...blocks.get(key) ?? [], entry]);
  }
  const name = (year: number, month: number) => new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
  return [...blocks].sort(([a], [b]) => b.localeCompare(a)).map(([key, entries]) => {
    const [year, month] = key.split("-").map(Number);
    return { key, label: months === 12 ? String(year) : months === 1 ? name(year, month) : `${name(year, month)} to ${name(year, month + 5)}`, paid: netPaid(person, entries), payments: entries.filter(entry => entry.type !== "Refund").length };
  });
}
export const paid = (invoice: Invoice, transactions: Transaction[]) => Math.round(transactions
  .filter(transaction => transaction.invoice === invoice.id)
  .reduce((sum, transaction) => sum + (transaction.type === "Refund" ? -transaction.amount : transaction.amount), 0) * 100) / 100;

export const mailFolders = ["inbox", "sent", "spam", "trash"] as const;
export type MailFolder = typeof mailFolders[number];
export interface MailItem { id: string; out: boolean; from: string; to: string; subject: string; snippet: string; read: boolean; starred: boolean; /** Outgoing mail: queued, sending, sent or failed. */ state: string; files: number; created: number }
export interface MailMessage extends MailItem { cc: string; replyTo: string; text: string; html: string; error?: string; attachments: { id: string; name: string; size: number }[] }
export interface MailList { addresses: string[]; unread: number; messages: MailItem[]; more: boolean }
