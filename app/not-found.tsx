import SiteHeader from "@/components/site/SiteHeader";
import { LabelLink } from "@/components/ui/Link";

export default function NotFound() {
  return (
    <main id="main" className="field field-wall flex min-h-svh flex-col">
      <SiteHeader />
      <div className="wrap my-auto py-20">
        <h1 className="t-hero max-w-[14ch]">There’s nothing on this hanger.</h1>
        <p className="t-lead mt-7">The page you asked for doesn’t exist, or it moved.</p>
        <LabelLink href="/" className="mt-9">
          Go to the home page
        </LabelLink>
      </div>
    </main>
  );
}
