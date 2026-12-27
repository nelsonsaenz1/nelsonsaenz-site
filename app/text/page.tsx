import Plain from "@/components/Plain";
import { jobStage } from "@/lib/content";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "Text version",
  description: "Nelson Saenz's work on one plain page: projects, integrations, experience, resume and contact.",
  path: "/text",
  image: "/og.png",
  alt: "Nelson Saenz. I build production systems end to end.",
});
export const revalidate = 21600;

export default function TextPage() {
  return <Plain stage={jobStage(new Date())} />;
}
