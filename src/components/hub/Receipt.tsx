"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Printer } from "lucide-react";
import { OnlinePayment } from "./OnlinePayment";
import { DeskAction } from "./admin/common";
import { useHub } from "./client";
import { Empty, Select } from "./ui";
import { dateLabel, money, paid } from "@/lib/cafe/model";

export function Receipt({ invoiceId }: { invoiceId: string }) {
  const { data, ready } = useHub();
  const [format, setFormat] = useState("");
  const size = format || data.settings.printer;
  const kitchen = invoiceId.startsWith("kitchen-");
  const order = kitchen && data.permissions.includes("orders") ? data.orders.find(entry => entry.id === invoiceId.slice(8) && entry.approvedAt) : null;
  const invoice = !kitchen ? data.invoices.find(entry => entry.id === invoiceId && (entry.person === data.user?.id || data.permissions.includes("billing") || data.permissions.includes("reports"))) : null;
  const payments = invoice ? data.transactions.filter(entry => entry.invoice === invoice.id) : [];
  const received = invoice ? paid(invoice, payments) : 0;
  const balance = invoice ? Math.max(0, invoice.total - received) : 0;
  const person = invoice && data.permissions.includes("billing") ? data.admin?.people.find(entry => entry.id === invoice.person) : null;
  const title = kitchen ? "Kitchen ticket" : "Sales invoice";
  return <main className="site-width page receipt-page">
    <div className="receipt-controls no-print row-between row-wrap">
      <Link className="text-link" href={data.user && data.user.role !== "Customer" ? `/admin?tab=${kitchen ? "orders" : "billing"}` : "/dashboard"}><ArrowLeft size={17} /> Back to {data.user && data.user.role !== "Customer" ? "staff desk" : "player dashboard"}</Link>
      {(invoice || order) && <div className="button-row"><Select label="Paper format" value={size} onChange={event => setFormat(event.target.value)}><option>A4</option><option>58mm</option><option>80mm</option></Select>
        {person?.emailVerified && data.integrations?.email && <DeskAction action="invoice.email" label="Send invoice email" values={{ id: invoice.id }} success="Invoice emailed." />}
        {person?.email && !data.integrations?.email && <a className="button ghost" href={`mailto:${person.email}?subject=${encodeURIComponent(`Virtux invoice ${invoice.id}`)}&body=${encodeURIComponent(`Hello ${invoice.name},\n\nYour Virtux invoice ${invoice.id} is ready in your player account.\nTotal: ${money(invoice.total)}\nBalance: ${money(balance)}\n\nThank you for visiting Virtux.`)}`}><Mail size={16} /> Email summary</a>}
        <button className="button primary" onClick={() => window.print()}><Printer size={16} /> Print or save PDF</button></div>}
    </div>
    {invoice && balance >= 1 && invoice.person === data.user?.id && <div className="receipt-controls no-print"><OnlinePayment id={invoice.id} kind="invoice" /></div>}
    {!invoice && !order ? <Empty>{ready ? "This receipt is unavailable to your account." : "Loading receipt…"}</Empty> :
      <article className={`receipt receipt-${size}`}>
        <h1>{invoice?.cafe || data.settings.name}</h1>
        {!kitchen && <p>{invoice.address}<br />{invoice.phone}{invoice.taxId && <><br />Tax ID {invoice.taxId}</>}</p>}
        <h2>{title} · {invoice?.id || order.id}</h2>
        <div className="receipt-meta"><span>{invoice?.name || order.name} · {invoice?.label || order.label}</span><span>{dateLabel(invoice?.created || order.created)}</span></div>
        <div className="receipt-lines">
          {invoice ? invoice.lines.map((line, index) => <div key={index}><span>{line.name}</span><strong>{money(line.amount)}</strong></div>) :
            order.items.map((line, index) => <div key={index}><strong>{line.quantity} × {line.name}</strong><span>{line.variant}</span></div>)}
        </div>
        {invoice && <div className="receipt-lines">
          <div><span>Subtotal</span><strong>{money(invoice.subtotal)}</strong></div><div><span>Discount</span><strong>{money(invoice.discount)}</strong></div>
          <div><span>Service charge</span><strong>{money(invoice.service)}</strong></div><div><span>Tax</span><strong>{money(invoice.tax)}</strong></div>
          <div className="receipt-total"><span>Total</span><strong>{money(invoice.total)}</strong></div>
          <div><span>Payments recorded</span><strong>{money(received)}</strong></div><div><span>Balance</span><strong>{money(balance)}</strong></div>
          {payments.map(payment => <div key={payment.id}><span>{payment.type} · {payment.method}</span><span>{money(payment.amount)}</span></div>)}
        </div>}
        {order?.notes && <p>Instructions · {order.notes}</p>}
        <p>{kitchen ? `Approved ${dateLabel(order.approvedAt)}` : "Thank you for visiting."}</p>
      </article>}
  </main>;
}
