import type { MetadataRoute } from "next";
import { links } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/cinch", "/metaortho", "/agents", "/text"].map((path) => ({ url: new URL(path, links.site).href, priority: path === "/" ? 1 : path === "/text" ? 0.3 : 0.8 }));
}
