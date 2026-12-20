"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/format";
import { recommend, type FinderAnswers } from "@/lib/recommend";
import { BUSINESS_TYPES } from "@/lib/site";
import type { Product } from "@/lib/types";
import Photo from "./Photo";
import { Price } from "./ProductCard";
import { useStore } from "./StoreProvider";

const CAPACITIES = [
  { label: "Up to 15", min: 0, max: 15 },
  { label: "15 to 50", min: 15, max: 50 },
  { label: "50 to 150", min: 50, max: 150 },
  { label: "More than 150", min: 150, max: null },
];
const BUDGETS = [
  { label: "Up to ₹25,000", min: 0, max: 25000 },
  { label: "₹25,000 to ₹50,000", min: 25000, max: 50000 },
  { label: "₹50,000 to ₹1,00,000", min: 50000, max: 100000 },
  { label: "More than ₹1,00,000", min: 100000, max: null },
];
const POWER = [
  { label: "Single phase", value: "single" },
  { label: "Three phase", value: "three" },
  { label: "I am not sure", value: "unsure" },
] as const;

const QUESTIONS = [
  "What is your business?",
  "What kind of machine do you need?",
  "How much do you need to make?",
  "What is your budget?",
  "What power connection do you have?",
];

function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-[#8b929c] bg-white px-4 py-2.5 text-left font-semibold leading-snug hover:border-charcoal hover:bg-light-grey aria-pressed:border-charcoal aria-pressed:bg-charcoal aria-pressed:text-white"
    >
      {children}
      {selected && <Check className="size-5 shrink-0" />}
    </button>
  );
}

