import { analyzePalette, pairHarmony, type HarmonyLabel } from "./harmony";
import { neutrality, type GarmentColor } from "./families";
import { hexToOklch, oklchToHex, parseHex } from "./oklch";

export type Slot = "jacket" | "top" | "trousers" | "accent";
export type Weave = "twill" | "herringbone" | "oxford" | "knit" | "melton" | "silk";

export type Piece = {
  id: string;
  /** As it reads on its own: "Camel overcoat". */
  name: string;
  /** As it reads in a sentence: "camel". */
  color: string;
  hex: string;
  slot: Slot;
  weave: Weave;
};

/** Ten pieces is a wardrobe. Colors are Cinch's own hex values for each garment-label name. */
export const closet: Piece[] = [
  { id: "navy-suit", name: "Navy jacket", color: "navy", hex: "#1f2a44", slot: "jacket", weave: "twill" },
  { id: "camel-coat", name: "Camel overcoat", color: "camel", hex: "#b58f5f", slot: "jacket", weave: "melton" },
  { id: "forest-jacket", name: "Forest field jacket", color: "forest", hex: "#2c4f38", slot: "jacket", weave: "twill" },
  { id: "white-shirt", name: "White shirt", color: "white", hex: "#f7f7f5", slot: "top", weave: "oxford" },
  { id: "blue-oxford", name: "Light blue oxford", color: "light blue", hex: "#9fc4e0", slot: "top", weave: "oxford" },
  { id: "rust-knit", name: "Rust sweater", color: "rust", hex: "#a8502c", slot: "top", weave: "knit" },
  { id: "charcoal-flannel", name: "Charcoal flannels", color: "charcoal", hex: "#36393d", slot: "trousers", weave: "herringbone" },
  { id: "stone-chino", name: "Stone chinos", color: "stone", hex: "#c9bfae", slot: "trousers", weave: "twill" },
  { id: "blue-tie", name: "Blue tie", color: "blue", hex: "#2f5fa8", slot: "accent", weave: "silk" },
  { id: "butter-scarf", name: "Butter scarf", color: "butter", hex: "#f0dfa0", slot: "accent", weave: "knit" },
];

/** Cinch's visual weights: a coat dominates a look, a tie does not. */
const WEIGHT: Record<Slot, number> = { jacket: 0.34, top: 0.22, trousers: 0.26, accent: 0.04 };
const SLOTS: Slot[] = ["jacket", "top", "trousers", "accent"];

const toColor = (p: Piece): GarmentColor => {
  const oklch = hexToOklch(p.hex)!;
  return { oklch, name: p.color, neutrality: neutrality(oklch), metallic: false, weight: WEIGHT[p.slot] };
};

export type Outfit = { pieces: Record<Slot, Piece>; score: number; reason: string };

/** Every outfit that contains the pinned piece, best first. */
export function dress(pinnedId: string): Outfit[] {
  const pinned = closet.find((p) => p.id === pinnedId);
  if (!pinned) return [];
  const options = SLOTS.map((s) => (s === pinned.slot ? [pinned] : closet.filter((p) => p.slot === s)));
  const outfits: Outfit[] = [];
  for (const jacket of options[0]!)
    for (const top of options[1]!)
      for (const trousers of options[2]!)
        for (const accent of options[3]!) {
          const pieces = { jacket, top, trousers, accent };
          const { score } = analyzePalette(SLOTS.map((s) => ({ colors: [toColor(pieces[s])], visualWeight: WEIGHT[s] })));
          outfits.push({ pieces, score, reason: explain(pinned, pieces) });
        }
  return outfits.sort((a, b) => b.score - a.score);
}

const SCHEME: Record<HarmonyLabel, (a: string, b: string) => string> = {
  complementary: (a, b) => `${a} and ${b} sit on opposite sides of the color wheel, so each one sharpens the other.`,
  "split-complementary": (a, b) => `${a} and ${b} are close to opposites, which gives contrast without a fight.`,
  triadic: (a, b) => `${a} and ${b} are a third of the wheel apart, far enough to look deliberate.`,
  analogous: (a, b) => `${a} and ${b} are neighbors on the color wheel, so they read as one idea.`,
  monochrome: (a, b) => `${a} and ${b} are the same hue at different depths.`,
  // Handled in explain(), which knows which of the two is the neutral.
  "neutral-anchored": (a, b) => `${a} and ${b} both behave like neutrals, so neither one shouts.`,
  "metallic-accent": (a, b) => `${a} and ${b} get along because metal goes with anything.`,
  discord: (a, b) => `${a} and ${b} are an awkward distance apart. This is the best this closet can do.`,
  "near-miss": (a, b) => `${a} and ${b} are close enough to look like a failed match. This is the best this closet can do.`,
};

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The reason is a rule that fired on the pinned piece. A real color
 * relationship says more than "neutrals go with everything", so it wins
 * whenever the pairing scored well.
 */
