"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import Sheet, { SheetHeader } from "./Sheet";

/** Every filter lives in the page address, so Back, refresh and shared links all work. */
export interface CatalogueFilters {
  category: string;
  search: string;
  phase: string;
  minHp: string;
  minPrice: string;
  maxPrice: string;
  minCapacity: string;
  sort: string;
  view: string;
  show: string;
}

type Change = (changes: Partial<CatalogueFilters>) => void;

const PHASES: Record<string, string> = {
  single: "Single phase",
  three: "Three phase",
  "non-electric": "Gas or steam",
};

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const sent = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follow changes made elsewhere (menu, Back button) without disturbing typing.
  useEffect(() => {
    if (ref.current && value !== sent.current) ref.current.value = value;
    sent.current = value;
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = () => {
    clearTimeout(timer.current);
    const next = ref.current?.value.trim() ?? "";
    if (next === sent.current) return;
    sent.current = next;
    onChange(next);
  };

  return (
    <input
      ref={ref}
      type="search"
      defaultValue={value}
      onChange={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(send, 350);
      }}
      onKeyDown={(e) => e.key === "Enter" && send()}
      aria-label="Search machines"
      placeholder="Machine, model or HP"
      className="field"
    />
  );
}

function NumberFilter({
  label,
  value,
  onCommit,
  placeholder,
}: {
  label: string;
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
}) {
  const commit = (raw: string) => {
    const v = raw.replace(/[^\d.]/g, "");
    if (v !== value) onCommit(v);
  };
  return (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <input
        key={value}
        defaultValue={value}
        inputMode="numeric"
        placeholder={placeholder}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && commit(e.currentTarget.value)}
        className="field"
      />
    </label>
  );
}

