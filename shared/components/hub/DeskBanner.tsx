"use client";

import { Clock3, Lock } from "lucide-react";
import { deskNames, type Desk } from "@virtux/shared/lib/cafe/hours";
import { service } from "@virtux/shared/lib/services";
import { useDesk } from "./client";

/** Says why a desk is not taking requests. Shows nothing while it is open. */
export function DeskBanner({ desk }: { desk: Desk }) {
  const state = useDesk(desk);
  // The website stays quiet before launch; the app explains it to anyone who tries to book.
  if (state.open || (state.soon && service === "www")) return null;
  return <div className="desk-banner" role="status">{state.soon ? <Lock size={18} /> : <Clock3 size={18} />}
    <div><strong>{state.soon ? "Coming soon" : `${deskNames[desk]} are closed`}</strong>
      <span>{state.soon ? "Look around, check the prices and your stamps. Booking, ordering and rewards open on launch day." : state.label + "."}</span></div></div>;
}
