import { randomBytes } from "node:crypto";
import { db, digest, id } from "./db";
import {
  activeBooking, audit, authorizeStation, bookingPrice, bookingStart, category, customer, durationInput, find, finish,
  flag, grantQr, ledger, minute, notice, num, requireValue, round, slotAvailable, staffNotice, str, usable, type Input,
} from "./domain";
import {
  allowed, bookingStates, indiaDate, isLive, methods, orderStates, rateFor, remaining,
  type Booking, type Data, type Person, type Session, type Station,
} from "./model";

export function bookings(data: Data, actor: Person, action: string, input: Input, now: number) {
  const staff = allowed(actor, "bookings");
  if (action === "booking.create" || action === "booking.edit") {
    const previous = action === "booking.edit" ? find(data.bookings, str(input, "id"), "Booking") : null;
    if (previous) {
      requireValue(staff || (previous.person === actor.id && previous.start - now >= data.settings.cancelHours * 60 * minute), "This booking can only be changed by the desk.", 403);
      requireValue(["Pending", "Confirmed"].includes(previous.status), "Only pending or confirmed bookings can be rescheduled.");
    }
    const person = previous?.person
      ? customer(data, previous.person)
      : staff && str(input, "person") ? customer(data, str(input, "person")) : staff ? null : actor;
    const name = staff && !person ? str(input, "name") : person?.name;
    const phone = str(input, "phone", 24) || person?.phone || "";
    requireValue(name && phone, "Enter a customer name and phone number.");
    const station = find(data.stations, str(input, "station"), "Station");
    const minutes = durationInput(input, station);
    const start = bookingStart(input, data, minutes, now);
    requireValue(slotAvailable(data, station, start, minutes, now, previous?.id), "That station is occupied or already reserved for this slot.", 409);
    const total = bookingPrice(data, station, start, minutes, person?.discount);
    requireValue(total >= (previous?.advance ?? 0), "Refund the excess advance before rescheduling.");
    const booking: Booking = {
      id: previous?.id ?? id("BK"), person: person?.id ?? "", name, phone, station: station.id, label: station.name, start,
      minutes, total, notes: str(input, "notes", 500), status: "Pending", created: previous?.created ?? now,
      advance: previous?.advance ?? 0, advanceMethod: previous?.advanceMethod, requestedAdvance: flag(input, "advance") || previous?.requestedAdvance,
    };
    if (previous) Object.assign(previous, booking);
    else data.bookings.unshift(booking);
    if (!staff) staffNotice(data, "bookings", `New booking request for ${station.name}.`, now);
    notice(data, booking.person, `Booking ${booking.id} is awaiting confirmation.`, now);
    audit(data, actor.id, previous ? "Booking rescheduled" : "Booking requested", booking.id, now);
    return { id: booking.id };
  }
  const booking = find(data.bookings, str(input, "id"), "Booking");
  if (action === "booking.advance") {
    requireValue(staff || allowed(actor, "billing"), "Booking payment access is required.", 403);
    requireValue(!data.invoices.some(entry => entry.source === booking.id || data.sessions.some(session => session.id === entry.source && session.booking === booking.id)), "This advance has already been settled on an invoice.");
    const method = str(input, "method") as typeof methods[number];
    requireValue(methods.includes(method), "Choose a payment method.");
    const refund = flag(input, "refund");
    requireValue(refund || activeBooking(booking), "Only active bookings can receive an advance.");
    const amount = round(num(input, "amount", 0.01, refund ? booking.advance : booking.total - booking.advance, false));
    if (refund) requireValue(str(input, "reason"), "Enter a refund reason.");
    else requireValue(!booking.advance || booking.advanceMethod === method, "Use the original advance method or record the remainder on the invoice.");
    booking.advance = round(booking.advance + amount * (refund ? -1 : 1));
    if (!refund) booking.advanceMethod = method;
    data.transactions.unshift({ id: id("TX"), invoice: "", person: booking.person, created: now, amount, method, type: refund ? "Refund" : "Advance", reference: booking.id });
    notice(data, booking.person, `Your booking advance was ${refund ? "refunded" : "recorded"}.`, now);
    audit(data, actor.id, refund ? "Booking advance refunded" : "Booking advance recorded", `${booking.id} · ${amount} · ${str(input, "reason")}`, now);
    return;
  }
  const status = str(input, "status") as Booking["status"];
  requireValue(bookingStates.includes(status), "Choose a booking status.");
  const transitions: Partial<Record<Booking["status"], Booking["status"][]>> = {
    Pending: ["Confirmed", "Cancelled", "Rejected"],
    Confirmed: ["Checked in", "Completed", "Cancelled", "No-show"],
    "Checked in": ["Completed", "Cancelled"],
  };
  requireValue(transitions[booking.status]?.includes(status), "That booking status change is unavailable.");
  requireValue(staff || (status === "Cancelled" && booking.person === actor.id && booking.start - now >= data.settings.cancelHours * 60 * minute), "This booking can only be changed by the desk.", 403);
  if (status === "Cancelled" || status === "Rejected" || status === "No-show") {
    requireValue(!data.sessions.some(entry => entry.booking === booking.id && isLive(entry)), "End the linked session first.");
  }
  booking.status = status;
  notice(data, booking.person, `Booking ${booking.id} is ${status.toLowerCase()}.`, now);
  audit(data, actor.id, "Booking updated", `${booking.id} · ${status}`, now);
}

