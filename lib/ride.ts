import { CatmullRomCurve3, Vector3 } from "three";

/**
 * The marble run. One track, authored by hand, top to bottom.
 * Everything is keyed to the curve's own parameter t (0 to 1), so a section
 * with more control points gets more scroll, which is where the ride lingers.
 */

export type StopId = "intro" | "cinch" | "metaortho" | "agents" | "glacwell" | "kc" | "end";

const pts: Vector3[] = [];
const marks = {} as Record<StopId, [number, number]>;
const add = (x: number, y: number, z: number) => pts.push(new Vector3(x, y, z));
const section = (id: StopId, build: () => void) => {
  const from = pts.length;
  build();
  marks[id] = [from, pts.length - 1];
};
const rad = (deg: number) => (deg * Math.PI) / 180;

export const PHONE = new Vector3(0, 22.6, -34);
export const LOOP = new Vector3(0, 19.5, -68);
export const BROWSER = new Vector3(-10, 20.5, -73);
export const FUNNEL = new Vector3(0, 10, -152);
export const TOWER = new Vector3(7, -5, -190);
export const PAD = new Vector3(0, -8.3, -226);
export const GATES: [number, number, number][] = [[3, 12, -100], [-3, 11.5, -110], [3, 11, -120], [-2, 10.5, -130]];

section("intro", () => {
  add(0, 40, 5); add(0, 40, 4); add(0, 40, 3); add(0, 39.8, 1); add(0, 39, -2); add(0.5, 35, -8); add(2, 30.5, -16); add(4.5, 28, -23);
});
section("cinch", () => {
  for (let a = 60, i = 0; a >= -420; a -= 30, i++) add(6.5 * Math.cos(rad(a)), 27 - (i / 16) * 8, PHONE.z + 6.5 * Math.sin(rad(a)));
  add(0, 18, -46); add(-1.5, 16.5, -54);
});
section("metaortho", () => {
  add(-1, 14.6, -61);
  for (let b = -90, i = 0; b <= 270; b += 30, i++) add(-1 + (i / 12) * 2, LOOP.y + 5.5 * Math.sin(rad(b)), LOOP.z - 5.5 * Math.cos(rad(b)));
  add(1, 13.6, -76); add(0, 13, -84);
});
section("agents", () => {
  add(0, 12.5, -92); add(1.6, 12.3, -96);
  GATES.forEach((g, i) => { add(...g); add((g[0] + (GATES[i + 1]?.[0] ?? 0)) / 2, g[1] - 0.25, g[2] - 5); });
  add(0, 10.2, -138);
});
section("glacwell", () => {
  add(-5, 10, -143);
  for (let a = 180, i = 0; a <= 1080; a += 45, i++) {
    const k = i / 20;
    const r = 8 - 6.8 * k;
    add(r * Math.cos(rad(a)), 10 - 9 * k, FUNNEL.z + r * Math.sin(rad(a)));
  }
  add(-0.5, -1, -157); add(0, -3, -163);
});
section("kc", () => {
  add(0, -4, -170); add(0, -4.5, -174); add(0, -5, -178); add(-2.5, -5.2, -182); add(-4, -5.5, -186); add(-3.8, -5.8, -191); add(-2.5, -6, -196); add(-1, -6.3, -201); add(0, -6.5, -206);
});
section("end", () => {
  add(0, -7, -214); add(0, -7.5, -220); add(0, -7.9, -224); add(0, -8, -225.5); add(0, -8, -226);
});

export const curve = new CatmullRomCurve3(pts, false, "centripetal");

const last = pts.length - 1;
/** Where each stop begins and ends on the ride, as t. */
export const span = Object.fromEntries(Object.entries(marks).map(([id, [a, b]]) => [id, [a / last, b / last]])) as Record<StopId, [number, number]>;
/** A point inside a stop: at(“cinch”, 0.5) is halfway round the phone. */
export const at = (id: StopId, f: number) => span[id][0] + (span[id][1] - span[id][0]) * f;

export const stops: { id: StopId; color: string }[] = [
  { id: "intro", color: "#ffffff" },
  { id: "cinch", color: "#a78bfa" },
  { id: "metaortho", color: "#2dd4bf" },
  { id: "agents", color: "#fbbf24" },
  { id: "glacwell", color: "#7dd3fc" },
  { id: "kc", color: "#f5d490" },
  { id: "end", color: "#ffffff" },
];

export function stopAt(t: number): number {
  for (let i = stops.length - 1; i >= 0; i--) if (t >= span[stops[i]!.id][0] - 1e-6) return i;
  return 0;
}

/** The director's camera: where it stands, and how much it looks at the set piece instead of the marble. */
type Key = { t: number; pos: [number, number, number]; focus?: Vector3; w?: number };
export const camera: Key[] = [
  { t: 0, pos: [0, 42.5, 17] },
  { t: at("intro", 0.9), pos: [9, 34, 0] },
  { t: at("cinch", 0.05), pos: [13, 27, -17], focus: PHONE, w: 0.65 },
  { t: at("cinch", 0.8), pos: [-4, 24.5, -15], focus: PHONE, w: 0.65 },
  { t: at("cinch", 1), pos: [9, 22, -44] },
  { t: at("metaortho", 0.1), pos: [17, 19, -58], focus: LOOP, w: 0.6 },
  { t: at("metaortho", 0.85), pos: [16, 20, -72], focus: LOOP, w: 0.6 },
  { t: at("agents", 0), pos: [0, 18, -79] },
  { t: at("agents", 1), pos: [0, 15.5, -125] },
  { t: at("glacwell", 0.12), pos: [0, 27, -137], focus: new Vector3(0, 3, -152), w: 0.75 },
  { t: at("glacwell", 0.85), pos: [9, 15, -137], focus: new Vector3(0, 3, -152), w: 0.6 },
  { t: at("glacwell", 1), pos: [9, 1, -155] },
  { t: at("kc", 0.3), pos: [-16, 1, -168], focus: new Vector3(7, 5, -190), w: 0.6 },
  { t: at("kc", 0.7), pos: [-24, 4, -184], focus: new Vector3(7, 4, -190), w: 0.6 },
  { t: at("kc", 1), pos: [-21, 2, -204], focus: new Vector3(7, 3, -190), w: 0.45 },
  { t: at("end", 0.4), pos: [0, -4, -211], focus: PAD, w: 0.5 },
  { t: 1, pos: [0, -3.2, -216.5], focus: PAD, w: 0.8 },
];
