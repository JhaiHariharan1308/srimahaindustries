import { NextRequest, NextResponse } from "next/server";
import { fail, handle, notSaved } from "@/lib/api";
import { homeFor, setSessionCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { phoneDigits } from "@/lib/format";
import { hashPassword } from "@/lib/password";
import { clientIp, isLimited, recordHit } from "@/lib/rate-limit";
import { isValidPhone, MIN_PASSWORD, PHONE_ERROR } from "@/lib/validate";

/** Creates a customer account. Admin accounts can never be made here. */
export async function POST(req: NextRequest) {
  return handle("POST /api/auth/register", "Could not create the account", async () => {
    const unsaved = notSaved();
    if (unsaved) return unsaved;
    const key = `register:${clientIp(req)}`;
    if (isLimited(key, 10)) return fail("Too many new accounts from this connection. Try later.", 429);

    const body = await req.json();
    const text = (k: string, max: number) => String(body?.[k] ?? "").trim().slice(0, max);
    const name = text("name", 120);
    const mobileText = text("mobile", 25);
    const password = String(body?.password ?? "").slice(0, 200);
    if (!name) return fail("Enter your name.", 400);
    if (!isValidPhone(mobileText)) return fail(PHONE_ERROR, 400);
    if (password.length < MIN_PASSWORD.customer) {
      return fail(`Use at least ${MIN_PASSWORD.customer} characters for the password.`, 400);
    }

    recordHit(key, 60 * 60 * 1000);
    const passwordHash = hashPassword(password);
    const res = getDb()
      .prepare(
        `INSERT INTO users (name, mobile, password_hash, business_name, city)
         VALUES (?, ?, ?, ?, ?) ON CONFLICT(mobile) DO NOTHING`
      )
      .run(name, phoneDigits(mobileText), passwordHash, text("businessName", 160) || null, text("city", 120) || null);
    if (!Number(res.changes)) {
      return fail("This mobile number already has an account. Sign in instead, or ask us to reset the password.", 409);
    }
    const out = NextResponse.json({ role: "customer", home: homeFor("customer") }, { status: 201 });
    setSessionCookie(req, out, { role: "customer", id: Number(res.lastInsertRowid), passwordHash }, false);
    return out;
  });
}
