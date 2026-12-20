import Link from "next/link";

/** Shown in place of sign-in, account and admin pages while the hosting has no database. */
export default function AccountsOff() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <h1 className="display text-2xl">Sign-in is not switched on yet</h1>
      <p className="mt-3 text-steel">
        You can use the whole catalogue and send enquiries by WhatsApp without an account.
      </p>
      <p className="mt-3 text-sm text-muted">
        For the website owner: connect a database in the hosting settings, as described in the README.
      </p>
      <Link href="/products" className="btn btn-primary mt-6">
        Browse machines
      </Link>
    </div>
  );
}
