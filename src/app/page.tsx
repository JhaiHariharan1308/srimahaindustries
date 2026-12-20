import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import CompareTheseButton from "@/components/CompareTheseButton";
import Photo from "@/components/Photo";
import ProductCard from "@/components/ProductCard";
import VideoGallery from "@/components/VideoGallery";
import { formatINR } from "@/lib/format";
import { getBestSellers, getCategories, getProducts, getVideos } from "@/lib/queries";
import { BRAND_VIDEO_URL, BUSINESS_TYPES, jsonLd } from "@/lib/site";

const FAQS = [
  {
    q: "How do I get a final price and GST invoice?",
    a: "Add the machines you need to the enquiry cart and send your details, or tap WhatsApp on any machine. We confirm the final price, GST and dispatch details in your quotation.",
  },
  {
    q: "Are machines available in single phase and three phase?",
    a: "Many wet grinders, ultra grinders, atta kneaders and pulverizers come in both. Each machine page lists its power connection, and the machine finder leaves out anything that will not run on yours.",
  },
  {
    q: "Why do some machines say “Price on request”?",
    a: "For heavy-duty machines such as large pulverizers, feed crushers and gravy machines, the price depends on the motor and chamber you choose. Add the machine to your enquiry and we will send the exact price.",
  },
  {
    q: "Can I visit the factory?",
    a: "Yes. We are on Bye Pass Road, Padamudipalayam, Paramathi Velur, Namakkal 638182. Call before you come so the machine you want to see is ready.",
  },
];

