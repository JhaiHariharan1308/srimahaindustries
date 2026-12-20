import { NextResponse } from "next/server";
import { adminOnly } from "@/lib/api";
import { getAdminAnalytics } from "@/lib/queries";

export async function GET() {
  return adminOnly("GET /api/admin/analytics", "Failed to load analytics", async () =>
    NextResponse.json(getAdminAnalytics())
  );
}
