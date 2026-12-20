import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail, handle, notSaved } from "@/lib/api";
import { getCustomerSession } from "@/lib/auth";
import { createEnquiry, getEnquiries } from "@/lib/queries";
import { clientIp, isLimited, recordHit } from "@/lib/rate-limit";
import { isValidPhone, PHONE_ERROR } from "@/lib/validate";

export async function GET(req: NextRequest) {
  return adminOnly("GET /api/enquiries", "Failed to load enquiries", async () =>
    NextResponse.json({
      enquiries: getEnquiries(req.nextUrl.searchParams.get("status") || undefined),
    })
  );
}

/** A quotation request with machines, or a general message from the contact form. */
export async function POST(req: NextRequest) {
  return handle("POST /api/enquiries", "Failed to submit enquiry", async () => {
    const unsaved = notSaved();
    if (unsaved) return unsaved;
    const limitKey = `enquiry:${clientIp(req)}`;
    if (isLimited(limitKey, 15)) {
      return fail("Too many enquiries from this connection. Please call or WhatsApp us.", 429);
    }
    const body = await req.json();
    const text = (key: string, max: number) => String(body?.[key] ?? "").trim().slice(0, max);

    const customerName = text("customerName", 120);
    const mobile = text("mobile", 25);
    const whatsapp = text("whatsapp", 25);
    const notes = text("notes", 2000);
    const isMessage = body?.type === "message";
    const items: Array<{ productId?: unknown; quantity?: unknown }> = Array.isArray(body?.items)
      ? body.items.slice(0, 100)
      : [];

    if (!customerName) return fail("Please enter your name.", 400);
    if (!isValidPhone(mobile)) return fail(PHONE_ERROR, 400);
    if (whatsapp && !isValidPhone(whatsapp)) return fail("Enter a valid WhatsApp number.", 400);
    if (isMessage && !notes) return fail("Please enter your message.", 400);
    if (!isMessage && items.length === 0) {
      return fail("Please select at least one machine for your enquiry.", 400);
    }

    const result = createEnquiry({
      customerName,
      mobile,
      whatsapp: whatsapp || mobile,
      businessName: text("businessName", 160),
      city: text("city", 120),
      notes,
      userId: (await getCustomerSession())?.id,
      items: items.map((i) => ({
        productId: Number(i?.productId) || 0,
        quantity: Number(i?.quantity),
      })),
    });
    recordHit(limitKey, 10 * 60 * 1000);
    return NextResponse.json(result, { status: 201 });
  });
}
