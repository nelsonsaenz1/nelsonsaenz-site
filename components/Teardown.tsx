import type { ReactNode } from "react";
import { A } from "@/components/Link";

type LinkItem = { label: string; href: string };
type Logo = "cinch" | "metaortho" | "officehours";

/** A row of numbers, each with one short line under it. The numbers are the content. */
export function Figures({ items, lead }: { items: [string, string][]; lead?: boolean }) {
  return (
    <ul className={lead ? "figs figs-lead" : "figs"}>
      {items.map(([n, label]) => (
        <li key={label}>
          <span className="fig-num">{n}</span>
          <span className="fig-label">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** The top of a detail page: the logo and name, one line, three numbers, and one picture beside them. */
export function Hero({ title, lead, figures, links, logo, visual }: { title: string; lead: string; figures: [string, string][]; links: LinkItem[]; logo: Logo; visual: ReactNode }) {
  return (
    <section className="wrap hero">
      <div>
        <div className="hero-head">
          <span className="hero-logo" data-logo={logo} aria-hidden />
          <h1 className="t-hero">{title}</h1>
        </div>
        <p className="t-lead hero-lead">{lead}</p>
        <div className="hero-figs">
          <Figures lead items={figures} />
        </div>
        <p className="hero-actions">
          {links.map((l, i) => (
            <A key={l.href} href={l.href} className={i === 0 ? "btn btn-solid" : "btn"}>
              {l.label}
            </A>
          ))}
        </p>
      </div>
      <div>{visual}</div>
    </section>
  );
}

/** The long version, closed until someone asks for it. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="rule">
      <details className="more wrap py-6">
        <summary>{label}</summary>
        <div className="more-body">{children}</div>
      </details>
    </section>
  );
}

export function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="rule">
      <div className="wrap sec">
        <h2 className="t-title">{title}</h2>
        {intro && <p className="mute mt-2 max-w-[60ch]">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

/** A decision or a part, with the reasoning beside it. */
export function Rows({ items }: { items: { h: string; p: ReactNode }[] }) {
  return (
    <ul className="rows">
      {items.map((it) => (
        <li key={it.h} className="row">
          <h3 className="t-sub max-w-[22ch]">{it.h}</h3>
          <p className="max-w-[70ch]">{it.p}</p>
        </li>
      ))}
    </ul>
  );
}

export function Stack({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="rows">
      {rows.map(([k, v]) => (
        <div key={k} className="row !py-3">
          <dt className="font-semibold">{k}</dt>
          <dd className="mute">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function NextSystem({ href, name, line }: { href: string; name: string; line: string }) {
  return (
    <section className="rule">
      <div className="wrap next">
        <div>
          <h2 className="t-title">Next: {name}</h2>
          <p className="mute mt-2 max-w-[52ch]">{line}</p>
        </div>
        <A href={href} className="btn btn-solid">
          See {name}
        </A>
      </div>
    </section>
  );
}
