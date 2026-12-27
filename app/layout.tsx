import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { links } from "@/lib/content";
import { trailer } from "@/lib/meta";
import "./globals.css";

/* Served from the repo (latin subsets, SIL Open Font License) so the build never depends on Google Fonts. */
const geist = localFont({ src: "./fonts/geist.woff2", variable: "--font-geist", weight: "100 900", display: "swap" });
/* Geist Pixel, the same family drawn on a grid. It sets the titles, the numbers, the buttons and code. Two families, two files. */
const geistPixel = localFont({ src: "./fonts/geist-pixel-square.woff2", variable: "--font-geist-pixel", weight: "500", display: "swap", adjustFontFallback: false, fallback: ["ui-monospace", "Menlo", "monospace"] });

const title = "Nelson Saenz, forward deployed engineer";
const description = "I build production systems end to end. Ride through them: a live iOS app on 290,000 lines of TypeScript, a GLP-1 care platform, agent systems and 15 outside services.";

export const metadata: Metadata = {
  metadataBase: new URL(links.site),
  title: { default: title, template: "%s · Nelson Saenz" },
  description,
  openGraph: { title, description, type: "website", url: "/", siteName: "Nelson Saenz", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Nelson Saenz. A marble on a rail through a Brooklyn street, drawn in big pixels." }], videos: [trailer] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  alternates: { canonical: "/" },
};

/* The start level's sky, which is what sits under the status bar on the ride. --panel in globals.css. */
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
    <html lang="en" className={`${geist.variable} ${geistPixel.variable}`}>
      <body>
        <a href="#main" className="skip">
          Skip to main content
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
        {children}
      </body>
    </html>
  );
}
