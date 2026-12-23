import * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { Build, FLAT, frame, mix, PLANK, point, sub } from "../kit";
import { crate, CREAM, deck, drum, G, rod } from "../parts";

export function metaortho(solid: Build, lamps: { at: THREE.Vector3; u: number }[]) {
  const c = stops[2]!;
  const plank = mix(c.top, c.horizon, 0.26);
  const dark = mix(c.deep, c.horizon, 0.16);
  const post = mix(c.top, c.horizon, 0.5);
  for (let d = -6; d < 50; d += 4) deck(solid, frame(along(2, d + 2), 0, G), 5.2, 4, plank, dark, (d + 6) % 8 === 0);
  /* 28 lamp posts, one per biomarker, with a rope from each to the next on its side. */
  const posts: THREE.Vector3[][] = [[], []];
  for (let i = 0; i < 28; i++) {
    const u = along(2, 4 + i * 1.5);
    const f = frame(u, (i % 2 ? 1 : -1) * 2.25, G);
    solid.box(f, 0, 0.14, 0, 0.26, 0.28, 0.26, dark);
    solid.box(f, 0, 0.95, 0, 0.12, 1.9, 0.12, post);
    solid.box(f, 0, 1.86, 0, 0.3, 0.06, 0.3, dark);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(f, a * 0.14, 2.06, b * 0.14, 0.03, 0.36, 0.03, dark, FLAT);
    solid.box(f, 0, 2.27, 0, 0.4, 0.06, 0.4, dark);
    solid.box(f, 0, 2.34, 0, 0.24, 0.08, 0.24, dark);
    solid.box(f, 0, 2.42, 0, 0.08, 0.08, 0.08, dark);
    posts[i % 2]!.push(point(f, 0, 0, 0));
    lamps.push({ at: point(f, 0, 2.06, 0), u });
  }
  for (const line of posts) {
    for (let i = 0; i + 1 < line.length; i++) {
      for (const y of [0.6, 1.1]) {
        const a = line[i]!.clone().setY(line[i]!.y + y);
        const b = line[i + 1]!.clone().setY(line[i + 1]!.y + y);
        const m = a.clone().lerp(b, 0.5).setY((a.y + b.y) / 2 - 0.1);
        rod(solid, a, m, 0.04, dark);
        rod(solid, m, b, 0.04, dark);
      }
    }
  }
  /* Where the pier begins: a few crates and two barrels, and cleats along the edge for a boat to tie up to. */
  const start = frame(along(2, -3), 0, G);
  crate(solid, start, -1.7, 0, 0.3, 0.8, plank, dark);
  crate(solid, start, -1.75, 0.8, 0.25, 0.6, mix(plank, CREAM, 0.2), dark);
  crate(solid, start, 1.8, 0, -0.4, 0.7, plank, dark);
  for (const z of [0.9, 1.7]) {
    drum(solid, sub(start, 1.8, 0, z), 0.42, 0.32, 0.84, post, PLANK);
    for (const y of [0.15, 0.7]) drum(solid, sub(start, 1.8, 0, z), y, 0.34, 0.06, dark);
  }
  for (let d = 0; d < 48; d += 6) {
    for (const s of [-1, 1]) {
      const f = frame(along(2, d), s * 2.5, G);
      solid.box(f, 0, 0.24, 0, 0.1, 0.12, 0.5, dark);
      solid.box(f, 0, 0.19, 0, 0.1, 0.06, 0.16, dark);
    }
  }
}

