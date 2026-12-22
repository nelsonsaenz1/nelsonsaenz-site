import type { MetadataRoute } from "next";
import { links } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/cinch", "/metaortho"].map((path) => ({ url: new URL(path, links.site).href }));
}
