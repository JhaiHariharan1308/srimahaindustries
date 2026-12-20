"use client";

import React from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import { useStore } from "./StoreProvider";

export default function WishlistClient({ products }: { products: Product[] }) {
  const { wishlistIds } = useStore();
  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="shell py-8 sm:py-12">
      <h1 className="display text-3xl leading-tight sm:text-4xl">Wishlist</h1>
      {saved.length === 0 ? (
        <div className="mt-4">
          <p className="max-w-prose text-muted">
            Nothing saved yet. Tap the heart on a machine to keep it here for later.
          </p>
          <Link href="/products" className="btn btn-primary mt-5">
            Browse machines
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
