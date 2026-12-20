import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { DATA_DIR, getDb } from "./db";

export const ADMIN_COOKIE_NAME = "srimaha_admin_session";

const SETUP_PASSWORD_FILE = path.join(DATA_DIR, "setup-password");

/** The first admin's password, which must be changed at first sign-in. Null when none was recorded. */
export function readSetupPassword(): string | null {
  if (process.env.ADMIN_SETUP_PASSWORD) return process.env.ADMIN_SETUP_PASSWORD;
  try {
    return fs.readFileSync(SETUP_PASSWORD_FILE, "utf8").trim() || null;
  } catch {
    return null;
  }
}

/** For a new database: takes ADMIN_SETUP_PASSWORD, or makes one up and keeps it in the data folder. */
export function createSetupPassword(): string {
  const existing = readSetupPassword();
  if (existing) return existing;
  const password = crypto.randomBytes(12).toString("base64url");
  fs.writeFileSync(SETUP_PASSWORD_FILE, password, { mode: 0o600 });
  return password;
}

const SESSION_MS = 1000 * 60 * 60 * 24 * 7;
let cachedSecret: string | undefined;

/** From ADMIN_SESSION_SECRET, or a random secret generated once and kept in the data folder. */
function getSecret(): string {
  if (cachedSecret) return cachedSecret;
  const fromEnv = process.env.ADMIN_SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return (cachedSecret = fromEnv);

  const file = path.join(DATA_DIR, "session-secret");
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(48).toString("base64url"), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
  }
  return (cachedSecret = fs.readFileSync(file, "utf8").trim());
}

export function hashPassword(password: string, salt?: string): string {
  const s = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.pbkdf2Sync(password, s, 100000, 64, "sha512").toString("hex");
  return `${s}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, original] = storedHash.split(":");
  if (!salt || !original) return false;
  const derived = crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512");
  const expected = Buffer.from(original, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

export interface AdminUserRow {
  id: number;
  username: string;
  password_hash: string;
  full_name: string;
  role: string;
}

interface SessionToken {
  userId: number;
  /** Fingerprint of the password hash, so changing the password ends other sessions. */
  pv: string;
  mustChange: boolean;
  exp: number;
}

export interface AdminSession {
  userId: number;
  username: string;
  fullName: string;
  role: string;
  mustChangePassword: boolean;
}

function sign(data: string): string {
  return crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
}

function fingerprint(hash: string): string {
  return crypto.createHash("sha256").update(hash).digest("base64url").slice(0, 16);
}

export function setSessionCookie(
  req: NextRequest,
  res: NextResponse,
  user: AdminUserRow,
  mustChange: boolean
): void {
  const payload: SessionToken = {
    userId: user.id,
    pv: fingerprint(user.password_hash),
    mustChange,
    exp: Date.now() + SESSION_MS,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  res.cookies.set(ADMIN_COOKIE_NAME, `${data}.${sign(data)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: (req.headers.get("x-forwarded-proto") || req.nextUrl.protocol).startsWith("https"),
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

/** Any signed-in admin, including one who still has to replace the default password. */
export async function getPendingSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  const [data, sig, extra] = token?.split(".") ?? [];
  if (!data || !sig || extra !== undefined) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;

  let parsed: SessionToken;
  try {
    parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!(parsed.exp > Date.now())) return null;

  const user = getDb().prepare("SELECT * FROM admin_users WHERE id = ?").get(parsed.userId) as
    | AdminUserRow
    | undefined;
  if (!user || fingerprint(user.password_hash) !== parsed.pv) return null;
  return {
    userId: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.role,
    mustChangePassword: parsed.mustChange,
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const session = await getPendingSession();
  return session && !session.mustChangePassword ? session : null;
}
