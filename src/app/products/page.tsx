import React from "react";
import type { Metadata } from "next";
import CatalogueClient, { type CatalogueFilters } from "@/components/CatalogueClient";
import { getCategories, getProducts, PRODUCT_SORTS, type ProductSort } from "@/lib/queries";

const PAGE_SIZE = 12;
type Search = Promise<Record<string, string | string[] | undefined>>;

async function readFilters(searchParams: Search): Promise<CatalogueFilters> {
  const sp = await searchParams;
  const text = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) || "").slice(0, 100);
  };
  const number = (k: string) => {
    const v = text(k);
    return v && Number.isFinite(Number(v)) && Number(v) >= 0 ? v : "";
  };
  return {
    category: text("category"),
    search: text("search").trim(),
    phase: text("phase"),
    minHp: number("minHp"),
    minPrice: number("minPrice"),
    maxPrice: number("maxPrice"),
    minCapacity: number("minCapacity"),
    sort: PRODUCT_SORTS.includes(text("sort") as ProductSort) ? text("sort") : "",
    view: text("view") === "list" ? "list" : "",
    show: number("show"),
  };
}

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { category } = await readFilters(searchParams);
  const c = getCategories().find((x) => x.slug === category);
  return {
    title: c?.name || "All machines",
    description:
      c?.description ||
      "Commercial wet grinders, pulverizers, roti machines, atta kneaders and food processing machines, with prices and specifications.",
    alternates: { canonical: c ? `/products?category=${c.slug}` : "/products" },
  };
}

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const filters = await readFilters(searchParams);
  const num = (v: string) => (v ? Number(v) : undefined);
  const { products, total } = getProducts({
    category: filters.category || undefined,
    search: filters.search || undefined,
    phase: filters.phase || undefined,
    minHp: num(filters.minHp),
    minPrice: num(filters.minPrice),
    maxPrice: num(filters.maxPrice),
    minCapacity: num(filters.minCapacity),
    sort: (filters.sort as ProductSort) || "popular",
    limit: Math.max(PAGE_SIZE, num(filters.show) ?? PAGE_SIZE),
  });

  return (
    <CatalogueClient
      categories={getCategories()}
      filters={filters}
      products={products}
      total={total}
      pageSize={PAGE_SIZE}
    />
  );
}
