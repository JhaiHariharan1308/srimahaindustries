"use client";

import React, { useState } from "react";
import { Download, MessageCircle, Phone } from "lucide-react";
import { formatINR, formatIST, formatPhone, phoneDigits, telHref, whatsappUrl } from "@/lib/format";
import { ENQUIRY_STATUSES, type EnquiryRecord } from "@/lib/types";
import { Message, useAction } from "./forms";
import { request } from "./request";

const EXPORT_URL = "/api/enquiries/export";

function EnquiryCard({ enquiry: e, refresh }: { enquiry: EnquiryRecord; refresh: () => Promise<void> }) {
  const { busy, result, run } = useAction();
  const [notes, setNotes] = useState(e.admin_notes || "");
  const save = (status: string, adminNotes?: string) =>
    run(async () => {
      await request(`/api/enquiries/${e.id}`, "PATCH", { status, adminNotes });
      await refresh();
      return "Saved.";
    });

  return (
    <li className="rounded-md border border-line">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-light-grey p-4">
        <div>
          <h3 className="text-lg font-bold leading-tight">{e.customer_name}</h3>
          <p className="mt-0.5 text-sm text-muted">
            {e.enquiry_code}, {formatIST(e.created_at)}
          </p>
        </div>
        <select
          value={e.status}
          disabled={busy}
          onChange={(ev) => save(ev.target.value)}
          aria-label={`Status of ${e.enquiry_code}`}
          className="field w-auto font-semibold"
        >
          {ENQUIRY_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 p-4 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-4">
          <p>{[e.business_name, e.city].filter(Boolean).join(", ") || "No business or city given"}</p>
          {e.items.length > 0 ? (
            <div className="tabular-nums">
              <ul className="divide-y divide-line border-y border-line">
                {e.items.map((it) => (
                  <li key={it.id} className="flex justify-between gap-4 py-2">
                    <span className="min-w-0">
                      {it.quantity} × {it.product_name}
                      <span className="block break-words text-sm text-muted">{it.model}</span>
                    </span>
                    <span className="shrink-0 font-semibold">
                      {it.unit_price !== null ? formatINR(it.unit_price * it.quantity) : "On request"}
                    </span>
                  </li>
                ))}
              </ul>
              {e.subtotal !== null && (
                <p className="mt-2 text-right">
                  {formatINR(e.subtotal)} + {formatINR(e.gst_total ?? 0)} GST ={" "}
                  <strong>{formatINR(e.subtotal + (e.gst_total ?? 0))}</strong>
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm font-semibold text-muted">Message from the contact page</p>
          )}
          {e.notes && (
            <p className="whitespace-pre-wrap break-words rounded-md bg-light-grey p-3">{e.notes}</p>
          )}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <a href={telHref(e.mobile)} className="btn btn-dark px-3">
              <Phone className="size-4" />
              Call
            </a>
            <a
              href={whatsappUrl(
                phoneDigits(e.whatsapp || e.mobile),
                `Hello ${e.customer_name},\n\nThis is Sri Maha Industries about your enquiry ${e.enquiry_code}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp px-3"
            >
              <MessageCircle className="size-4" />
              WhatsApp
            </a>
          </div>
          <p className="text-sm">Mobile {formatPhone(e.mobile)}</p>
          <label className="block">
            <span className="label">Staff notes</span>
            <textarea rows={2} value={notes} onChange={(ev) => setNotes(ev.target.value)} className="field" />
          </label>
          {notes !== (e.admin_notes || "") && (
            <button type="button" disabled={busy} onClick={() => save(e.status, notes)} className="btn btn-outline w-full">
              Save notes
            </button>
          )}
          <Message {...result} />
        </div>
      </div>
    </li>
  );
}

export default function EnquiriesPanel({
  enquiries,
  refresh,
}: {
  enquiries: EnquiryRecord[];
  refresh: () => Promise<void>;
}) {
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = enquiries.filter(
    (e) =>
      (!status || e.status === status) &&
      (!q ||
        [e.enquiry_code, e.customer_name, e.mobile, e.business_name, e.city]
          .join(" ")
          .toLowerCase()
          .includes(q))
  );

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Enquiries</h1>
        <a href={EXPORT_URL} download className="btn btn-outline">
          <Download className="size-4" />
          Download Excel
        </a>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search enquiries"
          placeholder="Name, number, city or enquiry code"
          className="field"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="field">
          <option value="">All statuses</option>
          {ENQUIRY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s} ({enquiries.filter((e) => e.status === s).length})
            </option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="mt-8 rounded-md bg-light-grey p-8 text-center text-muted">
          {enquiries.length ? "No enquiries match." : "No enquiries yet. New ones will appear here."}
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {shown.map((e) => (
            <EnquiryCard key={e.id} enquiry={e} refresh={refresh} />
          ))}
        </ul>
      )}
    </section>
  );
}
