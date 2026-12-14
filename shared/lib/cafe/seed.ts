import { CAFE_ITEMS } from "@virtux/shared/data/cafeData";
import { MEMBERSHIP_LIMITED_MONTHLY, MEMBERSHIP_LIMITED_WEEKLY, PC_NORMAL_RATES, PS5_EXTRA_CONTROLLER_RATES, PS5_NORMAL_RATES, MOVIE_RATES, SIMULATOR_RATES } from "@virtux/shared/data/pricingData";
import type { Category, Data, Plan, Station } from "./model";

/** The multiplayer pod is a PS5 with one extra controller. */
const withController = (index: number) => PS5_NORMAL_RATES[index].price + PS5_EXTRA_CONTROLLER_RATES[index].price;
export const standardPackages: Partial<Record<Category, Record<string, number>>> = {
  pc: { 30: PC_NORMAL_RATES[0].price, 120: PC_NORMAL_RATES[2].price, 180: PC_NORMAL_RATES[3].price },
  ps5: { 30: PS5_NORMAL_RATES[0].price, 120: PS5_NORMAL_RATES[2].price, 180: PS5_NORMAL_RATES[3].price },
  group: { 30: withController(0), 120: withController(2), 180: withController(3) },
  sim: { 30: SIMULATOR_RATES[0].price, 120: SIMULATOR_RATES[2].price, 180: SIMULATOR_RATES[3].price },
  cinema: { 120: MOVIE_RATES[1].price, 180: MOVIE_RATES[2].price },
};
const station = (id: string, name: string, category: Category, rate: number): Station => ({
  id, name, category, rate, weekend: 0, peak: 0, promo: 0, packages: standardPackages[category] || {}, minimum: category === "cinema" ? 60 : 30, maximum: 360, active: true, maintenance: false, qr: true,
});
const stations = [
  ...Array.from({ length: 6 }, (_, index) => station(`ps5-${index + 1}`, `PS5 Station 0${index + 1}`, "ps5", PS5_NORMAL_RATES[1].price)),
  station("pc-1", "RTX 3060 · PC 01", "pc", PC_NORMAL_RATES[1].price),
  station("pc-2", "RTX 3060 · PC 02", "pc", PC_NORMAL_RATES[1].price),
  station("pro-1", "RTX 4090 · PC 03", "pro", 159),
  station("pro-2", "RTX 4070 · PC 04", "pro", 159),
  station("sim-1", "Logitech G29 Cockpit", "sim", SIMULATOR_RATES[1].price),
  station("cinema-1", "Private Dolby Lounge", "cinema", MOVIE_RATES[0].price),
  { ...station("vr-1", "VR Station 01", "vr", 199), active: false },
  station("group-1", "PS5 Multiplayer Pod", "group", withController(1)),
];

const plan = (id: string, name: string, kind: string, category: Category | "", price: number, days: number, hours: number, daily: number): Plan => ({
  id, name, kind, category, price, days, minutes: hours * 60, daily: daily * 60, stations: "",
  terms: "Passes are personal. Subject to station availability.", active: true,
});
const plans = [
  plan("pc-daily", "PC Day Pass", "Daily", "pc", 239, 1, 3, 3),
  plan("pc-weekly", "Weekly PC Pass", "Weekly", "pc", MEMBERSHIP_LIMITED_WEEKLY.pc[0].price, 7, 7, 1),
  plan("ps5-weekly", "Weekly PS5 Pass", "Weekly", "ps5", MEMBERSHIP_LIMITED_WEEKLY.ps5[0].price, 7, 7, 1),
  plan("pc-monthly", "Monthly PC Pass", "Monthly", "pc", MEMBERSHIP_LIMITED_MONTHLY.pc[0].price, 30, 30, 1),
  plan("ps5-monthly", "Monthly PS5 Pass", "Monthly", "ps5", MEMBERSHIP_LIMITED_MONTHLY.ps5[0].price, 30, 30, 1),
  { ...plan("student", "Student PC Pass", "Student", "pc", 499, 7, 5, 2), terms: "Bring a valid student ID when you check in." },
  { ...plan("weekend", "Weekend Pass", "Weekend", "pc", 399, 2, 4, 3), terms: "Playable on Saturdays and Sundays." },
  plan("squad", "Squad Gaming Pack", "Custom", "group", 699, 14, 5, 3),
];

export function initialData(): Data {
  return {
    settings: {
      name: "VIRTUX Gaming", logo: "/logo.png", favicon: "/icon-64.png", banner: "", accent: "#f73832",
      address: "Srimanta Kundu Lane, near Brojoballav Mandir, Ghotokpara, Ranaghat, Nadia, West Bengal 741201",
      phone: "+91 91477 18768", email: "consumersupport.virtuxgaminghub@gmail.com", social: "",
      maps: "https://www.google.com/maps/search/?api=1&query=Virtux+Gaming+Hub+Ranaghat",
      open: "10:00", close: "21:30", holidays: "", currency: "INR", timezone: "Asia/Kolkata",
      terms: "Bring your booking reference to check in. Station use is subject to availability and venue rules.",
      privacy: "Your account details are used to manage bookings, café orders, and rewards.",
      cancellation: "You can cancel or reschedule online up to two hours before your booking. Contact the desk for changes after that.",
      cancelHours: 2, bookingDays: 30, advance: 0, tax: 0, taxId: "", service: 0, invoicePrefix: "VTX",
      printer: "A4", diningQr: true, qrMinutes: 90, maxIdle: 30, stampThreshold: 150, stampPurchase: 1, rewardSize: 10,
      reward: "A free café gift", rewardDays: 0, loyalty: true, stampGaming: true, stampFood: true, stampPass: false,
      stampDiscounted: true, campaign: "", birthdayReward: "", notifications: true, peakStart: 17, peakEnd: 21, happy: 0,
    },
    people: [], stations, products: CAFE_ITEMS.map(item => ({ ...item, available: true, stock: null, lowStock: 5, photo: "", variants: "" })),
    plans, bookings: [], sessions: [], dining: [], passes: [], devices: [], campaigns: [], orders: [], memberships: [], invoices: [], transactions: [],
    ledger: [], reviews: [], notices: [], audit: [], expenses: [], invoiceSequence: 1000,
    logins: [], challenges: [], requests: [], qrAccess: [], gatewayOrders: [],
  };
}