export default function HomePage() {
  const categories = getCategories();
  const { total } = getProducts({ limit: 1 });
  const { products: cheapest } = getProducts({ sort: "price_asc", limit: 1 });
  const { products: featured } = getProducts({ featured: true, limit: 8 });
  const { products: sample } = getProducts({
    category: "instant-wet-grinders",
    search: "irg standard",
    sort: "price_asc",
    limit: 3,
  });
  const bestSellers = getBestSellers(4);
  const videos = getVideos().filter((v) => v.video_url !== BRAND_VIDEO_URL);

  const sampleRows: Array<[string, (p: (typeof sample)[number]) => string]> = [
    ["Output", (p) => p.capacity || "Not listed"],
    ["Motor", (p) => (p.motor_hp !== null ? `${p.motor_hp} HP` : "Not listed")],
    ["Chamber", (p) => p.chamber_size || "Not listed"],
    ["Price before GST", (p) => (p.price !== null ? formatINR(p.price) : "On request")],
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />

      <section className="on-dark bg-charcoal text-white">
        <div className="shell grid items-center gap-12 py-14 sm:py-20 md:grid-cols-[1fr_auto] lg:gap-20 lg:py-24">
          <div className="min-w-0">
            <h1 className="display text-[2rem] leading-[1.08] sm:text-5xl xl:text-[3.5rem]">
              Commercial kitchen machines, made in Paramathi Velur
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#d5d8dd]">
              Wet grinders, pulverizers, roti machines, atta kneaders and more for hotels, caterers
              and food businesses. Check prices, compare models and ask for one quotation.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row md:max-lg:flex-col md:max-lg:items-start">
              <Link href="/products" className="btn btn-primary min-h-13 px-7 text-base">
                See all {total} machines
              </Link>
              <Link href="/machine-finder" className="btn btn-ghost-dark min-h-13 px-7 text-base">
                Find the right machine
              </Link>
            </div>
            {cheapest[0]?.price != null && (
              <p className="mt-6 text-sm text-[#b4b9c1]">
                {categories.length} categories, with prices from {formatINR(cheapest[0].price)} plus GST
              </p>
            )}
          </div>
          {/* The header already shows the logo on phones, so it is left out there. */}
          <Image
            src="/brand/logo.png"
            alt="Sri Maha Industries, Paramathi Velur"
            width={512}
            height={512}
            sizes="(min-width: 1280px) 416px, (min-width: 1024px) 352px, 240px"
            loading="eager"
            className="hidden size-60 md:block lg:size-88 xl:size-104"
          />
        </div>
      </section>

      <section className="shell py-12 sm:py-16">
        <h2 className="section-title">What do you need to make?</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/products?category=${c.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white hover:border-charcoal"
              >
                <span className="relative block aspect-[4/3]">
                  <Photo
                    src={c.image_url || "/brand/logo.png"}
                    alt=""
                    sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
                    className="p-3 transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </span>
                <span className="flex flex-1 flex-col justify-between gap-1 border-t border-line p-3 sm:p-4">
                  <span className="font-bold leading-snug group-hover:text-brand-red">{c.name}</span>
                  <span className="text-sm text-muted">
                    {c.product_count} {c.product_count === 1 ? "machine" : "machines"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/products"
              className="on-dark flex h-full min-h-32 flex-col justify-between rounded-md bg-charcoal p-4 text-white hover:bg-black"
            >
              <ArrowRight className="size-7 text-white" />
              <span className="display text-lg leading-tight">Browse the full catalogue</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="border-y border-line bg-light-grey py-12 sm:py-16">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="section-title">Featured machines</h2>
            <Link href="/products" className="btn btn-outline">
              See all machines
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {bestSellers.length >= 3 && (
        <section className="shell py-12 sm:py-16">
          <h2 className="section-title">Most ordered</h2>
          <div className="mt-6 grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section className="on-dark bg-charcoal py-12 text-white sm:py-16">
        <div className="shell grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <h2 className="section-title">Not sure which machine fits?</h2>
            <p className="mt-3 max-w-md leading-relaxed text-[#d5d8dd]">
              Start with your business. Four more questions on machine type, output, budget and power
              connection narrow the catalogue to a short list.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-2 xs:grid-cols-2 lg:col-span-7">
            {BUSINESS_TYPES.map((b) => (
              <li key={b}>
                <Link
                  href={`/machine-finder?business=${encodeURIComponent(b)}`}
                  className="group flex min-h-13 items-center justify-between gap-3 rounded-md border border-white/30 px-4 py-2 font-semibold leading-snug hover:border-white hover:bg-white hover:text-charcoal"
                >
                  {b}
                  <ArrowRight className="size-4 shrink-0 group-hover:text-brand-red" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {sample.length > 1 && (
        <section className="shell py-12 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="section-title">Compare machines side by side</h2>
              <p className="mt-3 leading-relaxed text-muted">
                Pick up to three machines and see their output, motor, size and price in one table.
                Here are three of our instant wet grinders.
              </p>
              <div className="mt-6">
                <CompareTheseButton products={sample} />
              </div>
            </div>
            <div className="lg:col-span-8">
              <table className="w-full table-fixed text-left text-sm sm:text-base">
                <thead>
                  <tr className="border-b-2 border-charcoal align-bottom">
                    <th scope="col" className="w-[24%] py-3 pr-2">
                      <span className="sr-only">Specification</span>
                    </th>
                    {sample.map((p) => (
                      <th key={p.id} scope="col" className="px-1.5 py-3 font-bold leading-snug sm:px-3">
                        <span className="relative mx-auto mb-3 block aspect-square max-w-36">
                          <Photo src={p.images[0]?.image_url || "/brand/logo.png"} alt="" sizes="150px" />
                        </span>
                        <Link href={`/products/${p.slug}`} className="hover:text-brand-red">
                          IRG {p.chamber_size || p.model}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sampleRows.map(([label, get]) => (
                    <tr key={label} className="border-b border-line">
                      <th scope="row" className="py-3 pr-2 font-medium text-muted">
                        {label}
                      </th>
                      {sample.map((p) => (
                        <td key={p.id} className="px-1.5 py-3 font-semibold tabular-nums sm:px-3">
                          {get(p)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section className="border-t border-line py-12 sm:py-16">
          <div className="shell">
            <h2 className="section-title mb-6">See the machines working</h2>
            <VideoGallery videos={videos.slice(0, 6)} />
          </div>
        </section>
      )}

      <section className="border-y border-line bg-light-grey py-12 sm:py-16">
        <div className="shell grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-14">
          <div className="grid grid-cols-2 gap-3">
            {["/catalogue/image31.jpeg", "/catalogue/image2.jpeg", "/catalogue/image29.png", "/catalogue/image21.png"].map(
              (src) => (
                <div key={src} className="relative aspect-[4/3] rounded-md border border-line bg-white">
                  <Photo src={src} alt="" sizes="(min-width: 1024px) 320px, 50vw" className="p-3" />
                </div>
              )
            )}
          </div>
          <div>
            <h2 className="section-title">Built in our own workshop</h2>
            <div className="mt-4 max-w-prose space-y-4 leading-relaxed text-steel">
              <p>
                Sri Maha Industries makes and supplies machines for hotels, restaurants, caterers,
                flour mills, masala units, bakeries and poultry businesses.
              </p>
              <p>
                Each machine is checked under motor load, aligned and inspected for safety guards
                before dispatch. Our team can also advise you on single or three phase power, jali
                sizes, cleaning and maintenance.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/about" className="btn btn-dark">
                About us
              </Link>
              <Link href="/contact" className="btn btn-outline">
                Visit or call us
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="shell grid gap-6 py-12 sm:py-16 lg:grid-cols-12">
        <h2 className="section-title lg:col-span-4">Common questions</h2>
        <div className="divide-y divide-line border-y border-line lg:col-span-8">
          {FAQS.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-bold leading-snug hover:text-brand-red [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus className="size-5 shrink-0 text-brand-red transition-transform group-open:rotate-45" />
              </summary>
              <p className="max-w-prose pb-5 leading-relaxed text-steel">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
