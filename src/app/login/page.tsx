"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, KeyRound } from "lucide-react";
import { formValues, useHub, useSubmit } from "@/components/hub/client";
import { Field, Note, PageHeading } from "@/components/hub/ui";
import type { Role } from "@/lib/cafe/model";

function LoginForm() {
  const { data, run } = useHub();
  const router = useRouter();
  const search = useSearchParams();
  const staff = search.get("next") === "/admin";
  const [mode, setMode] = useState("login");
  const [resetEmail, setResetEmail] = useState("");
  const form = useSubmit();
  const target = search.get("next") || "";
  const path = /^\/(?!\/)[a-zA-Z0-9/_?=&%.-]*$/.test(target) ? target : "";
  return <div className="site-width auth-page">
    <PageHeading eyebrow={staff ? "Staff desk" : "Player access"} title={mode === "register" ? <>JOIN <em>VERTEX.</em></> : mode === "reset" ? <>RESET <em>ACCESS.</em></> : <>SIGN <em>IN.</em></>}
      detail={mode === "register" ? "Create an account to book stations, follow your orders and collect rewards." : staff ? "Sign in with your assigned staff account." : "Manage bookings, sessions, café orders and stamps."} />
    <section className="panel">
      {!staff && <div role="tablist" aria-label="Account action" className="tabs">
        <button type="button" role="tab" aria-selected={mode === "login"} onClick={() => { setMode("login"); form.setError(""); }}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === "register"} onClick={() => { setMode("register"); form.setError(""); }}>Create account</button>
      </div>}
      {mode === "reset" ? <div className="stack">
        {data.integrations?.email && !staff ? resetEmail ?
          <form className="form" onSubmit={async event => {
            const values = formValues(event);
            if (await form.submit(() => run("reset.finish", { ...values, email: resetEmail }), "Password updated. Sign in with your new password.")) { setMode("login"); setResetEmail(""); }
          }}>
            <p>If that account has a verified email, a reset code was sent to it.</p>
            <Field label="Reset code" name="code" maxLength={12} inputMode="numeric" autoComplete="one-time-code" required />
            <Field label="New password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
            <button className="button primary" disabled={form.busy}>Set new password</button>
          </form> : <form className="form" onSubmit={async event => {
            const values = formValues(event);
            if (await form.submit(() => run("reset.send", values))) setResetEmail(String(values.email));
          }}><Field label="Verified email address" name="email" type="email" required />
            <button className="button primary" disabled={form.busy}>Request reset code</button></form> :
          <p>Contact the café desk to verify your account and request a one-time temporary password.</p>}
        <Note error={form.error} />
        <a className="button primary" href={`tel:${data.settings.phone.replace(/[^+\d]/g, "")}`}>Call the café <ArrowRight size={17} /></a>
        <button className="button ghost" type="button" onClick={() => setMode("login")}>Back to sign in</button></div> :
        <form key={mode} className="form" onSubmit={async event => {
          const values = formValues(event);
          const result = await form.submit(() => run<{ role: Role; mustReset: boolean }>(mode, values));
          if (result && typeof result === "object") router.push(result.mustReset ? "/dashboard" : path || (result.role === "Customer" ? "/dashboard" : "/admin"));
        }}>
          {mode === "register" && <Field label="Full name" name="name" required autoComplete="name" maxLength={100} />}
          <Field label="Email address" name="email" type="email" required autoComplete="email" maxLength={150} />
          {mode === "register" && <Field label="Phone number" name="phone" type="tel" required autoComplete="tel" maxLength={25} />}
          <Field label="Password" name="password" type="password" required minLength={mode === "register" ? 8 : 1} maxLength={128} autoComplete={mode === "register" ? "new-password" : "current-password"} />
          {mode === "login" && <details className="details"><summary>Authenticator or recovery code</summary><Field label="Authenticator or recovery code" autoComplete="one-time-code" name="code" maxLength={30} /></details>}
          <Note error={form.error} message={form.message} />
          <button className="button primary" disabled={form.busy}>{mode === "register" ? "Create player account" : "Sign in"} <ArrowRight size={17} /></button>
          {mode === "login" && <button type="button" className="button subtle small" onClick={() => setMode("reset")}><KeyRound size={14} /> Forgot password?</button>}
        </form>}
    </section>
    {!staff && <Link className="text-link spaced" href="/login?next=/admin">Staff sign-in <ArrowRight size={15} /></Link>}
  </div>;
}
export default function LoginPage() {
  return <Suspense fallback={<div className="site-width page">Loading sign-in…</div>}><LoginForm /></Suspense>;
}
