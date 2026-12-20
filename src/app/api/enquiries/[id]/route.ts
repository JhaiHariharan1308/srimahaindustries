import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail } from "@/lib/api";
import { updateEnquiryStatus } from "@/lib/queries";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/lib/types";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return adminOnly("PATCH /api/enquiries/[id]", "Failed to update enquiry", async () => {
    const { id } = await context.params;
    const body = await req.json();
    const status = String(body.status) as EnquiryStatus;
    if (!ENQUIRY_STATUSES.includes(status)) return fail("Invalid enquiry status.", 400);
    const notes = body.adminNotes === undefined ? undefined : String(body.adminNotes).slice(0, 4000);
    if (!updateEnquiryStatus(Number(id), status, notes)) return fail("Enquiry not found.", 404);
    return NextResponse.json({ ok: true });
  });
}
