import type { Metadata } from "next";
import Link from "next/link";
import AdminApp from "@/components/admin/AdminApp";
import { CATALOGUE_ONLY } from "@/lib/site";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  if (CATALOGUE_ONLY) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <h1 className="display text-2xl">The admin panel is off on this hosting</h1>
        <p className="mt-3 text-steel">
          Vercel cannot keep the website&apos;s database, so changes made here would be lost.
          Customer enquiries go to your WhatsApp. To use the admin panel online, host the website
          with a permanent disk, as described in the README.
        </p>
        <Link href="/" className="btn btn-primary mt-6">
          Back to the website
        </Link>
      </div>
    );
  }
  return <AdminApp />;
}
