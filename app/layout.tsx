import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { links } from "@/lib/content";
import "./globals.css";

/* Served from the repo (latin subsets, SIL Open Font License) so the build never depends on Google Fonts. */
const geist = localFont({ src: "./fonts/geist.woff2", variable: "--font-geist", weight: "100 900", display: "swap" });
const geistMono = localFont({ src: "./fonts/geist-mono.woff2", variable: "--font-geist-mono", weight: "100 900", display: "swap" });
/* Geist Pixel, the same family drawn on a grid. It sets the titles, the numbers and the buttons. */
const geistPixel = localFont({ src: "./fonts/geist-pixel-square.woff2", variable: "--font-geist-pixel", weight: "500", display: "swap", adjustFontFallback: false, fallback: ["ui-monospace", "Menlo", "monospace"] });

const title = "Nelson Saenz, forward deployed engineer";
const description =
  "I build production systems end to end. Cinch is a live iOS app I built alone: 290,000 lines of TypeScript, a Postgres backend secured by row-level security, 21 edge functions, native Swift and 15 outside services.";

export const metadata: Metadata = {
  metadataBase: new URL(links.site),
  title: { default: title, template: "%s · Nelson Saenz" },
  description,
  openGraph: { title, description, type: "website", url: "/", siteName: "Nelson Saenz", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Nelson Saenz. I build production systems end to end." }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#17153f", viewportFit: "cover" };

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Nelson Saenz",
  jobTitle: "Forward deployed engineer",
  url: links.site,
  email: `mailto:${links.email}`,
  address: { "@type": "PostalAddress", addressLocality: "New York", addressRegion: "NY", addressCountry: "US" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Southern Methodist University, Cox School of Business" },
  sameAs: [links.github, links.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${geistPixel.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-[var(--text)] focus:px-4 focus:py-2 focus:text-[var(--bg)]">
          Skip to main content
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
        {children}
      </body>
    </html>
  );
}
