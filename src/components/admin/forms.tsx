"use client";

import React, { useId, useState } from "react";
import { MIN_PASSWORD } from "@/lib/validate";
import { messageOf, request } from "./request";

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactElement<{ id?: string; "aria-describedby"?: string }>;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {React.cloneElement(children, { id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Message({ ok, text }: { ok?: boolean; text: string }) {
  if (!text) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-md p-3 text-sm font-semibold ${
        ok ? "bg-green-50 text-whatsapp-dark" : "bg-red-50 text-brand-red-dark"
      }`}
    >
      {text}
    </p>
  );
}

/** Tracks the busy state and the outcome of a save. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState({ ok: true, text: "" });
  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setResult({ ok: true, text: "" });
    try {
      setResult({ ok: true, text: (await fn()) || "" });
      return true;
    } catch (err) {
      setResult({ ok: false, text: messageOf(err) });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, result, run };
}

export function PasswordForm({
  onDone,
  min = MIN_PASSWORD.admin,
}: {
  onDone?: () => void;
  min?: number;
}) {
  const { busy, result, run } = useAction();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const form = new FormData(el);
        run(async () => {
          if (form.get("next") !== form.get("repeat")) {
            throw new Error("The two new passwords are not the same.");
          }
          await request("/api/auth/password", "POST", {
            current: form.get("current"),
            next: form.get("next"),
          });
          el.reset();
          onDone?.();
          return "Password changed. Other devices have been signed out.";
        });
      }}
    >
      <Field label="Current password">
        <input name="current" type="password" required autoComplete="current-password" className="field" />
      </Field>
      <Field label="New password" hint={`At least ${min} characters.`}>
        <input name="next" type="password" required minLength={min} autoComplete="new-password" className="field" />
      </Field>
      <Field label="Repeat new password">
        <input name="repeat" type="password" required minLength={min} autoComplete="new-password" className="field" />
      </Field>
      <Message {...result} />
      <button type="submit" disabled={busy} className="btn btn-primary">
        {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
