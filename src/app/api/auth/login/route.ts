import { NextRequest, NextResponse } from "next/server";
import { fail, handle, notSaved } from "@/lib/api";
import { homeFor, setSessionCookie, type Account } from "@/lib/auth";
import { createFirstAdmin, getDb, readSetupPassword } from "@/lib/db";
import { phoneDigits } from "@/lib/format";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clearHits, clientIp, isLimited, recordHit } from "@/lib/rate-limit";

const WINDOW = 15 * 60 * 1000;
let decoyHash: string | undefined;

/** One sign-in for everyone: admins use their user name, customers their mobile number. */
export async function POST(req: NextRequest) {
  return handle("POST /api/auth/login", "Sign-in failed", async () => {
    const unsaved = notSaved();
    if (unsaved) return unsaved;
    const body = await req.json();
    const login = String(body?.login ?? "").trim().slice(0, 80);
    const password = String(body?.password ?? "").slice(0, 200);
    if (!login || !password) return fail("Enter your mobile number or user name, and password.", 400);

    // Per connection, plus a wider cap per account in case the address is faked.
    const ipKey = `login-ip:${clientIp(req)}`;
    const userKey = `login-user:${login.toLowerCase()}`;
    if (isLimited(ipKey, 6) || isLimited(userKey, 40)) {
      return fail("Too many attempts. Please wait 15 minutes and try again.", 429);
    }

    const db = getDb();
    const adminReady = createFirstAdmin(db);
    if (!adminReady && login.toLowerCase() === "admin") {
      return fail("The admin account is not set up. Add ADMIN_SETUP_PASSWORD to the hosting settings.", 503);
    }

    const admin = db.prepare("SELECT * FROM admin_users WHERE username = ? COLLATE NOCASE").get(login);
    const customer = admin
      ? undefined
      : db.prepare("SELECT * FROM users WHERE mobile = ?").get(phoneDigits(login));
    const row = admin ?? customer;
    // An unknown account takes as long to refuse as a wrong password.
    const hash = row ? String(row.password_hash) : (decoyHash ??= hashPassword("-"));
    if (!verifyPassword(password, hash) || !row) {
      recordHit(ipKey, WINDOW);
      recordHit(userKey, WINDOW);
      return fail("Incorrect sign-in details.", 401);
    }
    clearHits(ipKey);
    clearHits(userKey);

    const account: Account = {
      role: admin ? "admin" : "customer",
      id: Number(row.id),
      passwordHash: hash,
    };
    const mustChangePassword = admin ? password === readSetupPassword() : Boolean(row.must_change);
    const res = NextResponse.json({ role: account.role, home: homeFor(account.role), mustChangePassword });
    setSessionCookie(req, res, account, mustChangePassword);
    return res;
  });
}
