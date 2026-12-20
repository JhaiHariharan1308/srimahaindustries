import { formatINR } from "./format";
import type { Product } from "./types";

export interface FinderAnswers {
  business: string;
  category: string;
  minCapacity: number | null;
  maxCapacity: number | null;
  minBudget: number | null;
  maxBudget: number | null;
  electricity: "" | "single" | "three" | "unsure";
}

export interface Match {
  product: Product;
  reasons: string[];
}

/**
 * Leaves out machines that cannot work for the customer (wrong category, too small,
 * over budget, or three phase only on a single phase supply), then ranks the rest.
 */
export function recommend(products: Product[], a: FinderAnswers, limit = 6): Match[] {
  return products
    .flatMap((p) => {
      const reasons: string[] = [];
      let score = 0;

      if (a.category && p.category_slug !== a.category) return [];

      const phase = (p.phase || "").toLowerCase();
      if (a.electricity === "single" && phase === "three phase") return [];
      if (a.electricity === "single" && phase.includes("single")) reasons.push("Runs on single phase");
      if (a.electricity === "three" && phase.includes("three")) {
        score += 1;
        reasons.push("Runs on three phase");
      }

      if (a.minCapacity !== null && p.capacity_numeric !== null) {
        if (p.capacity_numeric < a.minCapacity) return [];
        if (a.maxCapacity === null || p.capacity_numeric <= a.maxCapacity) {
          score += 2;
          if (p.capacity) reasons.push(`Output ${p.capacity}`);
        }
      }

      const budget = a.minBudget !== null || a.maxBudget !== null;
      if (budget && p.price !== null) {
        if (p.price < (a.minBudget ?? 0) || p.price > (a.maxBudget ?? Infinity)) return [];
        score += 2;
        reasons.push(`${formatINR(p.price)} is within your budget`);
      } else if (budget) {
        reasons.push("Ask us for the price");
      }

      if (a.business && p.business_types.includes(a.business)) {
        score += 3;
        reasons.unshift(`Suits ${a.business.toLowerCase()}`);
      }
      return [{ product: p, reasons, score }];
    })
    .sort((x, y) => y.score - x.score || y.product.popularity - x.product.popularity)
    .slice(0, limit)
    .map(({ product, reasons }) => ({ product, reasons }));
}

export type Priority = "capacity" | "budget" | "single_phase";

/** The best of a comparison for one priority, or null when the listed data cannot decide it. */
export function pickBest(list: Product[], priority: Priority): { product: Product; reason: string } | null {
  if (priority === "budget") {
    const priced = list.filter((p) => p.price !== null);
    if (priced.length === 0) return null;
    const best = priced.reduce((a, b) => (b.price! < a.price! ? b : a));
    return {
      product: best,
      reason: `Lowest listed price, ${formatINR(best.price)} before GST.${
        priced.length < list.length ? " Machines priced on request are not counted." : ""
      }`,
    };
  }
  if (priority === "capacity") {
    // Litres, kilos and pieces cannot be ranked against each other.
    if (new Set(list.map((p) => p.category_id)).size > 1) return null;
    const rated = list.filter((p) => p.capacity_numeric !== null);
    if (rated.length === 0) return null;
    const best = rated.reduce((a, b) => (b.capacity_numeric! > a.capacity_numeric! ? b : a));
    return { product: best, reason: `Highest output, ${best.capacity}.` };
  }
  const single = list
    .filter((p) => (p.phase || "").toLowerCase().includes("single"))
    .sort((a, b) => b.popularity - a.popularity)[0];
  return single ? { product: single, reason: "Runs on a single phase connection." } : null;
}
