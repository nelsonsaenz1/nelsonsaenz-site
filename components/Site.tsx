import Link from "next/link";
import { A } from "@/components/Link";
import { links, updated } from "@/lib/content";

const nav = [
  ["Systems", "/#systems"],
  ["Integrations", "/#integrations"],
  ["Experience", "/#experience"],
  ["Contact", "/#contact"],
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur-md">
      <div className="wrap flex min-h-14 flex-wrap items-center justify-between gap-x-8">
        <Link href="/" className="-my-2 py-2 text-[1.0625rem] font-semibold tracking-[-0.02em]">
          Nelson Saenz
        </Link>
        <nav aria-label="Main" className="flex items-center gap-x-5 max-sm:gap-x-4">
          {nav.map(([label, href]) => (
            <A key={href} href={href} className="mute -my-2 py-2 text-[0.9375rem] transition-colors hover:text-[var(--text)] max-sm:hidden">
              {label}
            </A>
          ))}
          <A href={links.resume} className="btn !min-h-9 !px-3 text-[0.9375rem]">
            Resume
          </A>
        </nav>
      </div>
    </header>
  );
}

export function Contact() {
  return (
    <footer id="contact" className="rule mt-[clamp(4rem,8vw,7rem)]">
      <div className="wrap grid gap-x-12 gap-y-10 py-[clamp(3rem,6vw,5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className="t-title">Contact</h2>
          <p className="mute mt-4 max-w-[38ch]">The fastest way to reach me is email.</p>
        </div>
        <div>
          <dl className="rows">
            {[
              ["Email", links.email, `mailto:${links.email}`],
              ["Phone", links.phone, links.phoneHref],
              ["GitHub", "github.com/nelsonsaenz1", links.github],
              ["LinkedIn", "linkedin.com/in/nelson-saenz", links.linkedin],
              ["Resume", "One page, PDF", links.resume],
            ].map(([k, v, href]) => (
              <div key={k} className="grid grid-cols-[6.5rem_1fr] items-baseline py-3">
                <dt className="mute t-small">{k}</dt>
                <dd>
                  <A href={href!}>{v}</A>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mute t-small mt-8">Nelson Saenz, New York. Updated {updated}.</p>
        </div>
      </div>
    </footer>
  );
}
