"use client";

import { ArrowRight, Zap } from "lucide-react";
import { address } from "../../lib/services";
import { useHub } from "./client";

/** The running offers, moving across the top of the website. A tap opens the player's dashboard, which asks for a sign-in first. */
export function OfferStrip() {
  const { data } = useHub();
  const offers = data.offers.filter(entry => entry.state === "Live" && entry.end > data.now);
  if (!offers.length) return null;
  const line = (hidden: boolean) => <div className="offer-line" aria-hidden={hidden || undefined}>{offers.map(entry => <a key={entry.id} href={address(`/dashboard?offer=${entry.id}`)} tabIndex={hidden ? -1 : undefined}>
    <Zap size={15} aria-hidden="true" /><b>{entry.title}</b><span>First {entry.limit} accounts · {entry.left} {entry.left === 1 ? "place" : "places"} left</span><em>Register <ArrowRight size={13} aria-hidden="true" /></em></a>)}</div>;
  return <aside className="offer-strip" aria-label="Offers"><div className="offer-track">{line(false)}{line(true)}{line(true)}{line(true)}</div></aside>;
}
