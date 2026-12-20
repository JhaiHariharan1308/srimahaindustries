import { calculateTotals, formatINR, type PricedLine } from "@/lib/format";

export default function PriceSummary({ lines }: { lines: PricedLine[] }) {
  const t = calculateTotals(lines);
  if (!t.hasPriced) {
    return (
      <p className="text-sm text-muted">
        These machines are priced on request. We will send the price with your quotation.
      </p>
    );
  }
  return (
    <div>
      <dl className="space-y-1.5 tabular-nums">
        <div className="flex justify-between gap-4">
          <dt>Subtotal</dt>
          <dd className="font-semibold">{formatINR(t.subtotal)}</dd>
        </div>
        {t.rates.length > 0 && (
          <div className="flex justify-between gap-4">
            <dt>GST{t.rates.length === 1 ? ` (${t.rates[0]}%)` : ""}</dt>
            <dd className="font-semibold">{formatINR(t.gst)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t border-line pt-2 text-lg font-extrabold">
          <dt>Estimated total</dt>
          <dd>{formatINR(t.total)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-sm text-muted">
        {t.hasUnpriced && "Machines priced on request are not included. "}
        {t.missingGst && "GST is not listed for every machine and may be added. "}
        We confirm the final price in your quotation.
      </p>
    </div>
  );
}
