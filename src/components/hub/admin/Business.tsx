"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { ArrowUpRight, Download, Plus, QrCode } from "lucide-react";
import { imageFromForm, ProfilePhotoInput } from "../Account";
import { useHub } from "../client";
import { Empty, Field, GameCategoryOptions, Note, Select, Status, TextArea, Toggle, menuNames } from "../ui";
import { dateLabel, duration, money, staffRoles, type Plan, type Product, type Profile } from "@/lib/cafe/model";
import { CustomerOptions, DeskAction, DeskForm } from "./common";
import { Stations } from "./Operations";

function PersonFields({ staff, person }: { staff: boolean; person?: Profile }) {
  return <><div className="form-grid">
    <Field label="Full name" name="name" defaultValue={person?.name} required />
    <Field label="Email" name="email" type="email" defaultValue={person?.email} required />
    <Field label="Phone number" name="phone" type="tel" defaultValue={person?.phone} />
    {staff && <Select label="Role" name="role" defaultValue={person?.role || "Receptionist"}>{staffRoles.filter(role => role !== "Owner" || person?.role === "Owner").map(role => <option key={role}>{role}</option>)}</Select>}
    {staff && <Field label="Shift" name="shift" defaultValue={person?.shift} placeholder="e.g. Tue–Sun, 14:00–21:30" />}
    {person && <><Field label="Birthday" name="birthday" type="date" defaultValue={person.birthday} />
      <Field label="Address" name="address" defaultValue={person.address} /><Field label="Photo URL" name="photo" defaultValue={person.photo.startsWith("data:") ? "" : person.photo} />
      <Field label="Specific discount (%)" name="discount" type="number" min={0} max={100} step=".01" defaultValue={person.discount} /></>}
  </div>
  {person && <><ProfilePhotoInput /><Toggle label="Account active" name="active" value={person.active} /><TextArea label="Internal notes" name="notes" defaultValue={person.notes} maxLength={1000} /></>}</>;
}
export function PeopleDesk({ staff = false }: { staff?: boolean }) {
  const { data } = useHub();
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [password, setPassword] = useState("");
  const people = data.admin.people.filter(person => staff ? person.role !== "Customer" : person.role === "Customer");
  const person = people.find(entry => entry.id === selected);
  const shown = people.filter(entry => `${entry.name} ${entry.email} ${entry.phone} ${entry.id}`.toLowerCase().includes(query.toLowerCase()));
  const prefix = staff ? "staff" : "customer";
  const choose = (id: string) => { setSelected(id); setPassword(""); };
  const transactions = data.transactions.filter(entry => entry.person === selected);
  return <div className="split">
    <div className="stack">
      <section className="panel stack"><div className="row-between row-wrap"><h2>{staff ? "Staff roster" : "Customer directory"}</h2><button className="button ghost small" onClick={() => choose("")}><Plus size={15} /> Add {prefix}</button></div>
        <Field label="Search by name, email, phone or ID" type="search" value={query} onChange={event => setQuery(event.target.value)} />
        {shown.length ? <div className="table-wrap"><table><thead><tr><th>Name</th><th>{staff ? "Role" : "Contact"}</th><th>Status</th><th /></tr></thead><tbody>
          {shown.map(entry => <tr key={entry.id}><td><strong>{entry.name}</strong><div className="table-id">{entry.id}</div></td><td>{staff ? entry.role : entry.email || entry.phone}</td>
            <td><Status>{entry.active ? "Active" : "Disabled"}</Status></td><td><button className="table-action" onClick={() => choose(entry.id)}>Manage</button></td></tr>)}
        </tbody></table></div> : <Empty>No accounts match this view.</Empty>}</section>
      {person && !staff && <section className="panel stack"><h2>Customer activity</h2>
        <div className="kpi-grid"><div className="kpi"><span>Gaming balance</span><strong>{duration(person.minutes)}</strong></div>
          <div className="kpi"><span>Stamps</span><strong>{person.stamps}</strong></div>
          <div className="kpi"><span>Net paid</span><strong>{money(transactions.reduce((sum, entry) => sum + entry.amount * (entry.type === "Refund" ? -1 : 1), 0))}</strong></div>
          <div className="kpi"><span>Passes</span><strong>{data.memberships.filter(entry => entry.person === selected && entry.expires > data.now && entry.status === "Active").length}</strong></div></div>
        {[[data.sessions, "Gaming sessions"], [data.bookings, "Reservations"], [data.orders, "Food orders"], [data.invoices, "Invoices"], [transactions, "Payments"], [data.memberships, "Memberships"]].map(([entries, title]) =>
          <details className="details" key={String(title)}><summary>{String(title)}</summary>{(entries as Array<{ person: string; id: string; name?: string; label?: string; created?: number; start?: number; amount?: number; status?: string }>).filter(entry => entry.person === selected).length ?
            (entries as Array<{ person: string; id: string; name?: string; label?: string; created?: number; start?: number; amount?: number; status?: string }>).filter(entry => entry.person === selected).map(entry => <div className="row-between row-wrap" key={entry.id}>
              <span>{entry.label || entry.name || entry.id}</span><small className="muted">{entry.status || (entry.amount !== undefined ? money(entry.amount) : "")} {(entry.created ?? entry.start) ? dateLabel(entry.created ?? entry.start) : ""}</small></div>) : <p>No records yet.</p>}</details>)}
      </section>}
    </div>
    <section className="panel stack"><h2>{person ? person.name : `New ${prefix}`}</h2>
      {person && <p>Joined {dateLabel(person.created)}{person.lastLogin ? ` · Last sign-in ${dateLabel(person.lastLogin)}` : ""}</p>}
      <DeskForm key={selected} action={person ? `${prefix}.save` : `${prefix}.create`} initial={{ id: selected }}
        prepare={values => person ? imageFromForm({ ...values, photo: values.photo || person.photo }) : values} reset={!person}
        label={person ? "Save account" : "Create account"} onDone={result => { if (result.password) setPassword(result.password); }}><PersonFields staff={staff} person={person} /></DeskForm>
      {person && person.role !== "Owner" && <details className="details"><summary>Issue a temporary password</summary>
        <DeskForm action={`${prefix}.reset`} initial={{ id: person.id }} label="Generate temporary password"
          onDone={result => setPassword(result.password)}><p>The customer or staff member changes this password at their next sign-in.</p></DeskForm></details>}
      {password && <Note message={`Temporary password · ${password}`} />}
    </section>
  </div>;
}

