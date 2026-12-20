import { NextRequest, NextResponse } from "next/server";
import { fail, handle } from "@/lib/api";
import {
  getPendingSession,
  hashPassword,
  readSetupPassword,
  setSessionCookie,
  verifyPassword,
  type AdminUserRow,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isLimited, recordHit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  return handle("POST /api/admin/password", "Could not change the password", async () => {
    const session = await getPendingSession();
    if (!session) return fail("Please sign in again.", 401);
    const key = `password:${session.userId}`;
    if (isLimited(key, 6)) return fail("Too many attempts. Please wait 15 minutes.", 429);

    const body = await req.json();
    const current = String(body?.current ?? "");
    const next = String(body?.next ?? "");
    const db = getDb();
    const user = db
      .prepare("SELECT * FROM admin_users WHERE id = ?")
      .get(session.userId) as unknown as AdminUserRow;

    if (!verifyPassword(current, user.password_hash)) {
      recordHit(key, 15 * 60 * 1000);
      return fail("The current password is not correct.", 400);
    }
    if (next.length < 10) return fail("Use at least 10 characters for the new password.", 400);
    if (next === current || next === readSetupPassword()) {
      return fail("Choose a password you have not used here before.", 400);
    }

    const password_hash = hashPassword(next);
    db.prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?").run(password_hash, user.id);
    const res = NextResponse.json({ ok: true });
    setSessionCookie(req, res, { ...user, password_hash }, false);
    return res;
  });
}
