import type { Metadata } from "next";
import WishlistClient from "@/components/WishlistClient";
import { getProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return <WishlistClient products={getProducts({ limit: 500 }).products} />;
}