function PlanFields({ plan }: { plan?: Plan }) {
  return <><div className="form-grid">
    <Field label="Pass name" name="name" defaultValue={plan?.name} required />
    <Select label="Type" name="kind" defaultValue={plan?.kind ?? "Weekly"}>{["Daily", "Weekly", "Monthly", "Student", "Weekend", "Custom"].map(value => <option key={value}>{value}</option>)}</Select>
    <Field label="Price (₹)" name="price" type="number" min={0} step=".01" defaultValue={plan?.price ?? 0} required />
    <Field label="Valid days" name="days" type="number" min={1} defaultValue={plan?.days ?? 7} required />
    <Field label="Included minutes" name="minutes" type="number" min={1} defaultValue={plan?.minutes ?? 420} required />
    <Field label="Daily limit in minutes" name="daily" type="number" min={1} defaultValue={plan?.daily ?? 60} required />
    <Select label="Eligible category" name="category" defaultValue={plan?.category || ""}><GameCategoryOptions any /></Select>
    <Field label="Eligible station IDs (comma separated)" name="stations" defaultValue={plan?.stations} />
  </div><TextArea label="Restrictions and terms" name="terms" defaultValue={plan?.terms} /><Toggle name="active" label="Active and visible to customers" value={plan?.active ?? true} /></>;
}
export function Memberships() {
  const { data } = useHub();
  const [selected, setSelected] = useState("");
  const [passFilter, setPassFilter] = useState("All");
  const plan = data.plans.find(entry => entry.id === selected);
  const state = (pass: typeof data.memberships[number]) => pass.status === "Active" && pass.expires <= data.now ? "Expired" : pass.status;
  return <div className="stack">
    <div className="split">
      <section className="panel stack"><div className="row-between row-wrap"><h2>Pass catalog</h2><button className="button ghost small" onClick={() => setSelected("")}><Plus size={15} /> Add plan</button></div>
        <div className="table-wrap"><table><thead><tr><th>Plan</th><th>Price</th><th>Validity</th><th>Time</th><th /></tr></thead><tbody>{data.plans.map(entry =>
          <tr key={entry.id}><td>{entry.name}<div className="table-id">{entry.active ? entry.kind : "Inactive"}</div></td><td>{money(entry.price)}</td><td>{entry.days} days</td><td>{duration(entry.minutes)}</td>
            <td><button className="table-action" onClick={() => setSelected(entry.id)}>Edit</button></td></tr>)}</tbody></table></div></section>
      <section className="panel stack"><h2>{plan?.name ?? "New plan"}</h2><DeskForm key={selected} action="plan.save" initial={{ id: selected }} label="Save pass plan" reset={!plan}><PlanFields plan={plan} /></DeskForm></section>
    </div>
    <div className="split">
      <section className="panel stack"><h2>Customer passes</h2><div className="filter-row">{["All", "Active", "Expired", "Suspended", "Cancelled"].map(value => <button key={value}
        aria-pressed={passFilter === value} onClick={() => setPassFilter(value)}>{value}</button>)}</div>
        {data.memberships.some(pass => passFilter === "All" || state(pass) === passFilter) ? data.memberships.filter(pass => passFilter === "All" || state(pass) === passFilter).map(pass =>
          <details className="details" key={pass.id}><summary>{pass.name} · {data.admin.people.find(person => person.id === pass.person)?.name || pass.person} · {state(pass)}</summary>
            <p>{duration(pass.minutes)} remaining · expires {dateLabel(pass.expires)} · {duration(pass.daily)} daily limit</p>
            <DeskForm action="membership.save" initial={{ id: pass.id }} label="Save pass adjustment">
              <div className="form-grid"><Select label="Status" name="status" defaultValue={pass.status}><option>Active</option><option>Suspended</option><option>Cancelled</option></Select>
                <Field label="Extend or deduct days" name="days" type="number" defaultValue={0} required />
                <Field label="Add or deduct minutes" name="minutes" type="number" defaultValue={0} required /><Field label="Reason" name="reason" required /></div>
            </DeskForm>
            <p className="spaced">Usage · {data.sessions.filter(entry => entry.membership === pass.id).map(entry => `${dateLabel(entry.start)} (${duration(entry.minutes)})`).join(", ") || "No sessions yet"}</p>
          </details>) : <Empty>No passes match this filter.</Empty>}
      </section>
      <section className="panel stack"><h2>Assign a pass</h2><DeskForm action="membership.assign" label="Assign membership" reset>
        <Select label="Customer" name="person" required><CustomerOptions people={data.admin.people} /></Select><Select label="Plan" name="plan" required><option value="">Choose a pass</option>
          {data.plans.filter(entry => entry.active).map(entry => <option key={entry.id} value={entry.id}>{entry.name} · {money(entry.price)}</option>)}</Select>
        <Toggle name="complimentary" label="Complimentary pass" /><p className="inline-small">Paid plans create an invoice for the cashier to settle.</p></DeskForm>
      </section>
    </div>
  </div>;
}
export function Wallet({ stamps = false }: { stamps?: boolean }) {
  const { data } = useHub();
  const [person, setPerson] = useState("");
  const people = data.admin.people.filter(entry => entry.role === "Customer");
  const ledger = data.ledger.filter(entry => (!person || entry.person === person) && (stamps ? entry.kind !== "Minutes" : entry.kind === "Minutes"));
  return <div className="split">
    <div className="stack"><section className="panel stack"><h2>{stamps ? "Customer stamp cards" : "Gaming balances"}</h2>
      {people.length ? <div className="table-wrap"><table><thead><tr><th>Customer</th><th>{stamps ? "Stamps" : "Balance"}</th><th /></tr></thead><tbody>{people.map(entry =>
        <tr key={entry.id}><td>{entry.name}<div className="table-id">{entry.id}</div></td><td>{stamps ? entry.stamps : duration(entry.minutes)}</td>
          <td><button className="table-action" onClick={() => setPerson(entry.id)}>View ledger</button></td></tr>)}</tbody></table></div> : <Empty>No customers yet.</Empty>}
    </section><section className="panel stack"><div className="row-between"><h2>{stamps ? "Stamp and redemption history" : "Wallet transaction history"}</h2>
      {person && <button className="button ghost small" onClick={() => setPerson("")}>Show everyone</button>}</div>
      {ledger.length ? ledger.map(entry => <div className="row-between row-wrap" key={entry.id}><div><strong>{entry.reason}</strong><p>{data.admin.people.find(person => person.id === entry.person)?.name || entry.person} · {dateLabel(entry.created)}</p></div>
        <span>{entry.kind === "Reward" ? `${entry.source}${entry.claimedAt ? " · Collected" : ""}` : `${entry.delta > 0 ? "+" : ""}${entry.delta}`}</span></div>) : <Empty>No ledger entries yet.</Empty>}
    </section></div>
    <div className="stack"><section className="panel stack"><h2>{stamps ? "Adjust stamps" : "Adjust gaming minutes"}</h2>
      <DeskForm key={person} action={stamps ? "reward.adjust" : "wallet.adjust"} label="Record adjustment">
        <Select name="person" label="Customer" defaultValue={person} required><CustomerOptions people={people} /></Select>
        <Field name="delta" label={stamps ? "Stamps to add or deduct" : "Minutes to add or deduct"} type="number" required />
        <TextArea name="reason" label="Reason for adjustment" required /><p className="inline-small">Use a negative number to deduct. The adjustment and your staff ID are recorded.</p>
      </DeskForm></section>
      {stamps && <section className="panel stack"><h2>Collect a gift</h2><DeskForm action="reward.claim" label="Mark gift collected" reset>
        <Field name="code" label="Redemption code" placeholder="GIFT-…" required /></DeskForm></section>}
      {stamps && <section className="panel stack"><h2>Reward rules</h2><p>{money(data.settings.stampThreshold)} → {data.settings.stampPurchase} stamp · {data.settings.rewardSize} stamps → {data.settings.reward}</p>
        {data.permissions.includes("settings") && <Link href="/admin?tab=settings" className="text-link">Edit loyalty settings <ArrowUpRight size={16} /></Link>}</section>}</div>
  </div>;
}
export function MenuDesk({ prices = false }: { prices?: boolean }) {
  const { data } = useHub();
  const [selected, setSelected] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const item = data.products.find(entry => entry.id === selected);
  const products = data.products.filter(entry => entry.name.toLowerCase().includes(query.toLowerCase()) &&
    (filter === "all" || (filter === "low" ? !entry.archived && entry.stock !== null && entry.stock <= entry.lowStock : entry.category === filter)));
  return <div className="split">
    <section className="panel stack"><div className="row-between row-wrap"><h2>{prices ? "Food & beverage pricing" : "Menu inventory"}</h2>{!prices && <button className="button ghost small" onClick={() => setSelected("")}><Plus size={15}/> Add item</button>}</div>
      <Field label="Search products" type="search" value={query} onChange={event => setQuery(event.target.value)} />
      <div className="filter-row">{[["all", "All"], ...Object.entries(menuNames), ["low", "Low stock"]].map(([key, label]) => <button aria-pressed={key === filter} onClick={() => setFilter(key)} key={key}>{label}</button>)}</div>
      {products.length ? <div className="table-wrap"><table><thead><tr><th>Item</th><th>Price</th><th>Stock</th><th /></tr></thead><tbody>
        {products.map(entry => <tr key={entry.id}><td><strong>{entry.name}</strong><div className="table-id">{entry.archived ? "Archived" : entry.available && entry.stock !== 0 ? menuNames[entry.category] : "Unavailable"}</div></td>
          <td>{money(entry.price)}</td><td>{entry.stock ?? "Untracked"}</td><td><button className="table-action" onClick={() => setSelected(entry.id)}>Edit</button></td></tr>)}
      </tbody></table></div> : <Empty>No products match this view.</Empty>}
    </section>
    <section className="panel stack"><h2>{item?.name || (prices ? "Edit a menu price" : "New item")}</h2>{prices && !item ? <Empty>Select an item to change its price.</Empty> :
      <DeskForm key={selected} action={prices ? "menu.price" : "menu.save"} initial={{ id: selected }} label={prices ? "Save price" : "Save menu item"}
        prepare={values => prices ? values : imageFromForm({ ...values, photo: values.photo || item?.photo || "" })} reset={!item}>
        {!prices && <ProductFields item={item} />}<Field label="Price (₹)" name="price" type="number" min={0} step=".01" defaultValue={item?.price ?? 0} required />
      </DeskForm>}</section>
  </div>;
}
function ProductFields({ item }: { item?: Product }) {
  return <><Field label="Product name" name="name" defaultValue={item?.name} required />
    <div className="form-grid"><Select label="Category" name="category" defaultValue={item?.category || "drinks"}>{Object.entries(menuNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select>
      <Field label="Subcategory" name="subcategory" defaultValue={item?.subcategory} /><Field label="Variants or add-ons (comma separated)" name="variants" defaultValue={item?.variants} />
      <Field label="Promotion label" name="badge" defaultValue={item?.badge} /></div>
    <TextArea label="Product description" name="description" defaultValue={item?.description} maxLength={600} />
    <Field label="Photo URL" name="photo" defaultValue={item?.photo.startsWith("data:") ? "" : item?.photo} /><ProfilePhotoInput />
    <div className="form-grid"><Field label="Stock (blank if untracked)" name="stock" type="number" min={0} defaultValue={item?.stock ?? ""} />
      <Field label="Low stock alert at" name="lowStock" min={0} type="number" defaultValue={item?.lowStock ?? 5} required /></div>
    <div className="toggle-row"><Toggle name="isVeg" label="Vegetarian" value={item?.isVeg ?? true} /><Toggle name="available" label="Available" value={item?.available ?? true} />
      <Toggle name="popular" label="Popular" value={item?.popular} /><Toggle name="archived" label="Archive item" value={item?.archived} /></div>
  </>;
}
export function PricingDesk() {
  const [tab, setTab] = useState("Gaming");
  return <div className="stack"><div className="tabs" role="tablist" aria-label="Pricing sections">{["Gaming", "Food", "Passes"].map(value =>
    <button key={value} role="tab" aria-selected={tab === value} onClick={() => setTab(value)}>{value}</button>)}</div>
    {tab === "Gaming" ? <Stations prices /> : tab === "Food" ? <MenuDesk prices /> : <Memberships />}
  </div>;
}
export function FeedbackDesk() {
  const { data } = useHub();
  const [rating, setRating] = useState("");
  const [category, setCategory] = useState("");
  const filtered = data.reviews.filter(entry => (!rating || entry.rating === Number(rating)) && (!category || entry.category === category));
  const mean = data.reviews.length ? data.reviews.reduce((sum, entry) => sum + entry.rating, 0) / data.reviews.length : 0;
  return <div className="stack"><div className="kpi-grid"><div className="kpi"><span>Total feedback</span><strong>{data.reviews.length}</strong></div><div className="kpi"><span>Average rating</span><strong>{mean.toFixed(1)} / 5</strong></div>
    <div className="kpi"><span>Open items</span><strong>{data.reviews.filter(entry => entry.status === "Open").length}</strong></div><div className="kpi"><span>Published</span><strong>{data.reviews.filter(entry => entry.public).length}</strong></div></div>
    <div className="panel form-grid"><Select label="Rating" value={rating} onChange={event => setRating(event.target.value)}><option value="">All ratings</option>{[5,4,3,2,1].map(value => <option key={value}>{value}</option>)}</Select>
      <Select label="Category" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{[...new Set(data.reviews.map(entry => entry.category))].map(value => <option key={value}>{value}</option>)}</Select></div>
    {filtered.length ? filtered.map(entry => <section className="panel stack" key={entry.id}><div className="row-between row-wrap"><div><h2>{entry.name} · {entry.rating}/5</h2>
      <p>{entry.category} · {dateLabel(entry.created)}{entry.person ? ` · ${entry.person}` : ""}</p></div><Status>{entry.status}</Status></div><p>{entry.comment}</p>
      <p>{Object.entries(entry.scores).map(([key, value]) => `${key} ${value}/5`).join(" · ")}</p>
      <DeskForm action="feedback.reply" initial={{ id: entry.id }} label="Save response"><TextArea label="Reply" name="reply" defaultValue={entry.reply} />
        <div className="toggle-row"><Toggle name="resolved" label="Resolved" value={entry.status === "Resolved"} /><Toggle name="public" label="Publish to community reviews" value={entry.public} /></div>
      </DeskForm></section>) : <Empty>No feedback matches these filters.</Empty>}
  </div>;
}
export function QrDesk() {
  const { data } = useHub();
  const [base, setBase] = useState("");
  const [selected, setSelected] = useState("dine");
  const [image, setImage] = useState("");
  const [link, setLink] = useState("");
  const [code, setCode] = useState("");
  const station = data.stations.find(entry => entry.id === selected);
  useEffect(() => setBase(window.location.origin), []);
  useEffect(() => {
    let ignore = false;
    if (!base) return;
    try {
      const url = new URL(selected === "dine" ? "/dine" : `/station/${selected}`, base);
      if (!["https:", "http:"].includes(url.protocol)) throw new Error("Invalid URL");
      setLink(url.href);
      void QRCode.toDataURL(url.href, { margin: 2, width: 440, errorCorrectionLevel: "M" }).then(result => { if (!ignore) setImage(result); }).catch(() => { if (!ignore) setImage(""); });
    } catch { setImage(""); setLink(""); }
    return () => { ignore = true; };
  }, [base, selected]);
  return <div className="split">
    <section className="panel stack"><h2><QrCode size={22} /> QR codes</h2>
      <Field label="Base URL reachable by customers’ phones" type="url" value={base} onChange={event => setBase(event.target.value)} placeholder="https://cafe.example" />
      <Select label="Select a QR code" value={selected} onChange={event => setSelected(event.target.value)}><option value="dine">Common dining QR</option>
        {data.stations.map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</Select>
      {image && <img className="qr-image" src={image} alt={`QR code for ${station?.name || "dining orders"}`} />}
      {link && <a className="table-id" href={link} target="_blank" rel="noreferrer">{link}</a>}
      {image && <div className="button-row"><a className="button primary small" href={image} download={`virtux-${selected}-qr.png`}><Download size={15} /> Download QR</a>
        <button className="button ghost small" onClick={() => window.print()}>Print QR</button></div>}
      {station ? <DeskAction label={station.qr ? "Disable station ordering" : "Enable station ordering"} action="qr.revoke" values={{ id: selected, enabled: !station.qr }} success="Station access updated." /> :
        !data.settings.diningQr ? <Note error="Common dining QR ordering is disabled in Settings." /> : null}
    </section>
    <div className="stack"><section className="panel stack"><h2>Authorize a dining table</h2><DeskForm action="qr.issue" label="Issue dining code" onDone={result => setCode(result.code)}>
      <Field name="table" label="Table number or name" required />
      <Field name="minutes" label="Access duration in minutes" type="number" defaultValue={90} min={5} max={240} required />
    </DeskForm>{code && <Note message={`Give the guest this code · ${code}`} />}</section>
      <section className="panel stack"><h2>Active table access</h2>{data.dining.some(entry => entry.expires > data.now) ? data.dining.filter(entry => entry.expires > data.now).map(entry =>
        <div className="row-between row-wrap" key={entry.id}><div><strong>Table {entry.table}</strong><p>Expires {dateLabel(entry.expires)}</p></div>
          <DeskAction label="Revoke code" action="qr.revoke" values={{ id: entry.id }} danger confirm="Revoke this table’s access?" /></div>) : <Empty>No active dining codes.</Empty>}</section>
    </div>
  </div>;
}
