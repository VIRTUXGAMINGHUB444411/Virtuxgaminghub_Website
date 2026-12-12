"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity, ArrowUpRight, Bell, CalendarDays, ChartNoAxesCombined, Coffee, CreditCard, Gamepad2, Gift,
  LayoutDashboard, LogOut, Menu, MessageSquare, QrCode, ReceiptText, Settings, ShieldCheck, UserRound, Users,
  Utensils, Wallet, X,
} from "lucide-react";
import { PasswordForm } from "@/components/hub/Account";
import { Brand } from "@/components/hub/Shell";
import { useHub, useSubmit } from "@/components/hub/client";
import { Empty, Note, PageHeading, Status } from "@/components/hub/ui";
import { BillingDesk } from "@/components/hub/admin/Billing";
import { FeedbackDesk, Memberships, MenuDesk, PeopleDesk, PricingDesk, QrDesk, Wallet as WalletDesk } from "@/components/hub/admin/Business";
import { BookingDesk, OrdersDesk, Sessions, Stations } from "@/components/hub/admin/Operations";
import { DeskOverview, NoticesDesk, ReportsDesk } from "@/components/hub/admin/Reports";
import { AuditDesk, SettingsDesk } from "@/components/hub/admin/Settings";

const links = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard, group: "Overview" },
  { id: "notifications", label: "Notifications", Icon: Bell, group: "Overview" },
  { id: "stations", label: "Gaming stations", Icon: Gamepad2, group: "Operations" },
  { id: "sessions", label: "Live sessions", Icon: Activity, group: "Operations" },
  { id: "bookings", label: "Bookings", Icon: CalendarDays, group: "Operations" },
  { id: "menu", label: "Food & menu", Icon: Coffee, group: "Operations" },
  { id: "orders", label: "Order management", Icon: Utensils, group: "Operations" },
  { id: "qr", label: "QR management", Icon: QrCode, group: "Operations" },
  { id: "customers", label: "Customers", Icon: Users, group: "Customers & sales" },
  { id: "wallet", label: "Gaming wallet", Icon: Wallet, group: "Customers & sales" },
  { id: "memberships", label: "Memberships & passes", Icon: CreditCard, group: "Customers & sales" },
  { id: "pricing", label: "Pricing", Icon: CreditCard, group: "Customers & sales" },
  { id: "billing", label: "Billing & invoices", Icon: ReceiptText, group: "Customers & sales" },
  { id: "loyalty", label: "Loyalty & rewards", Icon: Gift, group: "Customers & sales" },
  { id: "feedback", label: "Feedback", Icon: MessageSquare, group: "Business" },
  { id: "staff", label: "Staff management", Icon: UserRound, group: "Business" },
  { id: "reports", label: "Reports & analytics", Icon: ChartNoAxesCombined, group: "Business" },
  { id: "settings", label: "Website & settings", Icon: Settings, group: "Business" },
  { id: "audit", label: "Security & audit", Icon: ShieldCheck, group: "Business" },
];
const content: Record<string, ReactNode> = {
  dashboard: <DeskOverview />, stations: <Stations />, sessions: <Sessions />, bookings: <BookingDesk />,
  menu: <MenuDesk />, orders: <OrdersDesk />, qr: <QrDesk />, customers: <PeopleDesk />, wallet: <WalletDesk />,
  memberships: <Memberships />, pricing: <PricingDesk />, billing: <BillingDesk />, loyalty: <WalletDesk stamps />,
  feedback: <FeedbackDesk />, staff: <PeopleDesk staff />, reports: <ReportsDesk />, settings: <SettingsDesk />, audit: <AuditDesk />,
  notifications: <NoticesDesk />,
};
const descriptions: Record<string, string> = {
  dashboard: "Keep track of the gaming floor, bookings, orders and business activity.",
  stations: "Manage each setup, its rates and operating status.", sessions: "Start sessions, manage live timers and record time adjustments.",
  orders: "Approve incoming orders and move them through the kitchen.", bookings: "Review slot requests and manage check-ins.",
  qr: "Print station and dining QR codes and authorize table orders.", billing: "Combine gaming and food, finalize receipts and record payments.",
  reports: "Review sales, utilization and end-of-day balances.",
};
function Admin() {
  const { data, ready, online, run } = useHub();
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const form = useSubmit();
  const user = data.user;
  if (!ready || !user || user.role === "Customer" || user.mustReset) return <main className="site-width auth-page">
    <Brand name={data.settings.name} logo={data.settings.logo} /><div className="spaced"><PageHeading eyebrow="Virtux staff" title={<>CAFÉ <em>OPERATIONS.</em></>} /></div>
    {user?.mustReset ? <PasswordForm /> : <Empty link="/login?next=/admin" action="Staff sign-in">{!ready ? "Checking your staff session…" : "Sign in with an authorized staff account to open the café desk."}</Empty>}
    <Link className="text-link spaced" href="/">Back to the website <ArrowUpRight size={15} /></Link>
  </main>;
  const requested = params.get("tab") || "dashboard";
  const canOpen = (section: string) => section === "notifications" || data.permissions.includes(section);
  const tab = canOpen(requested) && Object.hasOwn(content, requested) ? requested : "dashboard";
  const unread = data.notices.filter(entry => !entry.read).length;
  const orderCount = data.orders.filter(entry => entry.status === "Pending").length;
  const bookings = data.bookings.filter(entry => entry.status === "Pending").length;
  const active = links.find(entry => entry.id === tab);
  const groups = [...new Set(links.filter(entry => canOpen(entry.id)).map(entry => entry.group))];
  return <div className="desk-shell">
    <aside className={`desk-sidebar ${open ? "open" : ""}`} aria-label="Staff navigation">
      <Brand name={data.settings.name} logo={data.settings.logo} />
      <nav>{groups.map(group => <div key={group} className="desk-group"><span>{group}</span>
        {links.filter(entry => entry.group === group && canOpen(entry.id)).map(({ id, label, Icon }) => <Link key={id} onClick={() => setOpen(false)} href={`/admin?tab=${id}`}
          aria-current={tab === id ? "page" : undefined} className={tab === id ? "selected" : ""}><Icon size={16} /> <span>{label}</span>
          {((id === "notifications" && unread > 0) || (id === "orders" && orderCount > 0) || (id === "bookings" && bookings > 0)) &&
            <small>{id === "notifications" ? unread : id === "orders" ? orderCount : bookings}</small>}</Link>)}</div>)}</nav>
      <div className="desk-sidebar-bottom"><Link href="/" className="text-link">Customer site <ArrowUpRight size={15} /></Link></div>
    </aside>
    <main className="desk-work">
      <header className="desk-top">
        <div className="button-row"><button type="button" className="icon-button desk-menu" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close staff navigation" : "Open staff navigation"}>{open ? <X size={19} /> : <Menu size={19} />}</button>
          <strong>Operations</strong><span className="muted">/</span><span className="muted">{active.label}</span></div>
        <div className="button-row"><Link className="button ghost small" href="/dashboard"><UserRound size={16} /> <span>{user.name}</span></Link><Status>{user.role}</Status>
          <button className="button subtle small" disabled={form.busy} onClick={async () => { if (await form.submit(() => run("logout"))) router.push("/login?next=/admin"); }} aria-label="Sign out"><LogOut size={16} /></button></div>
      </header>
      <div className="desk-content"><div className="desk-heading"><p className="eyebrow"><i /> Virtux staff desk</p><h1>{active.label}</h1>{descriptions[tab] && <p>{descriptions[tab]}</p>}</div>
        <Note error={form.error || (!online ? "Connection lost. Reconnecting to the café service." : "")} />
        <div key={tab}>{content[tab]}</div>
      </div>
    </main>
  </div>;
}
export default function AdminPage() { return <Suspense fallback={<div className="site-width page">Loading the staff desk…</div>}><Admin /></Suspense>; }
