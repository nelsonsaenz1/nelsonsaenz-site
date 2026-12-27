import Clip from "@/components/Clip";
import { Contact, SiteHeader } from "@/components/Site";
import { Figures, Hero, More, NextSystem, Rows, Section, Stack } from "@/components/Teardown";
import { links } from "@/lib/content";
import { pageMeta } from "@/lib/meta";
import ScoreDrawing from "@/components/figures/ScoreDrawing";

export const metadata = pageMeta({
  title: "MetaOrtho",
  description: "A GLP-1 care platform I engineered with two physicians: a branching clinical assessment, tiered risk scoring and one 0 to 100 score for 28 biomarkers. Built, not launched to patients.",
  path: "/metaortho",
  image: "/og-metaortho.png",
  alt: "MetaOrtho. 28 biomarkers, 6 body systems, 14,800 lines of TypeScript.",
});

const pipeline = [
  ["Assessment", "A typed question graph that branches as you answer"],
  ["Scoring", "Plain rules map answers to a tier and flags"],
  ["Postgres", "Stored under row-level security"],
  ["Edge function", "Fired by a database webhook on a consult request"],
  ["Slack and email", "The team is alerted. Opt-ins get a welcome email"],
];

export default function MetaOrthoPage() {
  return (
    <>
      <SiteHeader current="/metaortho" />
      <main id="main" className="dusk" data-app="metaortho">
        <Hero
          logo="metaortho"
          title="MetaOrtho"
          lead="GLP-1 care, engineered end to end with two physicians. Built, and not launched to patients."
          figures={[
            ["28", "biomarkers in one 0 to 100 score"],
            ["6", "body systems behind that score"],
            ["14,800", "lines of TypeScript"],
          ]}
          links={[
            { label: "Try the assessment", href: `${links.metaortho}/assessment` },
            { label: "Visit metaortho.com", href: links.metaortho },
          ]}
          visual={
            <Clip
              src="/metaortho/assessment-flow.mp4"
              poster="/metaortho/assessment-flow-poster.jpg"
              width={1280}
              height={800}
              label="Screen recording of the assessment: age, sex, height, weight and GLP-1 history, one question at a time. Recorded in December 2026 with example answers."
            />
          }
        />
        <ScoreDrawing />

        <Section title="From an answer to a consult request">
          <ol className="pipe">
            {pipeline.map(([name, sub], i) => (
              <li key={name} className="node node-lg">
                <p className="num mute t-small">{i + 1}</p>
                <p className="node-name mt-1">{name}</p>
                <p className="node-sub">{sub}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="In numbers">
          <Figures
            items={[
              ["3", "risk tiers, from typed rules with unit tests"],
              ["0", "trained models to drift or explain to a regulator"],
              ["0", "health data in a URL or in analytics"],
              ["12", "legal and compliance pages, kept beside the code"],
            ]}
          />
        </Section>

        <More label="Five parts and the stack">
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

        <NextSystem href="/agents" name="Agent systems" line="AI agents that run my team’s projects." />
      </main>
      <Contact />
    </>
  );
}
