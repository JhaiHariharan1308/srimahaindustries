import { NextRequest, NextResponse } from "next/server";
import { fail, handle, notSaved } from "@/lib/api";
import {
  readSetupPassword,
  setSessionCookie,
  verifyPassword,
  type AdminUserRow,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { clearHits, clientIp, isLimited, recordHit } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

const WINDOW = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  return handle("POST /api/admin/login", "Login failed", async () => {
    const unsaved = notSaved();
    if (unsaved) return unsaved;
    ensureSeeded();
    const body = await req.json();
    const username = String(body?.username ?? "").trim();
    const password = String(body?.password ?? "");
    if (!username || !password) return fail("Username and password are required.", 400);

    // Per connection, plus a wider cap per account in case the address is faked.
    const ipKey = `login-ip:${clientIp(req)}`;
    const userKey = `login-user:${username.toLowerCase().slice(0, 60)}`;
    if (isLimited(ipKey, 6) || isLimited(userKey, 40)) {
      return fail("Too many attempts. Please wait 15 minutes and try again.", 429);
    }

    const user = getDb().prepare("SELECT * FROM admin_users WHERE username = ?").get(username) as
      | AdminUserRow
      | undefined;
    if (!user || !verifyPassword(password, user.password_hash)) {
      recordHit(ipKey, WINDOW);
      recordHit(userKey, WINDOW);
      return fail("Incorrect username or password.", 401);
    }
    clearHits(ipKey);
    clearHits(userKey);

    const mustChangePassword = password === readSetupPassword();
    const res = NextResponse.json({
      user: { username: user.username, fullName: user.full_name, mustChangePassword },
    });
    setSessionCookie(req, res, user, mustChangePassword);
    return res;
  });
}
