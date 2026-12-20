import { NextRequest, NextResponse } from "next/server";
import { fail, handle } from "@/lib/api";
import { getSession, setSessionCookie } from "@/lib/auth";
import { getDb, readSetupPassword } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { isLimited, recordHit } from "@/lib/rate-limit";
import { MIN_PASSWORD } from "@/lib/validate";

/** Both roles change their own password here. */
export async function POST(req: NextRequest) {
  return handle("POST /api/auth/password", "Could not change the password", async () => {
    const session = await getSession();
    if (!session) return fail("Please sign in again.", 401);
    const key = `password:${session.role}:${session.id}`;
    if (isLimited(key, 6)) return fail("Too many attempts. Please wait 15 minutes.", 429);

    const body = await req.json();
    const current = String(body?.current ?? "").slice(0, 200);
    const next = String(body?.next ?? "").slice(0, 200);
    const table = session.role === "admin" ? "admin_users" : "users";
    const db = getDb();
    const row = db.prepare(`SELECT password_hash FROM ${table} WHERE id = ?`).get(session.id);

    if (!row || !verifyPassword(current, String(row.password_hash))) {
      recordHit(key, 15 * 60 * 1000);
      return fail("The current password is not correct.", 400);
    }
    const min = MIN_PASSWORD[session.role];
    if (next.length < min) return fail(`Use at least ${min} characters for the new password.`, 400);
    if (next === current || (session.role === "admin" && next === readSetupPassword())) {
      return fail("Choose a password you have not used here before.", 400);
    }

    const passwordHash = hashPassword(next);
    db.prepare(`UPDATE ${table} SET password_hash = ? WHERE id = ?`).run(passwordHash, session.id);
    if (session.role === "customer") {
      db.prepare("UPDATE users SET must_change = 0 WHERE id = ?").run(session.id);
    }
    const res = NextResponse.json({ ok: true });
    setSessionCookie(req, res, { role: session.role, id: session.id, passwordHash }, false);
    return res;
  });
}
