import { integrations, links } from "@/lib/content";
import { center, RINGS } from "@/lib/ride";
import { boards, officeBoard, socket, socketBoard, type Board } from "./layout";

/**
 * Logos along the rail. The world is drawn in big pixels, but a logo should be
 * exact, so each one is a normal page element. It sits on a real thing in the
 * world (a billboard, a rooftop sign, a socket's plate), and the scene moves it
 * there every frame in true perspective. `Ride` puts the elements on the page,
 * `Scene` moves them. Logos do not dance and are not tinted.
 */

export type Art = { kind: "image"; src: string } | { kind: "mark"; src: string; ink: string } | { kind: "word"; text: string };
export type Sticker = Board & {
  id: string;
  name: string;
  /** The stop it belongs to. */
  stop: number;
  /** For a service logo, the socket it is fixed to. */
  ring?: number;
  /** It is on the page only while the marble is between these two points, so it never shows through something in front of it. */
  show: [number, number];
  /** Where the marble is when the logo resolves from blocks. */
  reveal: number;
  art: Art;
  href?: string;
};

/**
 * The icon for each outside service, in the order of `integrations`. Three have
 * no icon in the set, so they show their name. So do Apple's three, because Apple
 * does not allow its marks to be animated and these signs fold up and down.
 */
const ICONS = [null, null, null, "supabase", "openrouter", null, "expo", "posthog", null, "rakuten", "pinterest", "resend", null, "githubactions", "vercel"];
const INK = "#0b1f19";
const c = center;

export const stickers: Sticker[] = [
  { id: "cinch", name: "Cinch", stop: 1, ...boards.cinch, show: [-1, 9], reveal: c(1) - 0.03, art: { kind: "image", src: "/cinch/icon.png" }, href: "/cinch" },
  { id: "metaortho", name: "MetaOrtho", stop: 2, ...boards.metaortho, show: [c(2) - 0.03, 9], reveal: c(2) - 0.03, art: { kind: "mark", src: "/logos/metaortho-navy.svg", ink: "#0a2633" }, href: "/metaortho" },
  { id: "officehours", name: "Office Hours", stop: 3, ...officeBoard(), show: [c(3) - 0.09, c(3) + 0.07], reveal: c(3) - 0.03, art: { kind: "mark", src: "/logos/officehours.svg", ink: "#4d6dff" }, href: "/agents" },
  ...Array.from({ length: RINGS }, (_, i): Sticker => {
    const name = integrations[i]![0];
    const icon = ICONS[i];
    return { id: `ring-${i}`, name, stop: 5, ring: i, ...socketBoard(i), show: [c(5) - 0.095, 9], reveal: socket(i).rise + 0.012, art: icon ? { kind: "mark", src: `/logos/si/${icon}.svg`, ink: INK } : { kind: "word", text: name.replace("-", " ") } };
  }),
  { id: "github", name: "GitHub", stop: 7, ...boards.github, show: [c(7) - 0.075, 9], reveal: c(7) - 0.03, art: { kind: "mark", src: "/logos/si/github.svg", ink: "#181717" }, href: links.github },
];

/** What the page and the scene share while the ride runs. */
export const live = {
  els: [] as (HTMLElement | null)[],
  /** Party mode runs until this time, in milliseconds. */
  party: 0,
  /** When the marble last hopped, in milliseconds. */
  hop: -1e9,
};

/** Up, up, down, down, left, right, left, right, B, A. */
export const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
