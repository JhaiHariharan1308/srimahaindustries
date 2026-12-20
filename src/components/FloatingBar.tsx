"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { whatsappUrl } from "@/lib/format";
import { useStore } from "./StoreProvider";

/** Compare tray and WhatsApp button share one row, so they can never cover each other. */
export default function FloatingBar() {
  const { compareList, toggleCompare, clearCompare, settings } = useStore();
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  // Product pages have their own enquiry bar at the bottom on phones.
  const onProduct = pathname.startsWith("/products/");
  const showCompare = compareList.length > 0 && pathname !== "/compare";

  return (
    <aside
      aria-label="Quick actions"
      className={`pointer-events-none fixed inset-x-3 z-30 flex items-end justify-end gap-2 sm:inset-x-5 ${
        onProduct
          ? "bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-5"
          : "bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-5"
      }`}
    >
      {showCompare && (
        <div className="on-dark pointer-events-auto mr-auto flex min-w-0 items-center gap-1 rounded-md bg-charcoal py-1.5 pl-3 pr-1.5 text-white shadow-xl">
          <ul className="hidden min-w-0 items-center gap-1 md:flex">
            {compareList.map((p) => (
              <li key={p.id} className="flex items-center rounded bg-white/10 pl-3 text-sm">
                <span className="max-w-36 truncate">{p.model}</span>
                <button
                  type="button"
                  onClick={() => toggleCompare(p)}
                  aria-label={`Remove ${p.name} from compare`}
                  className="icon-btn hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <Link href="/compare" className="btn btn-primary whitespace-nowrap px-4">
            Compare {compareList.length}
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear compare list"
            className="icon-btn hover:bg-white/10"
          >
            <X className="size-5" />
          </button>
        </div>
      )}
      <a
        href={whatsappUrl(
          settings.whatsapp_number,
          "Hello Sri Maha Industries,\n\nI would like to enquire about your commercial kitchen machinery."
        )}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className={`btn btn-whatsapp pointer-events-auto min-h-13 shrink-0 rounded-full px-4 shadow-xl ${
          onProduct ? "max-lg:hidden" : ""
        }`}
      >
        <MessageCircle className="size-6" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </aside>
  );
}
