import { NextRequest, NextResponse } from "next/server";
import { backupFile, cookieName, countAttempt, db, digest, loginSession, passwordHash, sessionUser, verifyPassword, withData } from "@/lib/cafe/db";
import { audit, CafeError, day, minute, requireValue, slotAvailable, snapshot, staffNotice, str, sweep, bookingStart, bookingPrice, type Input } from "@/lib/cafe/domain";
import { bookings, qrOrders, updateSession, updateStation } from "@/lib/cafe/operations";
import { billing, changeSettings, createPerson, emailField, feedback, loyalty, membership, peopleAction, priceMenu, savePerson } from "@/lib/cafe/management";
import { allowed, indiaDate, money, paid, type Data, type Person } from "@/lib/cafe/model";
import { emailCode, emailEnabled, mfa, normalPhone, requireMfa, resetWithEmail, sendEmail, setChallenge, smsEnabled, smsVerification, useChallenge } from "@/lib/cafe/identity";
import { beginPayment, confirmPayment, gatewayEnabled } from "@/lib/cafe/gateway";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const access: Record<string, string> = {
  "staff.touch": "dashboard", "mfa.begin": "dashboard", "mfa.enable": "dashboard", "mfa.disable": "dashboard",
  "booking.advance": "billing",
  "station.save": "stations", "station.price": "pricing",
  "session.start": "sessions", "session.pause": "sessions", "session.resume": "sessions", "session.adjust": "sessions",
  "session.transfer": "sessions", "session.discount": "sessions", "session.decline": "sessions", "session.end": "sessions", "session.cancel": "sessions",
  "qr.issue": "qr", "qr.revoke": "qr", "order.status": "orders",
  "customer.create": "customers", "customer.save": "customers", "customer.reset": "customers",
  "staff.create": "staff", "staff.save": "staff", "staff.reset": "staff",
  "menu.save": "menu", "menu.price": "pricing", "plan.save": "memberships",
  "membership.assign": "memberships", "membership.save": "memberships", "wallet.adjust": "wallet", "reward.adjust": "loyalty", "reward.claim": "loyalty",
  "invoice.create": "billing", "invoice.payment": "billing", "invoice.refund": "billing", "expense.record": "billing",
  "feedback.reply": "feedback", "settings.save": "settings",
};
const customerActions = new Set(["booking.create", "booking.edit", "booking.status", "session.request", "qr.station", "qr.dining",
  "order.create", "reward.redeem", "profile.save", "account.password", "notice.read"]);
