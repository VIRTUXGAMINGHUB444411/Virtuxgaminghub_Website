import { db, id, passwordHash, person, secret } from "./db";
import { audit, category, customer, day, find, flag, invoiceStamps, ledger, notice, num, requireValue, round, staffNotice, str, validImage, type Input } from "./domain";
import { allowed, isLive, methods, orderBilled, paid, staffRoles, type Data, type Invoice, type InvoiceLine, type Person, type Plan, type Product, type Role } from "./model";

export const emailField = (input: Input) => {
  const email = str(input, "email", 150).toLowerCase();
  requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email address.");
  return email;
};
export function createPerson(data: Data, input: Input, role: Role = "Customer") {
  const email = emailField(input);
  requireValue(!data.people.some(entry => entry.email === email), "An account already uses that email.");
  const name = str(input, "name", 100);
  requireValue(name, "Enter a name.");
  const password = str(input, "password", 128);
  requireValue(password.length >= 8, "Use a password with at least eight characters.");
  const entry = person({ name, email, password, phone: str(input, "phone", 25) }, role);
  data.people.push(entry);
  return entry;
}
export function savePerson(data: Data, actor: Person, entry: Person, input: Input, now: number, staff = false) {
  const name = str(input, "name", 100);
  const email = emailField(input);
  requireValue(name && !data.people.some(value => value.id !== entry.id && value.email === email), "Enter a name and an unused email.");
  const birthday = str(input, "birthday", 10);
  requireValue(!birthday || (/^\d{4}-\d{2}-\d{2}$/.test(birthday) && Number.isFinite(Date.parse(birthday)) && Date.parse(birthday) < now), "Enter a valid birthday.");
  const photo = str(input, "photo", 600000);
  requireValue(validImage(photo), "Choose a PNG, JPEG, WebP, or image URL.");
  const phone = str(input, "phone", 25);
  if (entry.email !== email) entry.emailVerified = false;
  if (entry.phone !== phone) entry.phoneVerified = false;
  Object.assign(entry, { name, email, photo, birthday, phone, address: str(input, "address") });
  if (staff) {
    const active = flag(input, "active");
    requireValue(entry.role !== "Owner" || (active && actor.id === entry.id), "The owner account cannot be disabled or reassigned.");
    entry.active = active;
    entry.notes = str(input, "notes", 1000);
    entry.discount = num(input, "discount", 0, 100, false);
    if (entry.role !== "Customer") {
      const role = str(input, "role") as Role;
      requireValue((staffRoles as readonly string[]).includes(role) && (role !== "Owner" || entry.role === "Owner"), "Choose a staff role.");
      requireValue(entry.role !== "Owner" || role === "Owner", "Owner permissions cannot be removed.");
      entry.role = role;
      entry.shift = str(input, "shift");
    }
    if (!active) {
      db().prepare("DELETE FROM logins WHERE person = ?").run(entry.id);
      db().prepare("DELETE FROM qr_access WHERE person = ?").run(entry.id);
    }
  }
  audit(data, actor.id, "Profile updated", entry.id, now);
}

export function peopleAction(data: Data, actor: Person, action: string, input: Input, now: number) {
  const staff = action.startsWith("staff.");
  if (action.endsWith(".create")) {
    const role = staff ? str(input, "role") as Role : "Customer";
    requireValue(!staff || (role !== "Owner" && (staffRoles as readonly string[]).includes(role)), "Choose a staff role.");
    const password = secret().slice(0, 16);
    const entry = createPerson(data, { ...input, password }, role);
    entry.mustReset = true;
    if (staff) entry.shift = str(input, "shift");
    audit(data, actor.id, staff ? "Staff account created" : "Customer account created", entry.id, now);
    return { password };
  }
  const entry = find(data.people, str(input, "id"), "Account");
  requireValue(staff ? entry.role !== "Customer" : entry.role === "Customer", "Choose an account from this section.");
  if (action.endsWith(".reset")) {
    requireValue(entry.role !== "Owner", "Change the owner password from account settings.");
    const password = secret().slice(0, 16);
    entry.password = passwordHash(password);
    entry.mustReset = true;
    db().prepare("DELETE FROM logins WHERE person = ?").run(entry.id);
    db().prepare("DELETE FROM qr_access WHERE person = ?").run(entry.id);
    audit(data, actor.id, "Temporary password issued", entry.id, now);
    return { password };
  }
  savePerson(data, actor, entry, input, now, true);
}

