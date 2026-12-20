"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { formatINR } from "@/lib/format";
import { pickBest, type Priority } from "@/lib/recommend";
import type { Product } from "@/lib/types";
import Photo from "./Photo";
import { MAX_COMPARE, useStore } from "./StoreProvider";

const ROWS: Array<[string, (p: Product) => string | null]> = [
  ["Model", (p) => p.model],
  ["Price before GST", (p) => (p.price !== null ? formatINR(p.price) : "On request")],
  ["GST", (p) => (p.gst_rate !== null ? `${p.gst_rate}%` : null)],
  ["Capacity", (p) => p.capacity],
  ["Motor", (p) => p.motor_spec],
  ["Power connection", (p) => p.phase],
  ["Weight", (p) => p.weight],
  ["Chamber size", (p) => p.chamber_size],
  ["Dimensions", (p) => p.dimensions],
  ["Features", (p) => p.features.join(", ") || null],
];

const PRIORITIES: Array<[Priority, string]> = [
  ["capacity", "Highest output"],
  ["budget", "Lowest price"],
  ["single_phase", "Single phase power"],
];

const UNDECIDED: Record<Priority, string> = {
  capacity: "Output cannot be ranked here, because these are different kinds of machine or it is not listed.",
  budget: "All of these are priced on request. Add them to your enquiry to get prices.",
  single_phase: "None of these lists a single phase option.",
};

export default function CompareClient({ products }: { products: Product[] }) {
  const { compareList, toggleCompare, addToCart } = useStore();
  const [priority, setPriority] = useState<Priority | null>(null);
  const best = priority && compareList.length > 1 ? pickBest(compareList, priority) : null;
  const categories = [...new Set(products.map((p) => p.category_name))];

  return (
    <div className="shell py-8 sm:py-12">
      <h1 className="display text-3xl leading-tight sm:text-4xl">Compare machines</h1>

      {compareList.length < MAX_COMPARE && (
        <label className="mt-6 block max-w-xl">
          <span className="label">
            {compareList.length === 0 ? "Choose the first machine" : "Add another machine"}
          </span>
          <select
            value=""
            onChange={(e) => {
              const p = products.find((x) => x.id === Number(e.target.value));
              if (p) toggleCompare(p);
            }}
            className="field"
          >
            <option value="">Select a machine</option>
            {categories.map((c) => (
              <optgroup key={c} label={c}>
                {products
                  .filter((p) => p.category_name === c && !compareList.some((x) => x.id === p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      {compareList.length === 0 ? (
        <p className="mt-8 max-w-prose text-muted">
          You can also tap the compare button on any machine in the{" "}
          <Link href="/products" className="font-semibold text-brand-red underline">
            catalogue
          </Link>
          . Up to {MAX_COMPARE} machines fit side by side.
        </p>
      ) : (
        <>
          {compareList.length > 1 && (
            <section className="mt-8 rounded-md bg-light-grey p-4 sm:p-5">
              <h2 className="text-lg font-bold">What matters most to you?</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {PRIORITIES.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={priority === key}
                    onClick={() => setPriority(priority === key ? null : key)}
                    className="btn btn-outline px-4 aria-pressed:border-charcoal aria-pressed:bg-charcoal aria-pressed:text-white"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p role="status" className="mt-3 min-h-6">
                {best ? (
                  <>
                    <strong>{best.product.name}.</strong> {best.reason}
                  </>
                ) : (
                  priority && UNDECIDED[priority]
                )}
              </p>
            </section>
          )}

          {/* On phones each label becomes its own row, so three machines fit without sideways scrolling. */}
          <table className="mt-8 w-full table-fixed text-left text-sm sm:text-base">
            <caption className="sr-only">Comparison of {compareList.map((p) => p.name).join(", ")}</caption>
            <thead>
              <tr className="align-top">
                <td className="hidden w-44 md:table-cell" />
                {compareList.map((p) => (
                  <th
                    key={p.id}
                    scope="col"
                    className={`border-b-2 px-1.5 pb-4 font-normal sm:px-3 ${
                      best?.product.id === p.id ? "border-brand-red" : "border-charcoal"
                    }`}
                  >
                    <div className="relative mx-auto aspect-square max-w-52">
                      <Photo src={p.images[0]?.image_url || "/brand/logo.png"} alt="" sizes="(min-width: 640px) 208px, 33vw" />
                      <button
                        type="button"
                        onClick={() => toggleCompare(p)}
                        aria-label={`Remove ${p.name}`}
                        className="icon-btn absolute right-0 top-0 rounded-full bg-light-grey hover:bg-line"
                      >
                        <X className="size-5" />
                      </button>
                    </div>
                    <Link
                      href={`/products/${p.slug}`}
                      className="mt-3 block min-h-15 break-words font-bold leading-snug hover:text-brand-red"
                    >
                      {p.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => addToCart(p, 1)}
                      aria-label={`Add ${p.name} to enquiry`}
                      className="btn btn-primary mt-3 w-full px-2"
                    >
                      Add<span className="hidden sm:inline">to enquiry</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            {ROWS.map(([label, get]) => {
              const values = compareList.map(get);
              if (values.every((v) => v === null)) return null;
              const differs = new Set(values).size > 1;
              return (
                <tbody key={label} className="border-b border-line">
                  <tr className="md:hidden">
                    <th scope="rowgroup" colSpan={compareList.length} className="px-1.5 pt-3 font-medium text-muted sm:px-3">
                      {label}
                    </th>
                  </tr>
                  <tr className="align-top">
                    <th scope="row" className="hidden py-3 pr-3 font-medium text-muted md:table-cell">
                      {label}
                    </th>
                    {values.map((v, i) => (
                      <td
                        key={compareList[i].id}
                        className={`break-words px-1.5 pb-3 pt-1 sm:px-3 md:pt-3 ${
                          v === null ? "text-muted" : differs ? "font-bold" : ""
                        }`}
                      >
                        {v ?? "Not listed"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              );
            })}
          </table>
          {compareList.length > 1 && (
            <p className="mt-3 text-sm text-muted">Differences are shown in bold.</p>
          )}
        </>
      )}
    </div>
  );
}
