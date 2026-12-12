"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Printer, ReceiptText } from "lucide-react";
import { useHub } from "../client";
import { Empty, Field, Select, Status } from "../ui";
import { dateLabel, isLive, methods, money, orderBilled, paid, type Invoice } from "@/lib/cafe/model";
import { BookingAdvance } from "./Operations";
import { CustomerOptions, DeskForm } from "./common";

export function invoiceStatus(invoice: Invoice, transactions: Parameters<typeof paid>[1]) {
  const totalPaid = paid(invoice, transactions);
  if (totalPaid >= invoice.total) return "Paid";
  if (totalPaid > 0) return "Partially paid";
  if (transactions.some(entry => entry.invoice === invoice.id && entry.type === "Refund")) return "Refunded";
  return "Unpaid";
}
export function BillingDesk() {
  const { data } = useHub();
  const [selected, setSelected] = useState("");
  const [source, setSource] = useState("");
  const [filter, setFilter] = useState("");
  const invoice = data.invoices.find(entry => entry.id === selected);
  const outstanding = invoice ? Math.max(0, invoice.total - paid(invoice, data.transactions)) : 0;
  const completed = data.sessions.filter(entry => !isLive(entry) && !data.invoices.some(invoice => invoice.source === entry.id));
  const bookings = data.bookings.filter(entry => ["Completed", "No-show"].includes(entry.status) && !data.sessions.some(session => session.booking === entry.id) && !data.invoices.some(invoice => invoice.source === entry.id));
  const tables = data.dining.filter(entry => !data.invoices.some(invoice => invoice.source === entry.id) && data.orders.some(order => order.source === entry.id && orderBilled(order)));
  const session = completed.find(entry => entry.id === source);
  const booking = bookings.find(entry => entry.id === (session?.booking || source)) ?? data.bookings.find(entry => entry.id === session?.booking);
  const food = data.orders.filter(order => order.source === source && orderBilled(order)).reduce((sum, order) => sum + order.total, 0);
  const transactionList = data.transactions.filter(entry => entry.invoice === selected);
  const shown = data.invoices.filter(entry => !filter || invoiceStatus(entry, data.transactions) === filter);
  return <div className="stack"><div className="split">
    <section className="panel stack"><div className="row-between row-wrap"><h2>Invoices</h2><button className="button ghost small" onClick={() => setSelected("")}>New invoice</button></div>
      <Select label="Payment status" value={filter} onChange={event => setFilter(event.target.value)}><option value="">All invoices</option><option>Unpaid</option><option>Partially paid</option><option>Paid</option><option>Refunded</option></Select>
      {shown.length ? <div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Total</th><th>Payment</th><th /></tr></thead>
        <tbody>{shown.map(entry => <tr key={entry.id}><td><Link className="text-link" href={`/receipt/${entry.id}`}>{entry.id}</Link><div className="table-id">{dateLabel(entry.created)}</div></td>
          <td>{entry.name}</td><td>{money(entry.total)}</td><td><Status>{invoiceStatus(entry, data.transactions)}</Status></td>
          <td><button className="table-action" onClick={() => setSelected(entry.id)}>Payments</button></td></tr>)}</tbody></table></div> : <Empty>No invoices match this view.</Empty>}
    </section>
    <div className="stack">
      {invoice ? <section className="panel stack"><div className="row-between row-wrap"><h2>{invoice.id}</h2><Link className="button ghost small" href={`/receipt/${invoice.id}`}><Printer size={16} /> Open receipt</Link></div>
        <div className="bill-lines"><div><span>Invoice total</span><strong>{money(invoice.total)}</strong></div><div><span>Net payments</span><strong>{money(paid(invoice, data.transactions))}</strong></div>
          <div><span>Balance</span><strong className="accent">{money(outstanding)}</strong></div></div>
        {outstanding > 0 && <DeskForm key={`${invoice.id}-pay`} action="invoice.payment" initial={{ id: invoice.id }} label="Record payment" reset>
          <PaymentFields ceiling={outstanding} /><p className="inline-small">Record each method as a separate entry for split payments.</p></DeskForm>}
        {paid(invoice, data.transactions) > 0 && <details className="details"><summary>Record refund</summary>
          <DeskForm key={`${invoice.id}-refund`} action="invoice.refund" initial={{ id: invoice.id }} label="Record refund" reset><PaymentFields ceiling={paid(invoice, data.transactions)} refund /></DeskForm>
        </details>}
        {transactionList.length > 0 && <div className="stack">{transactionList.map(entry => <div className="row-between row-wrap" key={entry.id}>
          <div><strong>{entry.type} · {entry.method}</strong><p>{entry.reference || entry.id} · {dateLabel(entry.created)}</p></div><span>{money(entry.amount)}</span></div>)}</div>}
      </section> :
        <section className="panel stack"><h2><ReceiptText size={21} /> Build an invoice</h2><DeskForm key={source} action="invoice.create" initial={{ source }}
          label="Finalize invoice" onDone={result => { setSelected(result.id); setSource(""); }}>
          <Select label="Source" value={source} onChange={event => setSource(event.target.value)}>
            <option value="">Manual sale</option>{completed.map(entry => <option key={entry.id} value={entry.id}>{entry.label} · {entry.name}</option>)}
            {tables.map(entry => <option key={entry.id} value={entry.id}>Dining table {entry.table}</option>)}
            {bookings.map(entry => <option key={entry.id} value={entry.id}>Booking {entry.id} · {entry.name}</option>)}</Select>
          {source ? <div className="bill-lines"><div><span>Gaming</span><strong>{money(session ? session.total - session.discount : booking?.total || 0)}</strong></div><div><span>Approved café orders</span><strong>{money(food)}</strong></div>
            {!!booking?.advance && <div><span>Advance to apply</span><strong>{money(booking.advance)}</strong></div>}</div> :
            <><Select label="Customer account" name="person"><CustomerOptions people={data.admin.people} blank="Walk-in" /></Select><Field label="Walk-in name (optional)" name="name" /></>}
          <Field label="Manual line description" name="item" required={!source} />
          <div className="form-grid"><Field label="Manual amount (₹)" name="amount" type="number" min={0} step=".01" defaultValue={0} required />
            <Field label="Additional discount (₹)" name="discount" type="number" min={0} step=".01" defaultValue={0} required /></div>
          <p className="inline-small">Tax {data.settings.tax}% · Service {data.settings.service}%. Finalized invoice totals and prices are retained for the receipt.</p>
        </DeskForm></section>}
      <section className="panel stack"><h2>Record a business expense</h2><DeskForm action="expense.record" label="Record expense" reset><PaymentFields expense /></DeskForm></section>
    </div>
  </div>
    {data.bookings.some(entry => entry.status === "Pending" || entry.status === "Confirmed" || entry.advance > 0) && <section className="panel stack"><h2>Booking advances</h2>
      {data.bookings.filter(entry => entry.status === "Pending" || entry.status === "Confirmed" || entry.advance > 0).slice(0, 25).map(entry =>
        <details className="details" key={entry.id}><summary>{entry.name} · {entry.label} · {money(entry.advance)} recorded {entry.requestedAdvance ? "· requested" : ""}</summary><BookingAdvance booking={entry} /></details>)}
    </section>}
  </div>;
}
function PaymentFields({ ceiling, refund, expense }: { ceiling?: number; refund?: boolean; expense?: boolean }) {
  return <><div className="form-grid"><Field label="Amount (₹)" name="amount" type="number" min=".01" max={ceiling} step=".01" defaultValue={ceiling} required />
    <Select label="Payment method" name="method">{methods.map(method => <option key={method}>{method}</option>)}</Select></div>
    <Field name="reason" label={expense ? "Expense description" : refund ? "Reason for refund" : "Payment reference (optional)"} required={refund || expense} /></>;
}
