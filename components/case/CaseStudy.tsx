import Image from "next/image";
import type { ReactNode } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import { A, LabelLink } from "@/components/ui/Link";

export type CaseLink = { label: string; href: string };

/** Opening cloth: name, one paragraph, the links, and the work itself on the right. */
export function CaseHero({
  title,
  tagline,
  meta,
  links,
  flush = false,
  children,
}: {
  title: string;
  tagline: string;
  meta: [string, string][];
  /** The first link becomes the label. */
  links: CaseLink[];
  /** The visual stands on the bottom edge of the cloth. */
  flush?: boolean;
  children: ReactNode;
}) {
  const [main, ...rest] = links;
  return (
    <div className="field field-wall overflow-hidden">
      <SiteHeader />
      <div className="wrap grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <div className="pt-14 lg:pb-20 lg:pt-20">
          <h1 className="t-name">{title}</h1>
          <p className="t-lead mt-7 max-w-[46ch]">{tagline}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            {main && <LabelLink href={main.href}>{main.label}</LabelLink>}
            {rest.map((l) => (
              <A key={l.href} href={l.href}>
                {l.label}
              </A>
            ))}
          </div>
          <dl className="stitch mt-12 grid grid-cols-2 gap-x-8 gap-y-5 pt-6">
            {meta.map(([k, v]) => (
              <div key={k}>
                <dt className="font-semibold">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={flush ? "self-end" : "self-center pb-16 lg:py-20"}>{children}</div>
      </div>
    </div>
  );
}

type Cloth = "page" | "first" | "second" | "wall";

export function CaseSection({ title, intro, cloth = "page", flush = false, children }: { title: string; intro?: string; cloth?: Cloth; flush?: boolean; children: ReactNode }) {
  return (
    <section className={`field field-${cloth} overflow-hidden`}>
      <div className={`wrap pt-[clamp(4.5rem,9vw,8rem)] ${flush ? "" : "pb-[clamp(4.5rem,9vw,8rem)]"}`}>
        <h2 className="t-title max-w-[24ch]">{title}</h2>
        {intro && <p className="t-lead mt-6 max-w-[58ch]">{intro}</p>}
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}

/** Prose on the left, a plain list of what exists on the right. */
export function Split({ children, listTitle, items }: { children: ReactNode; listTitle: string; items: string[] }) {
  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
      <div className="max-w-[60ch] space-y-5">{children}</div>
      <div>
        <h3 className="t-sub">{listTitle}</h3>
        <ul className="mt-5">
          {items.map((item) => (
            <li key={item} className="stitch max-w-[60ch] py-3.5">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export type Fact = { h: string; p: string };

export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl>
      {facts.map((f) => (
        <div key={f.h} className="stitch grid gap-x-14 gap-y-2 py-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <dt className="t-sub font-semibold">{f.h}</dt>
          <dd className="max-w-[62ch]">{f.p}</dd>
        </div>
      ))}
    </dl>
  );
}

export type Shot = { src: string; alt: string; caption?: string; width: number; height: number };

export function Screen({ shot, priority = false, sizes = "(min-width: 1024px) 50vw, 100vw", className = "" }: { shot: Shot; priority?: boolean; sizes?: string; className?: string }) {
  return (
    <figure className={className}>
      <Image src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} priority={priority} sizes={sizes} className="screen block h-auto w-full" />
      {shot.caption && <figcaption className="mt-4 max-w-[52ch]">{shot.caption}</figcaption>}
    </figure>
  );
}

export function NextCase({ href, name, tagline }: { href: string; name: string; tagline: string }) {
  return (
    <section className="field field-wall">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-14 gap-y-8 py-[clamp(4rem,7vw,6rem)]">
        <div>
          <h2 className="t-name">{name}</h2>
          <p className="t-lead mt-5 max-w-[44ch]">{tagline}</p>
        </div>
        <LabelLink href={href}>{`How I built ${name}`}</LabelLink>
      </div>
    </section>
  );
}
