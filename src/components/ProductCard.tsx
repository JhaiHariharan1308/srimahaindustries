"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Eye, GitCompare, Heart, MessageCircle } from "lucide-react";
import { buildSingleProductWhatsAppUrl, formatINR } from "@/lib/format";
import type { Product } from "@/lib/types";
import Photo from "./Photo";
import QuickView from "./QuickView";
import { useStore } from "./StoreProvider";

export function Price({ product, className = "" }: { product: Product; className?: string }) {
  if (product.price === null) return <p className={`font-bold ${className}`}>Price on request</p>;
  return (
    <p className={`font-extrabold tabular-nums ${className}`}>
      {formatINR(product.price)}
      {product.gst_rate !== null && (
        <span className="ml-1 whitespace-nowrap text-xs font-medium text-muted">
          + {product.gst_rate}% GST
        </span>
      )}
    </p>
  );
}

export default function ProductCard({
  product,
  layout = "grid",
  eager = false,
}: {
  product: Product;
  layout?: "grid" | "list";
  eager?: boolean;
}) {
  const { addToCart, toggleCompare, compareList, wishlistIds, toggleWishlist, settings } = useStore();
  const [quickView, setQuickView] = useState(false);

  const compared = compareList.some((p) => p.id === product.id);
  const saved = wishlistIds.includes(product.id);
  const list = layout === "list";
  const href = `/products/${product.slug}`;
  const tool = "icon-btn min-w-11 flex-1 border border-line hover:border-charcoal";

  return (
    <article
      className={`group flex min-w-0 rounded-md border border-line bg-white transition-shadow duration-200 hover:shadow-[0_6px_24px_-8px_rgb(24_27_32/0.28)] ${
        list ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      <div className={`relative ${list ? "sm:w-60 sm:shrink-0" : ""}`}>
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          className={`relative block aspect-square overflow-hidden rounded-t-md ${
            list ? "max-sm:aspect-[4/3] sm:h-full sm:rounded-l-md" : ""
          }`}
        >
          <Photo
            src={product.images[0]?.image_url || "/brand/logo.png"}
            alt=""
            sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
            eager={eager}
            className="p-3 transition-transform duration-300 group-hover:scale-[1.04] sm:p-5"
          />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={saved}
          aria-label={`Save ${product.name} to wishlist`}
          className={`icon-btn absolute right-1 top-1 rounded-full bg-white/90 ${
            saved ? "text-brand-red" : "text-muted hover:text-brand-red"
          }`}
        >
          <Heart className={`size-5 ${saved ? "fill-current" : ""}`} />
        </button>
        {!product.in_stock && (
          <span className="absolute bottom-2 left-2 rounded bg-charcoal px-2 py-1 text-xs font-semibold text-white">
            Ask for delivery time
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col border-t border-line p-3 sm:p-4 [.sm\:flex-row>&]:sm:border-l [.sm\:flex-row>&]:sm:border-t-0">
        <h3 className="text-[0.95rem] font-bold leading-snug sm:text-base">
          <Link href={href} className="line-clamp-3 hover:text-brand-red">
            {product.name}
          </Link>
        </h3>
        {list && product.description && (
          <p className="mt-2 line-clamp-2 max-w-prose text-sm text-muted">{product.description}</p>
        )}
        <dl className="mt-2 space-y-0.5 text-sm">
          {product.capacity && (
            <div>
              <dt className="inline text-muted">Capacity </dt>
              <dd className="inline font-medium">{product.capacity}</dd>
            </div>
          )}
          {product.motor_hp !== null && (
            <div>
              <dt className="inline text-muted">Motor </dt>
              <dd className="inline font-medium">{product.motor_hp} HP</dd>
            </div>
          )}
        </dl>

        <div className="mt-auto pt-3">
          <Price product={product} className="mb-3 text-base sm:text-lg" />
          <div className={`flex flex-col gap-2 ${list ? "sm:flex-row sm:items-center" : ""}`}>
            <button
              type="button"
              onClick={() => addToCart(product, 1)}
              aria-label={`Add ${product.name} to enquiry`}
              className="btn btn-primary px-3"
            >
              Add to enquiry
            </button>
            <div className={`flex max-sm:-mx-1 sm:gap-2 ${list ? "sm:w-44" : ""}`}>
              <button
                type="button"
                onClick={() => setQuickView(true)}
                title="Quick view"
                aria-label={`Quick view of ${product.name}`}
                className={tool}
              >
                <Eye className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(product)}
                aria-pressed={compared}
                title="Compare"
                aria-label={`Compare ${product.name}`}
                className={`${tool} ${compared ? "border-charcoal bg-charcoal text-white" : ""}`}
              >
                {compared ? <Check className="size-5" /> : <GitCompare className="size-5" />}
              </button>
              <a
                href={buildSingleProductWhatsAppUrl(settings.whatsapp_number, {
                  productName: product.name,
                  model: product.model,
                })}
                target="_blank"
                rel="noopener noreferrer"
                title="Ask on WhatsApp"
                aria-label={`Ask about ${product.name} on WhatsApp`}
                className={`${tool} text-whatsapp hover:border-whatsapp`}
              >
                <MessageCircle className="size-5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {quickView && <QuickView product={product} onClose={() => setQuickView(false)} />}
    </article>
  );
}
