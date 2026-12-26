import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { ConceptBar, Footer, Header } from "@/components/Chrome";
import { LangProvider } from "@/components/LangProvider";
import { shop } from "@/data/shop";
import "./globals.css";

const sans = localFont({ src: "../fonts/instrument-sans.woff2", variable: "--font-sans", weight: "400 700", display: "swap" });
const display = localFont({ src: "../fonts/big-shoulders.woff2", variable: "--font-display", weight: "100 900", display: "swap" });
const serif = localFont({
  src: [
    { path: "../fonts/instrument-serif.woff2", weight: "400", style: "normal" },
    { path: "../fonts/instrument-serif-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});

const url =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = `${shop.name} · Barbershop di Kemang, booking online`;
const description =
  "Pilih layanan, pilih barber, ambil jam yang masih kosong, lalu dapat pengingat lewat WhatsApp. Demo website booking untuk UMKM jasa. Proyek konsep, barbershop-nya fiktif.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: title, template: `%s · ${shop.name}` },
  description,
  applicationName: shop.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: shop.name,
    title,
    description,
    url: "/",
    locale: "id_ID",
    alternateLocale: ["en_US"],
    images: [{ url: "/og.png", width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  // Demo untuk bisnis fiktif, jadi tidak perlu muncul di mesin pencari.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f3eee6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${sans.variable} ${display.variable} ${serif.variable}`}>
      <body>
        <LangProvider>
          <a className="skip" href="#main">
            Skip to content
          </a>
          <ConceptBar />
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </LangProvider>
      </body>
    </html>
  );
}
