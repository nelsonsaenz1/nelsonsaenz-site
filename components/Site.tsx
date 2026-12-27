import Link from "next/link";
import { A } from "@/components/Link";
import { links, updated } from "@/lib/content";

const nav = [
  ["Cinch", "/cinch"],
  ["MetaOrtho", "/metaortho"],
  ["Agents", "/agents"],
] as const;

/** The same bar on every page but the ride. `current` marks the page you are on. */
export function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="top">
      <div className="wrap top-in">
        <Link href="/" className="top-name">
          Nelson Saenz
        </Link>
        <nav aria-label="Main" className="top-nav">
          {nav.map(([label, href]) => (
            <Link key={href} href={href} className="top-link" aria-current={current === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
          <A href={links.resume} className="btn btn-sm top-wide">
            Resume
          </A>
        </nav>
      </div>
    </header>
  );
}

export function Contact() {
  return (
    <footer id="contact" className="rule">
      <div className="wrap sec grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <h2 className="t-title">Contact</h2>
        <div>
          <dl className="rows">
            {[
              ["Email", links.email, `mailto:${links.email}`],
              ["Phone", links.phone, links.phoneHref],
              ["GitHub", "github.com/nelsonsaenz1", links.github],
              ["LinkedIn", "linkedin.com/in/nelson-saenz", links.linkedin],
              ["Resume", "One page, PDF", links.resume],
            ].map(([k, v, href]) => (
              <div key={k} className="kv">
                <dt className="mute t-small">{k}</dt>
                <dd>
                  <A href={href!}>{v}</A>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mute t-small mt-6">
            Nelson Saenz, New York. Updated {updated}. <A href="/text">Text version</A>
          </p>
        </div>
      </div>
    </footer>
  );
}
