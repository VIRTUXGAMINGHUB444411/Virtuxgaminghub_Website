"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { service } from "../../lib/services";
import { useHub } from "./client";

const key = "virtux-maintenance";
/** On the sign-in service only the players' pages close, so that staff can always get in and switch it off again. */
const closes = (path: string) => service === "www" || service === "app" || (service === "auth" && ["/sign-in", "/agree", "/policies"].includes(path.replace(/\/$/, "")));
/** While staff keep the maintenance switch on, a black page stands in for everything the public can open. */
export function Maintenance({ children }: { children: ReactNode }) {
  const { data, ready } = useHub(), path = usePathname();
  const given = data.settings.maintenance, [on, setOn] = useState(false);
  useEffect(() => {
    // What the last answer said holds until the next one, so a closed website never flashes open.
    try {
      if (given === undefined && !ready) { setOn(localStorage.getItem(key) === "1"); return; }
      localStorage.setItem(key, given ? "1" : "0");
    } catch { /* Without storage the answer itself is enough. */ }
    setOn(!!given);
  }, [given, ready]);
  if (!on || !closes(path)) return children;
  return <main className="maintenance" role="status"><img src="/icon-64.png" alt="" /><span>Maintenance</span><h1>The website is under maintenance.</h1><p>We will reopen the website soon.</p></main>;
}
