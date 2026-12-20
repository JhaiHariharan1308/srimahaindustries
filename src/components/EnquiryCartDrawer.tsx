"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle, Trash2 } from "lucide-react";
import { buildMultiProductWhatsAppUrl, formatINR } from "@/lib/format";
import EnquiryForm from "./EnquiryForm";
import Photo from "./Photo";
import PriceSummary from "./PriceSummary";
import QuantityStepper from "./QuantityStepper";
import Sheet, { SheetHeader } from "./Sheet";
import { useStore } from "./StoreProvider";

export default function EnquiryCartDrawer() {
  const { cart, isCartOpen, setIsCartOpen, updateCartQty, removeFromCart, clearCart, settings, user } =
    useStore();
  const [sent, setSent] = useState<{ code: string; whatsapp: string } | null>(null);

  const close = () => {
    setIsCartOpen(false);
    setSent(null);
  };

  return (
    <Sheet open={isCartOpen} onClose={close} side="right" label="Enquiry cart">
      <div className="flex h-full flex-col">
        <SheetHeader title="Enquiry cart" onClose={close} />
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
          {sent && !sent.code ? (
            <div role="status" className="space-y-5 py-6 text-center">
              <MessageCircle className="mx-auto size-14 text-whatsapp" />
              <div>
                <h3 className="display text-xl">One step left</h3>
                <p className="mt-1 text-muted">
                  Your list is ready. We receive it when you press send in WhatsApp.
                </p>
              </div>
              <a
                href={sent.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp min-h-13 w-full text-base"
              >
                <MessageCircle className="size-5" />
                Send on WhatsApp
              </a>
              <button type="button" onClick={() => setSent(null)} className="btn btn-outline w-full">
                Back to my list
              </button>
            </div>
          ) : sent ? (
            <div role="status" className="space-y-5 py-6 text-center">
              <CheckCircle2 className="mx-auto size-14 text-whatsapp" />
              <div>
                <h3 className="display text-xl">We have your request</h3>
                <p className="mt-1 text-muted">Keep this number to ask about it later.</p>
              </div>
              <p className="display rounded-md bg-light-grey py-4 text-2xl tabular-nums">{sent.code}</p>
              <p className="text-sm text-muted">
                For a faster reply, send the same list to us on WhatsApp.
              </p>
              <a
                href={sent.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp min-h-13 w-full text-base"
              >
                <MessageCircle className="size-5" />
                Send on WhatsApp
              </a>
              {user?.role === "customer" && (
                <Link href="/account" onClick={close} className="btn btn-dark w-full">
                  See it in my account
                </Link>
              )}
              <button type="button" onClick={close} className="btn btn-outline w-full">
                Keep browsing
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="space-y-4 py-14 text-center">
              <h3 className="display text-xl">Your cart is empty</h3>
              <p className="text-muted">
                Add the machines you need and we will send one quotation for all of them.
              </p>
              <Link href="/products" onClick={close} className="btn btn-primary">
                Browse machines
              </Link>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-line">
                {cart.map((item) => (
                  <li key={item.productId} className="flex gap-3 py-4 first:pt-0">
                    <div className="relative size-20 shrink-0 rounded border border-line bg-white">
                      <Photo src={item.imageUrl} alt="" sizes="80px" className="p-1" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={close}
                        className="font-bold leading-snug hover:text-brand-red"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-sm text-muted">
                        {item.price !== null
                          ? `${formatINR(item.price)}${item.gstRate ? ` + ${item.gstRate}% GST` : ""} each`
                          : "Price on request"}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <QuantityStepper
                          value={item.quantity}
                          onChange={(q) => updateCartQty(item.productId, q)}
                          label={`quantity of ${item.name}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="icon-btn text-muted hover:bg-red-50 hover:text-brand-red"
                        >
                          <Trash2 className="size-5" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-2 rounded-md bg-light-grey p-4">
                <PriceSummary lines={cart} />
              </div>

              <h3 className="display mb-4 mt-7 text-lg">Where should we send the quotation?</h3>
              <EnquiryForm
                kind="quotation"
                items={cart.map(({ productId, quantity }) => ({ productId, quantity }))}
                onSuccess={(code, d) => {
                  setSent({
                    code,
                    whatsapp: buildMultiProductWhatsAppUrl(settings.whatsapp_number, {
                      ...d,
                      enquiryCode: code,
                      items: cart,
                    }),
                  });
                  // Without a saved enquiry the list stays until the customer clears it.
                  if (code) clearCart();
                }}
              />
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}
