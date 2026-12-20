import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { getSession } from "@/lib/auth";

export async function GET() {
  return handle("GET /api/auth/me", "Could not read the session", async () =>
    NextResponse.json({ user: await getSession() })
  );
}
