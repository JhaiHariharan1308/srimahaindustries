import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail, handle } from "@/lib/api";
import { getSiteSettings, updateSiteSetting } from "@/lib/queries";
import { phoneDigits } from "@/lib/format";
import { isValidPhone } from "@/lib/validate";

export async function GET() {
  return handle("GET /api/settings", "Failed to load settings", async () =>
    NextResponse.json({ settings: getSiteSettings() })
  );
}

export async function PATCH(req: NextRequest) {
  return adminOnly("PATCH /api/settings", "Failed to update settings", async () => {
    const body = await req.json();
    const text = (k: string) => (typeof body[k] === "string" ? body[k].trim() : undefined);
    const whatsappText = text("whatsapp_number");
    // Stored as bare international digits, which is what WhatsApp links need.
    const whatsapp = whatsappText === undefined ? undefined : phoneDigits(whatsappText);
    if (whatsappText !== undefined && !isValidPhone(whatsappText)) {
      return fail("Enter a valid WhatsApp number, for example +91 97892 33102.", 400);
    }
    const primary = text("phone_primary");
    if (primary !== undefined && !isValidPhone(primary)) {
      return fail("Enter a valid primary phone number.", 400);
    }
    const secondary = text("phone_secondary");
    if (secondary && !isValidPhone(secondary)) {
      return fail("Enter a valid secondary phone number, or leave it empty.", 400);
    }
    const email = text("email");
    if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("Enter a valid email address.", 400);
    }
    const address = text("address");
    if (address === "") return fail("Enter the address.", 400);

    const values = {
      whatsapp_number: whatsapp,
      phone_primary: primary,
      phone_secondary: secondary,
      email,
      address,
    };
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined) updateSiteSetting(key, value);
    }
    return NextResponse.json({ settings: getSiteSettings() });
  });
}
