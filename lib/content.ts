export const links = {
  email: "nelsonjsaenz@gmail.com",
  phone: "(901) 831-0311",
  phoneHref: "tel:+19018310311",
  github: "https://github.com/nelsonsaenz1",
  linkedin: "https://www.linkedin.com/in/nelson-saenz-28502a272/",
  resume: "/Nelson_Saenz_Resume.pdf",
  site: "https://nelsonsaenz.vercel.app",
  appStore: "https://apps.apple.com/us/app/cinch-outfit-planner-closet/id6798479578",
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

export const intro: Record<JobStage, string> = {
  before:
    "I’m Nelson. I shipped an iOS app on my own, built a care platform with two physicians, and wrote the AI tools my team at Office Hours uses every day. In January I join King & Company to do that inside other people’s businesses.",
  between:
    "I’m Nelson. I shipped an iOS app on my own, built a care platform with two physicians, and wrote the AI tools my team at Office Hours used every day. I start at King & Company on January 18.",
  started:
    "I’m Nelson. I work at King & Company, building AI tools inside other people’s businesses. Before that I shipped an iOS app on my own and built a care platform with two physicians.",
};

export type NowItem = { name: string; when: string; body: string; href: string };

const cinchNow: NowItem = {
  name: "Cinch",
  when: "On the App Store",
  body: "My iOS app. It launched in August 2026, and I still do all of it.",
  href: "/cinch",
};

const kingCompany = "Its engineers sit with a client’s team and build AI workflows on the team’s real documents and deals.";

export function nowItems(stage: JobStage): NowItem[] {
  if (stage === "started") {
    return [{ name: "King & Company", when: "Since January 2027", body: `I work here now. ${kingCompany}`, href: links.kingCompany }, cinchNow];
  }
  const joining: NowItem = { name: "King & Company", when: "Starting January 18, 2027", body: `My next job. ${kingCompany}`, href: links.kingCompany };
  if (stage === "between") return [joining, cinchNow];
  return [
    {
      name: "Office Hours",
      when: "Through January 15, 2027",
      body: "I run expert network projects for investors and companies, and build the AI skills my team works with.",
      href: links.officeHours,
    },
    joining,
    cinchNow,
  ];
}

export type SmallProject = { name: string; what: string; body: string; link?: { label: string; href: string } };

export const smallProjects: SmallProject[] = [
  {
    name: "AI skills for Office Hours",
    what: "Four skills, 11+ versions in 30 days",
    body: "They hold how my team sources experts, how we screen them, and our compliance guardrails. The method lives in the tool, so anyone on the team can run it without asking me.",
  },
  {
    name: "Soval AI",
    what: "Hands-on AI setup",
    body: "Before Office Hours, people paid me by the hour to sit next to them, build agents and workflows together, and teach them to run those on their own. That work became Soval AI.",
    link: { label: "Visit Soval AI", href: "https://soval-ai.vercel.app" },
  },
  {
    name: "Mastermind",
    what: "A multi-agent system on a Mac Mini",
    body: "Orchestrator, executor, developer and researcher agents that run around the clock and report to me on Discord. It’s where I try ideas before they go into a product.",
  },
  {
    name: "Glacwell",
    what: "An online store run by AI agents",
    body: "It sells a facial ice bath bowl. Agents handle the product research, the ads and the daily store work.",
  },
];

export type Experience = { company: string; role: string; period: string; where?: string; body: string };

export function experience(stage: JobStage): Experience[] {
  return [
    {
      company: "King & Company",
      role: "Forward deployed engineer, AI consulting",
      period: stage === "started" ? "2027 to now" : "From January 2027",
      body: "Building AI workflows and systems inside client teams.",
    },
    {
      company: "Cinch",
      role: "Founder",
      period: "2026 to now",
      where: "New York",
      body: "Built, shipped and run a consumer iOS app: product, design, code, database, AI, subscriptions and every release.",
    },
    {
      company: "Office Hours",
      role: "Client Solutions Associate",
      period: stage === "before" ? "2026 to now" : "2026 to January 2027",
      where: "New York",
      body: "Expert network projects from brief to call, for investors and companies. Also the four AI skills the team works with.",
    },
    {
      company: "MetaOrtho",
      role: "Co-founder, product and engineering",
      period: "2025 to now",
      where: "Remote",
      body: "Designed and built a GLP-1 care platform with two physicians. Not launched to patients.",
    },
    {
      company: "Glacwell",
      role: "Founder",
      period: "2026 to now",
      where: "Dallas",
      body: "An online store run by AI agents.",
    },
    {
      company: "Better Brain",
      role: "Startup intern",
      period: "Summer 2025",
      where: "New York",
      body: "Built and launched the online store, and sourced 15+ manufacturers and wholesalers for its supplements.",
    },
    {
      company: "Broadway Bank",
      role: "Private wealth intern",
      period: "Summer 2025",
      where: "San Antonio",
      body: "Built portfolio models, taught the portfolio managers to use them, and brought AI into the work behind a $3.6B asset allocation meeting.",
    },
    {
      company: "Hey! Food is Ready",
      role: "Summer intern",
      period: "Summer 2024",
      where: "London",
      body: "Added 20% in revenue through market research and outreach. Worked with the CEO on the business model and second-round investor materials.",
    },
  ];
}
