import type { Metadata } from "next";
import Plain from "@/components/Plain";
import { jobStage } from "@/lib/content";

export const metadata: Metadata = { title: "Text version", description: "Nelson Saenz's work as plain text: systems, integrations and experience.", alternates: { canonical: "/text" } };
export const revalidate = 21600;

export default function TextPage() {
  return <Plain stage={jobStage(new Date())} />;
}
