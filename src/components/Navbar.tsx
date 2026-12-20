"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, GitCompare, Heart, Menu, Phone, Search, ShoppingBag, User, X } from "lucide-react";
import { formatPhone, telHref } from "@/lib/format";
import { CATALOGUE_ONLY } from "@/lib/site";
import Sheet from "./Sheet";
import { useStore } from "./StoreProvider";

type NavCategory = { name: string; slug: string };

const LINKS = [
  { href: "/products", label: "All machines" },
  { href: "/machine-finder", label: "Machine finder" },
  { href: "/compare", label: "Compare" },
  { href: "/videos", label: "Videos" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="flex min-h-11 shrink-0 items-center gap-2.5">
      <Image
        src="/brand/logo.png"
        alt=""
        width={52}
        height={52}
        loading="eager"
        className="size-11 sm:size-13"
      />
      <span className="display text-[0.95rem] uppercase leading-[1.05] sm:text-lg sm:leading-[1.05]">
        Sri Maha
        <span className="block text-brand-red">Industries</span>
      </span>
    </Link>
  );
}

function SearchForm({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  return (
    <form
      role="search"
      className="flex w-full"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("search") || "").trim();
        router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
        onDone?.();
      }}
    >
      <input
        type="search"
        name="search"
        aria-label="Search machines"
        placeholder="Search by machine, model or HP"
        autoFocus={autoFocus}
        className="field rounded-r-none"
      />
      <button type="submit" className="btn btn-dark rounded-l-none px-4" aria-label="Search">
        <Search className="size-5" />
      </button>
    </form>
  );
}

export default function Navbar({ categories }: { categories: NavCategory[] }) {
  const { cart, setIsCartOpen, compareList, wishlistIds, settings, user } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return null;

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const account = user
    ? user.role === "admin"
      ? { href: "/admin", label: "Admin panel" }
      : { href: "/account", label: "My account" }
    : { href: "/login", label: "Sign in" };
  const closeMenu = () => setMenuOpen(false);
  const current = (href: string) => (pathname.startsWith(href) ? "page" : undefined);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="shell flex h-16 items-center gap-1 sm:gap-2 lg:h-19 lg:gap-6">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="icon-btn -ml-2.5 hover:bg-light-grey lg:hidden"
        >
          <Menu className="size-6" />
        </button>

        <Brand />

        <div className="mx-auto hidden w-full min-w-0 max-w-lg lg:block">
          <SearchForm />
        </div>

        <div className="ml-auto flex items-center lg:ml-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-label={searchOpen ? "Close search" : "Search machines"}
            className="icon-btn hover:bg-light-grey lg:hidden"
          >
            {searchOpen ? <X className="size-5" /> : <Search className="size-5" />}
          </button>
          <Link
            href="/wishlist"
            aria-label={`Wishlist, ${wishlistIds.length} saved`}
            className="icon-btn hidden hover:bg-light-grey sm:inline-flex"
          >
            <Heart className="size-5" />
            {wishlistIds.length > 0 && (
              <span className="badge-count absolute right-0 top-0">{wishlistIds.length}</span>
            )}
          </Link>
          <Link
            href="/compare"
            aria-label={`Compare, ${compareList.length} selected`}
            className="icon-btn hidden hover:bg-light-grey sm:inline-flex"
          >
            <GitCompare className="size-5" />
            {compareList.length > 0 && (
              <span className="badge-count absolute right-0 top-0">{compareList.length}</span>
            )}
          </Link>
          {!CATALOGUE_ONLY && (
            <Link
              href={account.href}
              aria-label={account.label}
              title={account.label}
              className={`icon-btn hover:bg-light-grey max-[359px]:hidden ${user ? "text-brand-red" : ""}`}
            >
              <User className="size-5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open enquiry cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            className="btn btn-primary relative ml-1 px-3 sm:ml-2 sm:px-4"
          >
            <ShoppingBag className="size-5" />
            <span className="hidden whitespace-nowrap sm:inline">Enquiry cart</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-extrabold text-brand-red">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="shell pb-3 lg:hidden">
          <SearchForm autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      <div className="on-dark hidden bg-charcoal text-white lg:block">
        <nav aria-label="Main" className="shell flex items-center justify-between">
          <ul className="flex items-center gap-1 text-sm font-semibold">
            <li
              className="relative -ml-3"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
              onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setCatOpen(false)}
              onKeyDown={(e) => e.key === "Escape" && setCatOpen(false)}
            >
              <button
                type="button"
                aria-expanded={catOpen}
                onClick={() => setCatOpen(true)}
                className="flex min-h-11 cursor-pointer items-center gap-1.5 px-3 hover:bg-steel"
              >
                Categories
                <ChevronDown className={`size-4 transition-transform ${catOpen ? "rotate-180" : ""}`} />
              </button>
              {catOpen && (
                <ul className="absolute left-0 top-full grid w-[36rem] grid-cols-2 rounded-b-md border border-t-0 border-line bg-white p-2 text-charcoal shadow-xl [&_:focus-visible]:outline-brand-navy">
                  {categories.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/products?category=${c.slug}`}
                        onClick={() => setCatOpen(false)}
                        className="flex min-h-11 items-center rounded px-3 py-2 font-medium hover:bg-light-grey hover:text-brand-red"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={current(l.href)}
                  className="flex min-h-11 items-center border-b-3 border-t-3 border-transparent px-3 hover:bg-steel aria-[current=page]:border-b-brand-red"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <a
            href={telHref(settings.phone_primary)}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
          >
            <Phone className="size-4" />
            {formatPhone(settings.phone_primary)}
          </a>
        </nav>
      </div>

      <Sheet open={menuOpen} onClose={closeMenu} side="left" label="Menu">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <Brand onClick={closeMenu} />
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close menu"
              className="icon-btn hover:bg-light-grey"
            >
              <X className="size-6" />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
            <ul className="font-semibold">
              {[
                ...LINKS,
                { href: "/wishlist", label: `Wishlist (${wishlistIds.length})` },
                ...(CATALOGUE_ONLY ? [] : [account]),
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={closeMenu}
                    aria-current={current(l.href)}
                    className="flex min-h-12 items-center border-l-3 border-transparent px-3 text-base hover:bg-light-grey aria-[current=page]:border-brand-red aria-[current=page]:text-brand-red"
                  >
                    {l.label}
                    {l.href === "/compare" && compareList.length > 0 && ` (${compareList.length})`}
                  </Link>
                </li>
              ))}
            </ul>
            <h2 className="mt-4 border-t border-line px-3 pb-1 pt-4 text-sm font-semibold text-muted">
              Categories
            </h2>
            <ul>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/products?category=${c.slug}`}
                    onClick={closeMenu}
                    className="flex min-h-11 items-center px-3 hover:bg-light-grey"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <a
              href={telHref(settings.phone_primary)}
              className="btn btn-outline w-full"
            >
              <Phone className="size-4" />
              Call {formatPhone(settings.phone_primary)}
            </a>
          </div>
        </div>
      </Sheet>
    </header>
  );
}
