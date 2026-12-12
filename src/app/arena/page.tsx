"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Gamepad2, MonitorCog, Search } from "lucide-react";
import { GAMES_DATA } from "@/data/gamesData";
import { useHub } from "@/components/hub/client";
import { Empty, PageHeading, SectionHeading, ZoneCard } from "@/components/hub/ui";
import { categories, rateFor, type Category } from "@/lib/cafe/model";

export default function ArenaPage() {
  const { data, ready } = useHub();
  const [platform, setPlatform] = useState("all");
  const [query, setQuery] = useState("");
  const games = GAMES_DATA.filter(game => (platform === "all" || game.category === platform) &&
    `${game.title} ${game.genre}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="site-width page">
    <PageHeading eyebrow="Vertex Gaming" title={<>THE GAMING <em>ARENA.</em></>} detail="Play on PC, PS5 or the racing sim. Bring friends for local multiplayer or book the private cinema."
      action={<Link href="/book" className="button primary"><CalendarDays size={17} /> Book a station</Link>} />
    <div className="zone-grid">{(["pc", "pro", "ps5", "sim", "group", "cinema", "vr"] as Category[]).map(type => {
      const stations = data.stations.filter(station => station.category === type && station.active);
      const rate = Math.min(...stations.map(station => rateFor(station, data.now, data.settings)));
      return <ZoneCard key={type} type={type} rate={stations.length ? rate : undefined} online={ready ? stations.filter(station => station.status === "Available").length : undefined} disabled={!stations.length} />;
    })}</div>
    <section id="games" className="section"><SectionHeading eyebrow="Find your next match" title={<>GAME <em>LIBRARY.</em></>} />
      <div className="row-between row-wrap"><div className="filter-row" aria-label="Platforms">
        {["all", "pc", "ps5", "sim"].map(key => <button type="button" key={key} aria-pressed={platform === key} onClick={() => setPlatform(key)}>{key === "all" ? "All games" : categories[key]}</button>)}
      </div><label className="field filter-row"><span><Search size={15} /> Search the library</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Game or genre" /></label></div>
      {games.length ? <div className="game-list">{games.map(game => <article key={game.id} className="game-item">
        {game.category === "pc" ? <MonitorCog size={23} /> : <Gamepad2 size={23} />}<div><strong>{game.title}</strong><p>{categories[game.category]} · {game.genre}</p><p>{game.badge} · {game.framerate}</p></div>
      </article>)}</div> : <Empty>No games match these filters.</Empty>}
    </section>
  </div>;
}
