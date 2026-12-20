import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="shell py-20 text-center">
      <h1 className="display text-3xl sm:text-4xl">We could not find that page</h1>
      <p className="mx-auto mt-3 max-w-prose text-lg text-muted">
        The machine may have been removed from the catalogue, or the link may be wrong.
      </p>
      <Link href="/products" className="btn btn-primary mt-7">
        Browse machines
      </Link>
    </div>
  );
}
