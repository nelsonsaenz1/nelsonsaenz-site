import Image from "next/image";
import Rack from "@/components/home/Rack";
import ContactSection from "@/components/site/ContactSection";
import SiteHeader from "@/components/site/SiteHeader";
import Clip from "@/components/ui/Clip";
import { A, LabelLink } from "@/components/ui/Link";
import { experience, intro, jobStage, links, nowItems, smallProjects } from "@/lib/content";

/** Rebuild a few times a day so the job dates in lib/content.ts stay true. */
export const revalidate = 21600;

const phones = [
  { file: "today", alt: "Cinch home screen: one outfit for a gray 63 degree Wednesday, with a Wear this button", className: "" },
  { file: "closet", alt: "Cinch closet screen: a grid of 84 garments with filters", className: "mb-[-24%]" },
];

export default function Home() {
  const stage = jobStage(new Date());

  return (
    <main id="main">
      <div className="field field-wall flex flex-col lg:min-h-[max(36rem,calc(100svh-15.5rem))]">
        <SiteHeader />
        <div className="wrap grid flex-1 gap-x-8 lg:grid-cols-[1fr_minmax(0,30rem)]">
          <div className="self-center pb-10 pt-12 lg:py-14">
            <h1 className="t-hero max-w-[12ch]">I build software with the people who will use it.</h1>
            <p className="t-lead mt-7 max-w-[46ch]">{intro[stage]}</p>
          </div>
          <Image
            src="/nelson.webp"
            alt="Nelson Saenz in a navy jacket, white shirt and blue tie"
            width={780}
            height={708}
            priority
            unoptimized
            className="block w-[min(100%,25rem)] self-end justify-self-center lg:w-full lg:justify-self-end"
          />
        </div>
      </div>

      <Rack />

      <section aria-labelledby="now" className="field field-page">
        <div className="wrap pb-[clamp(4.5rem,9vw,8rem)] pt-[clamp(3rem,6vw,5rem)]">
          <h2 id="now" className="t-title">
            What I’m doing now
          </h2>
          <ul className="mt-9 grid gap-x-12 gap-y-9 md:grid-flow-col md:auto-cols-fr">
            {nowItems(stage).map((item) => (
              <li key={item.name} className="stitch pt-5">
                <h3 className="t-sub">
                  <A href={item.href}>{item.name}</A>
                </h3>
                <p className="mt-1.5 font-semibold">{item.when}</p>
                <p className="mt-3 max-w-[42ch]">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="work" aria-labelledby="cinch" className="field field-first overflow-hidden">
        <div className="wrap grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="pt-[clamp(4.5rem,9vw,8rem)] lg:pb-[clamp(4.5rem,9vw,8rem)]">
            <h2 id="cinch" className="t-name">
              Cinch
            </h2>
            <p className="t-sub mt-6 max-w-[24ch] font-semibold">An iPhone app that tells you what to wear from the clothes you own.</p>
            <p className="mt-6 max-w-[48ch]">
              You photograph ten pieces and it dresses you every morning. The styling runs on the phone, so it works offline, costs nothing per
              outfit, and can tell you why it picked what it picked. AI reads the photos and writes the sentence. It doesn’t choose the clothes.
            </p>
            <p className="mt-4 max-w-[48ch]">
              I designed it, wrote it and shipped it alone. It holds a 5.0 on the App Store from its first six ratings.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <LabelLink href={links.appStore}>Get it on the App Store</LabelLink>
              <A href="/cinch">How I built Cinch</A>
            </div>
          </div>
          <ul className="grid grid-cols-2 items-end gap-4 self-end sm:gap-8 max-lg:mx-auto max-lg:max-w-xl lg:pt-[clamp(4.5rem,9vw,8rem)]">
            {phones.map((p) => (
              <li key={p.file} className={p.className}>
                <Image src={`/cinch/phone-${p.file}.webp`} alt={p.alt} width={760} height={1219} sizes="(min-width: 1024px) 22rem, 46vw" className="phone" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="metaortho" className="field field-second">
        <div className="wrap grid items-center gap-x-14 gap-y-12 py-[clamp(4.5rem,9vw,8rem)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Clip
            src="/metaortho/assessment-flow.mp4"
            poster="/metaortho/assessment-flow-poster.jpg"
            width={1280}
            height={800}
            label="Screen recording of the MetaOrtho assessment, one question per screen"
            className="max-lg:order-2"
          />
          <div>
            <h2 id="metaortho" className="t-name">
              MetaOrtho
            </h2>
            <p className="t-sub mt-6 max-w-[26ch] font-semibold">A GLP-1 care platform I built with my dad and an endocrinologist.</p>
            <p className="mt-6 max-w-[48ch]">
              My dad is an orthopedic surgeon. The clinical model belongs to the two physicians and I made everything on the screen: an intake that
              sorts patients by risk and briefs the doctor, a patient portal, and one score that sums up 28 biomarkers.
            </p>
            <p className="mt-4 max-w-[48ch]">We never launched it to patients. The assessment is open if you want to try it.</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <LabelLink href="https://metaortho.com/assessment">Try the assessment</LabelLink>
              <A href="/metaortho">How I built MetaOrtho</A>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="more" className="field field-page">
        <div className="wrap py-[clamp(4.5rem,9vw,8rem)]">
          <h2 id="more" className="t-title">
            Smaller things
          </h2>
          <ul className="mt-9">
            {smallProjects.map((p) => (
              <li key={p.name} className="stitch grid gap-x-14 gap-y-2 py-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div>
                  <h3 className="t-sub">{p.name}</h3>
                  <p className="mt-1">{p.what}</p>
                </div>
                <p className="max-w-[60ch]">
                  {p.body}{" "}
                  {p.link && <A href={p.link.href}>{p.link.label}</A>}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="how" className="field field-wall">
        <div className="wrap py-[clamp(5rem,11vw,10rem)]">
          <h2 id="how" className="t-creed">
            <span className="block">Find the slow, manual part. </span>
            <span className="block">Build the system that removes it. </span>
            <span className="block">Prove it until the team adopts it.</span>
          </h2>
          <div className="mt-12 grid gap-x-14 gap-y-6 lg:grid-cols-2">
            <p className="t-lead max-w-[52ch]">
              A tool nobody uses is a demo. I run internal tools on real work first, measure the time they save, and keep going until people can use
              them without me in the room.
            </p>
            <p className="t-lead max-w-[52ch]">
              I use AI agents to research, build and check in parallel. I keep the architecture, the testing and the release for myself, and I only
              hand a model the parts it’s better at.
            </p>
          </div>
        </div>
      </section>

      <section id="background" aria-labelledby="background-title" className="field field-page">
        <div className="wrap pb-[clamp(4.5rem,9vw,8rem)] pt-[clamp(4.5rem,9vw,8rem)]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
            <h2 id="background-title" className="t-title">
              Background
            </h2>
            <A href={links.resume}>Resume (PDF)</A>
          </div>
          <ol className="mt-9">
            {experience(stage).map((e) => (
              <li key={e.company} className="stitch grid gap-x-14 gap-y-2 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div>
                  <h3 className="t-sub">{e.company}</h3>
                  <p className="mt-0.5">{e.role}</p>
                </div>
                <div className="grid gap-x-10 gap-y-1 md:grid-cols-[1fr_13rem]">
                  <p className="max-w-[52ch] max-md:order-2">{e.body}</p>
                  <p className="md:text-right">
                    <span className="font-semibold">{e.period}</span>
                    {e.where && <span className="max-md:before:content-[',_'] md:block">{e.where}</span>}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="stitch grid gap-x-14 gap-y-10 pt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div>
              <h3 className="t-sub">School</h3>
              <p className="mt-3 max-w-[44ch]">
                BBA in Finance from SMU’s Cox School of Business, May 2026, with a 3.80 GPA. I was a Second Century Scholar and part of the EnCap and
                LCM alternative asset management program. I also hold Wall Street Prep’s financial modeling certification.
              </p>
            </div>
            <div>
              <h3 className="t-sub">Off the clock</h3>
              <p className="mt-3 max-w-[52ch]">
                I’m 23. I like Christopher Nolan movies, Pierce Brown books, the Stoics, the All-In podcast, being on the water, and the cheesecake at
                Veniero’s.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ContactSection />
    </main>
  );
}
