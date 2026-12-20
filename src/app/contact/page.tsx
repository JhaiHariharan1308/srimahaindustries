import type { Metadata } from "next";
import { MessageCircle, Phone } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import { formatPhone, telHref, whatsappUrl } from "@/lib/format";
import { getSiteSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Call, WhatsApp or write to Sri Maha Industries in Padamudipalayam, Paramathi Velur, Namakkal 638182.",
};

export default function ContactPage() {
  const s = getSiteSettings();
  const phones = [s.phone_primary, s.phone_secondary].filter(Boolean);
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    "Padamudipalayam, Paramathi Velur, Namakkal, Tamil Nadu 638182"
  )}`;

  return (
    <div className="shell grid gap-10 py-8 sm:py-12 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <h1 className="display text-3xl leading-tight sm:text-4xl">Talk to us</h1>
        <p className="mt-3 max-w-prose text-lg leading-relaxed text-steel">
          Ask about a machine, a price or a factory visit. Calling or WhatsApp is the quickest way to
          reach us.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          {phones.map((p) => (
            <a key={p} href={telHref(p)} className="btn btn-dark min-h-13 text-base">
              <Phone className="size-5" />
              Call {formatPhone(p)}
            </a>
          ))}
          <a
            href={whatsappUrl(s.whatsapp_number, "Hello Sri Maha Industries,\n\nI have a question about your machinery.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp min-h-13 text-base"
          >
            <MessageCircle className="size-5" />
            Chat on WhatsApp
          </a>
        </div>
        <dl className="mt-8 space-y-5 border-t border-line pt-6">
          <div>
            <dt className="font-bold">Factory and office</dt>
            <dd className="mt-1 max-w-sm leading-relaxed text-steel">{s.address}</dd>
            <dd>
              <a
                href={map}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center font-semibold text-brand-red underline"
              >
                Open in Google Maps
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-bold">Email</dt>
            <dd>
              <a
                href={`mailto:${s.email}`}
                className="inline-flex min-h-11 items-center break-all font-semibold text-brand-red underline"
              >
                {s.email}
              </a>
            </dd>
          </div>
        </dl>
      </div>
      <div className="lg:col-span-7">
        <ContactForm />
      </div>
    </div>
  );
}
