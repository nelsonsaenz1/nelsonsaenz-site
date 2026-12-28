import type { Metadata } from "next";
import Clip from "@/components/Clip";
import Diorama from "@/components/ride/Diorama";
import ScoreDrawing from "@/components/figures/ScoreDrawing";
import { Contact, SiteHeader } from "@/components/Site";
import { Figures, Hero, More, NextSystem, Rows, Section, Stack, Wired } from "@/components/Teardown";
import { links } from "@/lib/content";

export const metadata: Metadata = {
  title: "How MetaOrtho is built",
  description:
    "A teardown of MetaOrtho, the GLP-1 care platform Nelson Saenz engineered with two physicians: a branching clinical assessment, tiered risk scoring, a patient portal and one score for 28 biomarkers.",
  alternates: { canonical: "/metaortho" },
};

const pipeline = [
  ["Assessment", "A typed question graph that branches as you answer"],
  ["Scoring", "Plain rules that map answers to a tier and flags"],
  ["Postgres", "Submissions stored under row-level security"],
  ["Edge function", "Fired by a database webhook when someone asks for a consult"],
  ["Slack and email", "The team is alerted, and people who opt in get a welcome email"],
];

export default function MetaOrthoPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="dusk" data-app="metaortho">
        <Hero
          logo="metaortho"
          title="MetaOrtho"
          lead="GLP-1 care, designed and engineered end to end with two physicians. Built, and not launched to patients."
          figures={[
            ["28", "biomarkers rolled into one 0 to 100 score"],
            ["6", "body systems behind that score"],
            ["14,800", "lines of TypeScript"],
          ]}
          links={[
            { label: "Try the assessment", href: `${links.metaortho}/assessment` },
            { label: "metaortho.com", href: links.metaortho },
          ]}
        />

        <Diorama place="metaortho" />


        <ScoreDrawing />

        <Section title="Wired in" intro="4 outside services I wired into MetaOrtho.">
          <Wired where="MetaOrtho" />
        </Section>

        <Section title="By the numbers">
          <Figures
            items={[
              ["3", "risk tiers, from typed rules with unit tests"],
              ["0", "trained models to drift or explain to a regulator"],
              ["0", "health data in a URL or in analytics"],
              ["12", "legal and compliance pages, kept beside the code"],
            ]}
          />
        </Section>

        <Section title="From an answer to a consult request" intro="The path from the first question to a request the team sees.">
          <ol className="grid gap-3 md:grid-cols-5">
            {pipeline.map(([name, sub], i) => (
              <li key={name} className="node !min-h-0 !p-4">
                <p className="mute text-[0.8rem] font-semibold">{i + 1}</p>
                <p className="node-name mt-1 !text-[1.0625rem]">{name}</p>
                <p className="node-sub !text-[0.875rem]">{sub}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 grid items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <Clip
              src="/metaortho/assessment-flow.mp4"
              poster="/metaortho/assessment-flow-poster.jpg"
              width={1280}
              height={800}
              label="Screen recording of the assessment: age, sex, height, weight and GLP-1 history, one question at a time"
            />
            <div>
              <h3 className="t-sub">One question per screen</h3>
              <p className="mute mt-3 max-w-[40ch]">The graph decides what to ask next. Recorded in December 2026 with example answers.</p>
            </div>
          </div>
        </Section>

        <More label="How it’s built, in full">
          <Rows
            items={[
              {
                h: "Risk scoring without a model",
                p: "Answers map to standard, enhanced or high-risk management through typed rules with unit tests. There is no trained model to drift or to explain to a regulator. I revised the rules with both physicians until they trusted what it said.",
              },
              {
                h: "One score for 28 biomarkers",
                p: "Labs, body scans, vitals and side-effect reports are normalized against reference ranges and weighted across six body systems into a single 0 to 100 score that moves from visit to visit. The full breakdown is one tap away.",
              },
              {
                h: "Portal and sign-in",
                p: "Supabase auth with server-rendered, cookie-based sessions and protected routes for protocol, labs, body composition and care team. Health data never goes into a URL or into analytics.",
              },
              {
                h: "Alerts and email",
                p: "A database webhook calls an edge function that posts each new request to Slack, authenticated with a shared secret. Resend sends the transactional mail and a scheduled welcome series, with signed unsubscribe links.",
              },
              {
                h: "Compliance in the repo",
                p: "Twelve legal and compliance pages, consent flows and a sources page for every clinical claim. The audits live beside the code, and the assessment says it’s educational until a licensed clinician is involved.",
              },
            ]}
          />
          <Stack
            rows={[
              ["Web", "Next.js App Router, TypeScript, server components"],
              ["Data", "Supabase Postgres with row-level security, cookie-based auth"],
              ["Server code", "Route handlers, a Deno edge function on a database webhook"],
              ["Messaging", "Resend for email, Slack incoming webhooks for alerts"],
              ["Hosting", "Vercel"],
            ]}
          />
        </More>

        <NextSystem href="/cinch" name="Cinch" line="A production iOS app on 290,000 lines of TypeScript, built and run alone." />
      </main>
      <Contact />
    </>
  );
}
