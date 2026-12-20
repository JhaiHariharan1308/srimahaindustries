import { NextResponse } from "next/server";
import { getPendingSession } from "@/lib/auth";

export async function GET() {
  return NextResponse.json({ user: await getPendingSession() });
}
