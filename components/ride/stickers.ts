import { Vector3 } from "three";
import { integrations, links } from "@/lib/content";
import { center, curve, ringAt, RINGS, UP } from "@/lib/ride";

/**
 * Logos along the rail. The world is drawn in big pixels, but a logo should be
 * exact, so each one is a normal page element that the scene moves into place
 * every frame. `Ride` puts the elements on the page, `Scene` moves them.
 */

export type Art = { kind: "image"; src: string } | { kind: "mark"; src: string; ink: string } | { kind: "word"; text: string };
export type Sticker = {
  id: string;
  name: string;
  /** The stop it belongs to. It dances while the marble rests there. */
  stop: number;
  /** For a service logo, the hoop it floats over. */
  ring?: number;
  /** Height in the world, in the same units as the rail. */
  size: number;
  at: Vector3;
  /** Where it sits on a tall screen, which sees a narrower slice of the world. */
  tall: Vector3;
  art: Art;
  href?: string;
};

const place = (u: number, out: number, lift: number) => {
  const p = curve.getPointAt(u);
  const side = new Vector3().crossVectors(curve.getTangentAt(u), UP).normalize();
  return p.addScaledVector(side, out).addScaledVector(UP, lift);
};

/** A place beyond the end of the rail, straight on from where it stops. */
const past = (ahead: number, out: number, lift: number) => place(1, out, lift).addScaledVector(curve.getTangentAt(1), ahead);

/** A logo beside a stop, a little ahead of where the marble rests. */
const beside = (id: string, name: string, stop: number, art: Art, href: string, out = 4.3, lift = 2.9, size = 3.8): Sticker => {
  const u = Math.min(1, center(stop) + 0.034);
  return { id, name, stop, size, art, href, at: place(u, out, lift), tall: place(u, out * 0.4, lift - 1.3) };
};

/**
 * The icon for each outside service, in the order of `integrations`. Three have
 * no icon in the set, so they show their name. So do Apple's three, because these
 * tiles move and Apple does not allow its marks to be animated.
 */
const ICONS = [null, null, null, "supabase", "openrouter", null, "expo", "posthog", null, "rakuten", "pinterest", "resend", null, "githubactions", "vercel"];
const INK = "#0b1f19";

export const stickers: Sticker[] = [
  beside("cinch", "Cinch", 1, { kind: "image", src: "/cinch/icon.png" }, "/cinch"),
  beside("metaortho", "MetaOrtho", 2, { kind: "mark", src: "/logos/metaortho-navy.svg", ink: "#0a2633" }, "/metaortho"),
  beside("officehours", "Office Hours", 3, { kind: "mark", src: "/logos/officehours.svg", ink: "#4d6dff" }, "/agents"),
  ...Array.from({ length: RINGS }, (_, i): Sticker => {
    const name = integrations[i]![0];
    const icon = ICONS[i];
    /* The logos line both sides of the hoops, like signs along a road, so each one shows past the one in front. */
    const side = i % 2 ? -1 : 1;
    return { id: `ring-${i}`, name, stop: 5, ring: i, size: 1.05, at: place(ringAt(i), side * 2.25, 0.55), tall: place(ringAt(i), side * 1.55, 1.5), art: icon ? { kind: "mark", src: `/logos/si/${icon}.svg`, ink: INK } : { kind: "word", text: name.replace("-", " ") } };
  }),
  /* The last logo hangs in the air past the end of the rail. */
  { id: "github", name: "GitHub", stop: 7, size: 2.6, art: { kind: "mark", src: "/logos/si/github.svg", ink: "#181717" }, href: links.github, at: past(9, 2.4, 3), tall: past(7, 0.2, 1.9) },
];

export type Burst = { at: Vector3; count: number; speed: number; fall: number; life: number; size: number; colors: string[] };

/** What the page and the scene share while the ride runs. */
export const live = {
  els: [] as (HTMLElement | null)[],
  /** Party mode runs until this time, in milliseconds. */
  party: 0,
  bursts: [] as Burst[],
  /** When the marble last hopped, in milliseconds. */
  hop: -1e9,
};

/** Up, up, down, down, left, right, left, right, B, A. */
export const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
