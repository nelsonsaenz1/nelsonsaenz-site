export const links = {
  email: "nelsonjsaenz@gmail.com",
  phone: "(901) 831-0311",
  phoneHref: "tel:+19018310311",
  github: "https://github.com/nelsonsaenz1",
  linkedin: "https://www.linkedin.com/in/nelson-saenz-28502a272/",
  resume: "/Nelson_Saenz_Resume.pdf",
  site: "https://nelsonsaenz.vercel.app",
  appStore: "https://apps.apple.com/us/app/cinch-outfit-planner-closet/id6798479578",
  cinchSite: "https://cinchstyle.com",
  metaortho: "https://metaortho.com",
  metaorthoCode: "https://github.com/nelsonsaenz1/metaortho",
  kingCompany: "https://kingcompanyconsulting.com",
  officeHours: "https://officehours.com",
};

/** Shown in the footer. Update it when you touch the content. */
export const updated = "December 2026";

/**
 * The job change, kept in one place. The site rereads the date a few times a
 * day, so the wording moves from "joining" to "at" on its own.
 */
const LAST_DAY_AT_OFFICE_HOURS = "2027-01-15";
const FIRST_DAY_AT_KING_COMPANY = "2027-01-18";

export type JobStage = "before" | "between" | "started";

export function jobStage(now: Date): JobStage {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
  if (today >= FIRST_DAY_AT_KING_COMPANY) return "started";
  return today > LAST_DAY_AT_OFFICE_HOURS ? "between" : "before";
}

export const role: Record<JobStage, string> = {
  before: "Forward deployed engineer at King & Company from January 2027",
  between: "Forward deployed engineer at King & Company from January 18",
  started: "Forward deployed engineer at King & Company",
};

/** Counted from the Cinch repository and its production database in December 2026. */
export const cinchSpec: [string, string, string][] = [
  ["290,000", "lines of TypeScript", "App, edge functions and tests. Generated types left out."],
  ["63", "Postgres tables", "Every one under row-level security, with 140 policies."],
  ["534", "database assertions", "27 pgTAP files prove the policies for every role, on every change."],
  ["123", "migrations", "Append-only, and replayed from zero in CI."],
  ["21", "edge functions", "8,000 lines of Deno, with a schema at every trust boundary."],
  ["15", "scheduled jobs", "pg_cron runs pushes, feed syncs, exports and cleanup."],
  ["261", "unit test files", "The styling engine is pure functions, so the tests are its contract."],
  ["2", "native Swift modules", "Vision cutouts, on-device speech and MapKit search."],
];

export type System = { name: string; kind: string; body: string; stack: string; link?: { label: string; href: string } };

export const systems: System[] = [
  {
    name: "MetaOrtho",
    kind: "GLP-1 care platform, built with two physicians",
    body: "A branching clinical assessment with tiered risk scoring, a patient portal, booking, and one 0 to 100 score that rolls up 28 biomarkers across six body systems. 19,000 lines of TypeScript. Built, not launched to patients.",
    stack: "Next.js, Supabase Postgres and auth, edge functions, Resend, Slack webhooks",
    link: { label: "How MetaOrtho is built", href: "/metaortho" },
  },
  {
    name: "Office Hours agent system",
    kind: "The AI operating system my team runs projects on",
    body: "Versioned context files, custom skills and document pipelines that turn a raw client brief into a platform-ready project in minutes. Four production skills went through 11+ versions in 30 days, with sourcing method, screening standards and MNPI compliance guardrails written into them.",
    stack: "Claude skills, MCP, browser automation, Notion",
    link: { label: "How the agents work", href: "/agents" },
  },
  {
    name: "Mastermind",
    kind: "A multi-agent system that runs around the clock",
    body: "Orchestrator, executor, developer and researcher agents on a Mac Mini. They pick up work, hand it to each other, and report to me on Discord. It’s where I test agent designs before they go into a product.",
    stack: "Claude Code, git worktrees, MCP, Discord",
  },
  {
    name: "Glacwell",
    kind: "An online store operated by AI agents",
    body: "Agents handle product research, ad optimization and daily store operations. One human store manager oversees them.",
    stack: "Next.js storefront, agent network",
  },
  {
    name: "Soval AI",
    kind: "Hands-on AI setup for other people’s work",
    body: "Before Office Hours, people paid me by the hour to build agents and workflows with them and teach them to run those on their own.",
    stack: "Agents, workflows, training",
    link: { label: "Visit Soval AI", href: "https://soval-ai.vercel.app" },
  },
];