const headers = { "Cache-Control": "no-store" };
const cookie = (request: NextRequest) => request.cookies.get(cookieName)?.value || "";
function response(payload: unknown, status = 200) { return NextResponse.json(payload, { status, headers }); }
function failure(error: unknown) {
  if (error instanceof CafeError) return response({ error: error.message }, error.status);
  console.error(error);
  return response({ error: "The café service could not complete that request." }, 500);
}
export function GET(request: NextRequest) {
  try {
    if (request.nextUrl.searchParams.has("backup")) {
      withData(data => {
        const now = Date.now();
        const user = sessionUser(data, cookie(request), now, true);
        requireValue(user?.role === "Owner" && !user.mustReset, "The owner account is required to download a backup.", 403);
        audit(data, user.id, "Database backup exported", "SQLite snapshot", now);
      });
      return new NextResponse(new Uint8Array(backupFile()), { headers: { ...headers, "Content-Type": "application/vnd.sqlite3",
        "Content-Disposition": `attachment; filename="virtux-${indiaDate(Date.now())}.sqlite"` } });
    }
    return response(withData(data => {
      const now = Date.now();
      sweep(data, now);
      const user = sessionUser(data, cookie(request), now);
      if (!request.nextUrl.searchParams.has("availability")) return { ...snapshot(data, user, now),
        integrations: { email: emailEnabled(), sms: smsEnabled(), payments: gatewayEnabled() } };
      const input = Object.fromEntries(request.nextUrl.searchParams);
      const selected = data.stations.filter(entry => entry.category === input.category && entry.active);
      const minutes = Number(input.minutes);
      requireValue(Number.isInteger(minutes) && minutes >= 5 && minutes <= 1440, "Choose a valid duration.");
      const start = bookingStart(input, data, minutes, now);
      const stations = selected.filter(station => minutes >= station.minimum && minutes <= station.maximum && slotAvailable(data, station, start, minutes, now, input.exclude && data.bookings.some(booking => booking.id === input.exclude && (booking.person === user?.id || allowed(user, "bookings"))) ? input.exclude : undefined));
      return { stations: stations.map(station => ({ id: station.id, name: station.name,
        total: bookingPrice(data, station, start, minutes, user?.discount), minimum: station.minimum, maximum: station.maximum })) };
    }));
  } catch (error) { return failure(error); }
}
function execute(data: Data, action: string, input: Input, user: Person | null, token: string, now: number) {
  if (action === "register" || action === "login") {
    let entry: Person;
    if (action === "register") {
      entry = createPerson(data, input);
      staffNotice(data, "customers", `${entry.name} created a player account.`, now);
      audit(data, entry.id, "Customer registered", entry.id, now);
    } else {
      const email = emailField(input);
      const password = str(input, "password", 128);
      entry = data.people.find(candidate => candidate.email === email && candidate.active);
      const fallback = data.people.find(candidate => candidate.role === "Owner").password;
      requireValue(verifyPassword(password, entry?.password ?? fallback) && entry, "The email or password is incorrect.", 401);
      requireMfa(entry, input, now);
    }
    if (token) db().prepare("DELETE FROM logins WHERE token = ?").run(digest(token));
    entry.lastLogin = now;
    if (entry.role !== "Customer") audit(data, entry.id, "Staff signed in", entry.name, now);
    return { cookie: loginSession(entry, now), maxAge: entry.role === "Customer" ? 14 * day / 1000 : day / 1000, value: { role: entry.role, mustReset: !!entry.mustReset } };
  }
  if (action === "logout") {
    if (token) db().prepare("DELETE FROM logins WHERE token = ?").run(digest(token));
    if (user && user.role !== "Customer") audit(data, user.id, "Staff signed out", user.name, now);
    return { cookie: "", maxAge: 0 };
  }
  if (action === "feedback.create") { feedback(data, user, action, input, now); return {}; }
  requireValue(user, "Sign in to continue.", 401);
  requireValue(!user.mustReset || action === "account.password", "Change your temporary password before continuing.", 403);
  if (access[action]) requireValue(allowed(user, access[action]), "Your role cannot perform this action.", 403);
  else requireValue(customerActions.has(action), "Unknown action.", 404);
  if (action === "staff.touch") return {};
  if (action.startsWith("mfa.")) return { value: mfa(data, user, action, input, now) };
  if (action === "profile.save") { savePerson(data, user, user, input, now); return {}; }
  if (action === "account.password") {
    const password = str(input, "password", 128);
    requireValue(verifyPassword(str(input, "current", 128), user.password), "The current password is incorrect.", 403);
    requireValue(password.length >= 8, "Use a password with at least eight characters.");
    user.password = passwordHash(password);
    user.mustReset = false;
    db().prepare("DELETE FROM logins WHERE person = ? AND token <> ?").run(user.id, digest(token));
    db().prepare("DELETE FROM qr_access WHERE person = ?").run(user.id);
    audit(data, user.id, "Password changed", user.id, now);
    return {};
  }
  if (action === "notice.read") {
    for (const entry of data.notices) if (entry.person === user.id) entry.read = true;
    return {};
  }
  if (action.startsWith("booking.")) return { value: bookings(data, user, action, input, now) };
  if (action.startsWith("session.")) return { value: updateSession(data, user, action, input, now) };
  if (action.startsWith("station.")) return { value: updateStation(data, user, input, now, action === "station.price") };
  if (action.startsWith("qr.") || action.startsWith("order.")) return { value: qrOrders(data, user, action, input, now) };
  if (action.startsWith("customer.") || action.startsWith("staff.")) return { value: peopleAction(data, user, action, input, now) };
  if (action.startsWith("menu.")) return { value: priceMenu(data, user, action, input, now) };
  if (action.startsWith("plan.") || action.startsWith("membership.")) return { value: membership(data, user, action, input, now) };
  if (action.startsWith("wallet.") || action.startsWith("reward.")) return { value: loyalty(data, user, action, input, now) };
  if (action.startsWith("invoice.") || action === "expense.record") return { value: billing(data, user, action, input, now) };
  if (action === "feedback.reply") return { value: feedback(data, user, action, input, now) };
  if (action === "settings.save") return { value: changeSettings(data, user, input, now) };
  throw new CafeError("Unknown action.", 404);
}
const identityActions = new Set(["email.send", "email.verify", "phone.send", "phone.verify", "reset.send", "reset.finish", "invoice.email"]);
async function identityAction(action: string, input: Input, token: string, now: number, address: string) {
  const sending = action.endsWith(".send") || action === "invoice.email";
  requireValue(countAttempt(`identity:${action}:${address}`, now, sending ? 12 : 18, 10 * minute), "Too many attempts. Try again in a few minutes.", 429);
  if (action.startsWith("reset.")) {
    requireValue(emailEnabled(), "Contact the café desk to reset access.", 503);
    const email = emailField(input);
    requireValue(countAttempt(`identity:${action}:${digest(email)}`, now, sending ? 3 : 6, 10 * minute), "Too many attempts. Try again in a few minutes.", 429);
    if (action === "reset.finish") return withData(data => resetWithEmail(data, input, email, now));
    const code = emailCode();
    const account = withData(data => {
      const entry = data.people.find(person => person.email === email && person.active && person.emailVerified && person.role === "Customer");
      if (entry) setChallenge(`reset:${entry.id}:${email}`, code, now + 10 * minute);
      return entry;
    });
    if (account) await sendEmail(email, "Reset your Virtux password", `Your one-time Virtux reset code is ${code}. It expires in 10 minutes.`).catch(() => undefined);
    return;
  }
  const user = withData(data => sessionUser(data, token, now, true));
  requireValue(user && !user.mustReset, "Sign in to continue.", 401);
  requireValue(countAttempt(`identity:${action}:${user.id}`, now, sending ? 4 : 7, 10 * minute), "Too many attempts. Try again in a few minutes.", 429);
  if (action === "invoice.email") {
    const invoiceId = str(input, "id");
    const delivery = withData(data => {
      requireValue(allowed(user, "billing"), "Billing access is required.", 403);
      const invoice = data.invoices.find(entry => entry.id === invoiceId);
      const recipient = data.people.find(entry => entry.id === invoice?.person);
      requireValue(invoice && recipient?.emailVerified, "An invoice with a verified customer email is required.");
      const balance = Math.max(0, invoice.total - paid(invoice, data.transactions));
      const items = invoice.lines.map(line => `${line.name}  ${money(line.amount)}`).join("\n");
      return { to: recipient.email, text: `${invoice.cafe}\n${invoice.address}\nInvoice ${invoice.id}\n\n${items}\n\nTotal ${money(invoice.total)}\nBalance ${money(balance)}` };
    });
    await sendEmail(delivery.to, `Virtux invoice ${invoiceId}`, delivery.text);
    withData(data => audit(data, user.id, "Invoice emailed", invoiceId, now));
    return;
  }
  if (action === "email.send") {
    const code = emailCode();
    setChallenge(`verify:${user.id}:${user.email}`, code, now + 10 * minute);
    await sendEmail(user.email, "Verify your Virtux email address", `Your one-time Virtux verification code is ${code}. It expires in 10 minutes.`);
    return;
  }
  if (action === "email.verify") {
    return withData(data => {
      const entry = data.people.find(person => person.id === user.id && person.email === user.email && person.active);
      requireValue(entry, "Save your current email and retry.");
      useChallenge(`verify:${user.id}:${user.email}`, str(input, "code", 12), now);
      entry.emailVerified = true;
      audit(data, user.id, "Email address verified", user.id, now);
    });
  }
  const phone = normalPhone(user.phone);
  if (action === "phone.send") { await smsVerification(phone); return; }
  await smsVerification(phone, str(input, "code", 12));
  withData(data => {
    const entry = data.people.find(person => person.id === user.id && person.phone === user.phone && person.active);
    requireValue(entry, "Save your current number and retry.");
    entry.phoneVerified = true;
    audit(data, user.id, "Phone number verified", user.id, now);
  });
}
export async function POST(request: NextRequest) {
  try {
    requireValue(request.headers.get("x-virtux-request") === "1" && request.headers.get("sec-fetch-site") !== "cross-site", "This request must come from the café website.", 403);
    const raw = await request.text();
    requireValue(raw.length <= 1000000, "This request is too large.", 413);
    let input: Input;
    try { input = JSON.parse(raw); }
    catch { throw new CafeError("Enter a valid request."); }
    requireValue(input && typeof input === "object" && !Array.isArray(input), "Enter a valid request.");
    const action = str(input, "action", 50);
    const now = Date.now();
    const token = cookie(request);
    const address = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (identityActions.has(action)) { await identityAction(action, input, token, now, address); return response({}); }
    if (action === "payment.begin" || action === "payment.confirm") {
      requireValue(countAttempt(`${action}:${address}`, now, 60, 10 * minute), "Too many checkout requests. Try again shortly.", 429);
      return response(await (action === "payment.begin" ? beginPayment(input, token, now) : confirmPayment(input, token, now)));
    }
    if (["login", "register", "feedback.create", "qr.dining", "account.password", "mfa.begin", "mfa.enable", "mfa.disable"].includes(action)) {
      const identity = action === "login" ? `:${typeof input.email === "string" ? input.email.slice(0, 150).toLowerCase() : ""}` : "";
      requireValue(countAttempt(`${action}:${address}${identity}`, now, action === "login" ? 12 : 30, 10 * minute), "Too many attempts. Try again in a few minutes.", 429);
      if (action === "login") requireValue(countAttempt(`login-address:${address}`, now, 80, 10 * minute), "Too many sign-in attempts. Try again in a few minutes.", 429);
    }
    const result = withData(data => {
      sweep(data, now);
      const user = sessionUser(data, token, now, true);
      const key = str(input, "requestId", 70);
      const dedupe = !!user && key && ["order.create", "booking.create", "invoice.create", "invoice.payment", "invoice.refund", "booking.advance", "reward.redeem"].includes(action);
      if (dedupe) {
        const saved = db().prepare("SELECT response FROM requests WHERE person = ? AND request = ?").get(user.id, key);
        if (saved) return JSON.parse(saved.response as string) as ReturnType<typeof execute>;
      }
      const value = execute(data, action, input, user, token, now);
      if (dedupe) {
        db().prepare("DELETE FROM requests WHERE created < ?").run(now - 2 * day);
        db().prepare("INSERT INTO requests VALUES (?, ?, ?, ?)").run(user.id, key, JSON.stringify(value), now);
      }
      return value;
    });
    const body = result.value === undefined ? {} : result.value;
    const output = response(body);
    if (result.cookie !== undefined) output.cookies.set(cookieName, result.cookie, { httpOnly: true, sameSite: "strict",
      secure: request.nextUrl.protocol === "https:", path: "/", maxAge: result.maxAge });
    return output;
  } catch (error) { return failure(error); }
}
