"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Category, EnquiryRecord, Product, ProductVideo } from "@/lib/types";
import type { SiteSettings } from "../StoreProvider";
import CategoriesPanel from "./CategoriesPanel";
import EnquiriesPanel from "./EnquiriesPanel";
import { LoginForm, PasswordForm } from "./forms";
import OverviewPanel, { type AnalyticsData } from "./OverviewPanel";
import ProductsPanel from "./ProductsPanel";
import { messageOf, request } from "./request";
import SettingsPanel from "./SettingsPanel";
import VideosPanel from "./VideosPanel";

export interface AdminUser {
  username: string;
  fullName: string;
  mustChangePassword: boolean;
}

interface AdminData {
  analytics: AnalyticsData;
  enquiries: EnquiryRecord[];
  products: Product[];
  categories: Category[];
  videos: ProductVideo[];
  settings: SiteSettings;
}

const TABS = ["Enquiries", "Products", "Categories", "Videos", "Overview", "Settings"] as const;
type Tab = (typeof TABS)[number];

async function loadAll(): Promise<AdminData> {
  const [analytics, e, p, c, v, s] = await Promise.all([
    request<AnalyticsData>("/api/admin/analytics"),
    request<{ enquiries: EnquiryRecord[] }>("/api/enquiries"),
    request<{ products: Product[] }>("/api/products?includeInactive=1&limit=500&sort=newest"),
    request<{ categories: Category[] }>("/api/categories?includeInactive=1"),
    request<{ videos: ProductVideo[] }>("/api/videos?includeInactive=1"),
    request<{ settings: SiteSettings }>("/api/settings"),
  ]);
  return {
    analytics,
    enquiries: e.enquiries,
    products: p.products,
    categories: c.categories,
    videos: v.videos,
    settings: s.settings,
  };
}

export default function AdminApp() {
  const [user, setUser] = useState<AdminUser | null | undefined>(undefined);
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("Enquiries");

  const refresh = useCallback(
    () =>
      loadAll()
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((err) => setError(messageOf(err))),
    []
  );

  useEffect(() => {
    request<{ user: AdminUser | null }>("/api/admin/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  const ready = Boolean(user && !user.mustChangePassword);
  useEffect(() => {
    if (ready) refresh();
  }, [ready, refresh]);

  if (user === undefined) {
    return <p className="py-24 text-center text-muted">Loading…</p>;
  }

  if (!user || user.mustChangePassword) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <Image src="/brand/logo.png" alt="Sri Maha Industries" width={96} height={96} className="mx-auto" />
        <div className="mt-6 rounded-md border border-line p-6">
          {!user ? (
            <>
              <h1 className="display mb-5 text-2xl">Staff sign-in</h1>
              <LoginForm onDone={setUser} />
            </>
          ) : (
            <>
              <h1 className="display text-2xl">Choose a new password</h1>
              <p className="mb-5 mt-2 text-muted">
                This account still uses the password it was set up with. Change it to open the admin
                panel.
              </p>
              <PasswordForm onDone={() => setUser({ ...user, mustChangePassword: false })} />
            </>
          )}
        </div>
        <p className="mt-5 text-center">
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold underline">
            Back to the website
          </Link>
        </p>
      </div>
    );
  }

  const newCount = data?.analytics.newEnquiries ?? 0;

  return (
    <>
      <header className="on-dark sticky top-0 z-40 bg-charcoal text-white">
        <div className="shell flex items-center gap-3 py-2">
          <Image src="/brand/logo.png" alt="" width={44} height={44} />
          <p className="display min-w-0 flex-1 leading-tight">
            Sri Maha Industries
            <span className="block text-sm font-medium tracking-normal text-[#c9cdd3]">Admin</span>
          </p>
          <Link href="/" className="btn btn-ghost-dark hidden px-4 sm:inline-flex">
            View website
          </Link>
          <button
            type="button"
            className="btn btn-ghost-dark px-4"
            onClick={async () => {
              await request("/api/admin/logout", "POST").catch(() => {});
              setData(null);
              setUser(null);
            }}
          >
            Sign out
          </button>
        </div>
        <nav aria-label="Admin" className="no-scrollbar shell flex overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              aria-current={tab === t ? "page" : undefined}
              onClick={() => setTab(t)}
              className="flex min-h-12 shrink-0 cursor-pointer items-center gap-2 border-b-3 border-transparent px-3.5 text-sm font-semibold text-[#c9cdd3] hover:text-white focus-visible:-outline-offset-4 aria-[current=page]:border-brand-red aria-[current=page]:text-white sm:px-4"
            >
              {t}
              {t === "Enquiries" && newCount > 0 && <span className="badge-count">{newCount}</span>}
            </button>
          ))}
        </nav>
      </header>

      <div className="shell py-6 sm:py-8">
        {error && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-red-50 p-4">
            <p className="font-semibold text-brand-red-dark">{error}</p>
            <button type="button" onClick={refresh} className="btn btn-outline">
              Try again
            </button>
          </div>
        )}
        {!data ? (
          !error && <p className="py-16 text-center text-muted">Loading…</p>
        ) : (
          <>
            {tab === "Enquiries" && <EnquiriesPanel enquiries={data.enquiries} refresh={refresh} />}
            {tab === "Products" && (
              <ProductsPanel products={data.products} categories={data.categories} refresh={refresh} />
            )}
            {tab === "Categories" && <CategoriesPanel categories={data.categories} refresh={refresh} />}
            {tab === "Videos" && (
              <VideosPanel
                videos={data.videos}
                categories={data.categories}
                products={data.products}
                refresh={refresh}
              />
            )}
            {tab === "Overview" && <OverviewPanel analytics={data.analytics} />}
            {tab === "Settings" && <SettingsPanel settings={data.settings} refresh={refresh} />}
          </>
        )}
      </div>
    </>
  );
}
