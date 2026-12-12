"use client";

import { useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
import { useHub } from "../client";
import { Empty, Field, Select, TextArea, Toggle } from "../ui";
import { dateLabel } from "@/lib/cafe/model";
import { DeskForm } from "./common";

export function SettingsDesk() {
  const { data: { settings } } = useHub();
  return <div className="split even">
    <div className="stack">
      <section className="panel stack"><h2>Café identity & hours</h2><DeskForm action="settings.save" label="Save café identity">
        <div className="form-grid"><Field name="name" label="Business name" defaultValue={settings.name} required />
          <Field name="logo" label="Logo path or URL" defaultValue={settings.logo} /><Field name="favicon" label="Favicon path or URL" defaultValue={settings.favicon} />
          <Field name="accent" label="Accent color" type="color" defaultValue={settings.accent} />
          <Field name="phone" label="Phone number" defaultValue={settings.phone} /><Field name="email" label="Email address" type="email" defaultValue={settings.email} />
          <Field name="maps" label="Google Maps link" type="url" defaultValue={settings.maps} /><Field name="social" label="Social link" type="url" defaultValue={settings.social} />
          <Field name="open" label="Opens (IST)" type="time" defaultValue={settings.open} required /><Field name="close" label="Closes (IST)" type="time" defaultValue={settings.close} required />
          <Field name="holidays" label="Holiday dates (YYYY-MM-DD, comma separated)" defaultValue={settings.holidays} /></div>
        <TextArea name="address" label="Café address" defaultValue={settings.address} /><TextArea name="banner" label="Announcement banner" defaultValue={settings.banner} />
      </DeskForm></section>
      <section className="panel stack"><h2>Booking, pricing & policies</h2><DeskForm action="settings.save" label="Save booking settings">
        <div className="form-grid"><Field name="bookingDays" label="Advance booking window (days)" type="number" min={1} max={365} defaultValue={settings.bookingDays} />
          <Field name="cancelHours" label="Cancellation cutoff (hours)" type="number" min={0} defaultValue={settings.cancelHours} />
          <Field name="advance" label="Suggested booking advance (%)" type="number" min={0} max={100} step=".01" defaultValue={settings.advance} />
          <Field name="happy" label="Current discount on standard rates (%)" type="number" min={0} max={100} step=".01" defaultValue={settings.happy} />
          <Field name="peakStart" label="Peak hour begins (0–23 IST)" type="number" min={0} max={23} defaultValue={settings.peakStart} /><Field name="peakEnd" label="Peak hour ends (1–24 IST)" type="number" min={1} max={24} defaultValue={settings.peakEnd} /></div>
        <TextArea name="cancellation" label="Cancellation policy" defaultValue={settings.cancellation} /><TextArea name="terms" label="Terms" defaultValue={settings.terms} />
        <TextArea name="privacy" label="Privacy policy" defaultValue={settings.privacy} />
      </DeskForm></section>
    </div>
    <div className="stack">
      <section className="panel stack"><h2>Billing and receipts</h2><p>Currency {settings.currency} · Time zone {settings.timezone}</p><DeskForm action="settings.save" label="Save billing settings">
        <div className="form-grid"><Field name="tax" label="Tax (%)" type="number" min={0} max={100} step=".01" defaultValue={settings.tax} />
          <Field name="taxId" label="Tax registration ID (optional)" defaultValue={settings.taxId} /><Field name="service" label="Service charge (%)" type="number" min={0} max={100} step=".01" defaultValue={settings.service} />
          <Field name="invoicePrefix" label="Invoice prefix" maxLength={12} defaultValue={settings.invoicePrefix} />
          <Select name="printer" label="Default receipt format" defaultValue={settings.printer}><option>A4</option><option>58mm</option><option>80mm</option></Select></div>
        <p className="inline-small">Cash, UPI and card payments are recorded by your staff at the counter.</p>
      </DeskForm></section>
      <section className="panel stack"><h2>Loyalty and promotions</h2><DeskForm action="settings.save" label="Save reward rules"
        prepare={values => ({ loyalty: false, stampGaming: false, stampFood: false, stampPass: false, stampDiscounted: false, ...values })}>
        <div className="form-grid"><Field name="stampThreshold" label="Spend per stamp tier (₹)" min={1} type="number" defaultValue={settings.stampThreshold} />
          <Field name="stampPurchase" label="Stamps per tier" type="number" min={1} defaultValue={settings.stampPurchase} />
          <Field name="rewardSize" label="Stamps needed for a gift" type="number" min={1} defaultValue={settings.rewardSize} />
          <Field name="rewardDays" label="Stamp validity days (0 for no expiry)" type="number" min={0} defaultValue={settings.rewardDays} /></div>
        <Field name="reward" label="Free gift description" defaultValue={settings.reward} />
        <div className="toggle-row"><Toggle name="loyalty" label="Enable loyalty" value={settings.loyalty} /><Toggle name="stampGaming" label="Gaming earns stamps" value={settings.stampGaming} />
          <Toggle name="stampFood" label="Food earns stamps" value={settings.stampFood} /><Toggle name="stampPass" label="Passes earn stamps" value={settings.stampPass} />
          <Toggle name="stampDiscounted" label="Discounted purchases eligible" value={settings.stampDiscounted} /></div>
        <TextArea name="campaign" label="Current promotion (blank to hide)" defaultValue={settings.campaign} />
        <TextArea name="birthdayReward" label="Birthday offer (blank to hide)" defaultValue={settings.birthdayReward} />
      </DeskForm></section>
      <section className="panel stack"><h2>QR, alerts & staff sessions</h2><DeskForm action="settings.save" label="Save system controls"
        prepare={values => ({ diningQr: false, notifications: false, ...values })}>
        <div className="form-grid"><Field name="qrMinutes" label="QR authorization lifetime (minutes)" type="number" min={5} defaultValue={settings.qrMinutes} />
          <Field name="maxIdle" label="Staff idle logout (minutes)" type="number" min={5} defaultValue={settings.maxIdle} /></div>
        <div className="toggle-row"><Toggle name="diningQr" label="Enable dining QR" value={settings.diningQr} /><Toggle name="notifications" label="Enable in-app notifications" value={settings.notifications} /></div>
      </DeskForm></section>
      <section className="panel stack"><h2>Database backup</h2><p>Download a snapshot of the café database containing business records and account data.</p>
        <a className="button ghost small" href="/api/cafe?backup=1" download><Download size={16} /> Download SQLite backup</a></section>
    </div>
  </div>;
}
export function AuditDesk() {
  const { data } = useHub();
  const [query, setQuery] = useState("");
  const records = data.admin.audit.filter(entry => `${entry.action} ${entry.detail} ${entry.actor}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="stack"><div className="panel stack"><h2><ShieldCheck size={21} /> Security activity</h2>
    <p>Staff sign-ins, session adjustments, billing entries, stock changes and business settings are recorded here.</p>
    <Field label="Search action, detail or actor ID" type="search" value={query} onChange={event => setQuery(event.target.value)} /></div>
    <section className="panel stack"><h2>Audit log</h2>{records.length ? <div className="table-wrap"><table><thead><tr><th>When</th><th>Event</th><th>Staff / system</th><th>Detail</th></tr></thead><tbody>
      {records.map(entry => <tr key={entry.id}><td>{dateLabel(entry.created)}</td><td>{entry.action}</td>
        <td>{data.admin.people.find(person => person.id === entry.actor)?.name || entry.actor}</td><td>{entry.detail}</td></tr>)}</tbody></table></div> : <Empty>No events match this view.</Empty>}</section>
  </div>;
}
