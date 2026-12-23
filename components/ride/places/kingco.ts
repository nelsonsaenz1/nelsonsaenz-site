import { along, stops } from "@/lib/ride";
import { Build, FLAT, frame, mix, point, STONE, sub } from "../kit";
import { CREAM, drum, INK, plane, rod, type Plane } from "../parts";

/** King & Company: a finish gate, the kind that ends a level, with the name and the start date on its banner. */
export function kingCompany(solid: Build, planes: Record<string, Plane>) {
  const c = stops[6]!;
  const f = frame(GATE);
  const navy = mix(c.top, c.horizon, 0.16);
  const gold = c.horizon;
  for (const s of [-1, 1]) {
    /* Each leg is two posts laced together, on a stone foot, with a gold ball on top. */
    for (const e of [-1, 1]) solid.pile(f, s * 3.95 + e * 0.3, 0, 0.2, 0.5, 6.1, navy);
    for (let y = -4; y < 4; y += 1) {
      rod(solid, point(f, s * 3.95 - 0.3, y, 0), point(f, s * 3.95 + 0.3, y + 1, 0), 0.08, navy);
      rod(solid, point(f, s * 3.95 + 0.3, y, 0), point(f, s * 3.95 - 0.3, y + 1, 0), 0.08, navy);
    }
    solid.box(f, s * 3.95, -0.6, 0, 1.2, 0.5, 1, mix(navy, CREAM, 0.2), STONE);
    solid.box(f, s * 3.95, 6.45, 0, 1, 0.5, 0.8, gold);
    solid.box(f, s * 3.95, 6.8, 0, 0.6, 0.2, 0.5, navy);
    drum(solid, sub(f, s * 3.95, 0, 0), 7.2, 0.32, 0.6, gold);
    drum(solid, sub(f, s * 3.95, 0, 0), 7.2, 0.4, 0.3, gold);
  }
  solid.box(f, 0, 5.3, 0, 8.6, 1.9, 0.4, navy);
  solid.box(f, 0, 5.3, -0.22, 7.6, 1.56, 0.06, CREAM, FLAT);
  for (const s of [-1, 1]) solid.box(f, 0, 5.3 + s * 1.02, -0.02, 8.9, 0.14, 0.56, gold);
  for (let x = -4.2; x < 4.3; x += 0.42) solid.box(f, x, 6.5, -0.02, 0.2, 0.16, 0.5, gold);
  planes.kc = plane(sub(f, 0, 5.3, -0.26), 7, 1.3, along(6, -45));
  for (let i = 0; i < 16; i++) solid.box(f, -3.75 + i * 0.5, 4.2, 0, 0.5, 0.3, 0.44, i % 2 ? c.horizon : INK, FLAT);
  /* A line of pennants from each leg down to a post in the water. */
  for (const s of [-1, 1]) {
    const top = point(f, s * 4.3, 6.2, -0.2);
    const foot = point(f, s * 9, 0.6, -4);
    const post = sub(f, s * 9, 0, -4);
    solid.pile(post, 0, 0, 0.22, 0.22, 0.8, navy);
    for (let k = 0; k < 12; k++) {
      const a = top.clone().lerp(foot, k / 12);
      const b = top.clone().lerp(foot, (k + 1) / 12);
      a.y -= 2.4 * (k / 12) * (1 - k / 12);
      b.y -= 2.4 * ((k + 1) / 12) * (1 - (k + 1) / 12);
      rod(solid, a, b, 0.03, navy);
      const m = a.clone().lerp(b, 0.5);
      solid.box({ o: m, x: f.x, y: f.y, z: f.z }, 0, -0.2, 0, 0.3, 0.36, 0.03, k % 2 ? gold : CREAM, FLAT);
    }
  }
}
/** Where the gold gate stands. */
export const GATE = along(6, 16);
