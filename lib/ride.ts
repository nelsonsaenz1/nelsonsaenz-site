import { CatmullRomCurve3, Vector3 } from "three";

/**
 * The marble run. One rail over still water, one long lazy S that loses height
 * the whole way: quickly at first, then almost level, so the later stops sit low
 * over the water. No loops and no drops, so the ride stays calm.
 * Everything is keyed to distance along the rail, 0 at the start and 1 at the end.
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

const LENGTH = 480;
const pts: Vector3[] = [];
for (let z = 0; z >= -LENGTH; z -= 12) {
  const s = -z / LENGTH;
  pts.push(new Vector3(Math.sin(z / 48) * 8, 2.2 + 12.8 * (1 - s) ** 2.2 + Math.sin(z / 27) * 0.25, z));
}

export const curve = new CatmullRomCurve3(pts, false, "centripetal");
curve.arcLengthDivisions = 800;
export const LEN = curve.getLength();

const last = stops.length - 1;
/** Where each stop sits on the rail. */
export const center = (i: number) => i / last;
/** How far toward the next stop a stop's own place reaches. The marble rests at a stop with its place ahead of it, and rides through that place on the way to the next. */
export const REACH = 0.7;
/** The stop whose place the marble is in. */
export const stopAt = (p: number) => Math.min(last, Math.max(0, Math.floor(p * last + 1 - REACH)));

/** One hoop per outside service, spread around the integrations stop. */
export const RINGS = 15;
/* They start just ahead of where the marble rests, so the stop shows all fifteen in a row. */
export const ringAt = (i: number) => center(5) + 0.008 + i * 0.0062;

/** A place on the rail a number of units past a stop. Past the last stop it runs on beyond 1. */
export const along = (stop: number, d: number) => center(stop) + d / LEN;

/** How far the track leans into a turn at a place on the rail, in radians. Positive leans right. */
export const bank = (u: number) => {
  const e = 0.004;
  const a = curve.getTangentAt(Math.max(0, u - e));
  const b = curve.getTangentAt(Math.min(1, u + e));
  const turn = -(a.z * b.x - a.x * b.z) / (2 * e * LEN);
  return Math.max(-0.22, Math.min(0.22, turn * 55));
};
