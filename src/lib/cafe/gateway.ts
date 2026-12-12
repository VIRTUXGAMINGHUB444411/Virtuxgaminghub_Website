import { createHmac } from "node:crypto";
import { db, id, sessionUser, withData } from "./db";
import { activeBooking, audit, CafeError, invoiceStamps, minute, notice, requireValue, round, staffNotice, str, type Input } from "./domain";
import { paid, type PaymentMethod } from "./model";
import { safeEqual } from "./identity";

export const gatewayEnabled = () => !!(process.env.VIRTUX_RAZORPAY_KEY_ID && process.env.VIRTUX_RAZORPAY_KEY_SECRET && process.env.VIRTUX_RAZORPAY_WEBHOOK_SECRET);
type Payment = { id: string; order_id: string; currency: string; amount: number; status: string; method: string };
async function razorpay<T>(path: string, body?: Record<string, unknown>) {
  const auth = Buffer.from(`${process.env.VIRTUX_RAZORPAY_KEY_ID}:${process.env.VIRTUX_RAZORPAY_KEY_SECRET}`).toString("base64");
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(12000),
  });
  requireValue(response.ok, "The payment provider is temporarily unavailable.", 502);
  return response.json() as Promise<T>;
}
const method = (name: string): PaymentMethod => name === "upi" ? "UPI" : name === "card" ? "Card" : "Online";
export async function beginPayment(input: Input, token: string, now: number) {
  requireValue(gatewayEnabled(), "Online payments are unavailable. Pay at the café counter.", 503);
  const source = str(input, "id", 70);
  const kind = str(input, "kind");
  requireValue(kind === "invoice" || kind === "advance", "Choose an invoice or booking to pay.");
  const intent = withData(data => {
    const user = sessionUser(data, token, now);
    requireValue(user && !user.mustReset && user.role === "Customer", "Sign in to your player account.", 401);
    let amount = 0;
    if (kind === "invoice") {
      const invoice = data.invoices.find(entry => entry.id === source && entry.person === user.id);
      requireValue(invoice, "That invoice is unavailable.", 404);
      amount = round(invoice.total - paid(invoice, data.transactions));
    } else {
      const booking = data.bookings.find(entry => entry.id === source && entry.person === user.id);
      requireValue(booking && activeBooking(booking) && booking.start > now && data.settings.advance > 0, "This booking is ineligible for an online advance.");
      amount = round(booking.total * data.settings.advance / 100 - booking.advance);
    }
    const paise = Math.round(amount * 100);
    requireValue(paise >= 100, "There is no eligible online balance of at least ₹1.");
    db().prepare("DELETE FROM gateway_orders WHERE id LIKE 'LOCAL-%' AND created < ?").run(now - 2 * minute);
    const reuse = db().prepare("SELECT id FROM gateway_orders WHERE source = ? AND kind = ? AND amount = ? AND person = ? AND payment IS NULL ORDER BY created DESC LIMIT 1").get(source, kind, paise, user.id);
    requireValue(!String(reuse?.id || "").startsWith("LOCAL-"), "Your checkout is already being prepared. Try again shortly.", 409);
    const key = String(reuse?.id || id("LOCAL"));
    if (!reuse) db().prepare("INSERT INTO gateway_orders VALUES (?, ?, ?, ?, ?, ?, ?, NULL)").run(key, key, user.id, source, kind, paise, now);
    return { key, create: !reuse, amount: paise, user: { name: user.name, email: user.email, phone: user.phone }, name: data.settings.name };
  });
  let order = intent.key;
  if (intent.create) {
    try {
      const created = await razorpay<{ id: string; amount: number; currency: string }>("orders", {
        amount: intent.amount, currency: "INR", receipt: intent.key, notes: { source, kind },
      });
      requireValue(/^order_[a-z\d]+$/i.test(created.id) && created.amount === intent.amount && created.currency === "INR", "The provider returned an invalid order.", 502);
      order = created.id;
      db().prepare("UPDATE gateway_orders SET id = ? WHERE id = ?").run(order, intent.key);
    } catch (error) {
      db().prepare("DELETE FROM gateway_orders WHERE id = ?").run(intent.key);
      throw error;
    }
  }
  return { key: process.env.VIRTUX_RAZORPAY_KEY_ID, order, amount: intent.amount, name: intent.name, user: intent.user };
}

