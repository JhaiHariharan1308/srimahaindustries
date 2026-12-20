import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { getDb, getSessionSecret } from "./db";
import type { Role, SessionUser } from "./types";

const SESSION_COOKIE = "srimaha_session";
const SESSION_MS = 1000 * 60 * 60 * 24 * 7;

/** What a session needs to know about an account, whichever table it is in. */
export interface Account {
  role: Role;
  id: number;
  passwordHash: string;
}

interface SessionToken {
  role: Role;
  id: number;
  /** Fingerprint of the password hash, so changing the password ends other sessions. */
  pv: string;
  mustChange: boolean;
  exp: number;
}

const sign = (data: string) =>
  crypto.createHmac("sha256", getSessionSecret()).update(data).digest("base64url");

const fingerprint = (hash: string) =>
  crypto.createHash("sha256").update(hash).digest("base64url").slice(0, 16);

export function setSessionCookie(
  req: NextRequest,
  res: NextResponse,
  account: Account,
  mustChange: boolean
): void {
  const payload: SessionToken = {
    role: account.role,
    id: account.id,
    pv: fingerprint(account.passwordHash),
    mustChange,
    exp: Date.now() + SESSION_MS,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  res.cookies.set(SESSION_COOKIE, `${data}.${sign(data)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: (req.headers.get("x-forwarded-proto") || req.nextUrl.protocol).startsWith("https"),
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.delete(SESSION_COOKIE);
}

/** Whoever is signed in, including someone who still has to choose a new password. */
export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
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

  // The signed role decides the table, so a customer can never be read as an admin.
  if (parsed.role === "admin") {
    const a = getDb().prepare("SELECT * FROM admin_users WHERE id = ?").get(parsed.id);
    if (!a || fingerprint(String(a.password_hash)) !== parsed.pv) return null;
    return {
      role: "admin",
      id: Number(a.id),
      name: String(a.full_name),
      mobile: "",
      businessName: "",
      city: "",
      mustChangePassword: parsed.mustChange,
    };
  }
  if (parsed.role === "customer") {
    const u = getDb().prepare("SELECT * FROM users WHERE id = ?").get(parsed.id);
    if (!u || fingerprint(String(u.password_hash)) !== parsed.pv) return null;
    return {
      role: "customer",
      id: Number(u.id),
      name: String(u.name),
      mobile: String(u.mobile),
      businessName: String(u.business_name ?? ""),
      city: String(u.city ?? ""),
      mustChangePassword: parsed.mustChange,
    };
  }
  return null;
}

async function sessionFor(role: Role): Promise<SessionUser | null> {
  const session = await getSession();
  return session?.role === role && !session.mustChangePassword ? session : null;
}

export const getAdminSession = () => sessionFor("admin");
export const getCustomerSession = () => sessionFor("customer");

/** The page each role lands on. */
export const homeFor = (role: Role) => (role === "admin" ? "/admin" : "/account");
