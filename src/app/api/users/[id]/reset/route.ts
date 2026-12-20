import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail } from "@/lib/api";
import { getDb } from "@/lib/db";
import { hashPassword, temporaryPassword } from "@/lib/password";

/** Gives a customer a one-time password to pass on. It signs them out everywhere. */
export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return adminOnly("POST /api/users/[id]/reset", "Could not reset the password", async () => {
    const id = Number((await context.params).id);
    const password = temporaryPassword();
    const res = getDb()
      .prepare("UPDATE users SET password_hash = ?, must_change = 1 WHERE id = ?")
      .run(hashPassword(password), id);
    if (!Number(res.changes)) return fail("Customer not found.", 404);
    return NextResponse.json({ password });
  });
}
