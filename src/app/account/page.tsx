import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountPassword, SignOutButton } from "@/components/AccountActions";
import AccountsOff from "@/components/AccountsOff";
import { getSession } from "@/lib/auth";
import { formatINR, formatIST, formatPhone } from "@/lib/format";
import { getUserEnquiries } from "@/lib/queries";
import { CATALOGUE_ONLY } from "@/lib/site";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  if (CATALOGUE_ONLY) return <AccountsOff />;
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");

  if (user.mustChangePassword) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="display text-2xl">Choose a new password</h1>
        <p className="mb-5 mt-2 text-muted">
          You signed in with a one-time password. Choose your own to open your account.
        </p>
        <AccountPassword reload />
      </div>
    );
  }

  const enquiries = getUserEnquiries(user.id);
  const details = [
    ["Mobile", formatPhone(user.mobile)],
    ["Business", user.businessName],
    ["City", user.city],
  ].filter(([, v]) => v);

  return (
    <div className="shell py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display min-w-0 break-words text-3xl leading-tight sm:text-4xl">{user.name}</h1>
        <SignOutButton />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
        <section className="min-w-0">
          <h2 className="section-title">My enquiries</h2>
          {enquiries.length === 0 ? (
            <div className="mt-5 rounded-md bg-light-grey px-5 py-12 text-center">
              <p className="text-muted">
                Enquiries you send while signed in appear here with their status.
              </p>
              <Link href="/products" className="btn btn-primary mt-5">
                Browse machines
              </Link>
            </div>
          ) : (
            <ul className="mt-5 space-y-4">
              {enquiries.map((e) => (
                <li key={e.id} className="rounded-md border border-line">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-light-grey px-4 py-3">
                    <div>
                      <h3 className="font-bold tabular-nums">{e.enquiry_code}</h3>
                      <p className="text-sm text-muted">{formatIST(e.created_at)}</p>
                    </div>
                    <p className="rounded bg-charcoal px-2.5 py-1 text-sm font-semibold text-white">
                      {e.status}
                    </p>
                  </div>
                  <div className="p-4 tabular-nums">
                    {e.items.length > 0 ? (
                      <ul className="space-y-2">
                        {e.items.map((i) => (
                          <li key={i.id} className="flex justify-between gap-4">
                            <span className="min-w-0">
                              {i.quantity} × {i.product_name}
                            </span>
                            <span className="shrink-0 font-semibold">
                              {i.unit_price !== null ? formatINR(i.unit_price * i.quantity) : "On request"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{e.notes}</p>
                    )}
                    {e.subtotal !== null && (
                      <p className="mt-3 border-t border-line pt-3 text-right">
                        {formatINR(e.subtotal)} + {formatINR(e.gst_total ?? 0)} GST ={" "}
                        <strong>{formatINR(e.subtotal + (e.gst_total ?? 0))}</strong>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-10">
          <section>
            <h2 className="section-title">My details</h2>
            <dl className="mt-4 space-y-2">
              {details.map(([k, v]) => (
                <div key={k} className="flex gap-4">
                  <dt className="w-20 shrink-0 text-muted">{k}</dt>
                  <dd className="min-w-0 break-words font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2 className="section-title mb-4">Password</h2>
            <AccountPassword />
          </section>
        </div>
      </div>
    </div>
  );
}
