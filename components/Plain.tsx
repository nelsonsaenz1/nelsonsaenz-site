import { A } from "@/components/Link";
import { Contact, SiteHeader } from "@/components/Site";
import { Figures } from "@/components/Teardown";
import { experience, integrations, links, role, systems, type JobStage } from "@/lib/content";

/** One line per project. The long versions live on the detail pages. */
const projects: { name: string; line: string; href?: string }[] = [
  { name: "Cinch", line: "A live iOS app, built and run alone. 63 Postgres tables under row-level security, 21 edge functions, native Swift.", href: "/cinch" },
  ...systems.map((s) => ({ name: s.name, line: `${s.kind}.`, href: s.link?.href })),
];

/** Everything on the ride as one short page of rows. Served at /text, and in place of the ride when WebGL is missing or reduced motion is on. */
export default function Plain({ stage }: { stage: JobStage }) {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="wrap sec">
          <h1 className="t-hero">Nelson Saenz</h1>
          <p className="t-lead mt-5 max-w-[46ch]">I build production systems end to end. {role[stage]}.</p>
          <div className="mt-10">
            <Figures
              lead
              items={[
                ["290,000", "lines of TypeScript in Cinch"],
                ["15", "outside services wired in"],
                ["4", "agent skills in production"],
              ]}
            />
          </div>
          <p className="mt-10 flex flex-wrap gap-3">
            <A href={`mailto:${links.email}`} className="btn btn-solid">
              Email me
            </A>
            <A href={links.resume} className="btn">
              Open resume
            </A>
            <A href={links.github} className="btn">
              View GitHub
            </A>
          </p>
          {/* The one picture on this page: the ride as a 28 second film. It never plays by itself, so reduced motion is respected. */}
          <figure className="shot mt-12 max-w-[60rem]">
            <video controls muted playsInline preload="none" poster="/trailer-poster.jpg" width={1280} height={720} aria-label="The ride in 28 seconds: a marble rolls past all eight stops. No sound.">
              <source src="/trailer.mp4" type="video/mp4" />
            </video>
          </figure>
        </section>

        <section id="projects" className="rule">
          <div className="wrap sec">
            <h2 className="t-title">Projects</h2>
            <ul className="rows mt-6">
              {projects.map((p) => (
                <li key={p.name} className="plain-row">
                  <h3 className="font-semibold">{p.href ? <A href={p.href}>{p.name}</A> : p.name}</h3>
                  <p className="max-w-[64ch]">{p.line}</p>
                  <span />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="integrations" className="rule">
          <div className="wrap sec">
            <h2 className="t-title">Integrations</h2>
            <ul className="plain-list mt-6">
              {integrations.map(([name, , where]) => (
                <li key={name}>
                  <span className="font-semibold">{name}</span>
                  <span className="mute">{where}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="experience" className="rule">
          <div className="wrap sec">
            <h2 className="t-title">Experience</h2>
            <ul className="rows mt-6">
              {experience(stage).map((e) => (
                <li key={e.company} className="plain-row">
                  <h3 className="font-semibold">{e.company}</h3>
                  <p>{e.role}</p>
                  <p>{[e.period, e.where].filter(Boolean).join(", ")}</p>
                </li>
              ))}
              <li className="plain-row">
                <h3 className="font-semibold">Southern Methodist University</h3>
                <p>BBA in Finance, Cox School of Business. GPA 3.80</p>
                <p>May 2026</p>
              </li>
            </ul>
            <p className="mt-6">
              <A href={links.resume}>Resume, one page (PDF)</A>
            </p>
          </div>
        </section>
      </main>
      <Contact />
    </>
  );
}
