"use client";

import React, { useState } from "react";
import { KeyRound } from "lucide-react";
import { formatIST, formatPhone } from "@/lib/format";
import type { CustomerAccount } from "@/lib/types";
import { Message, useAction } from "./forms";
import { request } from "./request";

function CustomerRow({ customer: c }: { customer: CustomerAccount }) {
  const { busy, result, run } = useAction();
  const reset = () => {
    if (!confirm(`Reset the password for ${c.name}? Their current password stops working.`)) return;
    run(async () => {
      const { password } = await request<{ password: string }>(`/api/users/${c.id}/reset`, "POST");
      return `One-time password: ${password} (give it to the customer now, it is not shown again)`;
    });
  };
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <p className="break-words font-bold">{c.name}</p>
          <p className="text-sm text-muted">
            {[formatPhone(c.mobile), c.business_name, c.city].filter(Boolean).join(", ")}
          </p>
          <p className="text-sm text-muted">
            {c.enquiries} {c.enquiries === 1 ? "enquiry" : "enquiries"}, joined {formatIST(c.created_at)}
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={reset}
          aria-label={`Reset password for ${c.name}`}
          className="btn btn-outline px-4"
        >
          <KeyRound className="size-4" />
          Reset password
        </button>
      </div>
      <div className="mt-2">
        <Message {...result} />
      </div>
    </li>
  );
}

export default function CustomersPanel({ customers }: { customers: CustomerAccount[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = customers.filter((c) =>
    [c.name, c.mobile, c.business_name, c.city].join(" ").toLowerCase().includes(q)
  );
  return (
    <section>
      <h1 className="section-title">Customers</h1>
      <p className="mt-1 text-muted">People who made an account on the website.</p>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search customers"
        placeholder="Name, number or city"
        className="field mt-5 max-w-xl"
      />
      {shown.length === 0 ? (
        <p className="mt-6 rounded-md bg-light-grey p-8 text-center text-muted">
          {customers.length ? "No customers match." : "No customer accounts yet."}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {shown.map((c) => (
            <CustomerRow key={c.id} customer={c} />
          ))}
        </ul>
      )}
    </section>
  );
}
