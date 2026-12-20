"use client";

import React, { useState } from "react";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/format";
import EnquiryForm, { type EnquiryDetails } from "./EnquiryForm";
import { useStore } from "./StoreProvider";

export default function ContactForm() {
  const { settings } = useStore();
  const [code, setCode] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const done = (savedCode: string, d: EnquiryDetails) => {
    if (savedCode) return setCode(savedCode);
    const lines = [
      "Hello Sri Maha Industries,",
      d.notes,
      [`Name: ${d.customerName}`, `Mobile: ${d.mobile}`, d.city && `City: ${d.city}`, d.businessName && `Business: ${d.businessName}`]
        .filter(Boolean)
        .join("\n"),
    ];
    setWhatsapp(whatsappUrl(settings.whatsapp_number, lines.join("\n\n")));
  };

  return (
    <section className="rounded-md border border-line bg-light-grey p-5 sm:p-8">
      {whatsapp ? (
        <div role="status" className="py-8 text-center">
          <MessageCircle className="mx-auto size-14 text-whatsapp" />
          <h2 className="display mt-4 text-2xl">One step left</h2>
          <p className="mt-2 text-steel">We receive your message when you press send in WhatsApp.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <MessageCircle className="size-5" />
              Send on WhatsApp
            </a>
            <button type="button" onClick={() => setWhatsapp("")} className="btn btn-outline">
              Write again
            </button>
          </div>
        </div>
      ) : code ? (
        <div role="status" className="py-8 text-center">
          <CheckCircle2 className="mx-auto size-14 text-whatsapp" />
          <h2 className="display mt-4 text-2xl">We have your message</h2>
          <p className="mt-2 text-steel">
            Your reference is <strong className="tabular-nums">{code}</strong>.
          </p>
          <button type="button" onClick={() => setCode("")} className="btn btn-outline mt-6">
            Send another message
          </button>
        </div>
      ) : (
        <>
          <h2 className="display mb-5 text-2xl">Send a message</h2>
          <EnquiryForm kind="message" onSuccess={done} />
        </>
      )}
    </section>
  );
}