export function updateStation(data: Data, actor: Person, input: Input, now: number, pricing = false) {
  const key = str(input, "id");
  const old = key ? find(data.stations, key, "Station") : null;
  if (pricing) requireValue(old, "Select a station to edit rates.");
  const packages = {};
  for (const pair of str(input, "packages", 200).split(",").map(value => value.trim()).filter(Boolean)) {
    const [length, price, extra] = pair.split(":");
    const minutes = num({ minutes: length }, "minutes", 5, 1440);
    requireValue(extra === undefined, "Enter package prices as minutes:price pairs.");
    packages[minutes] = num({ price }, "price", 0, 100000, false);
  }
  const station: Station = {
    id: old?.id ?? id("ST").toLowerCase(), packages,
    name: pricing && old ? old.name : str(input, "name"),
    category: pricing && old ? old.category : category(input),
    rate: num(input, "rate", 0, 100000, false),
    weekend: num(input, "weekend", 0, 100000, false), peak: num(input, "peak", 0, 100000, false),
    promo: num(input, "promo", 0, 100000, false),
    minimum: pricing && old ? old.minimum : num(input, "minimum", 5, 720),
    maximum: pricing && old ? old.maximum : num(input, "maximum", 5, 1440),
    active: pricing && old ? old.active : flag(input, "active"),
    maintenance: pricing && old ? old.maintenance : flag(input, "maintenance"),
    qr: pricing && old ? old.qr : flag(input, "qr"),
  };
  requireValue(station.name && station.maximum >= station.minimum, "Enter a station name and a valid duration range.");
  requireValue(!data.stations.some(entry => entry.id !== station.id && entry.name.toLowerCase() === station.name.toLowerCase()), "This station name is already used.");
  if (!usable(station)) requireValue(!data.sessions.some(entry => entry.station === station.id && isLive(entry)), "End the active session before taking this station offline.");
  const wasMaintenance = old?.maintenance;
  if (old) Object.assign(old, station);
  else data.stations.push(station);
  if (!station.qr) for (const session of data.sessions.filter(entry => entry.station === station.id && isLive(entry))) db().prepare("DELETE FROM qr_access WHERE source = ?").run(session.id);
  if (station.maintenance && !wasMaintenance) staffNotice(data, "stations", `${station.name} is under maintenance.`, now);
  audit(data, actor.id, "Station saved", station.name, now);
}

