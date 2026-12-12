import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { db, digest, passwordHash, verifyPassword } from "./db";
import { audit, minute, requireValue, str, type Input } from "./domain";
import type { Data, Person } from "./model";

export const emailEnabled = () => !!(process.env.VIRTUX_RESEND_API_KEY && process.env.VIRTUX_EMAIL_FROM);
export const smsEnabled = () => !!(process.env.VIRTUX_TWILIO_ACCOUNT && process.env.VIRTUX_TWILIO_TOKEN && process.env.VIRTUX_TWILIO_SERVICE);
const base32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function safeEqual(first: string, second: string) {
  const left = Buffer.from(first), right = Buffer.from(second);
  return left.length === right.length && timingSafeEqual(left, right);
}
function encodeBase32(bytes: Buffer) {
  let value = 0, bits = 0, text = "";
  for (const byte of bytes) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { bits -= 5; text += base32[(value >>> bits) & 31]; }
  }
  if (bits > 0) text += base32[(value << (5 - bits)) & 31];
  return text;
}
function otp(secret: Buffer, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = createHmac("sha1", secret).update(counter).digest();
  const offset = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
}
function matchMfa(secretHex: string, code: string, now: number, last = -1) {
  const step = Math.floor(now / 30000), secret = Buffer.from(secretHex, "hex");
  return [step, step - 1, step + 1].find(value => value > last && safeEqual(otp(secret, value), code));
}
export function requireMfa(person: Person, input: Input, now: number) {
  if (!person.mfaSecret) return;
  const code = str(input, "code", 30).replace(/\s/g, "").toUpperCase();
  const match = matchMfa(person.mfaSecret, code, now, person.mfaLast);
  if (match !== undefined) { person.mfaLast = match; return; }
  const recoveryIndex = person.recovery?.findIndex(value => safeEqual(value, digest(code))) ?? -1;
  requireValue(recoveryIndex >= 0, "Enter a fresh authenticator code or an unused recovery code.", 401);
  person.recovery.splice(recoveryIndex, 1);
}
export function mfa(data: Data, actor: Person, action: string, input: Input, now: number) {
  requireValue(actor.role !== "Customer", "Authenticator setup is available for staff accounts.", 403);
  const key = `mfa:${actor.id}`;
  if (action === "mfa.begin") {
    requireValue(!actor.mfaSecret && verifyPassword(str(input, "current", 128), actor.password), "Enter your current password. If already enrolled, remove the old authenticator first.", 403);
    const secret = randomBytes(20);
    setChallenge(key, secret.toString("hex"), now + 10 * minute, false);
    const manual = encodeBase32(secret);
    const label = encodeURIComponent(`Virtux:${actor.email}`);
    return { url: `otpauth://totp/${label}?secret=${manual}&issuer=Virtux&digits=6&period=30`, manual };
  }
  if (action === "mfa.enable") {
    requireValue(!actor.mfaSecret, "Your account already uses an authenticator.");
    const challenge = db().prepare("SELECT code FROM challenges WHERE key = ? AND expires > ?").get(key, now);
    const code = str(input, "code", 30);
    const match = challenge ? matchMfa(String(challenge.code), code, now) : undefined;
    requireValue(match !== undefined, "The setup code is invalid or expired.", 403);
    const recovery = Array.from({ length: 8 }, () => randomBytes(6).toString("hex").toUpperCase());
    actor.mfaSecret = String(challenge.code);
    actor.mfaLast = match;
    actor.recovery = recovery.map(digest);
    db().prepare("DELETE FROM challenges WHERE key = ?").run(key);
    audit(data, actor.id, "Staff authenticator enabled", actor.id, now);
    return { recovery };
  }
  requireValue(actor.mfaSecret && verifyPassword(str(input, "current", 128), actor.password), "Enter your current password.", 403);
  requireMfa(actor, input, now);
  delete actor.mfaSecret; delete actor.mfaLast; delete actor.recovery;
  audit(data, actor.id, "Staff authenticator disabled", actor.id, now);
  return {};
}
export function setChallenge(key: string, code: string, expires: number, hash = true) {
  db().prepare("DELETE FROM challenges WHERE expires <= ?").run(Date.now());
  db().prepare("INSERT OR REPLACE INTO challenges VALUES (?, ?, ?)").run(key, hash ? digest(code) : code, expires);
}
export function useChallenge(key: string, code: string, now: number) {
  const entry = db().prepare("SELECT code FROM challenges WHERE key = ? AND expires > ?").get(key, now);
  requireValue(entry && safeEqual(String(entry.code), digest(code)), "This verification code is invalid or has expired.", 403);
  db().prepare("DELETE FROM challenges WHERE key = ?").run(key);
}
export const emailCode = () => String(randomInt(0, 1000000)).padStart(6, "0");
export async function sendEmail(to: string, subject: string, message: string) {
  requireValue(emailEnabled(), "Email delivery is unavailable. Contact the café desk.", 503);
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.VIRTUX_RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.VIRTUX_EMAIL_FROM, to: [to], subject, text: message }), signal: AbortSignal.timeout(10000),
  });
  requireValue(result.ok, "Email delivery failed. Try again or contact the café desk.", 502);
}
export function normalPhone(phone: string) {
  const cleaned = phone.replace(/[\s()-]/g, "");
  const value = /^\d{10}$/.test(cleaned) ? `+91${cleaned}` : cleaned;
  requireValue(/^\+[1-9]\d{7,14}$/.test(value), "Save a valid phone number with its country code.");
  return value;
}
export async function smsVerification(to: string, code?: string) {
  requireValue(smsEnabled(), "SMS delivery is unavailable. Contact the café desk.", 503);
  const auth = Buffer.from(`${process.env.VIRTUX_TWILIO_ACCOUNT}:${process.env.VIRTUX_TWILIO_TOKEN}`).toString("base64");
  const resource = code === undefined ? "Verifications" : "VerificationCheck";
  const result = await fetch(`https://verify.twilio.com/v2/Services/${process.env.VIRTUX_TWILIO_SERVICE}/${resource}`, {
    method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(code === undefined ? { To: to, Channel: "sms" } : { To: to, Code: code }), signal: AbortSignal.timeout(10000),
  });
  requireValue(result.ok, code === undefined ? "SMS delivery failed. Please try again." : "The SMS code is invalid or expired.", code === undefined ? 502 : 403);
  if (code !== undefined) requireValue((await result.json()).status === "approved", "The SMS code is invalid or expired.", 403);
}

export function resetWithEmail(data: Data, input: Input, email: string, now: number) {
  const entry = data.people.find(person => person.email === email && person.active && person.emailVerified && person.role === "Customer");
  requireValue(entry, "This reset code is invalid or has expired.", 403);
  const password = str(input, "password", 128);
  requireValue(password.length >= 8, "Use a password with at least eight characters.");
  useChallenge(`reset:${entry.id}:${email}`, str(input, "code", 20), now);
  entry.password = passwordHash(password);
  entry.mustReset = false;
  db().prepare("DELETE FROM logins WHERE person = ?").run(entry.id);
  db().prepare("DELETE FROM qr_access WHERE person = ?").run(entry.id);
  audit(data, entry.id, "Password reset using verified email", entry.id, now);
}
