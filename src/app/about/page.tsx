import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Photo from "@/components/Photo";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Sri Maha Industries makes commercial kitchen and food-processing machines in Paramathi Velur, Namakkal, Tamil Nadu.",
};

const PRACTICE = [
  {
    title: "How we build",
    text: "Stainless steel frames, balanced pulleys, heavy-duty grinding stones and chambers, and food-contact surfaces made for daily commercial work.",
  },
  {
    title: "What we check",
    text: "Motor load, electrical phase, safety guards and smooth discharge, on every machine, before it leaves Namakkal.",
  },
  {
    title: "How we help",
    text: "Advice on motor size, jali mesh, cleaning and maintenance, before and after you buy.",
  },
];

const LINEUP = [
  { src: "/catalogue/image2.jpeg", label: "Double stage wet grinder", href: "/products?category=instant-wet-grinders" },
  { src: "/catalogue/image21.png", label: "Tilting wet grinder", href: "/products?category=tilting-wet-grinders" },
  { src: "/catalogue/image31.jpeg", label: "Automatic phulka machine", href: "/products?category=roti-chapathi-machines" },
  { src: "/catalogue/image44.png", label: "Premium pulverizer", href: "/products?category=pulverizers" },
];

export default function AboutPage() {
  return (
    <>
      <section className="on-dark bg-charcoal text-white">
        <div className="shell grid gap-10 py-12 sm:py-16 md:grid-cols-[1fr_auto] md:items-center md:gap-16">
          <div>
            <h1 className="display text-3xl leading-tight sm:text-5xl sm:leading-[1.08]">
              Machines for people who cook for a living
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#d5d8dd]">
              Sri Maha Industries makes and supplies commercial kitchen and food-processing machinery
              from Paramathi Velur, in the Namakkal district of Tamil Nadu. Our customers are hotels,
              restaurants, caterers, flour mills, masala units, bakeries and poultry businesses.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/products" className="btn btn-primary">
                See our machines
              </Link>
              <Link href="/contact" className="btn btn-ghost-dark">
                Contact the factory
              </Link>
            </div>
          </div>
          <Image
            src="/brand/logo.png"
            alt="Sri Maha Industries logo"
            width={300}
            height={300}
            loading="eager"
            className="mx-auto size-52 md:size-72"
          />
        </div>
      </section>

      <section className="shell grid gap-8 py-12 sm:py-16 md:grid-cols-3 md:gap-10">
        {PRACTICE.map((p) => (
          <div key={p.title} className="border-t-2 border-charcoal pt-4">
            <h2 className="display text-xl">{p.title}</h2>
            <p className="mt-2 leading-relaxed text-steel">{p.text}</p>
          </div>
        ))}
      </section>

      <section className="border-t border-line bg-light-grey py-12 sm:py-16">
        <div className="shell">
          <h2 className="section-title">From our catalogue</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {LINEUP.map((m) => (
              <li key={m.src}>
                <Link
                  href={m.href}
                  className="group block h-full rounded-md border border-line bg-white hover:border-charcoal"
                >
                  <span className="relative block aspect-square">
                    <Photo src={m.src} alt="" sizes="(min-width: 1024px) 300px, 50vw" className="p-4" />
                  </span>
                  <span className="block border-t border-line p-3 font-bold leading-snug group-hover:text-brand-red sm:p-4">
                    {m.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
