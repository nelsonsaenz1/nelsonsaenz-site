import Link from "next/link";
import { A } from "@/components/ui/Link";

/** Sits on the opening cloth of every page. */
export default function SiteHeader() {
  return (
    <header className="wrap flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5 lg:pt-7">
      <Link href="/" className="-my-2 py-2 text-xl font-semibold tracking-[-0.02em]">
        Nelson Saenz
      </Link>
      <nav aria-label="Main" className="flex gap-x-5 sm:gap-x-8">
        {[
          ["Work", "/#work"],
          ["Background", "/#background"],
          ["Contact", "/#contact"],
        ].map(([label, href]) => (
          <A key={href} href={href!} className="-my-2 py-2 underline-offset-[0.25em] hover:underline max-sm:text-base">
            {label}
          </A>
        ))}
      </nav>
    </header>
  );
}
