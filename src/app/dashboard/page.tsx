"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, LogOut, QrCode } from "lucide-react";
import { OnlinePayment } from "@/components/hub/OnlinePayment";
import { Authenticator, ContactVerification } from "@/components/hub/Verification";
import { BillingHistory, PasswordForm, ProfileForm, RewardHistory, RewardsCard } from "@/components/hub/Account";
import { useHub, useSubmit } from "@/components/hub/client";
import { OrderHistory, SessionCard } from "@/components/hub/Visit";
import { Empty, Note, PageHeading, Status } from "@/components/hub/ui";
import { dateLabel, duration, isLive, money } from "@/lib/cafe/model";

const tabs = ["Overview", "Bookings", "Orders", "Billing", "Rewards", "Profile", "Notifications"];
export default function DashboardPage() {
  const { data, ready, run } = useHub();
  const [tab, setTab] = useState("Overview");
  const router = useRouter();
  const form = useSubmit();
  const user = data.user;
  if (!user) return <div className="site-width page"><PageHeading eyebrow="Player account" title={<>YOUR <em>DASHBOARD.</em></>} />
    <Empty link="/login?next=/dashboard" action="Sign in">{ready ? "Sign in to see your sessions, bookings, payments and loyalty rewards." : "Checking your player account…"}</Empty></div>;
  const session = data.sessions.find(entry => entry.person === user.id && isLive(entry));
  const memberships = data.memberships.filter(entry => entry.person === user.id);
  const activePasses = memberships.filter(entry => entry.status === "Active" && entry.expires > data.now);
  const bookings = data.bookings.filter(entry => entry.person === user.id);
  const orders = data.orders.filter(entry => entry.person === user.id);
  const unread = data.notices.filter(entry => !entry.read).length;
  const logout = <button className="button ghost" onClick={async () => { if (await form.submit(() => run("logout"))) router.push("/"); }}><LogOut size={16} /> Sign out</button>;

  if (user.mustReset) return <div className="site-width page"><PageHeading title="Set your password" action={logout} /><PasswordForm /></div>;

  return <div className="site-width page">
    <PageHeading eyebrow={user.id} title={<>HEY, <em>{user.name.split(" ")[0]}.</em></>} detail="Your gaming time, reservations and café activity." action={logout} />
    {user.role !== "Customer" && <Link className="button primary filter-row" href="/admin">Back to staff desk <ArrowRight size={16} /></Link>}
    <div className="tabs" role="tablist" aria-label="Player dashboard">
      {tabs.map(name => <button type="button" role="tab" aria-selected={name === tab} onClick={() => setTab(name)} key={name}>{name}{name === "Notifications" && unread > 0 ? ` (${unread})` : ""}</button>)}
    </div>
    <Note error={form.error} message={form.message} />
    {tab === "Overview" && <div className="stack">
      <div className="kpi-grid">
        <div className="kpi"><span>Purchased or credited</span><strong>{duration(user.purchased + data.sessions.filter(entry => entry.person === user.id && !entry.wallet && !entry.membership && entry.status !== "Cancelled").reduce((sum, entry) => sum + entry.minutes, 0))}</strong></div>
        <div className="kpi"><span>Gaming wallet</span><strong>{duration(user.minutes)}</strong></div>
        <div className="kpi"><span>Active passes</span><strong>{activePasses.length}</strong></div>
        <div className="kpi"><span>Loyalty stamps</span><strong>{Math.max(0, user.stamps)} / {data.settings.rewardSize}</strong></div>
      </div>
      <div className="split even">
        <div className="stack">{session ? <><SessionCard session={session} /><Link href={`/station/${session.station}`} className="button primary"><QrCode size={17} /> Open station ordering</Link></> :
          <section className="panel stack"><h2>Live gaming session</h2><Empty link="/book" action="Book a station">No active session. When staff checks you in, your timer appears here.</Empty></section>}</div>
        <section className="panel stack"><h2>Gaming passes</h2>{memberships.length ? memberships.map(pass => <div key={pass.id} className="row-between row-wrap">
          <div><strong>{pass.name}</strong><p>{duration(pass.minutes)} remaining · Valid until {dateLabel(pass.expires)}</p></div>
          <Status>{pass.status === "Active" && pass.expires <= data.now ? "Expired" : pass.status}</Status></div>) :
          <Empty link="/pricing#passes" action="View passes">You don’t have a gaming pass yet.</Empty>}</section>
      </div>
      <section className="panel stack"><h2>Gaming history</h2>{data.sessions.filter(entry => entry.person === user.id && !isLive(entry)).length ?
        data.sessions.filter(entry => entry.person === user.id && !isLive(entry)).map(entry => <div className="row-between row-wrap" key={entry.id}>
          <div><strong>{entry.label} · {duration(entry.minutes)}</strong><p>{dateLabel(entry.start)}</p></div><Status>{entry.status}</Status></div>) :
        <Empty>Completed gaming sessions will appear here.</Empty>}</section>
      <section className="panel stack"><h2>Gaming wallet activity</h2>{data.ledger.some(entry => entry.person === user.id && entry.kind === "Minutes") ?
        data.ledger.filter(entry => entry.person === user.id && entry.kind === "Minutes").map(entry => <div className="row-between row-wrap" key={entry.id}>
          <div><strong>{entry.reason}</strong><p>{dateLabel(entry.created)}</p></div><span>{entry.delta > 0 ? "+" : ""}{entry.delta} min</span></div>) :
        <Empty>Wallet and pass adjustments will appear here.</Empty>}</section>
    </div>}
    {tab === "Bookings" && <section className="panel stack">
      <div className="row-between row-wrap"><h2>My bookings</h2><Link href="/book" className="button primary"><CalendarDays size={16} /> New booking</Link></div>
      {bookings.length ? bookings.map(entry => {
        const canEdit = ["Pending", "Confirmed"].includes(entry.status) && entry.start - data.now >= data.settings.cancelHours * 3600000;
        return <div key={entry.id} className="panel stack"><div className="row-between row-wrap"><div><strong>{entry.label}</strong><p>{dateLabel(entry.start)} · {duration(entry.minutes)} · {money(entry.total)}</p></div><Status>{entry.status}</Status></div>
          <p className="table-id">{entry.id}{entry.advance > 0 ? ` · ${money(entry.advance)} advance recorded` : entry.requestedAdvance ? " · Advance requested" : ""}</p>
          {data.settings.advance > 0 && ["Pending", "Confirmed"].includes(entry.status) && entry.start > data.now && entry.total * data.settings.advance / 100 - entry.advance >= 1 && <OnlinePayment id={entry.id} kind="advance" />}
          {canEdit && <div className="button-row"><Link href={`/book?edit=${entry.id}`} className="button ghost small">Reschedule</Link><button className="button danger small" disabled={form.busy}
            onClick={() => { if (window.confirm("Cancel this reservation?")) void form.submit(() => run("booking.status", { id: entry.id, status: "Cancelled" }), "Booking cancelled."); }}>Cancel booking</button></div>}
        </div>;
      }) : <Empty link="/book" action="Find a station">You don’t have any reservations yet.</Empty>}
    </section>}
    {tab === "Orders" && <section className="panel stack"><h2>Food order history</h2><OrderHistory orders={orders} /></section>}
    {tab === "Billing" && <BillingHistory />}
    {tab === "Rewards" && <div className="split even"><RewardsCard /><RewardHistory /></div>}
    {tab === "Profile" && <div className="split even"><div className="stack"><ProfileForm key={user.id} user={user} /><ContactVerification /></div><div className="stack"><PasswordForm />{user.role !== "Customer" && <Authenticator />}</div></div>}
    {tab === "Notifications" && <section className="panel stack"><div className="row-between"><h2><Bell size={20} /> Notifications</h2>
      {unread > 0 && <button className="button ghost small" onClick={() => void form.submit(() => run("notice.read"))}>Mark all read</button>}</div>
      {data.notices.length ? data.notices.map(entry => <div className="row-between row-wrap" key={entry.id}><div><strong>{entry.text}</strong><p>{dateLabel(entry.created)}</p></div>{!entry.read && <Status>New</Status>}</div>) : <Empty>No notifications yet.</Empty>}
    </section>}
  </div>;
}