export function settleGateway(payment: Payment, now = Date.now()) {
  requireValue(payment && /^pay_[a-z\d]+$/i.test(payment.id) && /^order_[a-z\d]+$/i.test(payment.order_id), "Invalid payment data.");
  if (payment.status !== "captured") return false;
  return withData(data => {
    const paymentOrder = db().prepare("SELECT * FROM gateway_orders WHERE id = ?").get(payment.order_id);
    if (!paymentOrder) return false;
    requireValue(payment.amount === Number(paymentOrder.amount) && payment.currency === "INR", "Payment amount or currency does not match.");
    if (paymentOrder.payment === payment.id) return true;
    requireValue(!paymentOrder.payment, "A payment already settled this order.", 409);
    if (db().prepare("SELECT 1 FROM gateway_orders WHERE payment = ?").get(payment.id)) return true;
    const person = String(paymentOrder.person), source = String(paymentOrder.source);
    const kind = String(paymentOrder.kind), amount = Number(paymentOrder.amount) / 100;
    const isAdvance = kind === "advance";
    const booking = isAdvance ? data.bookings.find(entry => entry.id === source && entry.person === person) : null;
    const invoice = isAdvance && booking ? data.invoices.find(entry => entry.source === booking.id ||
      data.sessions.some(session => session.booking === booking.id && session.id === entry.source)) :
      data.invoices.find(entry => entry.id === source && entry.person === person);
    requireValue(invoice || booking, "The matching booking or invoice is unavailable.", 409);
    const overpayment = invoice && paid(invoice, data.transactions) + amount > invoice.total;
    if (booking) {
      booking.advance = round(booking.advance + amount);
      booking.advanceMethod ||= method(payment.method);
    }
    data.transactions.unshift({ id: id("TX"), person, created: now, invoice: invoice?.id || "", amount,
      method: method(payment.method), type: isAdvance ? "Advance" : "Payment", reference: isAdvance ? source : payment.id });
    db().prepare("UPDATE gateway_orders SET payment = ? WHERE id = ?").run(payment.id, payment.order_id);
    if (invoice) invoiceStamps(data, invoice, now, "Razorpay");
    if (overpayment || (booking && !activeBooking(booking) && !invoice)) staffNotice(data, "billing", `Review the online payment ${payment.id} for ${source}.`, now);
    audit(data, "Razorpay", "Captured payment recorded", `${source} · ${payment.id} · ₹${amount}`, now);
    notice(data, person, `Your online payment for ${source} was confirmed.`, now);
    return true;
  });
}
export async function confirmPayment(input: Input, token: string, now: number) {
  requireValue(gatewayEnabled(), "Online payments are unavailable.", 503);
  const order = str(input, "order", 70), payment = str(input, "payment", 70), signature = str(input, "signature", 128);
  requireValue(/^order_[a-z\d]+$/i.test(order) && /^pay_[a-z\d]+$/i.test(payment), "The payment result is invalid.");
  withData(data => {
    const user = sessionUser(data, token, now);
    requireValue(user && db().prepare("SELECT 1 FROM gateway_orders WHERE id = ? AND person = ?").get(order, user.id), "This payment is unavailable.", 403);
  });
  const expected = createHmac("sha256", process.env.VIRTUX_RAZORPAY_KEY_SECRET).update(`${order}|${payment}`).digest("hex");
  requireValue(safeEqual(signature, expected), "The payment signature did not match.", 403);
  const captured = await razorpay<Payment>(`payments/${payment}`);
  requireValue(captured.order_id === order, "The payment did not match this order.");
  return { settled: settleGateway(captured, now) };
}
export function gatewayWebhook(body: string, signature: string) {
  requireValue(gatewayEnabled(), "Payment webhooks are unavailable.", 503);
  const expected = createHmac("sha256", process.env.VIRTUX_RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex");
  requireValue(safeEqual(signature, expected), "Invalid webhook signature.", 403);
  let event: { event: string; payload: { payment?: { entity?: Payment } } };
  try { event = JSON.parse(body); } catch { throw new CafeError("Invalid webhook event."); }
  if (event.event === "payment.captured" && event.payload?.payment?.entity) settleGateway(event.payload.payment.entity);
}
