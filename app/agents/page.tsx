import { BriefRun, Crew } from "@/components/AgentDemos";
import { Contact, SiteHeader } from "@/components/Site";
import { Hero, More, NextSystem, Rows, Section, Stack } from "@/components/Teardown";
import { links } from "@/lib/content";
import { pageMeta } from "@/lib/meta";
import AgentsSketch from "@/components/figures/AgentsSketch";

export const metadata = pageMeta({
  title: "Agent systems",
  description: "Three agent systems I designed and built: skills and context files that turn a client brief into a project, a crew of agents that runs around the clock, and a store operated by agents.",
  path: "/agents",
  image: "/og-agents.png",
  alt: "Agent systems. 4 skills in production, 11+ versions in 30 days, 3 systems.",
});

const store = ["Product research", "Ad optimization", "Daily store operations"];

export default function AgentsPage() {
  return (
    <>
      <SiteHeader current="/agents" />
      <main id="main" className="dusk" data-app="agents">
        <Hero
          logo="officehours"
          title="Agent systems"
          lead="Three systems where AI agents do the work. At Office Hours, a raw client brief becomes a platform-ready project in minutes."
          figures={[
            ["4", "skills in production"],
            ["11+", "skill versions in 30 days"],
            ["3", "agent systems"],
          ]}
          links={[{ label: "Email me", href: `mailto:${links.email}` }]}
          visual={
            <>
              <BriefRun />
              <p className="mute t-small mt-3">The order of a run at Office Hours. Not a recording, and no client data.</p>
            </>
          }
        />
        <AgentsSketch />

        <Section title="Mastermind" intro="Four agents on a Mac Mini, running around the clock. They report to me on Discord.">
          <Crew />
        </Section>

        <Section title="Glacwell" intro="An online store. Agents do three jobs and one person oversees them.">
          <ul className="store">
            {store.map((job) => (
              <li key={job} className="node node-lg">
                <p className="run-kind">Agent</p>
                <p className="node-name mt-1">{job}</p>
              </li>
            ))}
            <li className="node node-lg" data-lit="true">
              <p className="run-kind">Human</p>
              <p className="node-name mt-1">One store manager</p>
            </li>
          </ul>
        </Section>

        <More label="Four design choices and the stack">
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
          <Stack
            rows={[
              ["Office Hours agent system", "Claude skills, MCP, browser automation, Notion"],
              ["Mastermind", "Claude Code, git worktrees, MCP, Discord"],
              ["Glacwell", "Next.js storefront, agent network"],
            ]}
          />
        </More>

        <NextSystem href="/cinch" name="Cinch" line="A live iOS app on 290,000 lines of TypeScript, built and run alone." />
      </main>
      <Contact />
    </>
  );
}
