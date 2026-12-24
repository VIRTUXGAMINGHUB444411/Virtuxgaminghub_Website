"use client";

import { useEffect } from "react";
import Link from "./Link";

/** Shown instead of a blank page when a screen breaks. The digest matches the line in the server log. */
export function Problem({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <section className="problem"><h1>That did not load.</h1><p>Nothing you saved is lost. Try again, or ask at the desk if it keeps happening.{error.digest && ` Reference ${error.digest}.`}</p>
    <div className="button-row"><button type="button" className="button primary" onClick={reset}>Try again</button></div></section>;
}
export function Missing({ home, label }: { home: string; label: string }) {
  return <section className="problem"><h1>There is nothing here.</h1><p>The link may be old or mistyped.</p><div className="button-row"><Link className="button primary" href={home}>{label}</Link></div></section>;
}
