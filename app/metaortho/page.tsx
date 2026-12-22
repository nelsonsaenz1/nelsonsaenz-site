import type { Metadata } from "next";
import { CaseHero, CaseSection, Facts, NextCase, Screen, Split, type Shot } from "@/components/case/CaseStudy";
import ContactSection from "@/components/site/ContactSection";
import Clip from "@/components/ui/Clip";

export const metadata: Metadata = {
  title: "MetaOrtho, a GLP-1 care platform",
  description: "How Nelson Saenz built MetaOrtho with two physicians: a branching clinical assessment, a patient portal and one score for 28 biomarkers. Built, not launched.",
  alternates: { canonical: "/metaortho" },
};

const shot = (file: string, alt: string, width: number, height: number, caption?: string): Shot => ({ src: `/metaortho/${file}`, alt, width, height, caption });

const home = shot("home.jpg", "metaortho.com home page: GLP-1 care should be personalized", 1440, 900);
const portal = shot("portal.jpg", "Patient portal sign-in", 1440, 900, "Behind the sign-in: protocol, labs, body composition and care team.");
const consult = shot("consult.jpg", "How your specialty consult works, in four numbered steps", 1440, 900, "Every step of a consult is spelled out before anyone pays for one.");
const homeMobile = shot("home-mobile.jpg", "metaortho.com on a phone", 1000, 1690, "The home page at phone width.");

export default function MetaOrthoPage() {
  return (
    <main id="main">
      <CaseHero
        title="MetaOrtho"
        tagline="A GLP-1 care platform I built with my dad, who is an orthopedic surgeon, and an endocrinologist. The clinical model is theirs. Everything on the screen is mine. We never launched it to patients, so this page is about the build."
        meta={[
          ["My part", "Co-founder, product and engineering"],
          ["Since", "2025"],
          ["Runs on", "Next.js, Supabase and Vercel"],
          ["Status", "Built, not launched"],
        ]}
        links={[
          { label: "Try the assessment", href: "https://metaortho.com/assessment" },
          { label: "metaortho.com", href: "https://metaortho.com" },
          { label: "Code on GitHub", href: "https://github.com/nelsonsaenz1/metaortho" },
        ]}
      >
        <Screen shot={home} priority />
      </CaseHero>

      <CaseSection
        title="Most GLP-1 telehealth is a prescription funnel"
        intro="We designed the opposite: a surgeon and an endocrinologist reviewing candidacy, dose, side effects, and what the drug does to bone, muscle and joints."
      >
        <Split
          listTitle="What I built"
          items={[
            "A free assessment that branches as you answer and sorts people into standard, enhanced and high-risk management.",
            "Booking and consult requests, with email, and a waitlist for states we weren’t licensed in.",
            "A patient portal for protocol, labs, body composition, side effects and care team.",
            "One score from 0 to 100 that sums up 28 biomarkers across six body systems and moves from visit to visit.",
            "The marketing site, including a sources page for every clinical claim.",
            "Twelve legal and compliance pages, including privacy, telehealth consent and accessibility.",
          ]}
        >
          <p>
            My partners were Dr. Jay M. Saenz, a board-certified orthopedic surgeon, and Dr. Kashif Latif, a board-certified endocrinologist. I made the
            brand, the design system, the copy, the assessment logic, the booking flow, the portal, the email, the legal pages and the deploys. It comes to
            about 18,000 lines of TypeScript.
          </p>
          <p>
            The scoring is a typed question graph with plain rules, and no trained model. I revised it with both physicians until they trusted what it
            said. Every page carries the disclaimers it needs, every claim has a source, and the assessment says it’s educational until a licensed
            clinician is involved.
          </p>
        </Split>
      </CaseSection>

      <section className="field field-first">
        <div className="wrap grid items-center gap-x-14 gap-y-10 py-[clamp(4.5rem,9vw,8rem)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Clip
            src="/metaortho/assessment-flow.mp4"
            poster="/metaortho/assessment-flow-poster.jpg"
            width={1280}
            height={800}
            label="Screen recording of the assessment: age, sex, height, weight and GLP-1 history, one question at a time"
          />
          <div>
            <h2 className="t-title">One question per screen</h2>
            <p className="mt-6 max-w-[46ch]">
              A single tap answers it and the next one slides in. The branching decides what to ask, so nobody sees a question that doesn’t apply to them.
            </p>
            <p className="mt-4 max-w-[46ch]">Recorded in October 2026 with example answers.</p>
          </div>
        </div>
      </section>

      <CaseSection title="From a free profile to a follow-up visit" intro="I designed every flow at phone width before widening it.">
        <div className="grid items-end gap-x-10 gap-y-12 lg:grid-cols-[5fr_5fr_2.4fr]">
          <Screen shot={consult} />
          <Screen shot={portal} />
          <Screen shot={homeMobile} sizes="(min-width: 1024px) 16rem, 60vw" className="max-lg:max-w-[16rem]" />
        </div>
      </CaseSection>

      <CaseSection
        title="Plain on purpose"
        intro="Healthcare punishes cleverness. A compliance reviewer or a new engineer should be able to read all of it in an afternoon."
        cloth="second"
      >
        <Facts
          facts={[
            {
              h: "Assessment engine",
              p: "A typed question graph with branching, a scoring module that maps answers to tiers and flags, and tests over the scoring rules. It records where people stop, so the questionnaire can be shortened with evidence.",
            },
            {
              h: "The score",
              p: "28 biomarkers from labs, body scans, vitals and side-effect reports are normalized against reference ranges and weighted across six body systems. The breakdown is one tap away.",
            },
            { h: "Portal and sign-in", p: "Supabase with server-rendered, cookie-based sessions and protected routes. Health data never goes into a URL or into analytics." },
            { h: "Email and alerts", p: "Resend sends the transactional mail. An edge function posts new consult requests to Slack so the physicians see them without opening a dashboard." },
            { h: "Compliance", p: "Writing the legal pages, consent flows and citations early meant every marketing claim had to earn its place. The audits live in the repo beside the code." },
            { h: "Free profile first", p: "A free assessment is a much smaller ask than a paid consult, and it hands the physician a structured brief before the visit." },
          ]}
        />
      </CaseSection>

      <NextCase href="/cinch" name="Cinch" tagline="An iPhone app that dresses you from the clothes you own. On the App Store now." />
      <ContactSection />
    </main>
  );
}
