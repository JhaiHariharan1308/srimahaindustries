"use client";

import React from "react";
import { MIN_PASSWORD } from "@/lib/validate";
import { PasswordForm } from "./admin/forms";
import { request } from "./admin/request";

export async function signOut() {
  await request("/api/auth/logout", "POST").catch(() => {});
  // A full page load, so nothing of the account stays on screen.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

export function SignOutButton() {
  return (
    <button type="button" onClick={signOut} className="btn btn-outline">
      Sign out
    </button>
  );
}

export function AccountPassword({ reload = false }: { reload?: boolean }) {
  return (
    <PasswordForm
      min={MIN_PASSWORD.customer}
      onDone={reload ? () => window.location.reload() : undefined}
    />
  );
}
