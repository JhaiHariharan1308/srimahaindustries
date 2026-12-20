"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import EnquiryForm from "./EnquiryForm";

export default function ContactForm() {
  const [code, setCode] = useState("");

  return (
    <section className="rounded-md border border-line bg-light-grey p-5 sm:p-8">
      {code ? (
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
          <EnquiryForm kind="message" onSuccess={setCode} />
        </>
      )}
    </section>
  );
}
