import type { Metadata } from "next";

/** One page's title, description and share card, so search results and link previews say the same thing. */
export function pageMeta({ title, description, path, image, alt }: { title: string; description: string; path: string; image: string; alt: string }): Metadata {
  const full = `${title} · Nelson Saenz`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: full, description, type: "website", url: path, siteName: "Nelson Saenz", images: [{ url: image, width: 1200, height: 630, alt }] },
    twitter: { card: "summary_large_image", title: full, description, images: [image] },
  };
}