export function priceMenu(data: Data, actor: Person, action: string, input: Input, now: number) {
  const key = str(input, "id");
  const old = key ? find(data.products, key, "Menu item") : null;
  if (action === "menu.price") {
    requireValue(old, "Choose an item to edit its price.");
    old.price = round(num(input, "price", 0, 100000, false));
    audit(data, actor.id, "Menu price saved", old.name, now);
    return;
  }
  const category = str(input, "category") as Product["category"];
  const name = str(input, "name", 100);
  const photo = str(input, "photo", 600000);
  requireValue(name && ["drinks", "snacks", "cakes", "combos"].includes(category) && validImage(photo), "Enter a product name, category and valid photo.");
  const product: Product = {
    id: old?.id ?? id("ITEM"), category, name, photo, subcategory: str(input, "subcategory"), price: round(num(input, "price", 0, 100000, false)),
    description: str(input, "description", 600), badge: str(input, "badge"), isVeg: flag(input, "isVeg"), popular: flag(input, "popular"),
    available: flag(input, "available"), archived: flag(input, "archived"), stock: input.stock === "" || input.stock == null ? null : num(input, "stock", 0, 100000),
    lowStock: num(input, "lowStock", 0, 100000), variants: str(input, "variants"),
  };
  if (old) Object.assign(old, product);
  else data.products.unshift(product);
  if (product.stock !== null && product.stock <= product.lowStock) staffNotice(data, "menu", `${product.name} has ${product.stock} in stock.`, now);
  audit(data, actor.id, "Menu item saved", product.name, now);
}

export function loyalty(data: Data, actor: Person, action: string, input: Input, now: number) {
  if (action === "reward.redeem") {
    const size = data.settings.rewardSize;
    const rewardDays = data.settings.rewardDays;
    const spendable = rewardDays ? Math.max(0, data.ledger
      .filter(entry => entry.person === actor.id && entry.kind === "Stamps" && entry.created >= now - rewardDays * day)
      .reduce((sum, entry) => sum + entry.delta, 0)) : actor.stamps;
    requireValue(data.settings.loyalty && Math.min(actor.stamps, spendable) >= size, "You do not have enough eligible stamps.");
    ledger(data, actor, "Stamps", -size, "Reward redeemed", actor.id, now);
    const reward = id("GIFT");
    ledger(data, actor, "Reward", 1, data.settings.reward, actor.id, now, reward);
    notice(data, actor.id, `Show ${reward} at the counter to collect ${data.settings.reward.toLowerCase()}.`, now);
    staffNotice(data, "loyalty", `${actor.name} redeemed ${reward}.`, now);
    audit(data, actor.id, "Loyalty reward redeemed", reward, now);
    return { id: reward };
  }
  if (action === "reward.claim") {
    const code = str(input, "code").toUpperCase();
    const reward = data.ledger.find(entry => entry.kind === "Reward" && entry.source === code);
    requireValue(reward && !reward.claimedAt, "This gift code is invalid or already collected.");
    reward.claimedAt = now;
    notice(data, reward.person, `Your reward ${code} was collected at the café.`, now);
    audit(data, actor.id, "Gift collected", code, now);
    return;
  }
  const entry = customer(data, str(input, "person"));
  const reason = str(input, "reason", 400);
  const delta = num(input, "delta", -60000, 60000);
  requireValue(reason && delta, "Enter a nonzero adjustment and a reason.");
  const stamps = action === "reward.adjust";
  if (stamps) requireValue(entry.stamps + delta >= 0, "This adjustment exceeds the current stamp balance.");
  ledger(data, entry, stamps ? "Stamps" : "Minutes", delta, reason, actor.id, now);
  notice(data, entry.id, `Your ${stamps ? "loyalty stamps" : "gaming wallet"} changed by ${delta}.`, now);
  audit(data, actor.id, stamps ? "Stamps adjusted" : "Gaming minutes adjusted", `${entry.id} · ${delta} · ${reason}`, now);
}

