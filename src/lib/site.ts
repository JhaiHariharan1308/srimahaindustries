export const SITE_NAME = "Sri Maha Industries";

/** Public address of the website. Set NEXT_PUBLIC_SITE_URL when the domain changes. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.srimahaagencies.com"
).replace(/\/+$/, "");

/** True on hosting without a permanent disk: nothing is saved, and enquiries go to WhatsApp. */
export const CATALOGUE_ONLY = process.env.CATALOGUE_ONLY === "1";

/** True when uploads go to Vercel Blob instead of the data folder. */
export const BLOB_UPLOADS = process.env.BLOB_UPLOADS === "1";

/** A file of this website, or one uploaded to its Vercel Blob storage. */
export const isOwnFile = (url: string) =>
  /^\/(?!\/)[\w./-]+$/.test(url) ||
  /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[\w./-]+$/i.test(url);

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
