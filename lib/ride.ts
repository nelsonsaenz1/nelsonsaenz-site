import { CatmullRomCurve3, Vector3 } from "three";

/**
 * The marble run. One rail over still water, one long lazy S that loses height
 * the whole way. No loops and no drops, so the ride stays calm.
 * Everything is keyed to distance along the rail, 0 at the start and 1 at the end.
 */

export type StopId = "intro" | "cinch" | "metaortho" | "agents" | "glacwell" | "wired" | "kc" | "end";

/** Each stop has its own sky: the color overhead, the color at the horizon, and one accent. */
export const stops: { id: StopId; top: string; horizon: string; accent: string }[] = [
  { id: "intro", top: "#151b45", horizon: "#e8897c", accent: "#ffb38a" },
  { id: "cinch", top: "#2b1748", horizon: "#ff9d6c", accent: "#ffa477" },
  { id: "metaortho", top: "#0c2c40", horizon: "#63d2c0", accent: "#7fe3d2" },
  { id: "agents", top: "#1c1654", horizon: "#9a8bff", accent: "#b6a9ff" },
  { id: "glacwell", top: "#0d2a56", horizon: "#9ad9f4", accent: "#a9e2f7" },
  { id: "wired", top: "#3a1346", horizon: "#ff86b8", accent: "#ffa6cc" },
  { id: "kc", top: "#2c1a40", horizon: "#f2b15a", accent: "#f7c074" },
  { id: "end", top: "#101533", horizon: "#f08e9f", accent: "#ffa9b5" },
];

export const UP = new Vector3(0, 1, 0);
/** Height of the water. */
export const WATER = -7;
/** Radius of the marble. */
export const R = 0.6;

const LENGTH = 336;
const pts: Vector3[] = [];
for (let z = 0; z >= -LENGTH; z -= 12) pts.push(new Vector3(Math.sin(z / 34) * 8, 15 + z / 26 + Math.sin(z / 19) * 0.5, z));

export const curve = new CatmullRomCurve3(pts, false, "centripetal");
curve.arcLengthDivisions = 800;
export const LEN = curve.getLength();

const last = stops.length - 1;
/** Where each stop sits on the rail. */
export const center = (i: number) => i / last;
/** The stop the marble is nearest to. */
export const stopAt = (p: number) => Math.min(last, Math.max(0, Math.round(p * last)));

/** One hoop per outside service, spread around the integrations stop. */
export const RINGS = 15;
/* They start just ahead of where the marble rests, so the stop shows all fifteen in a row. */
export const ringAt = (i: number) => center(5) + 0.008 + i * 0.0062;
