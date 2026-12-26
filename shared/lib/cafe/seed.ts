import { CAFE_ITEMS } from "@virtux/shared/data/cafeData";
import { MEMBERSHIP_LIMITED_MONTHLY, MEMBERSHIP_LIMITED_WEEKLY, MEMBERSHIP_TERMS, MEMBERSHIP_UNLIMITED, PC_NORMAL_RATES, PC_SUBSCRIPTIONS, PS5_DUO_SUBSCRIPTIONS, PS5_SUBSCRIPTIONS, PS5_EXTRA_CONTROLLER_RATES, PS5_NORMAL_RATES, MOVIE_RATES, SIMULATOR_RATES } from "@virtux/shared/data/pricingData";
import { endlessDays, planPeriods, setupCategory, setups, type Category, type Data, type Plan, type PlanPeriod, type Setup, type Station } from "./model";

export const standardController: Record<string, number> = Object.fromEntries(PS5_EXTRA_CONTROLLER_RATES.map((rate, index) => [[30, 60, 120, 180][index], rate.price]));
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

const standardTerms = "Passes are personal. Subject to station availability.";
const plan = (id: string, name: string, kind: string, category: Category | "", price: number, days: number, hours: number, daily: number): Plan => ({
  id, name, kind, category, price, days, minutes: hours * 60, daily: daily * 60, stations: "",
  terms: standardTerms, active: true,
});
const periods = Object.keys(planPeriods) as PlanPeriod[];
const packs = { ps5: PS5_SUBSCRIPTIONS, ps5Duo: PS5_DUO_SUBSCRIPTIONS, pc: PC_SUBSCRIPTIONS };
/** The café's price sheet: hour packs, limited and unlimited memberships for each setup. */
const priceSheet: Plan[] = (Object.keys(setups) as Setup[]).flatMap(setup => {
  const name = setups[setup], category = setupCategory[setup];
  return [
    ...packs[setup].map(pack => ({ ...plan(`${setup}-hours-${pack.hours}`, `${name}, ${pack.hours} hours`, "Hour pack", category, pack.price, endlessDays, pack.hours, Math.min(pack.hours, 24)),
      setup, section: "hours" as const, oldPrice: pack.oldPrice, terms: "" })),
    // The one hour a day memberships of PS5 and PC were sold before the others and keep their id.
    ...periods.flatMap(kind => (kind === "Weekly" ? MEMBERSHIP_LIMITED_WEEKLY : MEMBERSHIP_LIMITED_MONTHLY)[setup].map(entry => ({
      ...plan(`${setup}-${kind.toLowerCase()}${entry.hoursPerDay === 1 && setup !== "ps5Duo" ? "" : `-${entry.hoursPerDay}`}`, `${name} ${kind.toLowerCase()}, ${entry.hoursPerDay}h a day`, kind, category, entry.price, planPeriods[kind], entry.totalHours, entry.hoursPerDay),
      setup, section: "limited" as const, terms: MEMBERSHIP_TERMS.limited[kind] }))),
    ...periods.map(kind => ({ ...plan(`${setup}-unlimited-${kind.toLowerCase()}`, `${name} ${kind.toLowerCase()} unlimited`, kind, category, MEMBERSHIP_UNLIMITED[kind === "Weekly" ? "weekly" : "monthly"][setup], planPeriods[kind], planPeriods[kind] * 24, 24),
      setup, section: "unlimited" as const, terms: MEMBERSHIP_TERMS.unlimited[kind] })),
  ];
});
const formerNames = ["Weekly PC Pass", "Weekly PS5 Pass", "Monthly PC Pass", "Monthly PS5 Pass"];
/** Every pass of the café. One that was set up before the price list existed sees the price sheet next to its own passes. */
export function pricedPlans({ settings, plans }: Pick<Data, "settings" | "plans">): Plan[] {
  if (settings.priceList) return plans;
  const sheet = priceSheet.map(entry => {
    const old = plans.find(value => value.id === entry.id);
    if (!old) return { ...entry };
    return old.section ? old : { ...entry, ...old, name: formerNames.includes(old.name) ? entry.name : old.name, terms: old.terms === standardTerms ? entry.terms : old.terms };
  });
  return [...sheet, ...plans.filter(value => !priceSheet.some(entry => entry.id === value.id))];
}
const plans = [
  ...priceSheet,
  plan("pc-daily", "PC Day Pass", "Daily", "pc", 239, 1, 3, 3),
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
      stampDiscounted: true, priceList: true, campaign: "", birthdayReward: "", notifications: true, peakStart: 17, peakEnd: 21, happy: 0,
    },
    people: [], stations, products: CAFE_ITEMS.map(item => ({ ...item, available: true, stock: null, lowStock: 5, photo: "", variants: "" })),
    plans: plans.map(entry => ({ ...entry })), bookings: [], sessions: [], dining: [], passes: [], devices: [], campaigns: [], orders: [], memberships: [], invoices: [], transactions: [],
    ledger: [], reviews: [], notices: [], audit: [], expenses: [], invoiceSequence: 1000,
    logins: [], challenges: [], requests: [], qrAccess: [], gatewayOrders: [],
  };
}
