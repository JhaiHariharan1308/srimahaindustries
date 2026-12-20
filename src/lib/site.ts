export const SITE_NAME = "Sri Maha Industries";

/** Public address of the website. Set NEXT_PUBLIC_SITE_URL when the domain changes. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.srimahaagencies.com"
).replace(/\/+$/, "");

export const BRAND_VIDEO_URL = "/brand/Maha_Industries_Logo_Animation_9x16.mp4";

export const BUSINESS_TYPES = [
  "Hotel / Restaurant",
  "Catering Business",
  "Flour Mill",
  "Food Processing Unit",
  "Bakery",
  "Masala Manufacturing",
  "Poultry Business",
  "Home Business",
] as const;

/** Serialises JSON-LD so that text from the database cannot close the script tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