export function updateSession(data: Data, actor: Person, action: string, input: Input, now: number) {
  if (action === "session.start") {
    const station = find(data.stations, str(input, "station"), "Station");
    const key = str(input, "booking");
    const booking = key ? find(data.bookings, key, "Booking") : null;
    requireValue(!booking || (booking.station === station.id && ["Confirmed", "Checked in"].includes(booking.status) && !data.sessions.some(entry => entry.booking === booking.id)), "Choose an unused confirmed booking for this station.");
    const bookedPerson = booking?.person ?? str(input, "person");
    const user = bookedPerson ? customer(data, bookedPerson) : null;
    const name = user?.name ?? booking?.name ?? str(input, "name");
    requireValue(name, "Select a customer or enter a walk-in name.");
    requireValue(!user || !data.sessions.some(entry => entry.person === user.id && isLive(entry)), "This customer already has an active gaming session.");
    const minutes = booking?.minutes ?? durationInput(input, station);
    requireValue(slotAvailable(data, station, now, minutes, now, booking?.id), "The station cannot accommodate this session.", 409);
    const wallet = flag(input, "wallet"), pass = str(input, "membership");
    requireValue(!(wallet && pass) && (!(wallet || pass) || !!user), "Choose a customer and one source of gaming time.");
    requireValue(!booking?.advance || (!wallet && !pass), "This booking already has an advance payment.");
    if (wallet && user) ledger(data, user, "Minutes", -minutes, "Gaming session started", actor.id, now);
    if (pass && user) {
      const membership = find(data.memberships, pass, "Membership");
      const dailyUsed = data.sessions.filter(entry => entry.membership === pass && indiaDate(entry.start) === indiaDate(now) && entry.status !== "Cancelled").reduce((sum, entry) => sum + (entry.fundedMinutes ?? entry.minutes), 0);
      requireValue(membership.person === user.id && membership.status === "Active" && membership.expires >= now + minutes * minute &&
        membership.minutes >= minutes && dailyUsed + minutes <= membership.daily &&
        (!membership.category || membership.category === station.category) &&
        (!membership.stations || membership.stations.split(",").map(value => value.trim()).includes(station.id)) &&
        (membership.plan !== "weekend" || [0, 6].includes(new Date(now + 330 * minute).getUTCDay())), "This pass cannot cover the selected station or duration.");
      membership.minutes -= minutes;
    }
    const discount = user?.discount ?? 0;
    const baseRate = rateFor(station, now, data.settings);
    const rate = booking ? round(booking.total * 60 / minutes) : round(baseRate * (100 - discount) / 100);
    const session: Session = {
      id: id("S"), station: station.id, label: station.name, category: station.category, person: user?.id ?? "", name,
      start: now, end: now + minutes * minute, status: "Running", minutes, rate, total: wallet || pass ? 0 : booking?.total ?? bookingPrice(data, station, now, minutes, discount),
      fundedMinutes: wallet || pass ? minutes : 0,
      discount: 0, booking: booking?.id, reminders: [], wallet, membership: pass || undefined, game: str(input, "game"),
    };
    data.sessions.unshift(session);
    if (booking) booking.status = "Checked in";
    notice(data, session.person, `Your session at ${session.label} has started.`, now);
    audit(data, actor.id, "Session started", `${session.id} · ${minutes} minutes`, now);
    return { id: session.id };
  }
  const session = find(data.sessions, str(input, "id"), "Session");
  requireValue(isLive(session), "This session has ended.");
  if (action === "session.request") {
    requireValue(session.person === actor.id, "This session is not yours.", 403);
    requireValue(!session.extension, "A time extension request is already pending.");
    session.extension = num(input, "minutes", 5, 120);
    staffNotice(data, "sessions", `${session.label} requested ${session.extension} extra minutes.`, now);
    return;
  }
  const reason = str(input, "reason", 300);
  requireValue(reason, "Enter a reason for the session change.");
  if (action === "session.pause") {
    requireValue(session.status === "Running", "Only a running session can be paused.");
    session.remaining = remaining(session, now);
    session.status = "Paused";
  } else if (action === "session.resume") {
    requireValue(session.status === "Paused", "Only a paused session can resume.");
    const station = find(data.stations, session.station, "Station");
    requireValue(slotAvailable(data, station, now, Math.ceil((session.remaining ?? 0) / minute), now, session.booking, session.id), "The remaining time overlaps a reservation.");
    session.end = now + (session.remaining ?? 0);
    session.status = "Running";
  } else if (action === "session.adjust") {
    const delta = num(input, "minutes", -720, 720);
    const station = find(data.stations, session.station, "Station");
    requireValue(delta !== 0 && remaining(session, now) + delta * minute > 0 &&
      session.minutes + delta <= station.maximum, "Time adjustment is outside the session limits.");
    requireValue(delta < 0 || slotAvailable(data, station, now, Math.ceil(remaining(session, now) / minute) + delta, now, session.booking, session.id), "The extension overlaps a reservation.");
    const complimentary = flag(input, "complimentary");
    const funded = session.fundedMinutes ?? ((session.wallet || session.membership) ? session.minutes : 0);
    if (delta < 0 && funded > 0) {
      const returned = Math.max(0, funded - (session.minutes + delta));
      if (returned && session.wallet) ledger(data, customer(data, session.person), "Minutes", returned, reason, actor.id, now, session.id);
      if (returned && session.membership) find(data.memberships, session.membership, "Membership").minutes += returned;
      session.fundedMinutes = funded - returned;
    }
    const compBalance = session.complimentaryMinutes ?? 0;
    if (delta > 0 && complimentary) session.complimentaryMinutes = compBalance + delta;
    else if (delta > 0) session.total = round(session.total + session.rate * delta / 60);
    else {
      const compRemoved = Math.min(compBalance, -delta);
      const paidRemoved = Math.min(-delta - compRemoved, Math.max(0, session.minutes - compBalance - funded));
      session.complimentaryMinutes = compBalance - compRemoved;
      session.total = Math.max(0, round(session.total - session.rate * paidRemoved / 60));
    }
    session.discount = Math.min(session.discount, session.total);
    session.minutes += delta;
    if (session.status === "Paused") session.remaining += delta * minute;
    else session.end += delta * minute;
    session.reminders = session.reminders.filter(value => remaining(session, now) <= value * minute);
    session.extension = undefined;
    notice(data, session.person, `Your session was adjusted by ${delta} minutes.`, now);
  } else if (action === "session.transfer") {
    const station = find(data.stations, str(input, "station") || session.station, "Station");
    const nextPerson = str(input, "person");
    const user = nextPerson ? customer(data, nextPerson) : null;
    requireValue(!nextPerson || (!session.wallet && !session.membership && !session.booking &&
      !data.orders.some(entry => entry.source === session.id) && !data.sessions.some(entry => entry.id !== session.id && entry.person === user.id && isLive(entry))), "This session has a linked purchase, booking, order, or conflicting customer.");
    requireValue(!session.membership || station.category === session.category, "Move pass sessions within the same gaming category.");
    if (session.membership) {
      const pass = find(data.memberships, session.membership, "Membership");
      requireValue(!pass.stations || pass.stations.split(",").map(key => key.trim()).includes(station.id), "This pass does not cover the destination station.");
    }
    requireValue(slotAvailable(data, station, now, Math.ceil(remaining(session, now) / minute), now, session.booking, session.id), "The destination station is unavailable.");
    session.station = station.id;
    session.label = station.name;
    if (user) { session.person = user.id; session.name = user.name; }
    db().prepare("DELETE FROM qr_access WHERE source = ?").run(session.id);
  } else if (action === "session.discount") {
    session.discount = round(num(input, "discount", 0, session.total, false));
  } else if (action === "session.decline") {
    session.extension = undefined;
    notice(data, session.person, "Your time extension request was declined.", now);
  } else if (action === "session.end" || action === "session.cancel") {
    if (action === "session.cancel") {
      const funded = session.fundedMinutes ?? session.minutes;
      if (funded && session.wallet) ledger(data, customer(data, session.person), "Minutes", funded, reason, actor.id, now, session.id);
      if (funded && session.membership) find(data.memberships, session.membership, "Membership").minutes += funded;
      session.total = 0;
      session.discount = 0;
    }
    finish(data, session, action === "session.end" ? "Ended" : "Cancelled", now);
  } else requireValue(false, "Unknown session action.");
  audit(data, actor.id, action, `${session.id} · ${reason}${action === "session.adjust" ? ` · ${input.minutes} min` : ""}`, now);
}

