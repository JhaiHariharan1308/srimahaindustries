"use client";

import React, { useId, useState } from "react";
import { formatPhone } from "@/lib/format";
import { CATALOGUE_ONLY } from "@/lib/site";
import { isValidPhone, PHONE_ERROR } from "@/lib/validate";
import { useStore } from "./StoreProvider";

export interface EnquiryDetails {
  customerName: string;
  mobile: string;
  whatsapp: string;
  businessName: string;
  city: string;
  notes: string;
}

type Errors = Partial<Record<keyof EnquiryDetails, string>>;

/** Customer details, used for quotation requests and for the contact page. */
export default function EnquiryForm({
  kind,
  items = [],
  onSuccess,
}: {
  kind: "quotation" | "message";
  items?: Array<{ productId: number; quantity: number }>;
  /** The code is empty when nothing was saved and the customer finishes in WhatsApp. */
  onSuccess: (enquiryCode: string, details: EnquiryDetails) => void;
}) {
  const id = useId();
  const { user } = useStore();
  // A signed-in customer does not have to type their details again.
  const known: Partial<EnquiryDetails> =
    user?.role === "customer"
      ? {
          customerName: user.name,
          mobile: formatPhone(user.mobile),
          businessName: user.businessName,
          city: user.city,
        }
      : {};
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (k: string) => String(data.get(k) || "").trim();
    const details: EnquiryDetails = {
      customerName: value("customerName"),
      mobile: value("mobile"),
      whatsapp: value("whatsapp"),
      businessName: value("businessName"),
      city: value("city"),
      notes: value("notes"),
    };

    const next: Errors = {};
    if (!details.customerName) next.customerName = "Enter your name.";
    if (!isValidPhone(details.mobile)) next.mobile = PHONE_ERROR;
    if (details.whatsapp && !isValidPhone(details.whatsapp)) {
      next.whatsapp = "Enter a valid WhatsApp number, or leave it empty.";
    }
    if (kind === "message" && !details.notes) next.notes = "Tell us how we can help.";
    setErrors(next);
    setFormError("");
    const firstBad = Object.keys(next)[0];
    if (firstBad) {
      (form.elements.namedItem(firstBad) as HTMLElement | null)?.focus();
      return;
    }

    if (CATALOGUE_ONLY) {
      onSuccess("", details);
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, type: kind, items }),
      });
      const result = await res.json();
      if (!res.ok) setFormError(result.error || "Your enquiry could not be sent.");
      else onSuccess(result.enquiryCode, details);
    } catch {
      setFormError("No connection. Check your internet and try again.");
    } finally {
      setSending(false);
    }
  };

  const field = (
    name: keyof EnquiryDetails,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {}
  ) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="label">
        {label}
        {!props.required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <input
        id={`${id}-${name}`}
        name={name}
        defaultValue={known[name]}
        className="field"
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
        {...props}
      />
      {errors[name] && (
        <p id={`${id}-${name}-error`} className="mt-1 text-sm font-medium text-brand-red">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("customerName", "Name", { required: true, autoComplete: "name", maxLength: 120 })}
        {field("mobile", "Mobile number", {
          required: true,
          type: "tel",
          autoComplete: "tel",
          maxLength: 25,
        })}
        {kind === "quotation" &&
          field("whatsapp", "WhatsApp, if different", { type: "tel", maxLength: 25 })}
        {field("city", "City or district", { autoComplete: "address-level2", maxLength: 120 })}
        <div className={kind === "quotation" ? "sm:col-span-2" : ""}>
          {field("businessName", "Business name", { autoComplete: "organization", maxLength: 160 })}
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-notes`} className="label">
          {kind === "message" ? (
            "Message"
          ) : (
            <>
              Notes<span className="font-normal text-muted"> (optional)</span>
            </>
          )}
        </label>
        <textarea
          id={`${id}-notes`}
          name="notes"
          rows={kind === "message" ? 5 : 3}
          maxLength={2000}
          placeholder={
            kind === "message" ? undefined : "Single or three phase, delivery place, anything else"
          }
          className="field"
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? `${id}-notes-error` : undefined}
        />
        {errors.notes && (
          <p id={`${id}-notes-error`} className="mt-1 text-sm font-medium text-brand-red">
            {errors.notes}
          </p>
        )}
      </div>
      {formError && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm font-semibold text-brand-red-dark">
          {formError}
        </p>
      )}
      <button type="submit" disabled={sending} className="btn btn-primary min-h-13 w-full text-base">
        {CATALOGUE_ONLY
          ? "Continue to WhatsApp"
          : sending
            ? "Sending…"
            : kind === "message"
              ? "Send message"
              : "Request quotation"}
      </button>
    </form>
  );
}
