import type { ReactNode } from "react";
import { A } from "@/components/Link";
import { integrations } from "@/lib/content";
import { color, serviceLogos } from "@/lib/logos";

type LinkItem = { label: string; href: string };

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

export function Hero({ title, lead, figures, links, logo }: { title: string; lead: string; figures: [string, string][]; links: LinkItem[]; logo?: "cinch" | "metaortho" }) {
  return (
    <section className="wrap pb-[clamp(2.5rem,5vw,4rem)] pt-[clamp(2.75rem,6vw,5rem)]">
      {logo && <span className="hero-logo" data-logo={logo} aria-hidden />}
      <h1 className="t-hero">{title}</h1>
      <p className="t-lead mt-5 max-w-[44ch]">{lead}</p>
      <div className="mt-[clamp(2rem,5vw,3.5rem)]">
        <Figures lead items={figures} />
      </div>
      <p className="mt-[clamp(2rem,4vw,3rem)] flex flex-wrap gap-3">
        {links.map((l, i) => (
          <A key={l.href} href={l.href} className={i === 0 ? "btn btn-solid" : "btn"}>
            {/apps\.apple\.com/.test(l.href) && <span className="btn-ico" data-ico="appstore" aria-hidden />}
            {l.label}
          </A>
        ))}
      </p>
    </section>
  );
}

/** The long version, closed until someone asks for it. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="rule">
      <details className="more wrap py-[clamp(2rem,4vw,3rem)]">
        <summary>{label}</summary>
        <div className="mt-8 grid gap-12">{children}</div>
      </details>
    </section>
  );
}

export function Section({ title, intro, logo, children }: { title: string; intro?: string; logo?: "officehours" | "glacwell"; children: ReactNode }) {
  return (
    <section className="rule">
      <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
          <div className="flex items-center gap-3">
            {logo && <span className="sec-logo" data-logo={logo} aria-hidden />}
            <h2 className="t-title">{title}</h2>
          </div>
          {intro && <p className="mute max-w-[52ch]">{intro}</p>}
        </div>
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
        <li key={it.h} className="grid gap-x-10 gap-y-2 py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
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
        <div key={k} className="grid gap-x-10 gap-y-1 py-3.5 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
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
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-[clamp(2.5rem,5vw,4rem)]">
        <div>
          <p className="t-title">Next: {name}</p>
          <p className="mute mt-2 max-w-[52ch]">{line}</p>
        </div>
        <A href={href} className="btn btn-solid">
          How {name} is built
        </A>
      </div>
    </section>
  );
}

/** The outside services wired into one product, as a row of their own logos. Each tile names its service to a screen reader and on hover. */
export function Wired({ where }: { where: string }) {
  const mine = integrations.flatMap(([name, , at], i) => (at.includes(where) || at === "All" ? serviceLogos[i]![0].map((file, k) => ({ name: name.split(", ")[k] ?? name, file })) : []));
  return (
    <ul className="wired" aria-label="Outside services wired in">
      {mine.map((m) => (
        <li key={m.name + m.file} className="logo-tile" title={m.name} style={{ backgroundImage: `url(${color(m.file)})` }}>
          <span className="sr-only">{m.name}</span>
        </li>
      ))}
    </ul>
  );
}
