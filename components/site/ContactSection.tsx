import { A } from "@/components/ui/Link";
import { links, updated } from "@/lib/content";

/** The one ask, shared by every page, with the colophon under it. */
export default function ContactSection() {
  return (
    <section id="contact" className="field field-close">
      <div className="wrap pb-8 pt-[clamp(5rem,11vw,10rem)]">
        <h2 className="t-name">Coffee in New York?</h2>
        <p className="t-lead mt-7 max-w-[34ch]">I’m in Manhattan and happy to come to you. Email me and I’ll send a few times.</p>
        <p className="mt-9">
          <A href={`mailto:${links.email}`} className="link break-all text-[clamp(1.375rem,3.6vw,2.75rem)] font-semibold tracking-[-0.03em]">
            {links.email}
          </A>
        </p>
        <footer className="stitch mt-[clamp(4rem,9vw,8rem)] flex flex-wrap justify-between gap-x-10 gap-y-3 pt-6">
          <ul className="-my-2 flex flex-wrap gap-x-7">
            {[
              [links.phone, links.phoneHref],
              ["LinkedIn", links.linkedin],
              ["GitHub", links.github],
              ["Resume (PDF)", links.resume],
            ].map(([label, href]) => (
              <li key={label}>
                <A href={href!} className="link inline-block py-2">
                  {label}
                </A>
              </li>
            ))}
          </ul>
          <p>Updated {updated}</p>
        </footer>
      </div>
    </section>
  );
}
