"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "@virtux/shared/components/Link";
import { ArrowRight, ChevronDown, Clock3, Minus, Plus, Search, ShoppingBag, Star, UtensilsCrossed, X } from "lucide-react";
import { money, variantList, variantPrice, type Product } from "@virtux/shared/lib/cafe/model";
import { useDesk, useHub, useSubmit } from "./client";
import { DeskBanner } from "./DeskBanner";
import { CAFE_ITEMS } from "@virtux/shared/data/cafeData";
import { Empty, Note, menuImages, menuNames } from "./ui";

interface Line { id: string; quantity: number; variant: string }
const stocked = new Set(CAFE_ITEMS.map(item => item.id));
/** The café's own photo, then a stock photo for the original menu, then one for the category. */
export const dishImage = (item: Product) => item.photo || (stocked.has(item.id) ? `/menu/${item.id}.webp` : menuImages[item.category]);
const soldOut = (item: Product) => !item.available || item.stock === 0;
function Quantity({ name, value, change }: { name: string; value: number; change: (delta: number) => void }) {
  return <div className="quantity"><button type="button" aria-label={`Remove one ${name}`} onClick={() => change(-1)}><Minus size={14} /></button>
    <span aria-live="polite">{value}</span><button type="button" aria-label={`Add one ${name}`} onClick={() => change(1)}><Plus size={14} /></button></div>;
}
const Veg = ({ item }: { item: Product }) => <span className={`veg ${item.isVeg ? "" : "non"}`} role="img" aria-label={item.isVeg ? "Vegetarian" : "Non-vegetarian"} />;
/** A panel that slides up on phones and sits in the middle on larger screens. The browser keeps the focus inside. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="sheet" aria-label={label} onClose={onClose} onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
    <button type="button" className="sheet-close" aria-label="Close" onClick={() => dialog.current?.close()}><X size={19} /></button>{children}</dialog>;
}
function Customise({ item, onAdd, onClose }: { item: Product; onAdd: (variant: string, quantity: number) => void; onClose: () => void }) {
  const [variant, setVariant] = useState("");
  const [quantity, setQuantity] = useState(1);
  return <Sheet label={`Customise ${item.name}`} onClose={onClose}>
    <header className="sheet-head"><img src={dishImage(item)} alt="" /><div><Veg item={item} /><h2>{item.name}</h2></div></header>
    <fieldset className="options"><legend>Choose one</legend>{["", ...variantList(item.variants)].map(value => <label key={value}><span>{value.replace(/\s*\+\s*₹?\s*\d+(\.\d+)?$/, "") || "Standard"}</span>
      <span>{money(item.price + variantPrice(value))}</span><input type="radio" name="variant" checked={variant === value} onChange={() => setVariant(value)} /></label>)}</fieldset>
    <footer className="sheet-foot"><Quantity name={item.name} value={quantity} change={delta => setQuantity(value => Math.min(25, Math.max(1, value + delta)))} />
      <button type="button" className="button primary" onClick={() => onAdd(variant, quantity)}>Add item · {money((item.price + variantPrice(variant)) * quantity)}</button></footer>
  </Sheet>;
}
export interface OrderAccess { source: string; token: string }
/** Without `getAccess` this is a menu to read: no basket, and ordering happens in the player app. */
export function Menu({ getAccess, place, onOrdered }: { getAccess?: () => Promise<OrderAccess>; /** Where the food goes, shown in the basket. */ place?: ReactNode; onOrdered?: () => void }) {
  const { data, run } = useHub();
  const desk = useDesk("cafe");
  const [closed, setClosed] = useState<string[]>([]);
  const [choosing, setChoosing] = useState<Product | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [active, setActive] = useState("");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Line[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [veg, setVeg] = useState(false);
  const [popular, setPopular] = useState(false);
  const [budget, setBudget] = useState(false);
  const [basketOpen, setBasketOpen] = useState(false);
  const [notes, setNotes] = useState("");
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
  const shown = products.filter(item => (!veg || item.isVeg) && (!popular || item.popular) && (!budget || item.price <= 100) &&
    `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()));
  const lines = cart.map(line => ({ ...line, item: products.find(item => item.id === line.id) })).filter(line => line.item);
  const total = lines.reduce((sum, line) => sum + line.quantity * (line.item.price + variantPrice(line.variant)), 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  function change(item: Product, variant: string, delta: number) {
    setCart(previous => {
      const found = previous.find(line => line.id === item.id && line.variant === variant);
      if (!found) return delta > 0 ? [...previous, { id: item.id, variant, quantity: delta }] : previous;
      return previous.map(line => line === found ? { ...line, quantity: Math.min(25, line.quantity + delta) } : line).filter(line => line.quantity > 0);
    });
    form.setMessage("");
  }
  const groups = sections.map(name => ({ name, items: shown.filter(item => sectionOf(item) === name).sort((a, b) => Number(soldOut(a)) - Number(soldOut(b))) })).filter(group => group.items.length);
  const timed = products.filter(item => item.prep);
  const wait = timed.length ? Math.round(timed.reduce((sum, item) => sum + item.prep!, 0) / timed.length) : 15;
  const toggles: [string, boolean, (value: boolean) => void][] = [["Veg", veg, setVeg], ["Bestsellers", popular, setPopular], ["Under ₹100", budget, setBudget]];
  const reviews = data.reviews.filter(entry => entry.rating);
  const rating = reviews.length ? reviews.reduce((sum, entry) => sum + entry.rating, 0) / reviews.length : 0;
  const key = groups.map(group => group.name).join("|");
  useEffect(() => {
    // Marks the section being read in the list beside the menu.
    const watch = new IntersectionObserver(entries => { const seen = entries.find(entry => entry.isIntersecting); if (seen) setActive(seen.target.id); }, { rootMargin: "-20% 0px -70%" });
    document.querySelectorAll(".menu-group").forEach(group => watch.observe(group));
    return () => watch.disconnect();
  }, [key]);
  const anchor = (name: string) => `menu-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  function open(name: string) {
    setClosed(value => value.filter(entry => entry !== name));
    setBrowsing(false);
    requestAnimationFrame(() => document.getElementById(anchor(name))?.scrollIntoView({ behavior: "smooth" }));
  }
  const add = (item: Product) => item.variants ? setChoosing(item) : change(item, "", 1);
  const less = (item: Product) => { const line = cart.filter(entry => entry.id === item.id).at(-1); if (line) change(item, line.variant, -1); };
  const sectionList = <ul className="menu-sections">{groups.map(group => <li key={group.name}><button type="button" aria-current={active === anchor(group.name)} onClick={() => open(group.name)}><span>{group.name}</span><em>{group.items.length}</em></button></li>)}</ul>;
  return <><div className={`menu-layout ${getAccess ? "" : "menu-showcase"}`} id="menu">
    <nav className="menu-side" aria-label="Menu sections">{sectionList}</nav>
    <div className="menu-main">
      <header className="menu-hero"><img src={menuImages.snacks} alt="" /><div><h2>{data.settings.name} Café</h2><p>{Object.values(menuNames).join(" · ")}</p>
        <ul><li><Clock3 size={14} /> About {wait} min</li>{rating > 0 && <li><Star size={14} /> {rating.toFixed(1)} from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</li>}</ul></div></header>
      <div className="menu-tools"><label className="search"><Search size={17} /><input aria-label="Search the menu" value={query} onChange={event => setQuery(event.target.value)} type="search" placeholder="Search for a dish or drink" /></label>
        <div className="menu-filters" role="group" aria-label="Menu filters">{toggles.map(([label, on, set]) => <button type="button" key={label} aria-pressed={on} onClick={() => set(!on)}>{label === "Veg" && <span className="veg" />}{label === "Bestsellers" && <Star size={13} />}{label}{on && <X size={14} />}</button>)}</div></div>
      {groups.length ? groups.map(group => { const shut = closed.includes(group.name); return <section className="menu-group" id={anchor(group.name)} key={group.name}>
        <h2><button type="button" aria-expanded={!shut} onClick={() => setClosed(shut ? closed.filter(name => name !== group.name) : [...closed, group.name])}>{group.name} ({group.items.length})<ChevronDown size={20} /></button></h2>
        {!shut && group.items.map(item => {
          const gone = soldOut(item), quantity = cart.filter(line => line.id === item.id).reduce((sum, line) => sum + line.quantity, 0);
          return <article className={`dish ${gone ? "sold-out" : ""}`} key={item.id}>
            <div className="dish-info"><div className="dish-marks"><Veg item={item} />{(item.badge || item.popular) && <span className="tag"><Star size={11} /> {item.badge || "Bestseller"}</span>}</div>
              <h3>{item.name}</h3>
              <strong>{money(item.price)}{item.originalPrice > item.price && <><s>{money(item.originalPrice)}</s><em>Save {money(item.originalPrice - item.price)}</em></>}</strong>
              <p>{item.description}</p></div>
            <div className="dish-photo"><img src={dishImage(item)} alt="" loading="lazy" width={640} height={480} />
              {(getAccess || gone) && <div className="dish-add">{quantity > 0 && !gone ? <Quantity name={item.name} value={quantity} change={delta => delta > 0 ? add(item) : less(item)} /> :
                <button className="add" type="button" disabled={gone} aria-label={gone ? `${item.name} is sold out` : `Add ${item.name}`} onClick={() => add(item)}>{gone ? "Sold out" : <>Add <Plus size={14} /></>}</button>}
                {item.variants && !gone && <small>customisable</small>}</div>}</div>
          </article>; })}
      </section>; }) : <div className="empty"><p>Nothing on the menu matches that.</p><button type="button" className="button ghost small" onClick={() => { setQuery(""); setVeg(false); setPopular(false); setBudget(false); }}>Clear filters</button></div>}
      <p className="fine">Photos show the style of each dish. What you’re served may look different.</p>
      {!getAccess && <section className="panel row-between row-wrap spaced"><div><h2>Hungry already?</h2><p>Sign in to order to your table or gaming station from your dashboard.</p></div>
        <Link className="button primary" href="/dine">Order from my account <ArrowRight size={17} /></Link></section>}
    </div>
    {getAccess && <aside className={`basket ${basketOpen ? "open" : ""}`} id="basket" aria-label="Your basket">
      <DeskBanner desk="cafe" />
      <div className="row-between"><h2>Your order{count > 0 && <small> · {count} {count === 1 ? "item" : "items"}</small>}</h2><button type="button" className="icon-button basket-close" aria-label="Close basket" onClick={() => setBasketOpen(false)}><X size={18} /></button></div>
      {lines.length ? <><ul className="basket-lines">{lines.map(line => <li key={`${line.id}:${line.variant}`}><Veg item={line.item} /><div className="basket-name"><strong>{line.item.name}</strong>{line.variant && <small>{line.variant}</small>}</div>
          <Quantity name={line.item.name} value={line.quantity} change={delta => change(line.item, line.variant, delta)} /><span className="basket-price">{money(line.quantity * (line.item.price + variantPrice(line.variant)))}</span></li>)}</ul>
        <label className="field"><span>Note for the kitchen</span><textarea rows={2} maxLength={600} placeholder="Less sugar, no onion…" value={notes} onChange={event => setNotes(event.target.value)} /></label>
        {place}
        <div className="bill-lines"><div><span>To pay at the counter</span><strong>{money(total)}</strong></div></div></> : !form.message && <Empty>Your basket is empty. Add something from the menu.</Empty>}
      <Note error={form.error} message={form.message} />
      {lines.length > 0 && <button type="button" className="button primary" disabled={form.busy || !desk.open} onClick={async () => {
        const result = await form.submit(async () => {
          const access = await getAccess();
          return run<{ id: string }>("order.create", { ...access, items: lines.map(({ id, quantity, variant }) => ({ id, quantity, variant })), notes });
        }, "Order sent to the café.");
        if (result) { setCart([]); setNotes(""); setBasketOpen(false); onOrdered?.(); }
      }}>{!desk.open ? (desk.soon ? "Order at the counter" : "Ordering closed") : form.busy ? "Sending…" : <>Place order · {money(total)}</>}</button>}
    </aside>}
  </div>
    {basketOpen && <div className="basket-shade" onClick={() => setBasketOpen(false)} />}
    <button type="button" className={`menu-jump ${getAccess && count > 0 ? "raised" : ""}`} onClick={() => setBrowsing(true)}><UtensilsCrossed size={16} /> Menu</button>
    {getAccess && count > 0 && <div className="float-bar glass"><span>{count} {count === 1 ? "item" : "items"} · {money(total)}</span><button type="button" className="button primary" onClick={() => setBasketOpen(true)}><ShoppingBag size={16} /> View basket</button></div>}
    {browsing && <Sheet label="Menu sections" onClose={() => setBrowsing(false)}>{sectionList}</Sheet>}
    {choosing && <Customise item={choosing} onClose={() => setChoosing(null)} onAdd={(variant, quantity) => { change(choosing, variant, quantity); setChoosing(null); }} />}
  </>;
}
