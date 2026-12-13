import NextLink from "next/link";
import type { AnchorHTMLAttributes } from "react";
import { link } from "../lib/services";

/** Takes the usual site path, such as "/book", and opens it on the service that owns it. */
export default function Link({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const target = link(href);
  return target.startsWith("/") || target.startsWith("#") ? <NextLink href={target} {...props} /> : <a href={target} {...props} />;
}
