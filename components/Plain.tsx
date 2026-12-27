import SystemMap from "@/components/SystemMap";
import { A } from "@/components/Link";
import { Contact, SiteHeader } from "@/components/Site";
import { cinchSpec, experience, integrations, links, role, systems, type JobStage } from "@/lib/content";
import { color, companyLogos, serviceLogos } from "@/lib/logos";

/** Everything on the ride, as plain text. Served at /text and when 3D is unavailable. */
export default function Plain({ stage }: { stage: JobStage }) {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="sheet">
        <section className="wrap pb-[clamp(2rem,3.5vw,3rem)] pt-[clamp(3rem,5.5vw,4.75rem)]">
          <h1 className="t-hero max-w-[17ch]">I build production systems end to end.</h1>
          <div className="mt-6 grid gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
            <p className="t-lead max-w-[60ch]">
              {role[stage]}. I designed, built and run Cinch alone: a live iOS app on 290,000 lines of TypeScript, a Postgres backend where row-level
              security is the whole security model, 21 edge functions, native Swift, and 15 outside services wired in.
            </p>
            <p className="flex flex-wrap gap-3 lg:justify-end">
              <A href="/cinch" className="btn btn-solid">
                Read the Cinch teardown
              </A>
              <A href={links.github} className="btn">
                GitHub
              </A>
            </p>
          </div>
        </section>

        <section id="systems">
          <div className="wrap pb-[clamp(2.5rem,5vw,4rem)] pt-[clamp(1.5rem,3vw,2.5rem)]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
              <h2 className="t-title">Cinch in production</h2>
              <p className="mute max-w-[52ch]">This is the real architecture. Pick a request and follow it through the system.</p>
            </div>
            <div className="mt-8">
              <SystemMap />
            </div>

            <dl className="mt-[clamp(2.5rem,5vw,4rem)] grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {cinchSpec.map(([n, label, note]) => (
                <div key={label} className="tile">
                  <dt>
                    <span className="num block text-[2.25rem] font-semibold leading-none">{n}</span>
                    <span className="mt-2.5 block font-medium">{label}</span>
                  </dt>
                  <dd className="mute t-small mt-1">{note}</dd>
                </div>
              ))}
            </dl>
            <p className="mute t-small mt-5">
              Counted from the repository and the production database in December 2026. Cinch is{" "}
              <A href={links.appStore}>on the App Store</A>, rated 5.0 from its first six ratings.
            </p>
          </div>
        </section>

        </div>

        <section className="rule">
          <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
            <h2 className="t-title">Other systems I’ve built</h2>
            <ul className="rows mt-8">
              {systems.map((s) => (
                <li key={s.name} className="grid gap-x-10 gap-y-2 py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
                  <div>
                    <h3 className="t-sub">{s.name}</h3>
                    <p className="mute mt-1 max-w-[34ch]">{s.kind}</p>
                  </div>
                  <div>
                    <p className="max-w-[68ch]">{s.body}</p>
                    <p className="mute t-small mt-2.5">{s.stack}</p>
                    {s.link && (
                      <p className="mt-2.5">
                        <A href={s.link.href}>{s.link.label}</A>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="integrations" className="rule">
          <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
              <h2 className="t-title">Integrations</h2>
              <p className="mute max-w-[52ch]">Every outside service wired into something I run, and what it does there.</p>
            </div>
            <table className="mt-8 w-full border-collapse text-left">
              <thead className="max-md:sr-only">
                <tr className="mute t-small border-b border-[var(--line)]">
                  <th scope="col" className="w-[24%] py-2.5 font-normal">Service</th>
                  <th scope="col" className="py-2.5 font-normal">What it does</th>
                  <th scope="col" className="w-[16%] py-2.5 text-right font-normal">Where</th>
                </tr>
              </thead>
              <tbody>
                {integrations.map(([name, what, where], i) => (
                  <tr key={name} className="border-b border-[var(--line)] align-baseline max-md:grid max-md:py-3">
                    <th scope="row" className="py-3 pr-6 font-semibold max-md:py-0">
                      <span className="inline-flex items-center gap-2.5">
                        <span className="flex gap-1" aria-hidden>
                          {serviceLogos[i]![0].map((file) => (
                            <span key={file} className="logo-tile" style={{ backgroundImage: `url(${color(file)})` }} />
                          ))}
                        </span>
                        {name}
                      </span>
                    </th>
                    <td className="py-3 pr-6 max-md:py-0.5">{what}</td>
                    <td className="mute t-small py-3 text-right max-md:py-0 max-md:text-left">{where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="experience" className="rule">
          <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
              <h2 className="t-title">Experience</h2>
              <A href={links.resume}>Resume, one page (PDF)</A>
            </div>
            <ul className="rows mt-8">
              {experience(stage).map((e) => (
                <li key={e.company} className="grid gap-x-10 gap-y-1 py-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_minmax(0,2fr)] lg:items-baseline">
                  <p className="flex items-start gap-3">
                    {companyLogos[e.company] && <span className="logo-tile mt-0.5" style={{ backgroundImage: `url(${companyLogos[e.company]})` }} aria-hidden />}
                    <span>
                      <span className="font-semibold">{e.company}</span>
                      <span className="mute block t-small">{e.role}</span>
                    </span>
                  </p>
                  <p className="max-w-[60ch]">{e.body}</p>
                  <p className="mute t-small lg:text-right">
                    {e.period}
                    {e.where && <span className="lg:block"><span className="lg:hidden">, </span>{e.where}</span>}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mute mt-6 max-w-[80ch]">
              BBA in Finance, Cox School of Business, Southern Methodist University, May 2026. GPA 3.80. Wall Street Prep certification in financial and
              valuation modeling.
            </p>
          </div>
        </section>
      </main>
      <Contact />
    </>
  );
}