/** Every outside system wired into something I run. [service, what it does there, where] */
export const integrations: [string, string, string][] = [
  ["Apple App Store", "Server notifications received first-hand and verified against a pinned root certificate", "Cinch"],
  ["Sign in with Apple", "Identity token exchanged for a Supabase session, with the nonce checked on the server", "Cinch"],
  ["Apple Vision, Speech, MapKit", "Garment cutouts, on-device transcription and venue search, through Swift modules", "Cinch"],
  ["Supabase", "Postgres, auth, storage, realtime channels, edge functions and pg_cron", "Cinch, MetaOrtho"],
  ["OpenRouter", "Vision and language models, chosen from a config table so they change without a release", "Cinch"],
  ["Superwall", "Paywalls and trials, with purchases reconciled to accounts on the server", "Cinch"],
  ["Expo EAS", "Builds, over-the-air updates, TestFlight and push delivery", "Cinch"],
  ["PostHog", "Product analytics for activation, paywall conversion and retention", "Cinch"],
  ["Open-Meteo", "Forecasts and geocoding for weather-aware outfits", "Cinch"],
  ["Awin, Rakuten, Datafeedr", "Affiliate product feeds synced nightly into a 25,000-product catalog", "Cinch"],
  ["Pinterest", "OAuth connection with single-use, expiring state tokens", "Cinch"],
  ["Resend", "Transactional and support email from verified domains", "Cinch, MetaOrtho"],
  ["Slack", "New consult requests posted by an edge function on a database webhook", "MetaOrtho"],
  ["GitHub Actions", "Typecheck, lint, unit tests, iOS bundle, database tests and migration replay", "Cinch"],
  ["Vercel", "Hosting and deploys for the web properties", "All"],
];

export type Experience = { company: string; role: string; period: string; where?: string; body: string };

export function experience(stage: JobStage): Experience[] {
  return [
    {
      company: "King & Company",
      role: "Forward deployed engineer",
      period: stage === "started" ? "2027 to now" : "From January 2027",
      body: "AI workflows and production systems, built inside client teams.",
    },
    {
      company: "Cinch",
      role: "Founder and product engineer",
      period: "2026 to now",
      where: "New York",
      body: "A production iOS app, built and run alone: React Native, Postgres, AI, subscriptions, analytics and every release.",
    },
    {
      company: "Office Hours",
      role: "Client Solutions Associate",
      period: stage === "before" ? "2026 to now" : "2026 to January 2027",
      where: "New York",
      body: "Expert network projects for investors and companies, and the agent system the team runs them on.",
    },
    {
      company: "MetaOrtho",
      role: "Co-founder, product and engineering lead",
      period: "2025 to now",
      where: "Remote",
      body: "Designed and engineered a physician-led GLP-1 telehealth product end to end.",
    },
    {
      company: "Glacwell",
      role: "Founder",
      period: "2026 to now",
      where: "Dallas",
      body: "An e-commerce operation run by a network of AI agents.",
    },
    {
      company: "Better Brain",
      role: "Startup intern",
      period: "Summer 2025",
      where: "New York",
      body: "Built and launched the storefront, and sourced 15+ manufacturers and wholesalers.",
    },
    {
      company: "Broadway Bank",
      role: "Private wealth management intern",
      period: "Summer 2025",
      where: "San Antonio",
      body: "Built portfolio models in Fi-Tek GWES and brought AI into the work behind a $3.6B asset allocation meeting.",
    },
    {
      company: "Hey! Food is Ready",
      role: "Summer intern",
      period: "Summer 2024",
      where: "London",
      body: "Added 20% in revenue through market analysis and outreach.",
    },
  ];
}
