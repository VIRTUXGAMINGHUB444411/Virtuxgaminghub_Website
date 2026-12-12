"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formValues, useHub, useSubmit } from "./client";
import { Field, Note, Status } from "./ui";

function VerifyContact({ method, verified }: { method: "email" | "phone"; verified?: boolean }) {
  const { data, run } = useHub();
  const [sending, setSending] = useState(false);
  const form = useSubmit();
  const enabled = method === "email" ? data.integrations?.email : data.integrations?.sms;
  const label = method === "email" ? "Email address" : "Phone number";
  return <div className="stack">
    <div className="row-between"><strong>{label}</strong><Status>{verified ? "Verified" : "Unverified"}</Status></div>
    {!verified && enabled && <><button className="button ghost small" type="button" disabled={form.busy} onClick={async () => {
      if (await form.submit(() => run(`${method}.send`), `Code sent to your saved ${method === "email" ? "email address" : "phone number"}.`)) setSending(true);
    }}>Send verification code</button>
      {sending && <form className="form" onSubmit={event => { const entries = formValues(event); void form.submit(() => run(`${method}.verify`, entries), "Verified."); }}>
        <Field label="Verification code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required /><button className="button primary small" disabled={form.busy}>Verify {label.toLowerCase()}</button></form>}</>}
    {!verified && !enabled && <p className="inline-small">Online verification is currently unavailable.</p>}
    <Note error={form.error} message={form.message} />
  </div>;
}
export function ContactVerification() {
  const { data } = useHub();
  return <section className="panel stack"><h2>Contact verification</h2>
    <VerifyContact key={data.user?.email} method="email" verified={data.user?.emailVerified} />
    <VerifyContact key={data.user?.phone} method="phone" verified={data.user?.phoneVerified} />
  </section>;
}
export function Authenticator() {
  const { data, run } = useHub();
  const [setup, setSetup] = useState<{ url: string; manual: string } | null>(null);
  const [qr, setQr] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const form = useSubmit();
  useEffect(() => {
    if (!setup) { setQr(""); return; }
    let active = true;
    void QRCode.toDataURL(setup.url, { margin: 2, width: 300 }).then(result => { if (active) setQr(result); }).catch(() => undefined);
    return () => { active = false; };
  }, [setup]);
  return <section className="panel stack">
    <div className="row-between row-wrap"><h2>Staff authenticator</h2><Status>{data.user.mfaEnabled ? "Enabled" : "Disabled"}</Status></div>
    {codes.length > 0 && <div className="stack"><p>Store these one-time recovery codes somewhere private. They’re shown only once.</p><div className="form-grid">{codes.map(code => <code key={code}>{code}</code>)}</div></div>}
    {data.user.mfaEnabled ? <details className="details"><summary>Remove authenticator</summary><form className="form" onSubmit={async event => {
      const values = formValues(event);
      if (await form.submit(() => run("mfa.disable", values), "Authenticator removed.")) setCodes([]);
    }}><Field label="Current password" name="current" type="password" autoComplete="current-password" required />
      <Field label="Authenticator or recovery code" name="code" required /><button className="button danger small" disabled={form.busy}>Remove authenticator</button></form></details> :
      setup ? <><p>Scan the QR in an authenticator app or enter the setup key manually.</p>{qr && <img className="qr-image" src={qr} alt="Authenticator setup QR" />}
        <code className="table-id">{setup.manual}</code><form className="form" onSubmit={async event => {
          const values = formValues(event);
          const result = await form.submit(() => run<{ recovery: string[] }>("mfa.enable", values), "Authenticator enabled.");
          if (result && typeof result === "object") { setCodes(result.recovery); setSetup(null); }
        }}><Field label="Six-digit authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
          <button className="button primary small" disabled={form.busy}>Enable authenticator</button></form></> :
        <form className="form" onSubmit={async event => {
          const values = formValues(event);
          const result = await form.submit(() => run<{ url: string; manual: string }>("mfa.begin", values));
          if (result && typeof result === "object") setSetup(result);
        }}><p>Add a second step to staff sign-in using an authenticator app.</p><Field label="Current password" name="current" type="password" autoComplete="current-password" required />
          <button className="button primary small" disabled={form.busy}>Set up authenticator</button></form>}
    <Note error={form.error} message={form.message} />
  </section>;
}
