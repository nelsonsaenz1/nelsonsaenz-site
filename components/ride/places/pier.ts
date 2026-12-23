import * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { Build, FLAT, frame, mix, PLANK, point, sub } from "../kit";
import { crate, CREAM, deck, drum, G, INK, rod, streetlamp } from "../parts";

/** The end of the line: a pier, a buffer stop and one lamp. */
export function pier(solid: Build, glow: Build) {
  const c = stops[7]!;
  const timber = mix(c.top, c.horizon, 0.2);
  const dark = mix(c.deep, c.horizon, 0.1);
  for (let d = -12; d < 12; d += 4) deck(solid, frame(along(7, d + 2), 0, G), 7.4, 4, timber, dark, (d + 12) % 8 === 0);
  /* The buffer stop: two posts braced from behind, a striped beam across them, and a red lamp on each. */
  const stop = frame(along(7, 1.7));
  for (const s of [-1, 1]) {
    solid.box(stop, s * 1.05, -0.2, 0, 0.3, 1.5, 0.3, dark);
    rod(solid, point(stop, s * 1.05, 0.4, 0.1), point(stop, s * 1.05, -0.8, 1.5), 0.2, dark);
    glow.box(stop, s * 1.05, 0.66, 0, 0.2, 0.2, 0.2, c.accent, FLAT);
  }
  for (let i = 0; i < 6; i++) solid.box(stop, -1.25 + i * 0.5, 0.15, 0, 0.5, 0.5, 0.34, i % 2 ? INK : c.accent, FLAT);
  const lamp = frame(along(7, -1.5), -3.1, G, Math.PI);
  streetlamp(solid, glow, lamp, dark);
  /* Posts and a rope round the end, a bench to sit and look at the city from, and what was left on the dock. */
  let last: THREE.Vector3 | null = null;
  for (const [d, x] of [[-10, -3.4], [-6, -3.4], [3, -3.4], [7, -3.4], [11.6, -3.4], [11.6, 0], [11.6, 3.4], [7, 3.4], [3, 3.4], [-6, 3.4], [-10, 3.4]] as const) {
    const p = frame(along(7, d), x, G);
    solid.box(p, 0, 0.5, 0, 0.2, 1, 0.2, dark);
    solid.box(p, 0, 1.03, 0, 0.3, 0.08, 0.3, timber);
    const here = point(p, 0, 0.8, 0);
    if (last && d !== 3 - 0) rod(solid, last, here, 0.05, dark);
    last = here;
  }
  const bench = frame(along(7, 8.5), -2.2, G, -0.3);
  solid.box(bench, 0, 0.45, 0, 1.9, 0.07, 0.5, timber, PLANK);
  solid.box(bench, 0, 0.8, 0.24, 1.9, 0.5, 0.06, timber, PLANK);
  for (const x of [-0.8, 0.8]) solid.box(bench, x, 0.22, 0, 0.07, 0.44, 0.44, dark);
  const dock = frame(along(7, -7), 2.6, G);
  crate(solid, dock, 0, 0, 0, 0.9, timber, dark);
  crate(solid, dock, 0.1, 0.9, 0, 0.6, mix(timber, CREAM, 0.2), dark);
  drum(solid, sub(dock, -0.2, 0, 1.2), 0.42, 0.32, 0.84, timber, PLANK);
}
