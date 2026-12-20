import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountsOff from "@/components/AccountsOff";
import AdminApp from "@/components/admin/AdminApp";
import { getSession } from "@/lib/auth";
import { CATALOGUE_ONLY } from "@/lib/site";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

/** Only admins get this page; customers go to their own account. */
export default async function AdminPage() {
  if (CATALOGUE_ONLY) return <AccountsOff />;
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/account");
  return <AdminApp mustChangePassword={session.mustChangePassword} />;
}
