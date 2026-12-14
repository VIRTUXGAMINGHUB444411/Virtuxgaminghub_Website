"use client";

import { useState } from "react";
import Link from "@virtux/shared/components/Link";
import { ArrowRight, CalendarDays, Search } from "lucide-react";
import { GAMES_DATA } from "@/data/gamesData";
import { useHub } from "@virtux/shared/components/hub/client";
import { OpenStatus } from "@virtux/shared/components/hub/Shell";
import { PriceList } from "@virtux/shared/components/hub/PriceList";
import { Empty, PageHeading, SectionHeading, ZoneCard, bookLink } from "@virtux/shared/components/hub/ui";
import { categories, rateFor, type Category } from "@virtux/shared/lib/cafe/model";

export default function ArenaPage() {
  const { data, ready } = useHub();
  const [platform, setPlatform] = useState("all");
  const [setup, setSetup] = useState<Category>("ps5");
  const [query, setQuery] = useState("");
  const games = GAMES_DATA.filter(game => (platform === "all" || game.category === platform || (game.category === "all" && platform !== "sim")) &&
    `${game.title} ${game.genre}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="site-width page">
    <PageHeading image="/arena/red-racing.webp" eyebrow={<OpenStatus />} title={<>Pick your <i>S</i>ide.</>}
      detail="PC, PS5 or the racing cockpit. Compare the setups, check the prices and choose your seat."
      action={<><Link href="/book" className="button primary"><CalendarDays size={17} /> Book a station</Link><a href="#prices" className="button ghost">See all prices</a></>} />
    <div className="arena-grid">{(["ps5", "pro", "sim", "pc", "group", "cinema", "vr"] as Category[]).map(type => {
      const stations = data.stations.filter(station => station.category === type && station.active);
      return <ZoneCard key={type} type={type} stations={stations} ready={ready} onPrices={() => setSetup(type)} rate={Math.min(...stations.map(station => rateFor(station, data.now, data.settings)))} />;
    })}</div>
    <section id="prices" className="section"><SectionHeading title={<>Every <i>P</i>rice.</>} detail="Choose a setup, tap what suits you and see the price." />
      <PriceList type={setup} onType={setSetup} /></section>
    <section id="games" className="section"><SectionHeading title={<>What’s <i>L</i>oaded.</>} detail="Pick a game and go straight to a setup that runs it." />
      <div className="library-tools"><div className="filter-row" aria-label="Platforms">
        {["all", "pc", "ps5", "sim"].map(key => <button type="button" key={key} aria-pressed={platform === key} onClick={() => setPlatform(key)}>{key === "all" ? "All games" : categories[key]}</button>)}
      </div><label className="search"><Search size={16} /><input type="search" aria-label="Search the game library" value={query} onChange={event => setQuery(event.target.value)} placeholder="Game or genre" /></label></div>
      {games.length ? <div className="game-list">{games.map(game => <Link key={game.id} className="game-item" href={game.category === "all" ? "/book" : bookLink(game.category)}>
        <span><strong>{game.title}</strong><small>{game.genre} · {game.category === "all" ? "PC and PS5" : categories[game.category]}</small></span>
        <span>Play <ArrowRight size={15} /></span>
      </Link>)}</div> : <Empty>No games match these filters.</Empty>}
    </section>
  </div>;
}
