import { Vector3 } from "three";
import { integrations, links } from "@/lib/content";
import { RINGS } from "@/lib/ride";

/**
 * What is printed on the signs along the ride. A logo should be exact, so each
 * one is a normal page element that the scene
 * lays flat on its board every frame, in true perspective. `Ride` puts the elements
 * on the page, `Scene` moves them, and `world.ts` says where each board stands.
 * The world also paints each sign's face on its board (`signart.ts`), for when the
 * board is far, part covered, or flown past in Explore.
 * A logo is shown as its owner draws it. It is never tinted and never animated.
 */

/** Page pixels per unit of the world. A sign is laid out at this size and the scene fits it to its board. */
export const UNIT = 100;

export type Art =
  | { kind: "image"; src: string }
  | { kind: "mark"; src: string; ink: string }
  | { kind: "named"; src: string; ink: string; text: string }
  | { kind: "word"; text: string }
  /* A logo beside a ring that fills as the lamps along the pier come on. */
  | { kind: "dial"; src: string; ink: string }
  /* Two lines: who, and when. `Ride` writes them, since the second depends on the date. */
  | { kind: "banner" };
export type Sign = {
  id: string;
  name: string;
  /** Size in the world, in the same units as the rail. */
  w: number;
  h: number;
  art: Art;
  href?: string;
};

/**
 * The icon for each outside service, in the order of `integrations`. Three have
 * no icon in the set, so they show their name. So do Apple's three: Apple asks
 * that only its own badge artwork be used.
 */
const ICONS = [null, null, null, "supabase", "openrouter", null, "expo", "posthog", null, "rakuten", "pinterest", "resend", null, "githubactions", "vercel"];
const INK = "#0b1f19";
/** True when public/banner.jpg exists. `next.config.ts` checks. */
export const BANNER = process.env.NEXT_PUBLIC_BANNER === "1";

export const signs: Sign[] = [
  { id: "cinch", name: "Cinch", w: 4.4, h: 4.4, art: { kind: "image", src: "/cinch/icon.png" }, href: "/cinch" },
  { id: "cinch-tile", name: "Cinch", w: 1.02, h: 1.02, art: { kind: "image", src: "/cinch/icon.png" } },
  /* The name of the store in plain type. Apple asks that its badge is never redrawn or set at an angle, so there is no badge here. */
  { id: "appstore", name: "On the App Store", w: 5.2, h: 0.8, art: { kind: "word", text: "App Store" }, href: links.appStore },
  { id: "metaortho", name: "MetaOrtho", w: 6.6, h: 3.5, art: { kind: "dial", src: "/logos/metaortho-navy.svg", ink: "#0a2633" }, href: "/metaortho" },
  /* A wide picture of my own, on a rooftop billboard. It is only there when the file is. */
  ...(BANNER ? [{ id: "banner", name: "Banner", w: 12, h: 3, art: { kind: "image", src: "/banner.jpg" } } satisfies Sign] : []),
  { id: "officehours", name: "Office Hours", w: 8.2, h: 1.9, art: { kind: "named", src: "/logos/officehours.svg", ink: "#4d6dff", text: "Office Hours" }, href: "/agents" },
  { id: "glacwell", name: "Glacwell", w: 5.2, h: 1.07, art: { kind: "word", text: "Glacwell" } },
  ...Array.from({ length: RINGS }, (_, i): Sign => {
    const name = integrations[i]![0];
    const icon = ICONS[i];
    return { id: `ring-${i}`, name, w: 1.1, h: 1.1, art: icon ? { kind: "mark", src: `/logos/si/${icon}.svg`, ink: INK } : { kind: "word", text: name.replace("-", " ") } };
  }),
  { id: "kc", name: "King & Company", w: 7, h: 1.3, art: { kind: "banner" }, href: links.kingCompany },
  { id: "github", name: "GitHub", w: 1.9, h: 1.9, art: { kind: "mark", src: "/logos/si/github.svg", ink: "#181717" }, href: links.github },
];

export type Burst = { at: Vector3; count: number; speed: number; fall: number; life: number; size: number; colors: string[] };

/** What the page and the scene share while the ride runs. */
export const live = {
  els: [] as (HTMLElement | null)[],
  /** The layer the signs sit in. The scene cuts a hole in it where the marble passes in front of a sign. */
  layer: null as HTMLElement | null,
  /** Party mode runs until this time, in milliseconds. */
  party: 0,
  bursts: [] as Burst[],
  /** When the marble last hopped, in milliseconds. */
  hop: -1e9,
  /** Where the marble is in the world. */
  ball: new Vector3(),
  /** How many of the pier's lamps are on. The dial on the MetaOrtho board shows it. */
  lit: 0,
  /** Where the marble is on the rail, 0 to 1. It trails the page's scroll, since the marble has a top speed. */
  p: 0,
  /** True once the scene is drawing and keeping `p`. */
  on: false,
  /** True while the visitor has left the rail to fly round the world. Then `Explore.tsx` owns the camera. */
  explore: false,
  /** Where the marble has been sent, 0 to 1, by a dot, a key or a link; -1 when it has not. On its way there it may go as fast as it likes. */
  rush: -1,
};

/** Up, up, down, down, left, right, left, right, B, A. */
export const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
