import type { ReactNode } from "react";
import { A } from "@/components/Link";

type LinkItem = { label: string; href: string };

export function Hero({ title, lead, meta, links }: { title: string; lead: string; meta: [string, string][]; links: LinkItem[] }) {
  return (
    <section className="wrap pb-[clamp(2.5rem,5vw,4rem)] pt-[clamp(2.75rem,6vw,5rem)]">
      <p className="t-small">
        <A href="/#systems" className="mute transition-colors hover:text-[var(--text)]">
          Systems
        </A>
        <span className="mute"> / {title}</span>
      </p>
      <div className="mt-4 grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h1 className="t-hero">{title}</h1>
          <p className="t-lead mt-6 max-w-[58ch]">{lead}</p>
          <p className="mt-7 flex flex-wrap gap-3">
            {links.map((l, i) => (
              <A key={l.href} href={l.href} className={i === 0 ? "btn btn-solid" : "btn"}>
                {l.label}
              </A>
            ))}
          </p>
        </div>
        <dl className="rows self-end">
          {meta.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8.5rem_1fr] items-baseline gap-x-4 py-3">
              <dt className="mute t-small">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="rule">
      <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
          <h2 className="t-title">{title}</h2>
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
          <p className="mute t-small">Next system</p>
          <p className="t-title mt-1">{name}</p>
          <p className="mute mt-2 max-w-[52ch]">{line}</p>
        </div>
        <A href={href} className="btn btn-solid">
          How {name} is built
        </A>
      </div>
    </section>
  );
}