function explain(pinned: Piece, pieces: Record<Slot, Piece>): string {
  const pairs = SLOTS.filter((s) => s !== pinned.slot)
    .map((s) => ({ p: pieces[s], h: pairHarmony(toColor(pinned), toColor(pieces[s])) }))
    .sort((a, b) => b.h.score - a.h.score || WEIGHT[b.p.slot] - WEIGHT[a.p.slot]);
  const best = pairs.find((x) => x.h.label !== "neutral-anchored" && x.h.score >= 0.65) ?? pairs[0]!;
  if (best.h.label === "neutral-anchored") {
    const pair = [pinned, best.p].sort((a, b) => toColor(b).neutrality - toColor(a).neutrality) as [Piece, Piece];
    if (toColor(pair[1]).neutrality <= 0.72) return `${upper(pair[0].color)} behaves like a neutral, so it gives the ${pair[1].color} room.`;
  }
  return SCHEME[best.h.label](upper(pinned.color), best.p.color);
}

/* ---------- Outfit to page ---------- */

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const { r, g, b } = parseHex(hex)!;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

/** Readable text for a cloth: near-black or near-white, tinted with the cloth's own hue. */
export function inkOn(hex: string): string {
  const { h, C } = hexToOklch(hex)!;
  const c = Math.min(C, 0.03);
  const dark = oklchToHex({ L: 0.2, C: c, h });
  const light = oklchToHex({ L: 0.98, C: c / 3, h });
  return contrast(hex, dark) >= contrast(hex, light) ? dark : light;
}

/** Darken a cloth until it works as link text on the page. */
function linkOn(page: string, hex: string): string {
  const c = { ...hexToOklch(hex)! };
  while (contrast(page, oklchToHex(c)) < 5.5 && c.L > 0.1) c.L -= 0.02;
  return oklchToHex(c);
}

export type Fields = { wall: string; first: string; second: string; close: string };
export type Theme = Record<`--${string}`, string>;

export function themeFrom({ wall, first, second, close }: Fields, link: string): Theme {
  const tint = hexToOklch(wall)!;
  const page = oklchToHex({ L: 0.982, C: Math.min(tint.C, 0.006), h: tint.h });
  return {
    "--wall": wall,
    "--wall-ink": inkOn(wall),
    "--first": first,
    "--first-ink": inkOn(first),
    "--second": second,
    "--second-ink": inkOn(second),
    "--close": close,
    "--close-ink": inkOn(close),
    "--page": page,
    "--page-ink": oklchToHex({ L: 0.22, C: Math.min(tint.C, 0.03), h: tint.h }),
    "--link": linkOn(page, link),
  };
}

/** The pinned piece takes the opening wall. The rest of the outfit takes the other fields. */
export function fieldsFor(pinnedId: string, { pieces }: Outfit): Theme {
  const order: Slot[] = ["jacket", "trousers", "top", "accent"];
  const rest = order.map((s) => pieces[s]).filter((p) => p.id !== pinnedId);
  const pinned = closet.find((p) => p.id === pinnedId)!;
  const [first, second, close] = rest as [Piece, Piece, Piece];
  const strongest = [...order.map((s) => pieces[s])].sort((a, b) => hexToOklch(b.hex)!.C - hexToOklch(a.hex)!.C)[0]!;
  return themeFrom({ wall: pinned.hex, first: first.hex, second: second.hex, close: close.hex }, strongest.hex);
}

/** What Nelson is wearing in the photo, sampled from it: studio wall, jacket, shirt, tie. */
export const photoTheme = themeFrom({ wall: "#d9d7e4", first: "#1f2a44", second: "#e7e9ee", close: "#2f5fa8" }, "#2f5fa8");
