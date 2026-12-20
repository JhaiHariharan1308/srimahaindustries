import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { StoreProvider, type SiteSettings } from "@/components/StoreProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EnquiryCartDrawer from "@/components/EnquiryCartDrawer";
import FloatingBar from "@/components/FloatingBar";
import { getSession } from "@/lib/auth";
import { getCategories, getSiteSettings } from "@/lib/queries";
import { jsonLd, SITE_NAME, SITE_URL } from "@/lib/site";

// Contact details and categories are edited in the admin panel, so pages are built per request.
export const dynamic = "force-dynamic";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#181b20",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Commercial Kitchen & Food Processing Machinery`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Manufacturer and supplier of commercial kitchen machinery in Paramathi Velur, Namakkal: wet grinders, pulverizers, roti machines, atta kneaders and gravy machines.",
  openGraph: {
    title: `${SITE_NAME} | Commercial Kitchen Machinery`,
    description:
      "Commercial kitchen and food-processing machinery, made in Paramathi Velur, Namakkal.",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_IN",
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = getSiteSettings() as unknown as SiteSettings;
  const categories = getCategories().map(({ name, slug }) => ({ name, slug }));

  const user = await getSession();

  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="btn btn-dark sr-only z-50 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: SITE_NAME,
              url: SITE_URL,
              logo: `${SITE_URL}/brand/logo.png`,
              telephone: settings.phone_primary,
              email: settings.email,
              address: {
                "@type": "PostalAddress",
                streetAddress: settings.address,
                addressRegion: "Tamil Nadu",
                addressCountry: "IN",
              },
            }),
          }}
        />
        <StoreProvider settings={settings} user={user}>
          <Navbar categories={categories} />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer categories={categories} />
          <EnquiryCartDrawer />
          <FloatingBar />
        </StoreProvider>
      </body>
    </html>
  );
}
