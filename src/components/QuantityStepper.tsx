"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/lib/validate";

export default function QuantityStepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (qty: number) => void;
  label: string;
}) {
  // Holds what is being typed, so the box can be empty for a moment.
  const [draft, setDraft] = useState<string | null>(null);
  const button = "icon-btn hover:bg-light-grey disabled:cursor-not-allowed disabled:opacity-35";

  return (
    <div className="inline-flex items-center rounded-md border border-[#8b929c] bg-white">
      <button
        type="button"
        className={button}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="size-4" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? String(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
          setDraft(digits);
          if (Number(digits) >= 1) onChange(Number(digits));
        }}
        onBlur={() => setDraft(null)}
        className="h-11 w-11 bg-transparent text-center text-base font-bold tabular-nums"
      />
      <button
        type="button"
        className={button}
        disabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
