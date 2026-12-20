"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatPhone, telHref } from "@/lib/format";
import { CATALOGUE_ONLY } from "@/lib/site";
import { useStore } from "./StoreProvider";

const PAGES = [
  ["/products", "All machines"],
  ["/machine-finder", "Machine finder"],
  ["/compare", "Compare machines"],
  ["/videos", "Videos"],
  ["/wishlist", "Wishlist"],
  ["/about", "About us"],
  ["/contact", "Contact"],
];

export default function Footer({ categories }: { categories: { name: string; slug: string }[] }) {
  const { settings, user } = useStore();
  if (usePathname().startsWith("/admin")) return null;
  const link = "inline-flex min-h-11 min-w-11 items-center hover:text-white hover:underline lg:min-h-9";
  const phones = [settings.phone_primary, settings.phone_secondary].filter(Boolean);

  return (
    <footer className="on-dark mt-auto bg-charcoal pb-24 text-[#c9cdd3] sm:pb-20">
      <div className="shell grid gap-x-8 gap-y-10 py-12 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-4">
            <Image src="/brand/logo.png" alt="Sri Maha Industries logo" width={88} height={88} />
            <p className="display text-xl uppercase leading-none text-white">
              Sri Maha
              <br />
              Industries
            </p>
          </div>
          <address className="mt-5 max-w-sm not-italic leading-relaxed">
            <p>{settings.address}</p>
            <p className="mt-2 flex flex-wrap gap-x-4">
              {phones.map((p) => (
                <a key={p} href={telHref(p)} className={`${link} font-semibold text-white`}>
                  {formatPhone(p)}
                </a>
              ))}
            </p>
            <a href={`mailto:${settings.email}`} className={`${link} break-all`}>
              {settings.email}
            </a>
          </address>
        </div>

        <nav aria-label="Categories" className="lg:col-span-5">
          <h2 className="font-bold text-white">Machines</h2>
          <ul className="mt-3 grid gap-x-6 text-sm sm:grid-cols-2">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/products?category=${c.slug}`} className={link}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Footer" className="lg:col-span-3">
          <h2 className="font-bold text-white">Website</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 text-sm lg:grid-cols-1">
            {PAGES.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="shell">
        <div className="flex flex-col gap-x-8 gap-y-2 border-t border-white/15 pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Sri Maha Industries. Prices are for reference. We confirm the
          final price in your quotation.
        </p>
        {!CATALOGUE_ONLY && (
          <Link
            href={user ? (user.role === "admin" ? "/admin" : "/account") : "/login"}
            className={`${link} shrink-0`}
          >
            {user ? (user.role === "admin" ? "Admin panel" : "My account") : "Sign in"}
          </Link>
        )}
        </div>
      </div>
    </footer>
  );
}
