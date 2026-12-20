import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { formatIST } from "@/lib/format";
import { getEnquiries } from "@/lib/queries";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const enquiries = getEnquiries();
    const rows = enquiries.map((e) => ({
      "Enquiry ID": e.enquiry_code,
      "Date (IST)": formatIST(e.created_at),
      Status: e.status,
      "Customer Name": e.customer_name,
      Mobile: e.mobile,
      WhatsApp: e.whatsapp || "",
      "Business Name": e.business_name || "",
      "City / District": e.city || "",
      Machines: e.items
        .map((i) => `${i.product_name} (${i.model}) x ${i.quantity}`)
        .join("; "),
      "Subtotal (INR)": e.subtotal ?? "Request Price",
      "GST (INR)": e.gst_total ?? "N/A",
      "Customer Notes": e.notes || "",
      "Admin Notes": e.admin_notes || "",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Enquiries");
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="sri-maha-enquiries-${new Date()
          .toISOString()
          .slice(0, 10)}.xlsx"`,
      },
    });
  } catch (err) {
    console.error("GET /api/enquiries/export error:", err);
    return NextResponse.json({ error: "Failed to export enquiries" }, { status: 500 });
  }
}
