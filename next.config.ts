import type { NextConfig } from "next";

// Vercel has no permanent disk. Until a Turso database is connected the site runs there from the
// built-in catalogue, and enquiries go to WhatsApp instead of being saved somewhere they would be lost.
const catalogueOnly = Boolean(process.env.VERCEL) && !process.env.DATA_DIR && !process.env.TURSO_DATABASE_URL;
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

const nextConfig: NextConfig = {
  env: {
    CATALOGUE_ONLY: catalogueOnly ? "1" : "",
    BLOB_UPLOADS: !process.env.DATA_DIR && process.env.BLOB_READ_WRITE_TOKEN ? "1" : "",
    ...(!process.env.NEXT_PUBLIC_SITE_URL &&
      vercelUrl && { NEXT_PUBLIC_SITE_URL: `https://${vercelUrl}` }),
  },
  // The driver picks its native file at run time, so it has to be named for the server bundle.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/@libsql/**/*", "./node_modules/libsql/**/*"],
  },
  poweredByHeader: false,
  images: {
    localPatterns: [
      { pathname: "/brand/**", search: "" },
      { pathname: "/catalogue/**", search: "" },
      { pathname: "/uploads/**", search: "" },
    ],
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/:dir(brand|catalogue)/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
};

export default nextConfig;
