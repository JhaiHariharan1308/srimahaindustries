export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Request Price";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateGst(price: number | null, gstRate: number | null): number | null {
  if (price === null || gstRate === null) return null;
  return Math.round((price * gstRate) / 100);
}

export interface PricedLine {
  price: number | null;
  gstRate: number | null;
  quantity: number;
}

/**
 * Totals for an enquiry. GST is worked out per line and rounded to the rupee.
 * Machines without a price, or without a GST rate, are reported rather than guessed.
 */
export function calculateTotals(lines: PricedLine[]) {
  let subtotal = 0;
  let gst = 0;
  let priced = 0;
  let missingGst = false;
  const rates = new Set<number>();
  for (const line of lines) {
    if (line.price === null) continue;
    priced += 1;
    const lineTotal = line.price * line.quantity;
    subtotal += lineTotal;
    if (line.gstRate === null) {
      missingGst = true;
    } else {
      rates.add(line.gstRate);
      gst += calculateGst(lineTotal, line.gstRate) ?? 0;
    }
  }
  return {
    subtotal,
    gst,
    total: subtotal + gst,
    hasPriced: priced > 0,
    hasUnpriced: priced < lines.length,
    missingGst,
    rates: [...rates].sort((a, b) => a - b),
  };
}

/** International digits for a phone number; ten-digit numbers are Indian. */
export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export const telHref = (phone: string) => `tel:+${phoneDigits(phone)}`;

export function formatPhone(phone: string): string {
  const m = phoneDigits(phone).match(/^91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}

export function whatsappUrl(number: string, message: string): string {
  return `https://wa.me/${phoneDigits(number)}?text=${encodeURIComponent(message)}`;
}

/** Database times are UTC; staff and customers are in India. */
export function formatIST(utc: string): string {
  const d = new Date(`${utc.replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return utc;
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function buildSingleProductWhatsAppUrl(
  whatsappNumber: string,
  params: {
    productName: string;
    model: string;
    quantity?: number;
    location?: string;
  }
): string {
  const message = `Hello Sri Maha Industries,

I am interested in the following machine:

Product: ${params.productName}
Model: ${params.model}
Quantity: ${params.quantity || 1}${params.location ? `\nMy Location: ${params.location}` : ""}

Please share the complete details and quotation.`;
  return whatsappUrl(whatsappNumber, message);
}

export function buildMultiProductWhatsAppUrl(
  whatsappNumber: string,
  params: {
    enquiryCode?: string;
    customerName?: string;
    businessName?: string;
    city?: string;
    items: Array<{ name: string; model: string; quantity: number; price: number | null }>;
    notes?: string;
  }
): string {
  const lines = params.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (${item.model}) - Qty: ${item.quantity}${
        item.price ? ` | Ref: ${formatINR(item.price)}` : " | Request Price"
      }`
  );
  const message = `Hello Sri Maha Industries,

I would like a quotation for the following machinery${
    params.enquiryCode ? ` (Enquiry ID: ${params.enquiryCode})` : ""
  }:

${lines.join("\n")}

${params.customerName ? `Name: ${params.customerName}` : ""}
${params.businessName ? `Business: ${params.businessName}` : ""}
${params.city ? `Location: ${params.city}` : ""}
${params.notes ? `Requirements: ${params.notes}` : ""}

Please share the final quotation and availability.`.replace(/\n{3,}/g, "\n\n");

  return whatsappUrl(whatsappNumber, message);
}
