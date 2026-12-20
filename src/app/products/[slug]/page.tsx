import React, { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductDetailClient from "@/components/ProductDetailClient";
import { getProductBySlug } from "@/lib/queries";
import { jsonLd, SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

/** Shared by the metadata and the page, so each visit is read and counted once. */
const load = cache((slug: string) => getProductBySlug(slug, true));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = load((await params).slug);
  if (!data) return { title: "Machine not found" };
  const { product } = data;
  return {
    title: product.name,
    description: product.description || `${product.name} from ${SITE_NAME}, Namakkal.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.description || undefined,
      images: product.images[0] ? [product.images[0].image_url] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const data = load((await params).slug);
  if (!data) notFound();
  const { product, related } = data;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            sku: product.model,
            description: product.description || product.name,
            image: product.images.map((i) => `${SITE_URL}${i.image_url}`),
            brand: { "@type": "Brand", name: SITE_NAME },
            ...(product.price !== null && {
              offers: {
                "@type": "Offer",
                url: `${SITE_URL}/products/${product.slug}`,
                priceCurrency: "INR",
                price: product.price,
                availability: product.in_stock
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
              },
            }),
          }),
        }}
      />
      <ProductDetailClient key={product.id} product={product} related={related} />
    </>
  );
}