export function membership(data: Data, actor: Person, action: string, input: Input, now: number) {
  if (action === "plan.save") {
    const key = str(input, "id");
    const old = key ? find(data.plans, key, "Pass plan") : null;
    const plan: Plan = {
      id: old?.id ?? id("PLAN"), name: str(input, "name"), kind: str(input, "kind"),
      days: num(input, "days", 1, 3650), minutes: num(input, "minutes", 1, 600000), daily: num(input, "daily", 1, 1440),
      price: round(num(input, "price", 0, 100000, false)), category: category(input, "category", true) || "",
      stations: str(input, "stations"), terms: str(input, "terms", 1200), active: flag(input, "active"),
    };
    requireValue(plan.name && plan.daily <= plan.minutes && !!plan.kind, "Enter a name, pass type and valid hour allowance.");
    requireValue(!plan.stations || plan.stations.split(",").every(key => data.stations.some(station => station.id === key.trim())), "Enter valid station IDs separated by commas.");
    if (old) Object.assign(old, plan);
    else data.plans.push(plan);
    audit(data, actor.id, "Pass plan saved", plan.name, now);
    return;
  }
  if (action === "membership.assign") {
    const owner = customer(data, str(input, "person"));
    const plan = find(data.plans, str(input, "plan"), "Pass plan");
    requireValue(plan.active, "Choose an active plan.");
    const pass = { id: id("PASS"), person: owner.id, plan: plan.id, name: plan.name, start: now, expires: now + plan.days * day,
      minutes: plan.minutes, included: plan.minutes, daily: plan.daily, category: plan.category, stations: plan.stations, status: "Active" as const };
    data.memberships.unshift(pass);
    if (plan.price && !flag(input, "complimentary")) {
      const invoice = makeInvoice(data, { person: owner.id, name: owner.name, label: plan.name, source: pass.id,
        lines: [{ name: plan.name, amount: plan.price, kind: "Pass" }], discount: 0 }, now);
      data.invoices.unshift(invoice);
    }
    notice(data, owner.id, `${plan.name} is active for ${plan.days} days.`, now);
    audit(data, actor.id, "Pass assigned", pass.id, now);
    return;
  }
  const pass = find(data.memberships, str(input, "id"), "Membership");
  const reason = str(input, "reason", 400);
  requireValue(reason, "Enter a reason for the membership adjustment.");
  const status = str(input, "status");
  requireValue(["Active", "Suspended", "Cancelled"].includes(status), "Choose a membership status.");
  const days = num(input, "days", -365, 365);
  const minutes = num(input, "minutes", -60000, 60000);
  requireValue(pass.minutes + minutes >= 0 && pass.expires + days * day >= pass.start, "The adjustment exceeds the pass balance or validity.");
  pass.status = status as typeof pass.status;
  pass.expires += days * day;
  pass.minutes += minutes;
  if (minutes) data.ledger.unshift({ id: id("L"), person: pass.person, kind: "Minutes", delta: minutes, reason: `${pass.name} · ${reason}`, actor: actor.id, created: now, source: pass.id });
  notice(data, pass.person, `Your ${pass.name} was updated.`, now);
  audit(data, actor.id, "Pass adjusted", `${pass.id} · ${days} days · ${minutes} minutes · ${reason}`, now);
}

