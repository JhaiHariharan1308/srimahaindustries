import { NextResponse } from "next/server";
import { adminOnly } from "@/lib/api";
import { getCustomerAccounts } from "@/lib/queries";

export async function GET() {
  return adminOnly("GET /api/users", "Failed to load customers", async () =>
    NextResponse.json({ users: getCustomerAccounts() })
  );
}
