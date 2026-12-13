"use client";

import { useEffect, useState } from "react";
import Link from "@virtex/shared/components/Link";
import { ArrowRight, Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import { money, type Product } from "@virtex/shared/lib/cafe/model";
import { useHub, useSubmit } from "./client";
import { CAFE_ITEMS } from "@virtex/shared/data/cafeData";
import { Empty, Note, menuImages, menuNames } from "./ui";

interface Line { id: string; quantity: number; variant: string }
const stocked = new Set(CAFE_ITEMS.map(item => item.id));
/** The café's own photo, then a stock photo for the original menu, then one for the category. */
const dishImage = (item: Product) => item.photo || (stocked.has(item.id) ? `/menu/${item.id}.webp` : menuImages[item.category]);
function Quantity({ name, value, change }: { name: string; value: number; change: (delta: number) => void }) {
  return <div className="quantity"><button type="button" aria-label={`Remove one ${name}`} onClick={() => change(-1)}><Minus size={14} /></button>
    <span aria-live="polite">{value}</span><button type="button" aria-label={`Add one ${name}`} onClick={() => change(1)}><Plus size={14} /></button></div>;
}
export interface OrderAccess { source: string; token: string }
/** Without `getAccess` this is a menu to read: no basket, and ordering happens in the player app. */
export function Menu({ getAccess }: { getAccess?: () => Promise<OrderAccess> }) {
  const { data, run } = useHub();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Line[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [veg, setVeg] = useState(false);
  const [popular, setPopular] = useState(false);
  const [budget, setBudget] = useState(false);
  const [basketOpen, setBasketOpen] = useState(false);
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
  useEffect(() => {
    if (!basketOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setBasketOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [basketOpen]);
  const products = data.products.filter(item => !item.archived);
  const sectionOf = (item: Product) => item.subcategory || menuNames[item.category];
  const sections = [...new Set(["combos", "drinks", "snacks", "cakes"].flatMap(key => products.filter(item => item.category === key).map(sectionOf)))];
  const shown = products.filter(item => (filter === "all" || sectionOf(item) === filter) && (!veg || item.isVeg) && (!popular || item.popular) && (!budget || item.price <= 100) &&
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
  const groups = sections.map(name => ({ name, items: shown.filter(item => sectionOf(item) === name) })).filter(group => group.items.length);
  const toggles: [string, boolean, (value: boolean) => void][] = [["Veg only", veg, setVeg], ["Popular", popular, setPopular], ["Under ₹100", budget, setBudget]];
  return <div className={`menu-layout ${getAccess ? "" : "menu-showcase"}`} id="menu">
    <div>
      <h2 className="craving">What are you craving?</h2>
      <div className="craving-rail">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}><img src={menuImages.snacks} alt="" />Everything</button>
        {sections.map(name => { const items = products.filter(item => sectionOf(item) === name), cover = items.find(item => item.popular) ?? items[0];
          return <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(filter === name ? "all" : name)}><img src={dishImage(cover)} alt="" />{name}</button>; })}
      </div>
      <div className="menu-tools glass"><label className="search"><Search size={16} /><input aria-label="Search the menu" value={query} onChange={event => setQuery(event.target.value)} type="search" placeholder="Search" /></label>
        <div className="filter-row" aria-label="Menu filters">{toggles.map(([label, on, set]) => <button type="button" key={label} aria-pressed={on} onClick={() => set(!on)}>{label === "Veg only" && <span className="veg" />}{label}{on && <X size={14} />}</button>)}</div></div>
      {groups.length ? groups.map(group => <section className="menu-group" key={group.name}>
        <h2>{group.name} <small>{group.items.length}</small></h2>
        <div className="dish-grid">{group.items.map(item => {
          const variant = variants[item.id] || "", soldOut = !item.available || item.stock === 0;
          const quantity = cart.find(line => line.id === item.id && line.variant === variant)?.quantity ?? 0;
          return <article className={`dish ${soldOut ? "sold-out" : ""}`} key={item.id}>
            <div className="dish-photo"><img src={dishImage(item)} alt="" loading="lazy" width={640} height={480} />
              {(item.badge || item.popular) && <span className="tag">{item.badge || "Popular"}</span>}
              {(getAccess || soldOut) && <div className="dish-add">{quantity > 0 && !soldOut ? <Quantity name={item.name} value={quantity} change={delta => change(item, variant, delta)} /> :
                <button className="add" type="button" disabled={soldOut} aria-label={soldOut ? `${item.name} is sold out` : `Add ${item.name}`} onClick={() => change(item, variant, 1)}>{soldOut ? "Sold out" : <>Add <Plus size={15} /></>}</button>}</div>}</div>
            <div className="dish-info"><span className={`veg ${item.isVeg ? "" : "non"}`} role="img" aria-label={item.isVeg ? "Vegetarian" : "Non-vegetarian"} />
              <h3>{item.name}</h3>
              <strong>{money(item.price)}{item.originalPrice > item.price && <><s>{money(item.originalPrice)}</s><em>Save {money(item.originalPrice - item.price)}</em></>}</strong>
              <p>{item.description}</p>
              {getAccess && item.variants && <select aria-label={`Option for ${item.name}`} value={variant} onChange={event => setVariants(value => ({ ...value, [item.id]: event.target.value }))}>
                <option value="">Standard</option>{item.variants.split(",").map(value => value.trim()).filter(Boolean).map(value => <option key={value}>{value}</option>)}</select>}</div>
          </article>; })}</div>
      </section>) : <div className="empty"><p>Nothing on the menu matches that.</p><button type="button" className="button ghost small" onClick={() => { setFilter("all"); setQuery(""); setVeg(false); setPopular(false); setBudget(false); }}>Clear filters</button></div>}
      <p className="fine">Photos show the style of each dish. What you’re served may look different.</p>
      {!getAccess && <section className="panel row-between row-wrap spaced"><div><h2>Hungry already?</h2><p>Sign in to order to your table or gaming station from your dashboard.</p></div>
        <Link className="button primary" href="/dine">Order from my account <ArrowRight size={17} /></Link></section>}
    </div>
    {getAccess && <>{basketOpen && <div className="basket-shade" onClick={() => setBasketOpen(false)} />}
    <aside className={`panel stack sticky-card basket ${basketOpen ? "open" : ""}`} id="basket" aria-label="Your basket">
      <div className="row-between"><h2>Your basket</h2><span className="row-between">{count > 0 && <span className="status-pill">{count} {count === 1 ? "item" : "items"}</span>}<button type="button" className="icon-button basket-close" aria-label="Close basket" onClick={() => setBasketOpen(false)}><X size={18} /></button></span></div>
      {lines.length ? <div className="stack">{lines.map(line => <div className="row-between" key={`${line.id}:${line.variant}`}><img className="basket-photo" src={dishImage(line.item)} alt="" /><div className="basket-name"><strong>{line.item.name}</strong><p className="inline-small">{line.variant ? `${line.variant} · ` : ""}{money(line.quantity * line.item.price)}</p></div>
        <Quantity name={line.item.name} value={line.quantity} change={delta => change(line.item, line.variant, delta)} />
      </div>)}</div> : <Empty>Nothing here yet. Add a coffee or a combo to get started.</Empty>}
      <label className="field"><span>Special instructions</span><textarea rows={2} maxLength={600} value={notes} onChange={event => setNotes(event.target.value)} /></label>
      {lines.length > 0 && <div className="bill-lines"><div><span>Subtotal</span><strong>{money(total)}</strong></div></div>}
      <Note error={form.error} message={form.message} />
      <button className="button primary" disabled={!lines.length || form.busy} onClick={async () => {
        const result = await form.submit(async () => {
          const access = await getAccess();
          return run<{ id: string }>("order.create", { ...access, items: lines.map(({ id, quantity, variant }) => ({ id, quantity, variant })), notes });
        }, "Order sent to the café for approval.");
        if (result) { setCart([]); setNotes(""); }
      }}>Send for approval <ArrowRight size={17} /></button>
    </aside>
    {count > 0 && <div className="float-bar glass"><span>{money(total)}<small>{count} {count === 1 ? "item" : "items"}</small></span><button type="button" className="button primary" onClick={() => setBasketOpen(true)}><ShoppingBag size={16} /> View basket</button></div>}</>}
  </div>;
}
