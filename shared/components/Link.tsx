"use client";

import NextLink from "next/link";
import { useContext, type AnchorHTMLAttributes } from "react";
import { Lock } from "lucide-react";
import { link, service } from "../lib/services";
import { deskState, type Desk } from "../lib/cafe/hours";
import { HubContext } from "./hub/client";

/** On the website, after launch, links that start a booking or an order rest while that desk is closed. */
const deskOf = (href: string): Desk | null => /^\/book(?:[?#]|$)/.test(href) ? "gaming" : /^\/dine(?:[?#]|$)/.test(href) ? "cafe" : null;

/** Takes the usual site path, such as "/book", and opens it on the service that owns it. */
export default function Link({ href, children, className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const hub = useContext(HubContext);
  const desk = service === "www" ? deskOf(href) : null;
  if (desk && hub) {
    const state = deskState(hub.data.settings, desk, hub.data.now);
    if (!state.open && !state.soon) {
      const button = /\bbutton\b|vx-book|dock-book/.test(className ?? "");
      const { target: _target, rel: _rel, onClick: _click, ...rest } = props;
      return <span {...rest as Record<string, unknown>} role="link" aria-disabled="true" className={`${className ?? ""} locked`} title={state.label} aria-label={state.label}>
        {button ? <><Lock size={15} aria-hidden="true" />Closed now</> : <>{children}<small className="soon">Closed</small></>}
      </span>;
    }
  }
  const target = link(href);
  return target.startsWith("/") || target.startsWith("#") ? <NextLink href={target} className={className} {...props}>{children}</NextLink> : <a href={target} className={className} {...props}>{children}</a>;
}
