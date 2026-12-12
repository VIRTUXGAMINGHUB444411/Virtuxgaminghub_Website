import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initialData, standardPackages } from "./seed";
import type { Data, Person, Profile, Role } from "./model";

export const id = (prefix: string) => `${prefix}-${randomUUID().slice(0, 12).toUpperCase()}`;
export const secret = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export function passwordHash(value: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(value, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  return timingSafeEqual(scryptSync(password, salt, expected.length), expected);
}
export function person(input: { name: string; email: string; password: string; phone?: string }, role: Role = "Customer"): Person {
  return {
    id: id(role === "Customer" ? "VTX" : "STAFF"), name: input.name, email: input.email, password: passwordHash(input.password),
    phone: input.phone ?? "", birthday: "", photo: "", address: "", role, active: true, created: Date.now(),
    notes: "", minutes: 0, purchased: 0, stamps: 0, discount: 0, shift: "",
  };
}
export function profile(entry: Person): Profile {
  const { password: _, mfaSecret, mfaLast: _last, recovery: _recovery, ...safe } = entry;
  return { ...safe, mfaEnabled: !!mfaSecret };
}
export function ownProfile(entry: Person): Profile {
  return { ...profile(entry), notes: "" };
}

const directory = resolve(process.env.VIRTUX_DATA_DIR || ".virtux");
let database: DatabaseSync | undefined;

export function db() {
  if (database) return database;
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  database = new DatabaseSync(join(directory, "cafe.sqlite"));
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS cafe_state (id INTEGER PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS logins (token TEXT PRIMARY KEY, person TEXT NOT NULL, expires INTEGER NOT NULL, touched INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS requests (person TEXT NOT NULL, request TEXT NOT NULL, response TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (person, request));
    CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS challenges (key TEXT PRIMARY KEY, code TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS gateway_orders (id TEXT PRIMARY KEY, client TEXT NOT NULL, person TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL, created INTEGER NOT NULL, payment TEXT UNIQUE);
    CREATE TABLE IF NOT EXISTS qr_access (token TEXT PRIMARY KEY, person TEXT NOT NULL, source TEXT NOT NULL, expires INTEGER NOT NULL);
  `);
  if (!database.prepare("SELECT 1 FROM cafe_state WHERE id = 1").get()) {
    let password = process.env.VIRTUX_OWNER_PASSWORD;
    if (!password) {
      const file = join(directory, "owner-password.txt");
      try { writeFileSync(file, secret().slice(0, 22), { flag: "wx", mode: 0o600 }); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
      password = readFileSync(file, "utf8").trim();
    }
    const data = initialData();
    data.people.push(person({
      name: "Virtux Owner", email: (process.env.VIRTUX_OWNER_EMAIL || "owner@virtux.local").toLowerCase(), password,
    }, "Owner"));
    database.prepare("INSERT OR IGNORE INTO cafe_state VALUES (1, ?)").run(JSON.stringify(data));
  }
  return database;
}

export function withData<T>(operation: (data: Data) => T) {
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const saved = database.prepare("SELECT value FROM cafe_state WHERE id = 1").get().value as string;
    const data = JSON.parse(saved) as Data;
    if (data.settings.accent.toLowerCase() === "#cdf754") data.settings.accent = "#f73832";
    for (const station of data.stations) if (!station.packages) station.packages = standardPackages[station.category] || {};
    const result = operation(data);
    const value = JSON.stringify(data);
    if (value !== saved) database.prepare("UPDATE cafe_state SET value = ? WHERE id = 1").run(value);
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

const day = 24 * 60 * 60 * 1000;
export const cookieName = "virtux_session";
export function loginSession(user: Person, now: number) {
  const token = secret();
  db().prepare("DELETE FROM logins WHERE expires <= ?").run(now);
  db().prepare("INSERT INTO logins VALUES (?, ?, ?, ?)").run(digest(token), user.id, now + (user.role === "Customer" ? 14 * day : day), now);
  return token;
}
export function sessionUser(data: Data, token: string, now: number, touch = false) {
  if (!token) return null;
  const key = digest(token);
  const login = db().prepare("SELECT * FROM logins WHERE token = ?").get(key);
  if (!login) return null;
  const user = data.people.find(entry => entry.active && entry.id === login.person);
  if (!user || Number(login.expires) <= now || (user.role !== "Customer" && Number(login.touched) + data.settings.maxIdle * 60000 <= now)) {
    db().prepare("DELETE FROM logins WHERE token = ?").run(key);
    return null;
  }
  if (touch || user.role === "Customer") {
    if (now - Number(login.touched) > 60000) db().prepare("UPDATE logins SET touched = ? WHERE token = ?").run(now, key);
  }
  return user;
}

export function countAttempt(key: string, now: number, limit: number, window: number) {
  const limitHit = db().prepare("SELECT * FROM attempts WHERE key = ? AND until > ?").get(key, now);
  if (limitHit && Number(limitHit.count) >= limit) return false;
  db().prepare(`INSERT INTO attempts VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET
    count = CASE WHEN until <= ? THEN 1 ELSE count + 1 END,
    until = CASE WHEN until <= ? THEN excluded.until ELSE until END`).run(key, now + window, now, now);
  if (!limitHit) db().prepare("DELETE FROM attempts WHERE until <= ?").run(now);
  return true;
}

export function backupFile() {
  const temp = mkdtempSync(join(tmpdir(), "virtux-backup-"));
  const file = join(temp, "virtux.sqlite");
  try {
    db().prepare("VACUUM INTO ?").run(file);
    const copy = new DatabaseSync(file);
    try {
      copy.exec("DELETE FROM logins; DELETE FROM qr_access; DELETE FROM attempts; DELETE FROM requests; DELETE FROM challenges; VACUUM;");
    } finally { copy.close(); }
    return readFileSync(file);
  } finally { rmSync(temp, { recursive: true, force: true }); }
}