function makeInvoice(data: Data, input: Pick<Invoice, "person" | "name" | "label" | "source" | "lines" | "discount">, now: number): Invoice {
  const settings = data.settings;
  const subtotal = round(input.lines.reduce((sum, line) => sum + line.amount, 0));
  const discount = input.discount;
  const net = round(subtotal - discount);
  const service = round(net * settings.service / 100);
  const tax = round((net + service) * settings.tax / 100);
  const eligible = input.lines.filter(line => ({ Gaming: settings.stampGaming, Food: settings.stampFood, Pass: settings.stampPass, Other: false })[line.kind])
    .reduce((sum, line) => sum + line.amount, 0);
  return {
    ...input, id: `${settings.invoicePrefix}-${++data.invoiceSequence}`, created: now, subtotal, discount, tax, service, total: round(net + tax + service),
    stampSpend: settings.loyalty && (!discount || settings.stampDiscounted) && subtotal ? round(eligible * net / subtotal) : 0,
    stampThreshold: settings.stampThreshold, stampPurchase: settings.stampPurchase, stampDiscounted: settings.stampDiscounted,
    cafe: settings.name, address: settings.address, phone: settings.phone, taxId: settings.taxId,
  };
}
export function billing(data: Data, actor: Person, action: string, input: Input, now: number) {
  if (action === "invoice.create") {
    const key = str(input, "source");
    const source = key || id("SALE");
    requireValue(!data.invoices.some(entry => entry.source === source), "An invoice already exists for this visit.", 409);
    const session = data.sessions.find(entry => entry.id === source);
    const dining = data.dining.find(entry => entry.id === source);
    const booking = data.bookings.find(entry => entry.id === (session?.booking || source));
    if (booking && !session) requireValue(!data.sessions.some(entry => entry.booking === booking.id) && ["Completed", "No-show"].includes(booking.status), "Complete the booking before billing it.");
    requireValue(!key || session || dining || booking, "Choose a visit to invoice.");
    requireValue(!session || !isLive(session), "End the gaming session before finalizing a bill.");
    requireValue(!data.orders.some(entry => entry.source === source && entry.status === "Pending"), "Approve or reject pending food orders first.");
    const orders = data.orders.filter(entry => entry.source === source && orderBilled(entry));
    requireValue(orders.every(entry => entry.status === "Served"), "Mark all approved orders served before finalizing the bill.");
    const lines: InvoiceLine[] = [];
    if (session) lines.push({ name: `${session.label} · ${session.minutes} minutes`, amount: session.total, kind: "Gaming" });
    else if (booking) lines.push({ name: `${booking.label} · ${booking.minutes} minutes`, amount: booking.total, kind: "Gaming" });
    for (const order of orders) for (const line of order.items) lines.push({ name: `${line.quantity} × ${line.name}${line.variant ? ` (${line.variant})` : ""}`, amount: round(line.quantity * line.price), kind: "Food" });
    const manual = str(input, "item");
    if (manual) lines.push({ name: manual, amount: round(num(input, "amount", 0, 100000, false)), kind: "Other" });
    requireValue(lines.length, "Add a billable visit or a manual line.");
    const subtotal = round(lines.reduce((sum, line) => sum + line.amount, 0));
    const discount = round((session?.discount ?? 0) + num(input, "discount", 0, subtotal, false));
    requireValue(discount <= subtotal, "Discount exceeds the bill subtotal.");
    const account = session?.person || dining?.person || booking?.person || str(input, "person");
    const entry = account ? find(data.people, account, "Customer") : null;
    const invoice = makeInvoice(data, {
      person: account, name: entry?.name || session?.name || booking?.name || str(input, "name") || "Walk-in",
      label: session?.label || (dining ? `Table ${dining.table}` : booking?.label || "Counter"), source, lines, discount,
    }, now);
    requireValue(!booking || booking.advance <= invoice.total, "The advance exceeds this bill. Refund the difference first.");
    data.invoices.unshift(invoice);
    if (booking?.advance) {
      data.transactions.filter(transaction => transaction.reference === booking.id && !transaction.invoice)
        .forEach(transaction => { transaction.invoice = invoice.id; });
    }
    if (dining) dining.expires = now;
    invoiceStamps(data, invoice, now, actor.id);
    notice(data, account, `Invoice ${invoice.id} is available in your player account.`, now);
    audit(data, actor.id, "Invoice finalized", invoice.id, now);
    return { id: invoice.id };
  }
  const method = str(input, "method") as typeof methods[number];
  requireValue(methods.includes(method), "Choose Cash, UPI, or Card.");
  if (action === "expense.record") {
    const note = str(input, "reason");
    requireValue(note, "Enter an expense description.");
    const amount = round(num(input, "amount", 0.01, 1000000, false));
    data.expenses.unshift({ id: id("EXP"), note, created: now, amount, method });
    audit(data, actor.id, "Expense recorded", note, now);
    return;
  }
  const invoice = find(data.invoices, str(input, "id"), "Invoice");
  const refund = action === "invoice.refund";
  const reference = str(input, "reason", 250);
  if (refund) requireValue(reference, "Enter a refund reason.");
  const balance = paid(invoice, data.transactions);
  const available = refund ? balance : round(invoice.total - balance);
  const amount = round(num(input, "amount", 0.01, available, false));
  data.transactions.unshift({ id: id("TX"), invoice: invoice.id, person: invoice.person, created: now, amount, method,
    type: refund ? "Refund" : "Payment", reference });
  invoiceStamps(data, invoice, now, actor.id);
  notice(data, invoice.person, `${refund ? "Refund" : "Payment"} recorded for invoice ${invoice.id}.`, now);
  audit(data, actor.id, refund ? "Refund recorded" : "Payment recorded", `${invoice.id} · ${amount} · ${method} · ${reference}`, now);
}

