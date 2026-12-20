import type { Metadata } from "next";
import MachineFinderClient from "@/components/MachineFinderClient";
import { getCategories, getProducts } from "@/lib/queries";
import { BUSINESS_TYPES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Machine finder",
  description:
    "Answer five questions about your business, output, budget and power connection to find the right commercial kitchen machine.",
};

export default async function MachineFinderPage({
  searchParams,
}: {
  searchParams: Promise<{ business?: string | string[] }>;
}) {
  const { business } = await searchParams;
  const initial = BUSINESS_TYPES.find((b) => b === business) ?? "";
  return (
    <MachineFinderClient
      key={initial}
      initialBusiness={initial}
      categories={getCategories().map(({ name, slug }) => ({ name, slug }))}
      products={getProducts({ limit: 500 }).products}
    />
  );
}
