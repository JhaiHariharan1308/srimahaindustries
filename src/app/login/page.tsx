import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountsOff from "@/components/AccountsOff";
import LoginClient from "@/components/LoginClient";
import { getSession, homeFor } from "@/lib/auth";
import { CATALOGUE_ONLY } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  if (CATALOGUE_ONLY) return <AccountsOff />;
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  return <LoginClient startWithNew={(await searchParams).new === "1"} />;
}
