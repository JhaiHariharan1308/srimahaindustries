"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { useStore } from "./StoreProvider";

export default function CompareTheseButton({ products }: { products: Product[] }) {
  const { clearCompare, toggleCompare } = useStore();
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-dark"
      onClick={() => {
        clearCompare();
        products.forEach(toggleCompare);
        router.push("/compare");
      }}
    >
      Open this comparison
    </button>
  );
}
