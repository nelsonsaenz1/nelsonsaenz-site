import type { Metadata } from "next";
import Image from "next/image";
import { CaseHero, CaseSection, Facts, NextCase, Split } from "@/components/case/CaseStudy";
import ContactSection from "@/components/site/ContactSection";
import Clip from "@/components/ui/Clip";
import { links } from "@/lib/content";

export const metadata: Metadata = {
  title: "Cinch, an iPhone outfit planner",
  description: "How Nelson Saenz built Cinch alone: an iPhone app on the App Store that dresses you from the clothes you own, with styling that runs on the phone.",
  alternates: { canonical: "/cinch" },
};

const screens = [
  { file: "today", alt: "Today screen with the morning outfit, the weather and a Wear this button", caption: "One outfit a morning, for the weather and the day." },
  { file: "ten", alt: "Onboarding screen explaining that ten pieces is enough", caption: "Start with ten pieces, not your whole closet." },
  { file: "closet", alt: "Closet grid with 84 items filtered by category", caption: "Every piece tagged and searchable." },
  { file: "stylist", alt: "Stylist chat answering a question about what to wear tonight", caption: "Ask in plain words, get your own clothes back." },
  { file: "friends", alt: "Friends screen with an event and outfits to vote on", caption: "Post the dinner. Friends pin options and vote." },
  { file: "plan", alt: "Plan screen with a calendar of outfits", caption: "Outfits on the calendar, packing lists for trips." },
];

function Phone({ file, alt, priority = false, sizes }: { file: string; alt: string; priority?: boolean; sizes: string }) {
  return <Image src={`/cinch/phone-${file}.webp`} alt={alt} width={760} height={1219} priority={priority} sizes={sizes} className="phone" />;
}

