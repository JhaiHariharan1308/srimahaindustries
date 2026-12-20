"use client";

import React, { useState } from "react";
import Image from "next/image";
import { whatsappUrl } from "@/lib/format";
import { isValidPhone, MIN_PASSWORD, PHONE_ERROR } from "@/lib/validate";
import { Field, Message, useAction } from "./admin/forms";
import { request } from "./admin/request";
import { useStore } from "./StoreProvider";

/** One sign-in for customers and staff. The server says which page the account opens. */
export default function LoginClient({ startWithNew }: { startWithNew: boolean }) {
  const { settings } = useStore();
  const [creating, setCreating] = useState(startWithNew);
  const { busy, result, run } = useAction();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    run(async () => {
      if (creating && !isValidPhone(body.mobile)) throw new Error(PHONE_ERROR);
      const { home } = await request<{ home: string }>(
        creating ? "/api/auth/register" : "/api/auth/login",
        "POST",
        body
      );
      // A full page load, so every part of the page knows who is signed in.
      window.location.assign(home);
    });
  };

  const choice =
    "min-h-12 cursor-pointer border-b-3 border-transparent font-semibold text-muted aria-pressed:border-brand-red aria-pressed:text-charcoal";

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <Image src="/brand/logo.png" alt="" width={88} height={88} className="mx-auto" />
      <h1 className="display mt-5 text-center text-2xl">
        {creating ? "Create your account" : "Sign in"}
      </h1>
      <div className="mt-6 rounded-md border border-line">
        <div className="grid grid-cols-2 border-b border-line">
          <button type="button" aria-pressed={!creating} onClick={() => setCreating(false)} className={choice}>
            Sign in
          </button>
          <button type="button" aria-pressed={creating} onClick={() => setCreating(true)} className={choice}>
            New customer
          </button>
        </div>
        <form key={String(creating)} onSubmit={submit} className="space-y-4 p-5 sm:p-6">
          {creating ? (
            <>
              <Field label="Your name">
                <input name="name" required maxLength={120} autoComplete="name" className="field" />
              </Field>
              <Field label="Mobile number" hint="You will sign in with this number.">
                <input name="mobile" type="tel" required maxLength={25} autoComplete="tel" className="field" />
              </Field>
              <Field label="Business name (optional)">
                <input name="businessName" maxLength={160} autoComplete="organization" className="field" />
              </Field>
              <Field label="City or district (optional)">
                <input name="city" maxLength={120} autoComplete="address-level2" className="field" />
              </Field>
              <Field label="Password" hint={`At least ${MIN_PASSWORD.customer} characters.`}>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD.customer}
                  autoComplete="new-password"
                  className="field"
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="Mobile number or user name">
                <input name="login" required maxLength={80} autoComplete="username" autoCapitalize="none" className="field" />
              </Field>
              <Field label="Password">
                <input name="password" type="password" required autoComplete="current-password" className="field" />
              </Field>
            </>
          )}
          <Message {...result} />
          <button type="submit" disabled={busy} className="btn btn-primary min-h-12 w-full">
            {busy ? "Please wait…" : creating ? "Create account" : "Sign in"}
          </button>
        </form>
      </div>
      {!creating && (
        <p className="mt-5 text-center text-sm">
          <a
            href={whatsappUrl(
              settings.whatsapp_number,
              "Hello Sri Maha Industries,\n\nI forgot the password for my website account. Please reset it."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-semibold underline"
          >
            Forgot your password? Ask us on WhatsApp
          </a>
        </p>
      )}
    </div>
  );
}
