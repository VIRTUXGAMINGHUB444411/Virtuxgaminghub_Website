"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { money, type Product } from "@/lib/cafe/model";
import { useHub, useSubmit } from "./client";
import { Empty, Note, menuImages, menuNames } from "./ui";

interface Line { id: string; quantity: number; variant: string }
export interface OrderAccess { source: string; token: string }
export function Menu({ getAccess }: { getAccess?: () => Promise<OrderAccess> }) {
  const { data, run } = useHub();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Line[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notes, setNotes] = useState("");
  const [variants, setVariants] = useState<Record<string, string>>({});
  const form = useSubmit();
  useEffect(() => {
    try { setCart(JSON.parse(sessionStorage.getItem("virtux-cart") || "[]")); } catch { setCart([]); }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) try { sessionStorage.setItem("virtux-cart", JSON.stringify(cart)); } catch { /* The cart remains available in memory. */ }
  }, [cart, loaded]);
  const products = data.products.filter(item => !item.archived);
  const shown = products.filter(item => (filter === "all" || item.category === filter) &&
    `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()));
  const lines = cart.map(line => ({ ...line, item: products.find(item => item.id === line.id) })).filter(line => line.item);
  const total = lines.reduce((sum, line) => sum + line.quantity * line.item.price, 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  function change(item: Product, variant: string, delta: number) {
    setCart(previous => {
      const found = previous.find(line => line.id === item.id && line.variant === variant);
      if (!found) return delta > 0 ? [...previous, { id: item.id, variant, quantity: 1 }] : previous;
      return previous.map(line => line === found ? { ...line, quantity: Math.min(25, line.quantity + delta) } : line).filter(line => line.quantity > 0);
    });
    form.setMessage("");
  }
  return <div className="menu-layout">
    <div>
      <div className="filter-row" aria-label="Menu categories"><button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Full menu</button>
        {Object.entries(menuNames).map(([key, name]) => <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{name}</button>)}</div>
      <label className="field filter-row"><span>Find something to eat or drink</span><input value={query} onChange={event => setQuery(event.target.value)} type="search" placeholder="Search the menu" /></label>
      {shown.length ? <div className="product-grid">{shown.map(item => <article className="product" key={item.id}>
        <img src={item.photo || menuImages[item.category]} alt="" loading="lazy" />
        <div><span className={`veg ${item.isVeg ? "" : "non"}`}>{item.isVeg ? "● Vegetarian" : "● Non-vegetarian"}</span>
          <h3>{item.name}</h3><p>{item.description}</p>
          {item.variants && <label className="field filter-row"><span>Option</span><select value={variants[item.id] || ""} onChange={event => setVariants(value => ({ ...value, [item.id]: event.target.value }))}>
            <option value="">Standard</option>{item.variants.split(",").map(value => value.trim()).filter(Boolean).map(value => <option key={value}>{value}</option>)}</select></label>}
          <div className="row-between row-wrap"><strong className="menu-price">{money(item.price)}</strong><button className="button ghost small" type="button" disabled={!item.available || item.stock === 0}
            aria-label={`Add ${item.name}`} onClick={() => change(item, variants[item.id] || "", 1)}>{!item.available || item.stock === 0 ? "Sold out" : <><Plus size={14} /> Add</>}</button></div>
        </div></article>)}</div> : <Empty>No menu items match your search.</Empty>}
    </div>
    <aside className="panel stack sticky-card" id="basket">
      <div className="row-between"><h2><ShoppingBag size={22} /> Basket</h2><span className="status-pill">{count} items</span></div>
      {lines.length ? <div className="stack">{lines.map(line => <div className="row-between row-wrap" key={`${line.id}:${line.variant}`}><div><strong>{line.item.name}</strong><p className="inline-small">{line.variant ? `${line.variant} · ` : ""}{money(line.quantity * line.item.price)}</p></div>
        <div className="quantity"><button type="button" aria-label={`Remove one ${line.item.name}`} onClick={() => change(line.item, line.variant, -1)}><Minus size={14} /></button>
          <span>{line.quantity}</span><button type="button" aria-label={`Add one ${line.item.name}`} onClick={() => change(line.item, line.variant, 1)}><Plus size={14} /></button></div>
      </div>)}</div> : <Empty>Add something from the menu to get started.</Empty>}
      {getAccess && <label className="field"><span>Special instructions</span><textarea rows={2} maxLength={600} value={notes} onChange={event => setNotes(event.target.value)} /></label>}
      <div className="bill-lines"><div><span>Subtotal</span><strong>{money(total)}</strong></div></div>
      <Note error={form.error} message={form.message} />
      {getAccess ? <button className="button primary" disabled={!lines.length || form.busy} onClick={async () => {
        const result = await form.submit(async () => {
          const access = await getAccess();
          return run<{ id: string }>("order.create", { ...access, items: lines.map(({ id, quantity, variant }) => ({ id, quantity, variant })), notes });
        }, "Order sent to the café for approval.");
        if (result) { setCart([]); setNotes(""); }
      }}>Send for approval <ArrowRight size={17} /></button> :
        <><Link className="button primary" href="/dine">Order at a table <ArrowRight size={17} /></Link><p className="inline-small">Gaming from a station? Scan its QR code or open your active session to order.</p></>}
    </aside>
  </div>;
}
