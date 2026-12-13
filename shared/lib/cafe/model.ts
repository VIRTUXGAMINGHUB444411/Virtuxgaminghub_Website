import type { CafeItem } from "@virtex/shared/data/cafeData";

export const categories = {
  pc: "Gaming PC", pro: "High-end PC", ps5: "PlayStation 5", sim: "Sim Racing",
  vr: "VR Gaming", group: "Multiplayer", cinema: "Private Cinema",
} as const;
export type Category = keyof typeof categories;
export const staffRoles = ["Owner", "Manager", "Cashier", "Gaming Operator", "Kitchen Staff", "Receptionist"] as const;
export type StaffRole = typeof staffRoles[number];
export type Role = "Customer" | StaffRole;

export interface Person {
  id: string; name: string; email: string; phone: string; birthday: string; photo: string; address: string;
  role: Role; active: boolean; created: number; password: string; minutes: number; purchased: number;
  emailVerified?: boolean; phoneVerified?: boolean; mfaSecret?: string; mfaLast?: number; recovery?: string[];
  stamps: number; notes: string; discount: number; shift: string; lastLogin?: number; mustReset?: boolean;
}
export type Profile = Omit<Person, "password" | "mfaSecret" | "mfaLast" | "recovery"> & { mfaEnabled: boolean };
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
}
export interface Product extends CafeItem {
  available: boolean; stock: number | null; lowStock: number; photo: string; variants: string; archived?: boolean;
}
export interface Session {
  id: string; person: string; name: string; station: string; label: string; category: Category;
  status: "Running" | "Paused" | "Ended" | "Expired" | "Cancelled"; start: number; end: number;
  remaining?: number; minutes: number; rate: number; total: number; discount: number; finished?: number;
  booking?: string; fundedMinutes?: number; complimentaryMinutes?: number; extension?: number; reminders: number[]; wallet?: boolean; membership?: string; game?: string;
}
export interface Dining { id: string; table: string; expires: number; code: string; person: string; created: number }
export interface Plan {
  id: string; name: string; kind: string; days: number; minutes: number; daily: number; price: number;
  category: Category | ""; stations: string; terms: string; active: boolean;
}
export interface Membership {
  id: string; person: string; plan: string; name: string; start: number; expires: number;
  minutes: number; included: number; daily: number; category: Category | ""; stations: string; status: "Active" | "Suspended" | "Cancelled";
}
export const methods = ["Cash", "UPI", "Card", "Online"] as const;
export type PaymentMethod = typeof methods[number];
export interface InvoiceLine { name: string; amount: number; kind: "Gaming" | "Food" | "Pass" | "Other" }
export interface Invoice {
  id: string; person: string; name: string; label: string; source: string; created: number; lines: InvoiceLine[];
  subtotal: number; discount: number; tax: number; service: number; total: number; stampSpend: number;
  stampThreshold: number; stampPurchase: number; stampDiscounted: boolean;
  cafe: string; address: string; phone: string; taxId: string;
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
export interface Notice { id: string; person: string; text: string; created: number; read: boolean }
export interface Audit { id: string; actor: string; action: string; detail: string; created: number }
export interface Expense { id: string; note: string; created: number; amount: number; method: PaymentMethod }
export interface Settings {
  name: string; logo: string; favicon: string; banner: string; accent: string; address: string; phone: string;
  email: string; social: string; maps: string; open: string; close: string; holidays: string;
  currency: "INR"; timezone: "Asia/Kolkata"; terms: string; privacy: string; cancellation: string;
  cancelHours: number; bookingDays: number; advance: number; tax: number; taxId: string; service: number; invoicePrefix: string;
  printer: "A4" | "58mm" | "80mm"; diningQr: boolean; qrMinutes: number; maxIdle: number;
  stampThreshold: number; stampPurchase: number; rewardSize: number; reward: string; rewardDays: number; loyalty: boolean;
  stampGaming: boolean; stampFood: boolean; stampPass: boolean; stampDiscounted: boolean;
  campaign: string; birthdayReward: string; notifications: boolean; peakStart: number; peakEnd: number; happy: number;
}
export interface Data {
  settings: Settings; people: Person[]; stations: Station[]; products: Product[]; bookings: Booking[];
  sessions: Session[]; dining: Dining[]; orders: Order[]; plans: Plan[]; memberships: Membership[];
  invoices: Invoice[]; transactions: Transaction[]; ledger: Ledger[]; reviews: Feedback[];
  notices: Notice[]; audit: Audit[]; expenses: Expense[]; invoiceSequence: number;
}
export interface Snapshot {
  now: number; settings: Settings; integrations?: { email: boolean; sms: boolean; payments: boolean }; user: Profile | null; permissions: string[];
  stations: (Station & { status: string })[]; products: Product[]; plans: Plan[];
  bookings: Booking[]; sessions: Session[]; dining: Omit<Dining, "code">[]; orders: Order[];
  memberships: Membership[]; invoices: Invoice[]; transactions: Transaction[]; ledger: Ledger[];
  notices: Notice[]; reviews: Feedback[];
  admin?: { people: Profile[]; audit: Audit[]; expenses: Expense[] };
}

export const permissions: Record<StaffRole, string[]> = {
  Owner: ["dashboard", "stations", "sessions", "customers", "bookings", "menu", "orders", "wallet", "memberships", "pricing", "billing", "loyalty", "feedback", "staff", "reports", "qr", "settings", "audit"],
  Manager: ["dashboard", "stations", "sessions", "customers", "bookings", "menu", "orders", "wallet", "memberships", "pricing", "billing", "loyalty", "feedback", "reports", "qr", "audit"],
  Cashier: ["dashboard", "billing", "orders", "reports"],
  "Gaming Operator": ["dashboard", "stations", "sessions", "qr"],
  "Kitchen Staff": ["dashboard", "orders"],
  Receptionist: ["dashboard", "customers", "bookings", "qr"],
};
export const allowed = (person: Pick<Person, "role"> | null, area: string) =>
  !!person && person.role !== "Customer" && permissions[person.role].includes(area);
export const isLive = (session: Session) => session.status === "Running" || session.status === "Paused";
export const remaining = (session: Session, now: number) =>
  session.status === "Paused" ? session.remaining ?? 0 : session.status === "Running" ? Math.max(0, session.end - now) : 0;
export const orderBilled = (order: Order) => ["Approved", "Preparing", "Ready", "Served"].includes(order.status);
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
export const paid = (invoice: Invoice, transactions: Transaction[]) => Math.round(transactions
  .filter(transaction => transaction.invoice === invoice.id)
  .reduce((sum, transaction) => sum + (transaction.type === "Refund" ? -transaction.amount : transaction.amount), 0) * 100) / 100;
