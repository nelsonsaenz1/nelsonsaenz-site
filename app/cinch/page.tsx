import Image from "next/image";
import SystemMap from "@/components/SystemMap";
import { Contact, SiteHeader } from "@/components/Site";
import { Figures, Hero, More, NextSystem, Rows, Section, Stack } from "@/components/Teardown";
import { links } from "@/lib/content";
import { pageMeta } from "@/lib/meta";
import CinchExploded from "@/components/figures/CinchExploded";

export const metadata = pageMeta({
  title: "Cinch",
  description: "A live iOS app I built and run alone: 290,000 lines of TypeScript, 63 Postgres tables under row-level security, 21 edge functions and 15 outside services.",
  path: "/cinch",
  image: "/og-cinch.png",
  alt: "Cinch. 290,000 lines of TypeScript, 1 engineer, rated 5.0 from its first six App Store ratings.",
});

const C = ({ children }: { children: string }) => <code className="code">{children}</code>;

const screens = [
  { file: "today", alt: "Cinch Today screen with one outfit, the weather and a Wear this button" },
  { file: "stylist", alt: "Cinch stylist chat answering a question" },
  { file: "friends", alt: "Cinch friends screen with an event and outfits to vote on" },
];

export default function CinchPage() {
  return (
    <>
      <SiteHeader current="/cinch" />
      <main id="main" className="dusk" data-app="cinch">
        <Hero
          logo="cinch"
          title="Cinch"
          lead="A live iOS app that plans outfits from the clothes you own. I built it and run it alone."
          figures={[
            ["290,000", "lines of TypeScript"],
            ["1", "engineer"],
            ["5.0", "from its first six App Store ratings"],
          ]}
          links={[
            { label: "Open the App Store", href: links.appStore },
            { label: "Visit cinchstyle.com", href: links.cinchSite },
          ]}
          visual={
            <ul className="phones">
              {screens.map((s, i) => (
                <li key={s.file}>
                  <Image src={`/cinch/phone-${s.file}.webp`} alt={s.alt} width={760} height={1219} sizes="(min-width: 64rem) 13rem, 30vw" priority={i === 0} />
                </li>
              ))}
            </ul>
          }
        />
        <CinchExploded />

        <Section title="Follow a request">
          <SystemMap />
        </Section>

        <Section title="In numbers">
          <Figures
            items={[
              ["~10 ms", "to plan an outfit on the phone, offline"],
              ["$0.0005", "to tag a garment with AI"],
              ["0", "API servers. The app talks to Postgres directly"],
              ["534", "database assertions prove who can read what"],
            ]}
          />
        </Section>

        <More label="Eight decisions and the stack">
          <Rows
            items={[
              {
                h: "The search runs on the phone",
                p: "Outfits come from a staged beam search over the person’s real garments, scored with color math in OKLCH and a linear model of their taste. It takes about ten milliseconds, works offline and costs nothing per result. A language model can re-rank the shortlist and write the reason, but it answers with IDs from that list, so it can’t invent anything. When the model is unreachable the feature still works and says so.",
              },
              {
                h: "The database is the security model",
                p: "The app talks to Postgres directly, so there is no API server to hide behind. All 63 tables are under row-level security with 140 policies. 534 pgTAP assertions prove what anonymous, signed-in, friend and service roles can and can’t do, and they run against a fresh local database on every change.",
              },
              {
                h: "Writes are commands",
                p: (
                  <>
                    Saving an outfit is three writes that only make sense together. Each one is a PL/pgSQL function such as <C>wear_outfit_tx</C>, keyed by
                    an operation ID the phone mints once per tap and records in <C>command_log</C>. A retry after a dropped connection returns the
                    original result. Nothing is half-written and nothing is doubled.
                  </>
                ),
              },
              {
                h: "Billing trusts Apple first-hand",
                p: "The paywall provider’s webhook never delivered in production, and a real purchase went unrecorded. I moved the source of truth: Apple’s App Store Server Notifications now post straight to my endpoint, which verifies the certificate chain against a pinned Apple root, applies the change, and forwards the untouched body to the provider. The plan column has no client write policy at all, and purchases made before sign-in are reconciled to their owner on the next session.",
              },
              {
                h: "AI is metered and replaceable",
                p: (
                  <>
                    Every model call is logged with its cost in <C>ai_calls</C> and counted against a per-person limit before it runs. The model and its
                    settings live in a config table, so I can change providers without a release. Replies must pass a schema. If a photo can’t be tagged,
                    the garment is kept and marked for review, because a missing tag is recoverable and a missing garment is not. Tagging costs about
                    $0.0005 per garment.
                  </>
                ),
              },
              {
                h: "Native where it pays",
                p: "Two Swift modules sit under the React Native app. One lifts a garment off its background with Apple’s Vision framework and renders the cutout. The other does on-device speech recognition and MapKit venue search. Each runs on the phone, which keeps photos and audio off a server whenever the task allows.",
              },
              {
                h: "Privacy as a constraint",
                p: "Voice recordings are transcribed and then deleted, and an hourly job sweeps any audio that outlived its session. Location is rounded to about half a mile before it leaves the phone and is never stored. The app uses the iOS photo picker, so it never reads the library, and it carries no advertising SDK.",
              },
              {
                h: "Shipping is automated",
                p: "CI runs the typecheck, lint, unit tests, an engine smoke test, an iOS bundle, the database tests and the edge function typecheck. A second workflow replays all 123 migrations from zero. Release candidates go through EAS builds and TestFlight.",
              },
            ]}
          />
          <Stack
            rows={[
              ["Client", "React Native, Expo SDK 57, TypeScript, expo-router, TanStack Query persisted to SQLite, Zustand, Skia, Reanimated"],
              ["Native", "Swift through Expo Modules: Vision, Core Image, Accelerate, Speech, MapKit"],
              ["Database", "Supabase Postgres, row-level security, PL/pgSQL commands, pg_cron, Realtime, Storage"],
              ["Server code", "21 Deno edge functions with zod schemas at every boundary"],
              ["AI", "OpenRouter for vision and language models, with a config table, usage counters and a call ledger"],
              ["Billing", "Superwall paywalls, App Store Server Notifications V2, server-side reconciliation"],
              ["Analytics", "PostHog for activation, paywall conversion and retention"],
              ["Delivery", "GitHub Actions, EAS Build, EAS Update, TestFlight, App Store"],
            ]}
          />
        </More>

        <NextSystem href="/metaortho" name="MetaOrtho" line="GLP-1 care with a 28-biomarker score, built with two physicians." />
      </main>
      <Contact />
    </>
  );
}
