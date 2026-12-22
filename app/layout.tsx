import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { links } from "@/lib/content";
import "./globals.css";

/* Served from the repo (latin subset, SIL Open Font License) so the build never depends on Google Fonts. */
const familjen = localFont({
  src: "./fonts/familjen-grotesk-latin.woff2",
  variable: "--font-familjen",
  weight: "400 700",
  display: "swap",
});

const title = "Nelson Saenz builds software in New York";
const description =
  "I build software with the people who will use it: Cinch, an iOS app live on the App Store, MetaOrtho, a care platform made with two physicians, and AI tools for the teams I work with.";

export const metadata: Metadata = {
  metadataBase: new URL(links.site),
  title: { default: title, template: "%s · Nelson Saenz" },
  description,
  openGraph: { title, description, type: "website", url: "/", siteName: "Nelson Saenz", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Nelson Saenz. I build software with the people who will use it." }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#d9d7e4" };

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Nelson Saenz",
  jobTitle: "Product engineer",
  url: links.site,
  image: `${links.site}/headshot.jpg`,
  email: `mailto:${links.email}`,
  address: { "@type": "PostalAddress", addressLocality: "New York", addressRegion: "NY", addressCountry: "US" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Southern Methodist University, Cox School of Business" },
  sameAs: [links.github, links.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={familjen.variable}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-[var(--page)] focus:px-4 focus:py-2 focus:text-[var(--page-ink)]">
          Skip to main content
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
        {children}
      </body>
    </html>
  );
}
