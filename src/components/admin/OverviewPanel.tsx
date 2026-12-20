import React from "react";

export interface AnalyticsData {
  totalEnquiries: number;
  totalProducts: number;
  newEnquiries: number;
  mostViewed: Array<{ id: number; name: string; views: number }>;
  mostEnquired: Array<{ id: number; name: string; total_qty: number; enquiry_count: number }>;
  categoryWise: Array<{ category_name: string; enquiry_count: number }>;
  monthlyTrends: Array<{ month: string; count: number }>;
}

const monthName = (m: string) =>
  new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** A ranked list where the bar length shows each value against the largest. */
function Bars({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: Array<{ key: string | number; label: string; value: number; detail?: string }>;
  empty: string;
}) {
  const used = rows.filter((r) => r.value > 0);
  const max = Math.max(1, ...used.map((r) => r.value));
  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      {used.length === 0 ? (
        <p className="mt-2 text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {used.map((r) => (
            <li key={r.key}>
              <div className="flex justify-between gap-4">
                <span className="min-w-0">{r.label}</span>
                <span className="shrink-0 font-bold tabular-nums">{r.detail ?? r.value}</span>
              </div>
              <div className="mt-1 h-2 rounded-r bg-light-grey">
                <div className="h-full rounded-r bg-brand-red" style={{ width: `${(r.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function OverviewPanel({ analytics: a }: { analytics: AnalyticsData }) {
  return (
    <div>
      <h1 className="section-title">Overview</h1>
      <dl className="mt-5 grid grid-cols-3 divide-x divide-line border-y border-line">
        {[
          ["New enquiries", a.newEnquiries],
          ["All enquiries", a.totalEnquiries],
          ["Machines on the website", a.totalProducts],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end px-3 py-4 first:pl-0 sm:px-6">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="display text-3xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <Bars
          title="Enquiries by month"
          empty="No enquiries yet."
          rows={a.monthlyTrends.map((m) => ({ key: m.month, label: monthName(m.month), value: m.count }))}
        />
        <Bars
          title="Enquiries by category"
          empty="No enquiries yet."
          rows={a.categoryWise.map((c) => ({ key: c.category_name, label: c.category_name, value: c.enquiry_count }))}
        />
        <Bars
          title="Most viewed machines"
          empty="No views yet."
          rows={a.mostViewed.map((p) => ({ key: p.id, label: p.name, value: p.views }))}
        />
        <Bars
          title="Most enquired machines"
          empty="No enquiries yet."
          rows={a.mostEnquired.map((p) => ({
            key: p.id,
            label: p.name,
            value: p.enquiry_count,
            detail: `${p.enquiry_count} (${p.total_qty} pcs)`,
          }))}
        />
      </div>
    </div>
  );
}