export function qrOrders(data: Data, actor: Person, action: string, input: Input, now: number) {
  if (action === "qr.issue") {
    requireValue(data.settings.diningQr, "Dining QR ordering is disabled.");
    const table = str(input, "table", 40);
    requireValue(table, "Enter a dining table number.");
    const code = randomBytes(5).toString("hex").toUpperCase();
    const entry = { id: id("TABLE"), table, code: digest(code), expires: now + num(input, "minutes", 5, 240) * minute, person: "", created: now };
    data.dining.unshift(entry);
    audit(data, actor.id, "Dining access issued", entry.id, now);
    return { code };
  }
  if (action === "qr.revoke") {
    const source = str(input, "id");
    const table = data.dining.find(entry => entry.id === source);
    if (table) table.expires = now;
    else {
      const station = find(data.stations, source, "Station");
      station.qr = flag(input, "enabled");
      for (const session of data.sessions.filter(entry => entry.station === source)) db().prepare("DELETE FROM qr_access WHERE source = ?").run(session.id);
    }
    db().prepare("DELETE FROM qr_access WHERE source = ?").run(source);
    audit(data, actor.id, "QR access updated", source, now);
    return;
  }
  if (action === "qr.station") {
    const session = authorizeStation(data, actor, str(input, "station"), now);
    return { source: session.id, token: grantQr(data, actor, session.id, now, session.status === "Paused" ? Infinity : session.end) };
  }
  if (action === "qr.dining") {
    requireValue(data.settings.diningQr, "Dining QR ordering is disabled.");
    const code = digest(str(input, "code", 20).toUpperCase());
    const table = data.dining.find(entry => entry.code === code && entry.expires > now && (!entry.person || entry.person === actor.id));
    requireValue(table, "The dining code is invalid, expired, or in use.", 403);
    table.person = actor.id;
    return { source: table.id, token: grantQr(data, actor, table.id, now, table.expires) };
  }

  if (action === "order.create") {
    const source = str(input, "source");
    const token = db().prepare("SELECT 1 FROM qr_access WHERE token = ? AND person = ? AND source = ? AND expires > ?").get(digest(str(input, "token")), actor.id, source, now);
    requireValue(token, "Connect to a station or enter a fresh dining code before ordering.", 403);
    const session = data.sessions.find(entry => entry.id === source);
    const table = data.dining.find(entry => entry.id === source);
    if (session) requireValue(authorizeStation(data, actor, session.station, now).id === source, "This station order has expired.", 403);
    else requireValue(table && table.person === actor.id && table.expires > now && data.settings.diningQr, "This dining session has expired.", 403);
    requireValue(!data.invoices.some(entry => entry.source === source), "This bill is already closed.");
    requireValue(Array.isArray(input.items) && input.items.length >= 1 && input.items.length <= 30, "Choose at least one menu item.");
    const quantities = new Map<string, number>();
    const items = input.items.map((raw: Input) => {
      requireValue(raw && typeof raw === "object", "Choose valid menu items.");
      const product = find(data.products, str(raw, "id"), "Menu item");
      const quantity = num(raw, "quantity", 1, 25);
      const variant = str(raw, "variant", 120);
      requireValue(!variant || product.variants.split(",").map(value => value.trim()).includes(variant), "Choose an available add-on.");
      const running = (quantities.get(product.id) ?? 0) + quantity;
      requireValue(product.available && !product.archived && (product.stock === null || product.stock >= running), `${product.name} is unavailable in that quantity.`);
      quantities.set(product.id, running);
      return { id: product.id, name: product.name, price: product.price, quantity, variant };
    });
    const orderId = id("ORD");
    data.orders.unshift({ id: orderId, person: actor.id, name: actor.name, source, label: session?.label ?? `Table ${table.table}`,
      status: "Pending", created: now, total: round(items.reduce((sum, item) => sum + item.price * item.quantity, 0)), items, notes: str(input, "notes", 600) });
    staffNotice(data, "orders", `Café order ${orderId} is awaiting approval.`, now);
    notice(data, actor.id, `Order ${orderId} was sent to the counter for approval.`, now);
    return { id: orderId };
  }
  const order = find(data.orders, str(input, "id"), "Order");
  requireValue(!data.invoices.some(entry => entry.source === order.source), "This order has already been invoiced.");
  const status = str(input, "status") as typeof orderStates[number];
  if (actor.role === "Kitchen Staff") requireValue(["Preparing", "Ready", "Served"].includes(status), "Counter staff approve, reject or cancel incoming orders.", 403);
  const transitions: Partial<Record<typeof order.status, readonly typeof order.status[]>> = {
    Pending: ["Approved", "Rejected", "Cancelled"], Approved: ["Preparing", "Cancelled"], Preparing: ["Ready", "Cancelled"], Ready: ["Served"],
  };
  requireValue(transitions[order.status]?.includes(status), "That order status change is unavailable.");
  if (status === "Approved") {
    if (Array.isArray(input.quantity)) {
      requireValue(input.quantity.length === order.items.length, "Provide the quantity for each item.");
      const revised = order.items.map((item, index) => {
        const quantity = num({ quantity: input.quantity[index] }, "quantity", 0, item.quantity);
        return { ...item, quantity };
      });
      order.items = revised.filter(item => item.quantity > 0);
      requireValue(order.items.length, "Keep at least one item or reject the order.");
    }
    for (const item of order.items) {
      const product = find(data.products, item.id, "Product");
      requireValue(product.available && !product.archived && (product.stock === null || product.stock >= item.quantity), `${product.name} does not have enough stock. Edit the approved quantities or reject the order.`);
      if (product.stock !== null) {
        product.stock -= item.quantity;
        if (product.stock <= product.lowStock) staffNotice(data, "menu", `${product.name} has ${product.stock} in stock.`, now);
      }
    }
    order.total = round(order.items.reduce((sum, item) => sum + item.price * item.quantity, 0));
    order.approvedAt = now;
    order.approvedBy = actor.id;
    for (const staff of data.people.filter(entry => entry.active && entry.role === "Kitchen Staff")) notice(data, staff.id, `Order ${order.id} is ready to prepare.`, now);
  }
  if (status === "Cancelled" && order.status === "Approved") {
    for (const line of order.items) {
      const product = data.products.find(entry => entry.id === line.id);
      if (product && product.stock !== null) product.stock += line.quantity;
    }
  }
  order.status = status;
  notice(data, order.person, `Order ${order.id} was marked ${status.toLowerCase()}.`, now);
  audit(data, actor.id, "Order updated", `${order.id} · ${status}`, now);
}