export default function CinchPage() {
  return (
    <main id="main">
      <CaseHero
        title="Cinch"
        tagline="An iPhone app that tells you what to wear from the clothes you own. I built it, shipped it to the App Store and run it, alone."
        meta={[
          ["My part", "All of it"],
          ["Launched", "August 2026"],
          ["Current version", "1.2.6, for iOS 17 and up"],
          ["App Store rating", "5.0 from 6 ratings"],
        ]}
        links={[
          { label: "Get it on the App Store", href: links.appStore },
          { label: "cinchstyle.com", href: "https://cinchstyle.com" },
          { label: "Code on GitHub", href: "https://github.com/nelsonsaenz1/cinch" },
        ]}
        flush
      >
        <div className="mx-auto grid max-w-[36rem] grid-cols-2 items-end gap-5 lg:mr-0">
          <div className="mb-[-22%]">
            <Phone {...screens[0]!} priority sizes="(min-width: 1024px) 18rem, 45vw" />
          </div>
          <Phone {...screens[3]!} priority sizes="(min-width: 1024px) 18rem, 45vw" />
        </div>
      </CaseHero>

      <CaseSection
        title="Ten pieces is a wardrobe"
        intro="Every wardrobe app asks you to photograph your whole closet, and almost nobody finishes. Cinch asks for ten pieces and starts dressing you from there."
      >
        <Split
          listTitle="What it does"
          items={[
            "You photograph a garment. A model tags the category, color, fabric and formality, and the closet grows.",
            "Every morning you get one outfit for the forecast and your calendar, with the reason it was chosen.",
            "Thumbs up or down, and it learns your taste as named weights you could read.",
            "Ask the stylist: “client dinner at seven, drinks at ten” gets one outfit that carries both.",
            "Post an event and friends pin options from their own closets, then everyone votes. You can borrow the piece you don’t own.",
            "Plan outfits on a calendar, make packing lists, and see what hasn’t been worn since March.",
          ]}
        >
          <p>
            Cinch is free on the App Store with two subscription tiers. I own every part of it: product, design, the React Native code, the Postgres
            schema, the AI pipeline, the paywall, the analytics and every release.
          </p>
          <p>
            One decision shaped the rest. The outfits are built on the phone, not by an API call. The engine scores your real clothes and makes a shortlist, so it works offline and every pick breaks down into a reason you can argue with. A language model can then re-rank that shortlist and explain its pick, but it can’t add a garment that isn’t on it.
          </p>
          <p>
            The social side follows the same rule. Every outfit a friend votes on is real, from a real closet, and judged only against that person’s other
            options. There’s no leaderboard, no strangers and no feed of clothes nobody owns.
          </p>
          <p>
            Since launch, people have created over 100 closets and catalogued more than 800 garments. The app has served over 1,400 AI calls, each one
            metered and capped.
          </p>
        </Split>
      </CaseSection>

      <CaseSection title="The app as it ships" cloth="first" flush>
        <ul
          tabIndex={0}
          aria-label="Six screens from Cinch"
          className="-mx-[var(--gutter)] flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-6 overflow-x-auto px-[var(--gutter)] [scrollbar-width:none] xl:mx-0 xl:grid xl:grid-cols-6 xl:gap-7 xl:overflow-visible xl:px-0"
        >
          {screens.map((s) => (
            <li key={s.file} className="flex w-[14.5rem] shrink-0 snap-start flex-col justify-between gap-6 xl:w-auto">
              <p>{s.caption}</p>
              <Phone file={s.file} alt={s.alt} sizes="15rem" />
            </li>
          ))}
        </ul>
      </CaseSection>

      <CaseSection title="How it’s built" intro="The details an engineer would ask about.">
        <Facts
          facts={[
            {
              h: "The styling engine",
              p: "Garments are placed in OKLCH, a color space where equal steps in the numbers look like equal steps to the eye. Harmony, contrast and vividness become distances. A beam search over the closet builds the shortlist in milliseconds, offline. The swatches on my home page run on the same color rules.",
            },
            {
              h: "Learning you can read",
              p: "Preferences are a linear model over named features such as hue family, formality and layering. Every thumbs up moves weights you could print out. There are no embeddings and no retraining, so nothing drifts silently.",
            },
            {
              h: "AI on a short leash",
              p: "A model tags each garment from its photo, and it can re-rank the engine’s shortlist and write the reason. It answers with IDs from that list, so it can’t invent clothes. Structured outputs, fallback models, per-person limits, and about $0.0005 per garment tagged.",
            },
            {
              h: "Security in the database",
              p: "The app talks to Postgres directly through Supabase, so row-level security is the security model. 27 test files with 533 checks prove the policies for anonymous, signed-in, friend and service roles on every migration.",
            },
            {
              h: "Boring, correct writes",
              p: "Transactions, commands keyed by IDs the phone generates, subscriptions reconciled against the billing webhook, and offline recovery, so a bad connection never loses or duplicates an outfit.",
            },
            {
              h: "Shipping",
              p: "Expo SDK 57 with EAS builds and TestFlight for every release candidate. 123 append-only migrations, more than 250 unit test files on the logic, and a 14-day trial enforced on the server.",
            },
          ]}
        />
      </CaseSection>

      <section className="field field-second">
        <div className="wrap grid items-center gap-x-14 gap-y-12 py-[clamp(4.5rem,9vw,8rem)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <h2 className="t-title">Three decisions</h2>
            <dl className="mt-10 space-y-8">
              {[
                ["Ask for ten, not everything", "Pieces multiply rather than add. Ten garments already make a real run of outfits, and people finish setup."],
                ["Give reasons, not verdicts", "The scoring hands its reasoning to the model as fact, so what you read describes what happened. A thumbs down changes something."],
                [
                  "Private by default",
                  "Cinch never reads your photo library, because iOS shows its own picker. Location is rounded to half a mile before it leaves the phone and is never stored. There’s no advertising SDK in the app.",
                ],
              ].map(([h, p]) => (
                <div key={h}>
                  <dt className="t-sub font-semibold">{h}</dt>
                  <dd className="mt-2 max-w-[56ch]">{p}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Clip
            src="/cinch/tour.mp4"
            poster="/cinch/tour-poster.jpg"
            width={552}
            height={1200}
            label="A silent tour through Cinch: Today, Closet, Stylist, Friends and Plan"
            className="mx-auto w-full max-w-[19rem] !rounded-[2.25rem]"
          />
        </div>
      </section>

      <NextCase href="/metaortho" name="MetaOrtho" tagline="A GLP-1 care platform I built with my dad and an endocrinologist." />
      <ContactSection />
    </main>
  );
}