function Filters({
  filters,
  categories,
  change,
}: {
  filters: CatalogueFilters;
  categories: Category[];
  change: Change;
}) {
  const option =
    "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded px-3 py-1.5 text-left text-[0.95rem] leading-snug hover:bg-light-grey aria-pressed:bg-charcoal aria-pressed:font-semibold aria-pressed:text-white";
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="label">Category</legend>
        <div className="-mx-1">
          <button
            type="button"
            aria-pressed={!filters.category}
            onClick={() => change({ category: "" })}
            className={option}
          >
            All machines
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={filters.category === c.slug}
              onClick={() => change({ category: c.slug })}
              className={option}
            >
              {c.name}
              <span className="text-sm opacity-75">{c.product_count}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="label">Power connection</span>
        <select value={filters.phase} onChange={(e) => change({ phase: e.target.value })} className="field">
          <option value="">Any</option>
          {Object.entries(PHASES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">Motor</span>
        <select value={filters.minHp} onChange={(e) => change({ minHp: e.target.value })} className="field">
          <option value="">Any size</option>
          {["0.5", "1", "1.5", "2", "3", "5"].map((hp) => (
            <option key={hp} value={hp}>
              {hp} HP or more
            </option>
          ))}
        </select>
      </label>
      <div>
        <div className="grid grid-cols-2 gap-3">
          <NumberFilter
            label="Lowest price"
            placeholder="₹"
            value={filters.minPrice}
            onCommit={(v) => change({ minPrice: v })}
          />
          <NumberFilter
            label="Highest price"
            placeholder="₹"
            value={filters.maxPrice}
            onCommit={(v) => change({ maxPrice: v })}
          />
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Before GST. A price filter hides machines priced on request.
        </p>
      </div>
      <NumberFilter
        label="Lowest capacity (kg, litres or pieces)"
        placeholder="For example 20"
        value={filters.minCapacity}
        onCommit={(v) => change({ minCapacity: v })}
      />
    </div>
  );
}

export default function CatalogueClient({
  categories,
  filters,
  products,
  total,
  pageSize,
}: {
  categories: Category[];
  filters: CatalogueFilters;
  products: Product[];
  total: number;
  pageSize: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const change: Change = (changes) => {
    const params = new URLSearchParams();
    // Changing a filter goes back to the first page of results.
    for (const [k, v] of Object.entries({ ...filters, show: "", ...changes })) {
      if (v) params.set(k, v);
    }
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/products?${query}` : "/products", { scroll: false });
    });
  };

  const category = categories.find((c) => c.slug === filters.category);
  const chips: Array<[keyof CatalogueFilters, string]> = (
    [
      ["category", category?.name || filters.category],
      ["search", filters.search && `“${filters.search}”`],
      ["phase", filters.phase && (PHASES[filters.phase] || filters.phase)],
      ["minHp", filters.minHp && `${filters.minHp} HP or more`],
      ["minPrice", filters.minPrice && `From ${formatINR(Number(filters.minPrice))}`],
      ["maxPrice", filters.maxPrice && `Up to ${formatINR(Number(filters.maxPrice))}`],
      ["minCapacity", filters.minCapacity && `Capacity ${filters.minCapacity} or more`],
    ] as Array<[keyof CatalogueFilters, string]>
  ).filter(([, label]) => label);
  const clearAll = () =>
    change({ category: "", search: "", phase: "", minHp: "", minPrice: "", maxPrice: "", minCapacity: "" });

  const list = filters.view === "list";
  const toggle =
    "icon-btn rounded-none aria-pressed:bg-charcoal aria-pressed:text-white not-aria-pressed:hover:bg-light-grey";

  return (
    <div className="shell py-6 sm:py-10">
      <h1 className="display text-3xl leading-tight sm:text-4xl">{category?.name || "All machines"}</h1>
      {category?.description && <p className="mt-2 max-w-3xl text-muted">{category.description}</p>}

      <div className="mt-6 grid gap-8 lg:grid-cols-[16.5rem_1fr]">
        <aside aria-label="Filters" className="hidden lg:block">
          <Filters filters={filters} categories={categories} change={change} />
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="grow basis-[60%] sm:flex-1">
              <SearchBox value={filters.search} onChange={(search) => change({ search })} />
            </div>
            <div className="flex shrink-0 sm:order-last overflow-hidden rounded-md border border-[#8b929c]">
              <button
                type="button"
                onClick={() => change({ view: "", show: filters.show })}
                aria-pressed={!list}
                aria-label="Grid view"
                className={toggle}
              >
                <LayoutGrid className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => change({ view: "list", show: filters.show })}
                aria-pressed={list}
                aria-label="List view"
                className={toggle}
              >
                <List className="size-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="btn btn-outline grow basis-[40%] px-3 sm:flex-none lg:hidden"
            >
              <SlidersHorizontal className="size-4" />
              Filters
              {chips.length > 0 && <span className="badge-count">{chips.length}</span>}
            </button>
            <select
              value={filters.sort}
              onChange={(e) => change({ sort: e.target.value })}
              aria-label="Sort machines"
              className="field w-auto min-w-0 grow basis-[45%] sm:flex-none"
            >
              <option value="">Recommended</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="capacity_desc">Capacity: high to low</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p role="status" className="mr-2 min-h-6 text-sm font-semibold">
              {total} {total === 1 ? "machine" : "machines"}
            </p>
            {chips.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => change({ [key]: "" })}
                aria-label={`Remove filter: ${label}`}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-light-grey pl-3.5 pr-2.5 text-sm font-medium hover:border-charcoal lg:min-h-9"
              >
                {label}
                <X className="size-4" />
              </button>
            ))}
            {chips.length > 1 && (
              <button
                type="button"
                onClick={clearAll}
                className="min-h-11 cursor-pointer px-2 text-sm font-semibold text-brand-red underline lg:min-h-9"
              >
                Clear all
              </button>
            )}
          </div>

          <div className={`mt-4 transition-opacity ${pending ? "opacity-50" : ""}`} aria-busy={pending}>
            {products.length > 0 && <h2 className="sr-only">Results</h2>}
            {products.length === 0 ? (
              <div className="rounded-md bg-light-grey px-5 py-14 text-center">
                <h2 className="display text-xl">No machines match these filters</h2>
                <p className="mt-2 text-muted">Remove a filter, or tell us what you need to make.</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={clearAll} className="btn btn-primary">
                    Clear filters
                  </button>
                  <Link href="/contact" className="btn btn-outline">
                    Ask us
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={
                  list
                    ? "space-y-4"
                    : "grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-5 md:grid-cols-3"
                }
              >
                {products.map((p, i) => (
                  <ProductCard key={p.id} product={p} layout={list ? "list" : "grid"} eager={i < 4} />
                ))}
              </div>
            )}
            {products.length < total && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => change({ show: String(products.length + pageSize) })}
                  className="btn btn-dark min-h-13 px-8"
                >
                  {pending ? "Loading…" : `Show more (${total - products.length} left)`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} side="bottom" label="Filters">
        <div className="flex max-h-[88dvh] flex-col">
          <SheetHeader title="Filters" onClose={() => setSheetOpen(false)} />
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <Filters filters={filters} categories={categories} change={change} />
          </div>
          <div className="flex gap-3 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={clearAll} className="btn btn-outline">
              Clear
            </button>
            <button type="button" onClick={() => setSheetOpen(false)} className="btn btn-primary flex-1">
              Show {total} {total === 1 ? "machine" : "machines"}
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
