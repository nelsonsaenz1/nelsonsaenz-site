import type { Metadata } from "next";
import { BriefRun, Crew } from "@/components/AgentDemos";
import { Contact, SiteHeader } from "@/components/Site";
import { Hero, NextSystem, Rows, Section, Stack } from "@/components/Teardown";
import { links } from "@/lib/content";

export const metadata: Metadata = {
  title: "How my agent systems work",
  description:
    "The agent systems Nelson Saenz built: skills and context files that turn a client brief into a project, a crew of agents that runs around the clock, and a store operated by agents.",
  alternates: { canonical: "/agents" },
};

const store = ["Product research", "Ad optimization", "Daily store operations"];

export default function AgentsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Hero
          title="Agent systems"
          lead="Three systems where AI agents do real work: the one my team runs projects on, a crew that works around the clock, and a store that agents operate."
          meta={[
            ["My part", "Designed and built all three"],
            ["Skills in production", "4"],
            ["Skill versions", "11+ in 30 days"],
            ["Runs on", "Claude skills, Claude Code, MCP"],
          ]}
          links={[
            { label: "Back to the ride", href: "/#agents" },
            { label: "Email me", href: `mailto:${links.email}` },
          ]}
        />

        <Section title="A brief becomes a project" intro="The Office Hours agent system. A raw client brief goes in, and a platform-ready project comes out in minutes.">
          <BriefRun />
          <p className="mute t-small mt-4">This shows the order of a run. It is not a recording, and it holds no client data.</p>
        </Section>

        <Section title="A crew that hands work around" intro="Mastermind. Four agents on a Mac Mini, running around the clock.">
          <Crew />
          <p className="mute t-small mt-4">A demonstration of the handoff. It is where I test agent designs before they go into a product.</p>
        </Section>

        <Section title="A store run by agents" intro="Glacwell. Agents do the work, and one person oversees them.">
          <div className="grid gap-3 md:grid-cols-4">
            {store.map((job) => (
              <div key={job} className="node !min-h-0 !p-4">
                <p className="run-kind">Agent</p>
                <p className="node-name mt-1 !text-[1.0625rem]">{job}</p>
              </div>
            ))}
            <div className="node !min-h-0 !p-4" data-lit="true">
              <p className="run-kind">Human</p>
              <p className="node-name mt-1 !text-[1.0625rem]">One store manager</p>
            </div>
          </div>
        </Section>

        <Section title="How they’re built" intro="Agents are only as good as what is written down for them.">
          <Rows
            items={[
              {
                h: "Context lives in files",
                p: "What the team knows is kept in versioned context files, so an agent starts each project with the same knowledge a person would need, and a change has a history.",
              },
              {
                h: "Skills are versioned like code",
                p: "Four production skills went through 11+ versions in 30 days. Each version came from running the skill on real work and fixing what it got wrong.",
              },
              {
                h: "Guardrails are inside the skill",
                p: "Sourcing method, screening standards and MNPI compliance rules are written into the skills themselves, so they apply on every run.",
              },
              {
                h: "A place to test designs",
                p: "The crew on the Mac Mini is where I try agent designs first. What holds up there goes into a product.",
              },
            ]}
          />
        </Section>

        <Section title="Stack">
          <Stack
            rows={[
              ["Office Hours agent system", "Claude skills, MCP, browser automation, Notion"],
              ["Mastermind", "Claude Code, git worktrees, MCP, Discord"],
              ["Glacwell", "Next.js storefront, agent network"],
            ]}
          />
        </Section>

        <NextSystem href="/metaortho" name="MetaOrtho" line="A GLP-1 care platform, built with two physicians." />
      </main>
      <Contact />
    </>
  );
}
