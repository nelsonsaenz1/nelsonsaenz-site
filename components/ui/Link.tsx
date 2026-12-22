import NextLink from "next/link";
import type { ReactNode } from "react";

type Props = { href: string; children: ReactNode; className?: string };

/** One anchor for everything: internal routes use the router, web links open a new tab, mailto and tel stay put. */
export function A({ href, children, className = "link" }: Props) {
  if (href.startsWith("/") && !href.endsWith(".pdf")) {
    return (
      <NextLink href={href} className={className}>
        {children}
      </NextLink>
    );
  }
  const external = href.startsWith("http");
  return (
    <a href={href} className={className} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
      {children}
    </a>
  );
}

/** The main action, drawn as a woven label sewn onto the cloth. */
export function LabelLink(props: Props) {
  return <A {...props} className={`label ${props.className ?? ""}`} />;
}
