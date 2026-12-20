"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";
import Photo from "./Photo";
import { Price } from "./ProductCard";
import QuantityStepper from "./QuantityStepper";
import Sheet, { SheetHeader } from "./Sheet";
import { useStore } from "./StoreProvider";

export default function QuickView({ product, onClose }: { product: Product; onClose: () => void }) {
  const { addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [active, setActive] = useState(0);
  const images = product.images.length
    ? product.images.map((i) => i.image_url)
    : ["/brand/logo.png"];

  return (
    <Sheet open onClose={onClose} side="center" label={`Quick view: ${product.name}`}>
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <SheetHeader title="Quick view" onClose={onClose} />
        <div className="grid gap-6 overflow-y-auto p-5 md:grid-cols-2">
          <div>
            <div className="relative aspect-[4/3] md:aspect-square">
              <Photo src={images[active]} alt={product.name} sizes="(min-width: 768px) 440px, 90vw" eager />
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Photo ${i + 1}`}
                    aria-pressed={i === active}
                    className="relative size-14 cursor-pointer rounded border border-line aria-pressed:border-2 aria-pressed:border-brand-red"
                  >
                    <Photo src={src} alt="" sizes="56px" className="p-1" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <h3 className="display text-xl leading-tight">{product.name}</h3>
            <Price product={product} className="mt-2 text-2xl" />
            {product.description && <p className="mt-3 text-muted">{product.description}</p>}
            <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
              {Object.entries(product.specs_json)
                .slice(0, 5)
                .map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 py-2">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
            </dl>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <QuantityStepper value={quantity} onChange={setQuantity} label="quantity" />
              <button
                type="button"
                onClick={() => {
                  onClose();
                  addToCart(product, quantity);
                }}
                className="btn btn-primary flex-1"
              >
                Add to enquiry
              </button>
            </div>
            <Link href={`/products/${product.slug}`} onClick={onClose} className="btn btn-outline mt-3">
              Full details
            </Link>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
