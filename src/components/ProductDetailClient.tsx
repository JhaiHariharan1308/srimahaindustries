"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, GitCompare, Heart, MessageCircle } from "lucide-react";
import { buildSingleProductWhatsAppUrl, calculateTotals, formatINR } from "@/lib/format";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import ProductGallery from "./ProductGallery";
import QuantityStepper from "./QuantityStepper";
import { useStore } from "./StoreProvider";
import VideoGallery from "./VideoGallery";

export default function ProductDetailClient({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const { addToCart, toggleCompare, compareList, wishlistIds, toggleWishlist, settings } = useStore();
  const [quantity, setQuantity] = useState(1);

  const compared = compareList.some((p) => p.id === product.id);
  const saved = wishlistIds.includes(product.id);
  const totals = calculateTotals([{ price: product.price, gstRate: product.gst_rate, quantity }]);
  const specs = Object.entries(product.specs_json);
  const whatsapp = buildSingleProductWhatsAppUrl(settings.whatsapp_number, {
    productName: product.name,
    model: product.model,
    quantity,
  });

  return (
    <div className="shell py-5 sm:py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-1.5">
          <li>
            <Link href="/products" className="inline-flex min-h-11 items-center hover:text-brand-red hover:underline">
              All machines
            </Link>
          </li>
          <ChevronRight className="size-4" aria-hidden="true" />
          <li>
            <Link
              href={`/products?category=${product.category_slug}`}
              className="inline-flex min-h-11 items-center hover:text-brand-red hover:underline"
            >
              {product.category_name}
            </Link>
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={product.images} name={product.name} />

        <div className="min-w-0">
          <h1 className="display text-2xl leading-tight sm:text-4xl sm:leading-[1.1]">{product.name}</h1>
          <p className="mt-2 text-muted">Model {product.model}</p>
          {product.description && (
            <p className="mt-4 max-w-prose leading-relaxed text-steel">{product.description}</p>
          )}

          <div className="mt-6 border-y border-line py-5">
            {product.price !== null ? (
              <>
                <p className="display text-3xl tabular-nums">
                  {formatINR(product.price)}
                  <span className="ml-2 text-base font-medium tracking-normal text-muted">
                    {product.gst_rate !== null ? `+ ${product.gst_rate}% GST` : "GST not listed"}
                  </span>
                </p>
                {product.gst_rate !== null && (
                  <p className="mt-2 tabular-nums">
                    {formatINR(totals.subtotal)} + {formatINR(totals.gst)} GST ={" "}
                    <strong>{formatINR(totals.total)}</strong>
                    {quantity > 1 && ` for ${quantity}`}
                  </p>
                )}
                <p className="mt-1 text-sm text-muted">
                  Reference price. We confirm the final price in your quotation.
                </p>
              </>
            ) : (
              <>
                <p className="display text-2xl">Price on request</p>
                <p className="mt-1 max-w-prose text-muted">
                  The price depends on the configuration. Add it to your enquiry and we will send you
                  the exact price.
                </p>
              </>
            )}
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold">
              <span
                className={`size-2.5 rounded-full ${product.in_stock ? "bg-whatsapp" : "bg-[#b45309]"}`}
                aria-hidden="true"
              />
              {product.in_stock ? "Available or made to order" : "Ask us for the delivery time"}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} onChange={setQuantity} label="quantity" />
            <button
              type="button"
              onClick={() => addToCart(product, quantity)}
              className="btn btn-primary min-h-12 flex-1 whitespace-nowrap text-base"
            >
              Add to enquiry
            </button>
          </div>
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp mt-3 min-h-12 w-full text-base"
          >
            <MessageCircle className="size-5" />
            Ask on WhatsApp
          </a>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={compared}
              onClick={() => toggleCompare(product)}
              className="btn btn-outline px-3 aria-pressed:border-charcoal aria-pressed:bg-charcoal aria-pressed:text-white"
            >
              {compared ? <Check className="size-5" /> : <GitCompare className="size-5" />}
              {compared ? "Comparing" : "Compare"}
            </button>
            <button
              type="button"
              aria-pressed={saved}
              onClick={() => toggleWishlist(product.id)}
              className="btn btn-outline px-3 aria-pressed:text-brand-red"
            >
              <Heart className={`size-5 ${saved ? "fill-current" : ""}`} />
              {saved ? "Saved" : "Save"}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <section className="lg:col-span-7">
          <h2 className="section-title">Specifications</h2>
          <dl className="mt-4 border-t-2 border-charcoal">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-line py-3 sm:grid-cols-[13rem_1fr]">
                <dt className="text-muted">{k}</dt>
                <dd className="min-w-0 break-words font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="space-y-10 lg:col-span-5">
          {product.features.length > 0 && (
            <section>
              <h2 className="section-title">Features</h2>
              <ul className="mt-4 space-y-3">
                {product.features.map((f) => (
                  <li key={f} className="flex gap-3 leading-snug">
                    <Check className="mt-0.5 size-5 shrink-0 text-brand-red" />
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {product.business_types.length > 0 && (
            <section>
              <h2 className="text-lg font-bold">Suits these businesses</h2>
              <p className="mt-1 text-steel">{product.business_types.join(", ")}</p>
            </section>
          )}
        </div>
      </div>

      {product.videos && product.videos.length > 0 && (
        <section className="mt-12">
          <h2 className="section-title mb-5">See it working</h2>
          <VideoGallery videos={product.videos} />
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="section-title">More {product.category_name}</h2>
          <div className="mt-5 grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}

      {/* Phone and tablet action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-line bg-white px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden">
        <p className="min-w-0 flex-1 text-sm font-extrabold leading-tight tabular-nums xs:text-base">
          {product.price !== null ? formatINR(product.price) : "Price on request"}
          {product.price !== null && product.gst_rate !== null && (
            <span className="block text-xs font-medium text-muted">+ {product.gst_rate}% GST</span>
          )}
        </p>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ask on WhatsApp"
          className="btn btn-whatsapp min-h-12 px-3.5"
        >
          <MessageCircle className="size-5" />
        </a>
        <button
          type="button"
          onClick={() => addToCart(product, quantity)}
          className="btn btn-primary min-h-12 whitespace-nowrap px-4"
        >
          Add to enquiry
        </button>
      </div>
    </div>
  );
}
