import { CatmullRomCurve3, Vector3 } from "three";

/**
 * The marble run. One rail over still water that loses height the whole way and
 * turns gently between stops. No loops and no drops, so the ride stays calm.
 * Everything is keyed to distance along the rail, 0 at the start and 1 at the end.
 * At every stop the rail is straight and level for a few lengths, so a place can be
 * built square to it.
 */

export type StopId = "intro" | "cinch" | "metaortho" | "agents" | "glacwell" | "wired" | "kc" | "end";

/**
 * Each stop is a level, colored by the app it shows: the color overhead, the color at
 * the horizon, the dark of the water, and one accent for the numbers.
 * Cinch is its icon's burgundy, tan and black. MetaOrtho is its logo's navy. The agent
 * work is Office Hours blue. King & Company is its navy and gold. Glacwell and the
 * integrations have no brand of their own, so they get ice and terminal green.
 * app/globals.css repeats top, horizon and accent as --tint, --glow and --hue. Change both together.
 */
export const stops: { id: StopId; top: string; horizon: string; deep: string; accent: string }[] = [
  { id: "intro", top: "#17153f", horizon: "#ff7a59", deep: "#0c0b26", accent: "#ffc857" },
  { id: "cinch", top: "#4a1a1d", horizon: "#cbbba5", deep: "#1a1a17", accent: "#f0e2cc" },
  { id: "metaortho", top: "#0a2633", horizon: "#4a9bc0", deep: "#061820", accent: "#8fd0ee" },
  { id: "agents", top: "#131a55", horizon: "#4d6dff", deep: "#0a0e33", accent: "#c5d0ff" },
  { id: "glacwell", top: "#0b2a4a", horizon: "#8fd8f2", deep: "#06192e", accent: "#e6f8ff" },
  { id: "wired", top: "#05261e", horizon: "#25c281", deep: "#021510", accent: "#b9ffd9" },
  { id: "kc", top: "#03203d", horizon: "#c8a45a", deep: "#021629", accent: "#ecd193" },
  { id: "end", top: "#17153f", horizon: "#ff7a59", deep: "#0c0b26", accent: "#ffc857" },
];

export const UP = new Vector3(0, 1, 0);
/** Height of the water. */
export const WATER = -7;
/** Radius of the marble. */
export const R = 0.6;

const last = stops.length - 1;
/** Rail between two stops, in world units. */
const LEG = 48;
const RAD = Math.PI / 180;
/** Which way the rail points at each stop, in degrees to the right of straight ahead. Dumbo's street points at the sun. */
export const SUN_TURN = -15;
const HEAD = [0, 8, -4, SUN_TURN, 12, 20, 8, 0];
/** How high the rail runs above the water at each stop. */
const HIGH = [9.5, 6.8, 5.4, 4.6, 4.0, 3.6, 3.3, 3.0];

const smoother = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Holds a value near each stop and changes it in the middle of the leg. */
const key = (a: number[], s: number) => {
  const f = Math.min(last - 1e-6, Math.max(0, s / LEG));
  const i = Math.floor(f);
  return a[i]! + (a[i + 1]! - a[i]!) * smoother(clamp01((f - i - 0.2) / 0.6));
};

const pts: Vector3[] = [];
{
  let x = 0;
  let z = 0;
  const step = 2;
  for (let s = 0; s <= LEG * last + 1e-6; s += step) {
    pts.push(new Vector3(x, WATER + key(HIGH, s), z));
    const th = key(HEAD, s + step / 2) * RAD;
    x += Math.sin(th) * step;
    z -= Math.cos(th) * step;
  }
}

export const curve = new CatmullRomCurve3(pts, false, "centripetal");
curve.arcLengthDivisions = 2400;
export const LEN = curve.getLength();

/** Where each stop sits on the rail. */
export const center = (i: number) => i / last;
/** The stop the marble is nearest to. */
export const stopAt = (p: number) => Math.min(last, Math.max(0, Math.round(p * last)));

/** One socket per outside service, spread along the integrations stop. */
export const RINGS = 15;
/* They start just ahead of where the marble rests, so the stop shows all fifteen in a row. */
export const ringAt = (i: number) => center(5) + 0.008 + i * 0.0062;

/**
 * The page scrolls evenly, the marble does not: it rests a long time at each stop
 * and covers the leg between two stops quickly.
 */
export const pace = (t: number) => {
  const f = clamp01(t) * last;
  const i = Math.min(last - 1, Math.floor(f));
  return (i + smoother(clamp01((f - i - 0.08) / 0.84))) / last;
};
/** The scroll position that puts the marble at p. */
export const unpace = (p: number) => {
  let a = 0;
  let b = 1;
  for (let n = 0; n < 30; n++) {
    const m = (a + b) / 2;
    if (pace(m) < p) a = m;
    else b = m;
  }
  return (a + b) / 2;
};

/** The rail at u as a level frame: where it is, which way is forward, which way is right. Past either end it carries straight on. */
export const frame = (u: number, o = new Vector3(), t = new Vector3(), s = new Vector3()) => {
  const c = clamp01(u);
  curve.getPointAt(c, o);
  curve.getTangentAt(c, t);
  if (u !== c) o.addScaledVector(t, (u - c) * LEN);
  t.y = 0;
  t.normalize();
  s.crossVectors(t, UP).normalize();
  return { o, t, s };
};

/** How far a pop-up travels along the rail while it rises. */
export const POP = 0.016;
/** A spring that rises fast, runs about a tenth past, quivers once and holds. */
export const spring = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-6.5 * x) * Math.cos(9.5 * x));
/** How far up a pop-up is: 0 folded flat, 1 standing. It rises from u0 and folds again from u1. The shader has the same line. */
export const pop = (p: number, u0: number, u1: number) => spring((p - u0) / POP) * spring((u1 + POP - p) / POP);

/** A random number generator that gives the same numbers every time for the same seed. */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
