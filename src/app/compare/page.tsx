import type { Metadata } from "next";
import CompareClient from "@/components/CompareClient";
import { getProducts } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Compare machines",
  description: "Compare the output, motor, size, power connection and price of up to three machines.",
};

export default function ComparePage() {
  return <CompareClient products={getProducts({ limit: 500 }).products} />;
}
