"use client";

import Link from "@virtux/shared/components/Link";
import { Gift, UserRound } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { clock, dateLabel, money, paid, type Profile } from "@virtux/shared/lib/cafe/model";
import { clerkAuth } from "@virtux/shared/lib/services";
import { formValues, useHub, useSubmit } from "./client";
import { Empty, Field, Note } from "./ui";
/** A V coin with real thickness: the edge is a stack of discs behind the face. */
function Coin({ fresh }: { fresh?: boolean }) {
  return <span className={`coin ${fresh ? "fresh" : ""}`}><span className="coin-body">{[1, 2, 3, 4, 5].map(layer => <i key={layer} style={{ "--z": layer } as CSSProperties} />)}<b>V</b></span></span>;
}
/** The player's stamps as coins. One that was just given drops in and shines. */
export function StampRow({ count, size, player }: { count: number; size: number; player?: string }) {
  const [before, setBefore] = useState(count);
  useEffect(() => {
    if (!player) return;
    const key = `virtux-stamps:${player}`;
    let seen = count;
    try { seen = Number(localStorage.getItem(key) ?? count); localStorage.setItem(key, String(count)); } catch { /* Only the animation depends on it. */ }
    if (seen !== count) setBefore(Math.min(seen, count));
  }, [count, player]);
  const shown = Math.min(size, 15);
  return <div className="stamps" aria-hidden="true">{Array.from({ length: shown }, (_, index) => index < count ? <Coin key={`coin${index}`} fresh={index >= before} /> :
    <span key={index} className="slot">{index === shown - 1 ? <Gift size={21} /> : index + 1}</span>)}</div>;
}
export function RewardsCard() {
  const { data, run } = useHub();
  const form = useSubmit();
  const balance = Math.max(0, data.user?.stamps ?? 0);
  const required = data.settings.rewardSize;
  const rewardDays = data.settings.rewardDays;
  const liveBalance = rewardDays ? Math.max(0, Math.min(balance, data.ledger
    .filter(entry => entry.person === data.user?.id && entry.kind === "Stamps" && entry.created >= data.now - rewardDays * 86400000)
    .reduce((total, entry) => total + entry.delta, 0))) : balance;
  return <section className="stamp-card">
    <div className="row-between"><h2>{data.settings.reward}</h2><span className="stamp-count" aria-label={`${liveBalance} of ${required} stamps`}>{liveBalance}<small>/{required}</small></span></div>
    {data.settings.loyalty ? <>
      <StampRow count={liveBalance} size={required} player={data.user?.id} />
      <p>Earn {data.settings.stampPurchase} {data.settings.stampPurchase === 1 ? "stamp" : "stamps"} for every {money(data.settings.stampThreshold)} of eligible paid purchases. Redeem {required} at a time.{rewardDays > 0 ? ` Stamps count toward rewards for ${rewardDays} days.` : ""}</p>
      {data.user?.role === "Customer" ? <button className="button light" disabled={!data.settings.launched || liveBalance < required || form.busy} onClick={() => void form.submit(() => run("reward.redeem"), "Reward redeemed. Show the code in your reward history at the counter.")}>Redeem reward</button> :
        <Link href="/dashboard?tab=Rewards" className="button light">See your stamps</Link>}
      <Note error={form.error} message={form.message} />
    </> : <p>The loyalty programme is currently paused.</p>}
  </section>;
}
export function RewardHistory() {
  const { data } = useHub();
  const entries = data.ledger.filter(entry => entry.person === data.user?.id && ["Stamps", "Reward"].includes(entry.kind));
  return <section className="panel stack"><h2>Rewards history</h2>
    {entries.length ? entries.map(entry => <div className="row-between row-wrap" key={entry.id}>
      <div><strong>{entry.reason}</strong><p className="inline-small">{dateLabel(entry.created)}</p></div>
      {entry.kind === "Reward" ? <span className="table-id">{entry.source}{entry.claimedAt ? " · Collected" : ""}</span> : <strong className="accent">{entry.delta > 0 && "+"}{entry.delta}</strong>}
    </div>) : <Empty>Your stamps and redeemed rewards will appear here.</Empty>}
  </section>;
}
export function PasswordForm() {
  const { data, run } = useHub();
  const form = useSubmit();
  return <section className="panel stack"><h2>Change password</h2>
    {data.user?.mustReset && <p>Set a new password to continue with this account.</p>}
    <form className="form" onSubmit={async event => {
      const values = formValues(event), element = event.currentTarget;
      const result = await form.submit(() => run("account.password", values), "Password changed.");
      if (result) element.reset();
    }}><Field label="Current password" name="current" type="password" autoComplete="current-password" required />
      <Field label="New password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required /><Note error={form.error} message={form.message} />
      <button className="button primary" disabled={form.busy}>Save password</button></form>
  </section>;
}
export function ProfilePhotoInput() {
  return <Field label="Upload photo (PNG, JPEG, WebP)" name="photoFile" type="file" accept="image/png,image/jpeg,image/webp" />;
}
export async function imageFromForm(values: Record<string, FormDataEntryValue>, field = "photo") {
  const file = values[`${field}File`];
  if (!(file instanceof File) || !file.size) return values;
  if (file.size > 420000 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPEG or WebP under 420 KB.");
  const photo = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(new Error("The image could not be opened.")));
    reader.readAsDataURL(file);
  });
  const { [`${field}File`]: discarded, ...rest } = values;
  return { ...rest, [field]: photo };
}
export function ProfileForm({ user, picture }: { user: Profile; picture?: ReactNode }) {
  const { run } = useHub();
  const form = useSubmit();
  return <section className="panel stack">
    <div className="row-between row-wrap"><div><h2>Player profile</h2><p>{user.id} · Joined {dateLabel(user.created)}</p></div>
      {picture ?? (user.photo ? <img src={user.photo} alt="" className="avatar" /> : <div className="avatar"><UserRound size={27} /></div>)}</div>
    <form className="form" onSubmit={event => { const values = formValues(event); void form.submit(async () => run("profile.save", await imageFromForm({ ...values, photo: values.photo || user.photo })), "Profile saved."); }}>
      <div className="form-grid"><Field label="Full name" name="name" defaultValue={user.name} required />
        <Field label={clerkAuth ? "Email (change it under Sign-in & Security)" : "Email"} name="email" type="email" defaultValue={user.email} readOnly={clerkAuth} required />
        <Field label="Phone" name="phone" type="tel" defaultValue={user.phone} />
        <Field label="Birthday (optional)" name="birthday" type="date" defaultValue={user.birthday} />
        <Field label="Photo URL (optional)" name="photo" defaultValue={user.photo.startsWith("data:") ? "" : user.photo} />
        <Field label="Address (optional)" name="address" defaultValue={user.address} /></div>
      <ProfilePhotoInput /><Note error={form.error} message={form.message} /><button className="button primary" disabled={form.busy}>Save profile</button>
    </form>
  </section>;
}
export function BillingHistory() {
  const { data } = useHub();
  const invoices = data.invoices.filter(entry => entry.person === data.user?.id);
  const payments = data.transactions.filter(entry => entry.person === data.user?.id);
  return <div className="stack">
    <section className="panel stack"><h2>Invoices</h2>{invoices.length ? <div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Visit</th><th>Total</th><th>Balance</th></tr></thead><tbody>{invoices.map(invoice =>
      <tr key={invoice.id}><td><Link className="text-link" href={`/receipt/${invoice.id}`}>{invoice.id}</Link></td><td>{invoice.label}</td><td>{money(invoice.total)}</td><td>{money(Math.max(0, invoice.total - paid(invoice, payments)))}</td></tr>)}</tbody></table></div> :
      <Empty>Finalized gaming and café invoices will appear here.</Empty>}</section>
    <section className="panel stack"><h2>Payment activity</h2>{payments.length ? payments.map(entry => <div className="row-between row-wrap" key={entry.id}>
      <div><strong>{entry.type} · {entry.method}</strong><p className="inline-small">{entry.invoice || entry.reference} · {dateLabel(entry.created)}</p></div><strong>{money(entry.amount)}</strong></div>) : <Empty>No payments recorded yet.</Empty>}</section>
  </div>;
}