export default function MachineFinderClient({
  initialBusiness,
  categories,
  products,
}: {
  initialBusiness: string;
  categories: { name: string; slug: string }[];
  products: Product[];
}) {
  const { addToCart, settings } = useStore();
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(initialBusiness ? 1 : 0);
  const [business, setBusiness] = useState(initialBusiness);
  const [category, setCategory] = useState("");
  const [capacity, setCapacity] = useState<number | null>(null);
  const [customCapacity, setCustomCapacity] = useState("");
  const [budget, setBudget] = useState<number | null>(null);
  const [electricity, setElectricity] = useState<FinderAnswers["electricity"]>("");

  const go = (next: number) => {
    setStep(next);
    // Moves screen readers and keyboards to the new question.
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
  };
  const restart = () => {
    setBusiness("");
    setCategory("");
    setCapacity(null);
    setCustomCapacity("");
    setBudget(null);
    setElectricity("");
    go(0);
  };

  const done = step === QUESTIONS.length;
  const custom = Number(customCapacity) > 0 ? Number(customCapacity) : null;
  const matches = done
    ? recommend(products, {
        business,
        category,
        minCapacity: custom ?? (capacity !== null ? CAPACITIES[capacity].min : null),
        maxCapacity: custom === null && capacity !== null ? CAPACITIES[capacity].max : null,
        minBudget: budget !== null ? BUDGETS[budget].min : null,
        maxBudget: budget !== null ? BUDGETS[budget].max : null,
        electricity,
      })
    : [];

  const answered = [
    Boolean(business),
    Boolean(category),
    capacity !== null || custom !== null,
    budget !== null,
    Boolean(electricity),
  ][step];

  const summary = [
    business,
    categories.find((c) => c.slug === category)?.name,
    custom ? `At least ${custom}` : capacity !== null ? CAPACITIES[capacity].label : "",
    budget !== null ? BUDGETS[budget].label : "",
    POWER.find((p) => p.value === electricity && p.value !== "unsure")?.label,
  ].filter(Boolean);
  const help = whatsappUrl(
    settings.whatsapp_number,
    `Hello Sri Maha Industries,\n\nPlease help me choose a machine.\n${summary.join("\n")}`
  );

  if (done) {
    return (
      <div className="shell max-w-5xl py-8 sm:py-12">
        <h1 ref={heading} tabIndex={-1} className="display text-3xl leading-tight outline-none sm:text-4xl">
          {matches.length
            ? `${matches.length} ${matches.length === 1 ? "machine fits" : "machines fit"} your answers`
            : "Nothing in the catalogue fits all of that"}
        </h1>
        {summary.length > 0 && <p className="mt-2 text-muted">{summary.join(", ")}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => go(QUESTIONS.length - 1)} className="btn btn-outline">
            <ArrowLeft className="size-4" />
            Change answers
          </button>
          <button type="button" onClick={restart} className="btn btn-outline">
            Start again
          </button>
        </div>

        {matches.length === 0 && (
          <p className="mt-8 max-w-prose text-lg">
            Try a wider budget or output. We also build to order, so send us your answers and we will
            suggest a machine.
          </p>
        )}

        <ul className="mt-8 space-y-4">
          {matches.map(({ product, reasons }) => (
            <li key={product.id} className="grid gap-4 rounded-md border border-line p-4 sm:grid-cols-[9rem_1fr_auto] sm:items-center sm:gap-6">
              <div className="relative h-40 sm:h-36">
                <Photo src={product.images[0]?.image_url || "/brand/logo.png"} alt="" sizes="(min-width: 640px) 144px, 90vw" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold leading-snug">
                  <Link href={`/products/${product.slug}`} className="hover:text-brand-red">
                    {product.name}
                  </Link>
                </h2>
                <ul className="mt-2 space-y-1 text-sm">
                  {reasons.map((r) => (
                    <li key={r} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-whatsapp" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-3 sm:w-44 sm:text-right">
                <Price product={product} className="text-lg" />
                <button
                  type="button"
                  onClick={() => addToCart(product, 1)}
                  aria-label={`Add ${product.name} to enquiry`}
                  className="btn btn-primary"
                >
                  Add to enquiry
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-md bg-light-grey p-5">
          <p className="font-semibold">Want a person to check your choice?</p>
          <a href={help} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <MessageCircle className="size-5" />
            Ask on WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="shell max-w-3xl py-8 sm:py-12">
      <h1 className="text-lg font-bold">Machine finder</h1>
      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={QUESTIONS.length}
        aria-valuenow={step + 1}
        className="mt-3 grid grid-cols-5 gap-1.5"
      >
        {QUESTIONS.map((q, i) => (
          <span key={q} className={`h-1.5 rounded-full ${i <= step ? "bg-brand-red" : "bg-line"}`} />
        ))}
      </div>

      <h2 ref={heading} tabIndex={-1} className="display mt-8 text-2xl leading-tight outline-none sm:text-3xl">
        {QUESTIONS[step]}
      </h2>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {step === 0 &&
          BUSINESS_TYPES.map((b) => (
            <Choice key={b} selected={business === b} onClick={() => setBusiness(business === b ? "" : b)}>
              {b}
            </Choice>
          ))}
        {step === 1 &&
          categories.map((c) => (
            <Choice
              key={c.slug}
              selected={category === c.slug}
              onClick={() => setCategory(category === c.slug ? "" : c.slug)}
            >
              {c.name}
            </Choice>
          ))}
        {step === 2 && (
          <>
            <p className="text-muted sm:col-span-2">
              In kilos, litres or pieces, for each hour or batch. Every machine lists its own unit.
            </p>
            {CAPACITIES.map((c, i) => (
              <Choice
                key={c.label}
                selected={capacity === i}
                onClick={() => {
                  setCapacity(capacity === i ? null : i);
                  setCustomCapacity("");
                }}
              >
                {c.label}
              </Choice>
            ))}
            <label className="mt-2 block sm:col-span-2">
              <span className="label">Or type the least you need</span>
              <input
                inputMode="numeric"
                value={customCapacity}
                onChange={(e) => {
                  setCustomCapacity(e.target.value.replace(/\D/g, "").slice(0, 5));
                  setCapacity(null);
                }}
                className="field sm:w-56"
              />
            </label>
          </>
        )}
        {step === 3 && (
          <>
            <p className="text-muted sm:col-span-2">
              Before GST. Machines priced on request are still shown.
            </p>
            {BUDGETS.map((b, i) => (
              <Choice key={b.label} selected={budget === i} onClick={() => setBudget(budget === i ? null : i)}>
                {b.label}
              </Choice>
            ))}
          </>
        )}
        {step === 4 &&
          POWER.map((p) => (
            <Choice key={p.value} selected={electricity === p.value} onClick={() => setElectricity(p.value)}>
              {p.label}
            </Choice>
          ))}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
        <button type="button" disabled={step === 0} onClick={() => go(step - 1)} className="btn btn-outline">
          <ArrowLeft className="size-4" />
          Back
        </button>
        <button type="button" onClick={() => go(step + 1)} className="btn btn-primary min-w-36">
          {step === QUESTIONS.length - 1 ? "Show machines" : answered ? "Next" : "Skip"}
        </button>
      </div>
    </div>
  );
}