export function feedback(data: Data, actor: Person | null, action: string, input: Input, now: number) {
  if (action === "feedback.reply") {
    const entry = find(data.reviews, str(input, "id"), "Feedback");
    entry.reply = str(input, "reply", 700);
    entry.status = flag(input, "resolved") ? "Resolved" : "Open";
    entry.public = flag(input, "public");
    notice(data, entry.person, "The Virtux team responded to your feedback.", now);
    audit(data, actor.id, "Feedback updated", entry.id, now);
    return;
  }
  const comment = str(input, "comment", 1600);
  requireValue(comment, "Tell us about your visit.");
  const scores = {};
  for (const key of ["Gaming", "Equipment", "Food", "Staff"]) if (input[key]) scores[key] = num(input, key, 1, 5);
  const entry = { id: id("REV"), person: actor?.id ?? "", name: flag(input, "anonymous") ? "Anonymous" : actor?.name || str(input, "name") || "Guest",
    rating: num(input, "rating", 1, 5), category: str(input, "category"), comment, created: now, status: "Open" as const, reply: "", public: false, scores };
  data.reviews.unshift(entry);
  staffNotice(data, "feedback", `New ${entry.rating}/5 feedback received.`, now);
}

export function changeSettings(data: Data, actor: Person, input: Input, now: number) {
  const next = { ...data.settings };
  const texts = ["name", "logo", "favicon", "banner", "accent", "address", "phone", "email", "social", "maps", "open", "close", "holidays", "terms", "privacy", "cancellation", "taxId", "invoicePrefix", "reward", "campaign", "birthdayReward"] as const;
  const booleans = ["diningQr", "loyalty", "stampGaming", "stampFood", "stampPass", "stampDiscounted", "notifications"] as const;
  const numbers = { cancelHours: [0, 168], bookingDays: [1, 365], advance: [0, 100], tax: [0, 100], service: [0, 100], qrMinutes: [5, 240],
    maxIdle: [5, 240], stampThreshold: [1, 100000], stampPurchase: [1, 100], rewardSize: [1, 1000], rewardDays: [0, 3650],
    peakStart: [0, 23], peakEnd: [1, 24], happy: [0, 100] } as const;
  for (const key of texts) if (key in input) next[key] = str(input, key, 2500);
  for (const key of booleans) if (key in input) next[key] = flag(input, key);
  for (const [key, [min, max]] of Object.entries(numbers)) if (key in input) next[key] = num(input, key, min, max, !["tax", "advance", "service", "happy"].includes(key));
  if ("printer" in input) {
    const printer = str(input, "printer");
    requireValue(["A4", "58mm", "80mm"].includes(printer), "Choose a supported receipt format.");
    next.printer = printer as typeof next.printer;
  }
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  requireValue(next.name && /^#[\da-f]{6}$/i.test(next.accent) && /^[a-z\d-]{1,12}$/i.test(next.invoicePrefix) &&
    validTime.test(next.open) && validTime.test(next.close) && next.open < next.close && next.peakStart < next.peakEnd &&
    validImage(next.logo) && validImage(next.favicon) && (!next.social || /^https:\/\//.test(next.social)) && (!next.maps || /^https:\/\//.test(next.maps)),
    "Check the café name, colours, links, opening hours, peak hours and invoice prefix.");
  Object.assign(data.settings, next);
  audit(data, actor.id, "Business settings saved", "Café configuration", now);
}
