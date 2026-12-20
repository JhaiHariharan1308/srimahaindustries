"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { SiteSettings } from "../StoreProvider";
import { Field, Message, PasswordForm, useAction } from "./forms";
import { request } from "./request";

export default function SettingsPanel({
  settings,
  refresh,
}: {
  settings: SiteSettings;
  refresh: () => Promise<void>;
}) {
  const { busy, result, run } = useAction();
  const router = useRouter();

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section>
        <h1 className="section-title mb-5">Contact details</h1>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              await request("/api/settings", "PATCH", body);
              await refresh();
              router.refresh();
              return "Saved. The website now shows these details.";
            });
          }}
        >
          <Field label="WhatsApp number" hint="For example +91 97892 33102.">
            <input name="whatsapp_number" type="tel" required defaultValue={settings.whatsapp_number} className="field" />
          </Field>
          <Field label="Main phone">
            <input name="phone_primary" type="tel" required defaultValue={settings.phone_primary} className="field" />
          </Field>
          <Field label="Second phone">
            <input name="phone_secondary" type="tel" defaultValue={settings.phone_secondary} className="field" />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required defaultValue={settings.email} className="field" />
          </Field>
          <Field label="Address">
            <textarea name="address" rows={3} required defaultValue={settings.address} className="field" />
          </Field>
          <Message {...result} />
          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy ? "Saving…" : "Save details"}
          </button>
        </form>
      </section>
      <section>
        <h2 className="section-title mb-5">Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
