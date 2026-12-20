import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/products", "/machine-finder", "/compare", "/videos", "/about", "/contact"].map((p) => ({
      url: `${SITE_URL}${p}`,
    })),
    ...getCategories().map((c) => ({ url: `${SITE_URL}/products?category=${c.slug}` })),
    ...getProducts({ limit: 500 }).products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}` })),
  ];
}
