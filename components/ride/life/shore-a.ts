import { along, stops, WATER } from "@/lib/ride";
import { BRICK, type Build, dice, FLAT, frame, GLASS, mix, PLAIN, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { CREAM, crate, HALF, HOME, INK, rod, WARM, type Site } from "../parts";

/** A spot in a patch: right, up, along. */
type Spot = [number, number, number];

/** The colors of one end of the shore, all mixed from its level's four. */
type Tint = { brick: string; pier: string; stone: string; pale: string; dark: string; steel: string; light: string; rust: string; wood: string; plank: string; rock: string; roof: string; accent: string };
const tint = (i: number, warm: number): Tint => {
  const c = stops[i]!;
  const brick = mix(c.top, c.horizon, warm);
  return {
    brick,
    pier: mix(brick, CREAM, 0.16),
    stone: mix(brick, CREAM, 0.42),
    pale: mix(c.horizon, CREAM, 0.7),
    dark: mix(c.deep, c.top, 0.5),
    steel: mix(c.top, c.horizon, 0.3),
    light: mix(c.horizon, c.accent, 0.5),
    rust: mix(c.top, c.horizon, 0.14),
    wood: mix(c.deep, c.horizon, 0.28),
    plank: mix(c.deep, c.horizon, 0.5),
    rock: i ? mix(c.deep, c.horizon, 0.36) : mix(c.top, mix(c.horizon, CREAM, 0.6), 0.34),
    roof: mix(c.deep, c.horizon, 0.16),
    accent: c.accent,
  };
};

/** A patch on the water, d units past the start and out to the side of the rail. Behind the start there is no rail, so it carries straight on back. */
const sea = (d: number, out: number, turn = 0): Frame => {
  const f = frame(along(0, d), out, 0, turn);
  if (d < 0) f.o.addScaledVector(frame(0).z, d);
  f.o.y = WATER;
  return f;
};
/** New timber and fresh metal, paler than anything round it, for the parts that must be picked out from far off. */
const bone = (t: Tint) => mix(t.light, CREAM, 0.5);
/** A straight bar between two spots of a patch. */
const bar = (b: Build, F: Frame, p: Spot, q: Spot, t: number, color: string) => rod(b, point(F, ...p), point(F, ...q), t, color);
/** A round thing with 2n sides, made of n slabs through one middle. */
const round = (b: Build, F: Frame, y: number, r: number, h: number, color: string, n = 6, kind = FLAT) => {
  for (let k = 0; k < n; k++) b.box(sub(F, 0, 0, 0, (k * Math.PI) / n), 0, y, 0, r * 2, h, 2 * r * Math.tan(Math.PI / (2 * n)), color, kind);
};
/** A flat truss h deep, hung from the line between two spots: two chords, posts, and a zigzag between them. */
const truss = (b: Build, F: Frame, p: Spot, q: Spot, h: number, n: number, t: number, color: string) => {
  const at = (k: number, y: number): Spot => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n + y, p[2] + ((q[2] - p[2]) * k) / n];
  bar(b, F, at(0, 0), at(n, 0), t, color);
  bar(b, F, at(0, -h), at(n, -h), t, color);
  for (let k = 0; k <= n; k++) {
    bar(b, F, at(k, 0), at(k, -h), t * 0.6, color);
    if (k < n) bar(b, F, at(k, k % 2 ? 0 : -h), at(k + 1, k % 2 ? -h : 0), t * 0.6, color);
  }
};
/** A window seen from far off: glass, a sill, a lintel and one cross of bars. P is on the wall with z going into it. */
const light = (site: Site, P: Frame, x: number, y: number, w: number, h: number, on: boolean, t: Tint, seed: number, bars = true) => {
  (on ? site.glow : site.solid).box(P, x, y, -0.04, w, h, 0.08, on ? WARM : t.dark, GLASS, seed);
  site.solid.box(P, x, y - h / 2 - 0.1, -0.12, w + 0.4, 0.2, 0.24, t.stone);
  site.solid.box(P, x, y + h / 2 + 0.13, -0.1, w + 0.4, 0.26, 0.2, t.stone);
  if (!bars) return;
  site.solid.box(P, x, y, -0.1, 0.09, h, 0.08, t.dark, FLAT);
  site.solid.box(P, x, y + h * 0.12, -0.11, w, 0.09, 0.08, t.dark, FLAT);
};
/** An iron railing between two spots: a top bar, a middle bar and posts. */
const railing = (b: Build, F: Frame, p: Spot, q: Spot, n: number, color: string, h = 1.1) => {
  for (const y of [h, h * 0.5]) bar(b, F, [p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], 0.09, color);
  for (let k = 0; k <= n; k++) {
    const s = k / n;
    b.box(F, p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s + h / 2, p[2] + (q[2] - p[2]) * s, 0.1, h, 0.1, color, FLAT);
  }
};

/** The lighthouse, on its own rock, with the keeper's house beside it and a landing stage below. */
function lighthouse(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const r = dice(41);
  /* The rock: a heap of boulders, each leaning its own way, highest in the middle. */
  solid.box(F, 0, 1.6, 0, 12, 5.6, 12, t.rock, PLAIN);
  solid.box(F, 6.4, 1.5, 1.4, 6.4, 5.6, 9.4, t.rock, PLAIN);
  for (let k = 0; k < 74; k++) {
    const a = r() * Math.PI * 2;
    const far = 4 + r() * 3.4;
    const top = 4.6 - (far - 4) * 1.2 + (r() - 0.5) * 1.2;
    const w = 1.6 + r() * 2.4;
    /* On the house's side the ring of boulders stands further out, to go round the shelf the house is on. */
    const [bx, bz] = [Math.cos(a) * far, Math.sin(a) * far];
    const S = ramp(tilt(sub(F, bx + (bx > 2 ? 2.4 : 0), 0, bz, r() * 3), 0, top - 1.6, 0, (r() - 0.5) * 0.7), 0, 0, 0, (r() - 0.5) * 0.7);
    solid.box(S, 0, 0, 0, w, 3.2, w * (0.7 + r() * 0.5), mix(t.rock, r() < 0.5 ? t.dark : t.stone, r() * 0.35), PLAIN);
  }
  /* The tower: a stone foot, then bands of paint, each a little narrower than the one below. */
  const T = sub(F, -1.8, 4.2, 0.6);
  round(solid, T, 0.5, 4.7, 1.4, t.stone, 8);
  round(solid, T, 1.4, 4.3, 0.6, t.pier, 8);
  const [n, hh, r0, r1] = [12, 2.1, 3.75, 2.35];
  const wide = (y: number) => r0 + (r1 - r0) * (1 - (1 - y / (n * hh)) ** 1.5);
  for (let k = 0; k < n; k++) round(solid, T, 1.7 + (k + 0.5) * hh, wide(k * hh), hh, Math.floor(k / 2) % 2 ? t.rust : CREAM, 8);
  /* Windows climb the tower with the stair inside. */
  for (const [y, turn] of [[7, 0.2], [12, -0.75], [17, 0.2], [22, -0.75]] as const) {
    const P = sub(sub(T, 0, 0, 0, turn), 0, y, -wide(Math.floor((y - 1.7) / hh) * hh) - 0.02);
    light(site, P, 0, 0, 0.9, 1.7, y % 4 > 1, t, y);
    solid.box(P, 0, 1.25, -0.3, 1.6, 0.18, 0.7, t.dark);
  }
  const D = sub(sub(T, 0, 0, 0, -0.3), 0, 1.2, -4.05);
  solid.box(D, 0, 1.5, 0, 2.3, 3.4, 0.8, t.stone);
  solid.box(D, 0, 1.2, -0.45, 1.3, 2.6, 0.1, t.dark);
  solid.box(ramp(D, 0, 3.45, -0.3, -0.4), 0, 0, 0, 2.8, 0.2, 1.6, t.rust);
  for (let k = 0; k < 4; k++) solid.box(D, 0, -0.35 - k * 0.35, -0.9 - k * 0.6, 2.4, 0.35, 0.8, t.stone);
  /* The gallery stands on brackets, with an iron rail all round. */
  const top = 1.7 + n * hh;
  round(solid, T, top + 0.2, 2.7, 0.5, t.rust, 8);
  round(solid, T, top + 0.7, 3.2, 0.5, t.rust, 8);
  round(solid, T, top + 1.1, 3.9, 0.3, t.dark, 8);
  for (let k = 0; k < 16; k++) {
    const A = sub(T, 0, 0, 0, (k * Math.PI) / 8);
    bar(solid, A, [0, top - 0.8, 2.3], [0, top + 0.9, 3.7], 0.22, t.dark);
    solid.box(A, 0, top + 1.8, 3.72, 0.12, 1.2, 0.12, t.dark, FLAT);
    for (const y of [1.75, 2.4]) solid.box(A, 0, top + y, 3.72, 1.5, 0.12, 0.12, t.dark, FLAT);
  }
  /* The lamp room: a wall, then a cage of glass with the light in it, and a stepped dome. */
  round(solid, T, top + 1.8, 2.15, 1.2, CREAM, 8);
  round(glow, T, top + 4, 1.75, 3.2, WARM, 8);
  for (let k = 0; k < 8; k++) {
    const A = sub(T, 0, 0, 0, (k * Math.PI) / 4 + 0.2);
    solid.box(A, 0, top + 4, 1.95, 0.16, 3.3, 0.16, t.dark, FLAT);
    solid.box(A, 0, top + 4, 1.95, 1.6, 0.13, 0.13, t.dark, FLAT);
  }
  for (const [y, rr, h] of [[5.75, 2.6, 0.35], [6.15, 2.2, 0.5], [6.6, 1.7, 0.5], [7.05, 1.1, 0.5], [7.5, 0.5, 0.6], [8, 0.65, 0.5]] as const) round(solid, T, top + y, rr, h, y < 6 ? t.dark : t.rust, 8);
  solid.box(T, 0, top + 9.4, 0, 0.14, 2.6, 0.14, t.dark, FLAT);
  /* The keeper's house: two rooms, a pitched roof and a chimney. */
  const H = sub(F, 6.2, 4.2, 1.6, 0.15);
  solid.box(H, 0, 1.2, 0, 5.4, 4.1, 7, CREAM);
  solid.box(H, 0, 0.1, 0, 5.7, 1.6, 7.3, t.stone, STONE);
  for (let k = 0; k < 4; k++) for (const z of [-3.3, 3.3]) solid.box(H, 0, 3.45 + k * 0.42, z, 4.1 - k * 1.04, 0.44, 0.4, CREAM, FLAT);
  for (const s of [-1, 1]) {
    solid.box(tilt(H, s * 1.45, 4.35, 0, -s * 0.68), 0, 0, 0, 4.1, 0.26, 7.9, t.rust);
    for (const z of [-2, 1.6]) light(site, sub(H, s * 2.7, 0, 0, -s * HALF), z, 2, 1.1, 1.4, z < 0, t, 3);
  }
  solid.box(H, 0, 5.72, 0, 0.5, 0.3, 8, t.dark);
  light(site, sub(H, 0, 0, -3.5), -1.3, 2, 1.1, 1.4, true, t, 7);
  solid.box(H, 1.2, 1.9, -3.56, 1.1, 2.3, 0.14, t.dark);
  solid.box(H, 0.8, 6, 1.6, 0.9, 2.2, 0.9, t.brick, BRICK);
  solid.box(H, 0.8, 7.2, 1.6, 1.2, 0.3, 1.2, t.stone);
  /* The way down to the water: steps cut in the rock, a stage on piles, and a small crane for stores. */
  const J = sub(F, 5.6, 0, -6.6);
  solid.box(J, 0, 1.6, 0, 6, 0.3, 3.4, t.plank, PLANK);
  for (const x of [-2.7, 0, 2.7]) for (const z of [-1.5, 1.5]) solid.box(J, x, 0.6, z, 0.4, 3.4, 0.4, t.wood, FLAT);
  for (let k = 0; k < 7; k++) solid.box(J, -1.4 - k * 0.45, 1.9 + k * 0.42, 1.8 + k * 0.42, 1.7, 0.4, 0.6, t.stone);
  solid.box(J, 2.2, 3.2, 0.9, 0.24, 3.2, 0.24, t.dark, FLAT);
  bar(solid, J, [2.2, 4.7, 0.9], [3.4, 5.6, -2.4], 0.2, t.dark);
  bar(solid, J, [2.2, 2.6, 0.9], [2.85, 5.2, -0.9], 0.14, t.dark);
  bar(solid, J, [3.4, 5.6, -2.4], [3.4, 3, -2.4], 0.08, INK);
  crate(solid, J, 3.4, 1.9, -1.1, 1, t.plank, t.dark);
}

/** The shipyard: a hull on a slipway under a long steel gantry, half of it plated and half still ribs. The bow stands at the head of the slip and points at the rail, so the open ribs are what the ride sees. */
function shipyard(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const roll = dice(77);
  /* The yard's floor on both sides of the slip, faced in stone at the water. */
  const Q = 2.4;
  for (const s of [-1, 1]) {
    solid.box(F, 0.3, Q / 2 - 1, s * 13.2, 50.6, Q + 2, 9.6, t.rock, STONE);
    solid.box(F, 0.3, Q + 0.12, s * 13.2, 51, 0.24, 10, t.stone, STONE);
    for (let x = -23; x < 26; x += 4) solid.box(F, x, Q / 2 - 0.9, s * 18.2, 0.45, Q + 2.4, 0.45, t.wood, FLAT);
    for (const x of [-18, -6, 6, 14]) round(solid, sub(F, x, Q + 0.2, s * 17.4), 0.4, 0.35, 0.8, t.dark, 3);
  }
  solid.box(F, 22.2, 1.7, 0, 6.6, 6.6, 17, t.rock, STONE);
  solid.box(F, 22.2, 5.1, 0, 7, 0.24, 17.4, t.stone, STONE);
  /* The slip runs down into the water, away from the rail. T lies along it. */
  const SLOPE = 0.085;
  const T = tilt(F, -2, 2.6, 0, SLOPE);
  solid.box(T, 0, -0.9, 0, 48, 1.8, 16.6, t.stone, STONE);
  for (const z of [-2.6, 2.6]) solid.box(T, -1, 0.2, z, 45.6, 0.4, 0.8, t.wood, PLANK);
  for (let x = -23; x < 20; x += 2) solid.box(T, x, 0.3, 0, 0.7, 0.55, 5, t.wood, FLAT);
  /* The shape of the hull. u runs 0 at the stern to 1 at the bow, v from the keel to the deck. */
  const [LONG, DEEP, BEAM] = [36, 14.5, 6.6];
  const px = (u: number) => LONG * u - 20;
  const py = (u: number, v: number) => 1.5 + DEEP * v + v * 2.6 * Math.max(0, u - 0.6) ** 1.4 * 3;
  const pz = (u: number, v: number) => {
    const plan = u > 0.5 ? 1 - ((u - 0.5) / 0.5) ** 2.6 * (1 - 0.3 * v * v) * 0.98 : 1 - 0.3 * (1 - u / 0.5) ** 3;
    const full = 1.35 + 5 * Math.max(0, 1 - ((u - 0.42) / 0.5) ** 2);
    return BEAM * plan * (1 - (1 - v * 0.93 - 0.04) ** full) + 0.12;
  };
  /* Keel, stem and stern post. */
  solid.box(T, -2, 1.1, 0, LONG, 0.8, 0.7, t.rust);
  for (let k = 0; k < 7; k++) bar(solid, T, [px(1) + k * k * 0.05, py(1, k / 7), 0], [px(1) + (k + 1) ** 2 * 0.05, py(1, (k + 1) / 7), 0], 0.6, t.rust);
  /* Ribs from the bow back to where the plating is finished, tied by long stringers and deck beams. */
  const ribs = 20;
  for (let i = 0; i < ribs; i++) {
    const u = 0.3 + (i / (ribs - 1)) * 0.68;
    for (const s of [-1, 1]) {
      const m = 5;
      for (let k = 0; k < m; k++) {
        const [a, b] = [(k / m) ** 1.5, ((k + 1) / m) ** 1.5];
        bar(solid, T, [px(u), py(u, a), s * pz(u, a)], [px(u), py(u, b), s * pz(u, b)], 0.42, bone(t));
      }
    }
    if (i % 2 === 0) solid.box(T, px(u), py(u, 0.98), 0, 0.36, 0.4, pz(u, 1) * 2, bone(t), FLAT);
    solid.box(T, px(u), py(u, 0.1), 0, 0.36, 0.6, pz(u, 0.13) * 2, bone(t), FLAT);
  }
  const N = 13;
  for (const v of [0.35, 0.68, 1])
    for (const s of [-1, 1])
      for (let k = 4; k < N; k++) {
        const [a, b] = [k / N, (k + 1) / N];
        bar(solid, T, [px(a), py(a, v), s * (pz(a, v) - 0.1)], [px(b), py(b, v), s * (pz(b, v) - 0.1)], 0.32, bone(t));
      }
  /* Plates. Each row laps over the one below, and the rows stop at different ribs because the work is not done. */
  const ends = [9, 8, 7, 6, 6, 5, 5, 4];
  ends.forEach((end, j) => {
    const [v0, v1] = [(j / 8) ** 1.25, ((j + 1) / 8) ** 1.25];
    for (let k = 0; k < end; k++) {
      const [u0, u1] = [k / N, (k + 1) / N];
      const um = (u0 + u1) / 2;
      const [zl, zh] = [pz(um, v0), pz(um, v1)];
      const [yl, yh] = [py(um, v0), py(um, v1)];
      const yaw = Math.atan2(pz(u1, (v0 + v1) / 2) - pz(u0, (v0 + v1) / 2), LONG / N);
      const lean = Math.atan2(zh - zl, yh - yl);
      const tone = j < 5 ? mix(t.rust, t.steel, roll() * 0.5) : mix(t.pale, t.steel, 0.1 + roll() * 0.28);
      for (const s of [-1, 1]) solid.box(ramp(sub(T, px(um), (yl + yh) / 2, (s * (zl + zh)) / 2 + s * 0.14, -s * yaw), 0, 0, 0, s * lean), 0, 0, 0, LONG / N + 0.03, Math.hypot(zh - zl, yh - yl) + 0.12, 0.26, tone, PLAIN);
    }
  });
  /* The stern: a flat transom in rows, the rudder and the screw. */
  for (let j = 1; j < 8; j++) solid.box(T, px(0) - 0.05, py(0, ((j + 0.5) / 8) ** 1.25), 0, 0.3, DEEP / 6.6, pz(0, ((j + 0.5) / 8) ** 1.25) * 2 + 0.2, j < 5 ? t.rust : t.pale);
  solid.box(T, px(0) - 1.7, 4.2, 0, 1.9, 4.6, 0.4, t.steel);
  solid.box(T, px(0) - 0.9, 6.4, 0, 1.4, 0.5, 0.6, t.dark);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.5;
    bar(solid, T, [px(0) - 0.55, 3.4, 0], [px(0) - 0.6, 3.4 + Math.sin(a) * 1.9, Math.cos(a) * 1.9], 0.62, t.light);
  }
  /* The deck laid so far, with the first floors of the bridge house on it. */
  const DK = py(0.2, 1);
  for (let k = 0; k < 4; k++) {
    const [u0, u1] = [0.01 + k * 0.085, 0.095 + k * 0.085];
    solid.box(T, px((u0 + u1) / 2), DK - 0.1, 0, LONG * 0.085 + 0.01, 0.3, pz((u0 + u1) / 2, 1) * 2 + 0.3, t.plank, PLANK);
    for (const s of [-1, 1]) railing(solid, T, [px(u0), DK, s * (pz(u0, 1) - 0.2)], [px(u1), DK, s * (pz(u1, 1) - 0.2)], 2, t.dark);
  }
  const house = sub(T, px(0.13), DK, 0);
  for (const [k, w, d] of [[0, 7, 8.4], [1, 5.4, 7]] as const) {
    solid.box(house, 0, 1.35 + k * 2.7, 0, w, 2.7, d, CREAM);
    solid.box(house, 0, 2.7 + k * 2.7, 0, w + 0.9, 0.2, d + 0.9, t.steel);
    for (const s of [-1, 1]) for (let x = -w / 2 + 1; x < w / 2; x += 1.7) {
      const on = roll() < 0.55;
      (on ? glow : solid).box(house, x, 1.5 + k * 2.7, s * (d / 2 + 0.03), 0.8, 0.9, 0.08, on ? WARM : t.dark, GLASS, k * 9 + x);
    }
    for (let z = -d / 2 + 1.1; z < d / 2 - 0.5; z += 1.5) (k ? glow : solid).box(house, w / 2 + 0.03, 1.5 + k * 2.7, z, 0.08, 0.9, 0.8, k ? WARM : t.dark, GLASS, 70 + z)
  }
  /* The funnel, in the level's own color, still wearing its lifting ring. */
  round(solid, house, 7.4, 1.3, 4.2, t.rust, 6);
  round(solid, house, 8.3, 1.34, 0.9, CREAM, 6);
  round(solid, house, 9.6, 1.42, 0.4, INK, 6);
  /* Shores: timbers that hold the hull upright, each on a sole plate. */
  for (let x = -19; x < 15; x += 2.6) {
    const u = (x + 20) / LONG;
    for (const s of [-1, 1]) {
      const v = 0.52;
      bar(solid, T, [x, 0.1, s * 8], [x, py(u, v), s * (pz(u, v) + 0.25)], 0.34, t.plank);
      solid.box(T, x, 0.15, s * 8, 1.1, 0.3, 0.7, t.wood, FLAT);
      if (u > 0.5) bar(solid, T, [x, 0.1, s * 6.2], [x, py(u, 0.2), s * (pz(u, 0.2) + 0.2)], 0.28, t.plank);
    }
  }
  /* Staging along the plated half, on the side that faces the start: poles, three walks of planks, and ladders between them. The outer poles stand on the quay. The inner ones stand on the slip, so each is as long as it needs to be to reach it. */
  for (let k = 0; k <= 5; k++) {
    const x = -20 + k * 4;
    for (const [z, foot] of [[-9.5, Q + 0.2], [-8, 2.58 + (x + 2) * Math.tan(SLOPE)]] as const) solid.box(F, x, (16 + foot) / 2, z, 0.2, 16 - foot, 0.2, t.wood, FLAT);
    for (let j = 0; j < 3; j++) solid.box(F, x, 5.75 + j * 3.6, -8.75, 0.16, 0.2, 1.8, t.wood, FLAT);
  }
  for (let j = 0; j < 3; j++) {
    const y = 5.95 + j * 3.6;
    solid.box(F, -10, y, -8.75, 21, 0.16, 1.3, t.plank, PLANK);
    solid.box(F, -10, y + 1.1, -9.5, 21, 0.12, 0.12, t.wood, FLAT);
    glow.box(F, -6 - j * 4, y + 2.6, -9.5, 0.5, 0.5, 0.5, WARM, FLAT);
    const lx = -18 + j * 4;
    for (const e of [-0.3, 0.3]) bar(solid, F, [lx + e, y - 3.3, -9.75], [lx + e, y + 0.9, -9.7], 0.1, t.dark);
    for (let k = 0; k < 8; k++) solid.box(F, lx, y - 3 + k * 0.5, -9.73, 0.6, 0.09, 0.09, t.dark, FLAT);
  }

  /* Work on the quay: stacks of plate and timber waiting to go up, and a steam crane on its own rails. */
  for (const z of [-15.2, -16.6]) solid.box(F, -1.5, Q + 0.3, z, 45, 0.16, 0.24, t.dark, FLAT);
  for (const [x, z, n] of [[-15.3, -12.9, 6], [11.4, -12.9, 8], [11.4, 12.9, 5], [-15.3, 12.9, 7]] as const)
    for (let k = 0; k < n; k++) {
      solid.box(sub(F, x, 0, z, (roll() - 0.5) * 0.16), 0, Q + 0.5 + k * 0.36, 0, 5, 0.2, 2.6, k % 3 ? t.rust : t.steel, FLAT);
      if (k < n - 1) for (const e of [-1.6, 1.6]) solid.box(F, x + e, Q + 0.68 + k * 0.36, z, 0.3, 0.16, 2.4, t.wood, FLAT);
    }
  for (let k = 0; k < 6; k++) solid.box(F, 1.6, Q + 0.55 + Math.floor(k / 3) * 0.7, -13.7 + (k % 3) * 0.85, 7, 0.66, 0.7, t.plank, PLANK);
  const K = sub(F, 11, Q + 0.3, -15.9, -0.4);
  solid.box(K, 0, 0.75, 0, 4, 0.7, 2.4, t.dark);
  for (const e of [-1.3, 1.3]) for (const z of [-0.9, 0.9]) solid.box(K, e, 0.4, z, 0.8, 0.8, 0.3, INK, FLAT);
  solid.box(K, 0.6, 2.3, 0, 2.6, 2.4, 2.4, t.rust);
  solid.box(K, 0.6, 3.65, 0, 3.1, 0.24, 2.9, t.dark);
  glow.box(K, -0.73, 2.6, 0, 0.08, 0.9, 1.4, WARM, GLASS, 8);
  round(solid, sub(K, 1.6, 0, 0), 4.4, 0.35, 1.5, INK, 3);
  for (const z of [-0.6, 0.6]) bar(solid, K, [-0.6, 1.6, z], [-6.4, 9, 0], 0.28, t.light);
  bar(solid, K, [0.6, 3.8, 0], [-6.4, 9, 0], 0.1, INK);
  bar(solid, K, [-6.4, 9, 0], [-6.4, 4, 0], 0.1, INK);
  solid.box(K, -6.4, 3.7, 0, 0.6, 0.7, 0.5, t.dark);

  /* The gantry: a long truss along each side on tall towers, and trusses across. The side that faces the start has one tower fewer and a deeper truss, so nothing stands in front of the open bow. */
  const TOP = 36;
  /* Darker than the hull, so the pale ribs show through between the legs. */
  const g = mix(t.steel, t.light, 0.16);
  const xs = [-22, -7.3, 7.3, 22];
  for (const s of [-1, 1]) {
    const z = s * 13;
    const deep = s < 0 ? 5.4 : 3.6;
    for (const x of s < 0 ? [-22, -5, 22] : xs) {
      const at = (y: number, e: number): Spot => [x + e * (2 - (0.9 * y) / TOP), y, z];
      solid.box(F, x, Q + 0.6, z, 6, 1, 2.6, t.stone, STONE);
      for (const e of [-1, 1]) bar(solid, F, at(Q, e), at(TOP - deep + 0.2, e), 0.6, g);
      for (let k = 0; k < 5; k++) {
        const high = (TOP - deep - Q - 1) / 5;
        const [a, b] = [Q + 1 + k * high, Q + 1 + (k + 1) * high];
        bar(solid, F, at(a, -1), at(b, 1), 0.24, g);
        bar(solid, F, at(a, 1), at(b, -1), 0.24, g);
        bar(solid, F, at(b, -1), at(b, 1), 0.34, g);
      }
    }
    truss(solid, F, [-25, TOP, z], [25, TOP, z], deep, 20, 0.5, g);
    solid.box(F, 0, TOP + 0.4, z, 50, 0.24, 1.4, t.steel, FLAT);
    railing(solid, F, [-25, TOP + 0.5, z - s * -0.6], [25, TOP + 0.5, z - s * -0.6], 16, t.dark, 1.2);
    for (const x of xs) glow.box(F, x, TOP - deep - 0.6, z - s * 0.7, 0.8, 0.5, 0.5, WARM, FLAT);
  }
  for (const x of xs) truss(solid, F, [x, TOP - 0.2, -13], [x, TOP - 0.2, 13], 3, 8, 0.36, g);
  /* A beam down the middle of the gantry, and a trolley that carries a plate along it over the open ribs and back. It turns round before it reaches the bridge house, and the plate hangs clear of the top of the bow. */
  solid.box(F, 0, TOP - 3.6, 0, 48, 0.7, 0.5, t.steel, FLAT);
  site.mover(
    (s, g2) => {
      s.box(HOME, 0, 0, 0, 2.4, 0.9, 3.2, t.rust);
      for (const z of [-1.1, 1.1]) for (const x of [-0.75, 0.75]) s.box(HOME, x, 0.6, z, 0.3, 0.7, 0.7, t.dark, FLAT);
      for (const x of [-0.5, 0.5]) s.box(HOME, x, -2.6, 0, 0.1, 4.4, 0.1, INK, FLAT);
      s.box(HOME, 0, -5.1, 0, 1.4, 1, 0.9, t.dark);
      for (const z of [-1, 1]) bar(s, HOME, [0, -5.5, 0], [0, -7, z * 2.4], 0.12, INK);
      s.box(HOME, 0, -7.1, 0, 3, 0.24, 5.6, t.rust);
      g2.box(HOME, 0, -0.65, 0, 0.6, 0.35, 0.6, WARM, FLAT);
    },
    (time, to) => void to.copy(point(F, 3 + 8 * Math.sin(time / 9), TOP - 4.7, 0)),
  );
  /* A crane that turns on top of the gantry. */
  const C = sub(F, 13, TOP + 0.5, -13, 0.35);
  solid.box(C, 0, 0.5, 0, 3.4, 1, 3, t.dark);
  solid.box(C, 0.4, 2.3, 0, 2.6, 2.6, 2.4, t.rust);
  glow.box(C, -0.92, 2.6, 0, 0.1, 1, 1.6, WARM, GLASS, 4);
  solid.box(C, 0.4, 3.75, 0, 3, 0.3, 2.8, t.dark);
  solid.box(C, 2.9, 1.7, 0, 2.2, 1.6, 2, t.dark);
  for (const z of [-0.7, 0.7]) bar(solid, C, [-0.8, 1.2, z], [-13, 11, z * 0.3], 0.34, g);
  for (let k = 1; k < 8; k++) {
    const u = k / 8;
    bar(solid, C, [-0.8 - 12.2 * u, 1.2 + 9.8 * u, -0.7 + 0.5 * u], [-0.8 - 12.2 * (u + 0.08), 1.2 + 9.8 * (u + 0.08), 0.7 - 0.5 * u], 0.16, g);
  }
  bar(solid, C, [0.6, 3.8, 0], [0.6, 7.4, 0], 0.3, g);
  bar(solid, C, [0.6, 7.4, 0], [-13, 11, 0], 0.12, INK);
  bar(solid, C, [0.6, 7.4, 0], [3.6, 2.4, 0], 0.12, INK);
  bar(solid, C, [-13, 11, 0], [-13, -8, 0], 0.12, INK);
  solid.box(C, -13, -8.4, 0, 0.8, 1, 0.6, t.dark);
  solid.box(C, -13, -10.2, 0, 5, 0.2, 2.6, t.rust);
  for (const e of [-2.3, 2.3]) bar(solid, C, [-13, -8.8, 0], [-13 + e, -10.1, 0], 0.1, INK);
}

/** The great crane of the yard, a hammerhead: a tall square tower on its own stone island, and an arm across the top of it, long to the left and short to the right, where the machine house balances it. A ship's screw hangs from the hook. */
function hammerhead(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const Q = 3;
  const g = mix(t.rust, t.dark, 0.2);
  solid.box(F, 0, Q / 2 - 0.8, 0, 11.6, Q + 1.6, 12, t.rock, STONE);
  solid.box(F, 0, Q + 0.12, 0, 12, 0.24, 12.4, t.stone, STONE);
  for (const e of [-4, 0, 4]) for (const s of [-1, 1]) solid.box(F, e, 0.9, s * 6.2, 0.5, 4.4, 0.5, t.wood, FLAT);
  for (const e of [-1, 1]) round(solid, sub(F, e * 5.2, Q + 0.2, -5.4), 0.4, 0.35, 0.8, t.dark, 3);
  /* The tower: four legs that lean in, and a ring and a cross of braces on each face of every stage. */
  const [H, n] = [34, 5];
  const half = (y: number) => 4.4 - (1.5 * (y - Q)) / (H - Q);
  const corner = (k: number, y: number): Spot => [(k % 4 === 0 || k % 4 === 3 ? -1 : 1) * half(y), y, (k % 4 < 2 ? -1 : 1) * half(y)];
  for (let k = 0; k < 4; k++) {
    const [x, , z] = corner(k, Q);
    solid.box(F, x, Q + 0.7, z, 2, 1.2, 2, t.stone, STONE);
    bar(solid, F, corner(k, Q + 0.4), corner(k, H), 0.95, g);
    for (let j = 0; j < n; j++) {
      const [a, b] = [Q + 1.4 + (j * (H - Q - 1.4)) / n, Q + 1.4 + ((j + 1) * (H - Q - 1.4)) / n];
      bar(solid, F, corner(k, a), corner(k + 1, b), 0.36, g);
      bar(solid, F, corner(k + 1, a), corner(k, b), 0.36, g);
      bar(solid, F, corner(k, b), corner(k + 1, b), 0.5, g);
    }
  }
  /* A stair goes up the face that looks back at the start, one flight to a stage, with a landing at each turn. */
  for (let j = 0; j < n; j++) {
    const rise = (H - 2 - Q) / n;
    const [a, b] = [Q + 0.3 + j * rise, Q + 0.3 + (j + 1) * rise];
    const [w, z, e] = [1.9, -half(a) - 0.9, j % 2 ? -1 : 1];
    for (const dz of [-0.45, 0.45]) {
      bar(solid, F, [-w * e, a, z + dz], [w * e, b, z + dz], 0.16, t.light);
      bar(solid, F, [-w * e, a + 1.1, z + dz], [w * e, b + 1.1, z + dz], 0.1, t.light);
    }
    for (let k = 1; k < 10; k++) solid.box(F, (-w + k * w * 0.2) * e, a + ((b - a) * k) / 10, z, 0.4, 0.1, 0.9, t.light, FLAT);
    solid.box(F, w * e + 0.5 * e, b, z + 0.45, 1.6, 0.16, 2.2, t.steel, FLAT);
  }
  /* The ring it turns on. */
  round(solid, F, H + 0.3, 3.9, 0.7, t.dark, 7);
  round(solid, F, H + 1, 3.4, 0.8, t.light, 7);
  round(solid, F, H + 1.7, 4, 0.6, t.dark, 7);
  /* The arm is two deep trusses side by side. The top edge is highest over the tower and falls away to each end. */
  const [FOOT, L, R, m] = [H + 2.3, -31, 7, 12];
  const ax = (k: number) => L + ((R - L) * k) / m;
  const up = (x: number) => FOOT + (x < 0 ? 5.6 - 3.8 * (x / L) : 5.6 - 1.6 * (x / R));
  for (const z of [-2.3, 2.3]) {
    bar(solid, F, [L, FOOT, z], [R, FOOT, z], 0.8, g);
    for (let k = 0; k <= m; k++) {
      bar(solid, F, [ax(k), FOOT, z], [ax(k), up(ax(k)), z], 0.4, g);
      if (k === m) break;
      bar(solid, F, [ax(k), up(ax(k)), z], [ax(k + 1), up(ax(k + 1)), z], 0.66, g);
      bar(solid, F, [ax(k), k % 2 ? FOOT : up(ax(k)), z], [ax(k + 1), k % 2 ? up(ax(k + 1)) : FOOT, z], 0.36, g);
    }
  }
  for (let k = 0; k <= m; k++) {
    solid.box(F, ax(k), FOOT, 0, 0.4, 0.4, 4.6, g, FLAT);
    if (k < 9) solid.box(F, ax(k), up(ax(k)), 0, 0.36, 0.36, 4.6, g, FLAT);
    if (k < m) bar(solid, F, [ax(k), FOOT, k % 2 ? 2.3 : -2.3], [ax(k + 1), FOOT, k % 2 ? -2.3 : 2.3], 0.24, g);
  }
  /* A walk along the side that faces the ride, with its rail and a row of work lights under it. */
  solid.box(F, -12, FOOT + 0.5, -3.2, 38, 0.16, 1, t.steel, FLAT);
  railing(solid, F, [L, FOOT + 0.55, -3.65], [R, FOOT + 0.55, -3.65], 16, t.light, 1.2);
  for (let k = 0; k < 7; k++) glow.box(F, L + 1 + k * 5.4, FOOT - 0.75, -2.3, 0.8, 0.6, 0.6, WARM, FLAT);
  /* The machine house on the short arm, with the iron weights hung under it. */
  solid.box(F, 4.2, FOOT + 2.6, 0, 5, 4.6, 5.6, CREAM);
  solid.box(F, 4.2, FOOT + 5.05, 0, 5.6, 0.36, 6.4, t.dark);
  for (const x of [2.9, 5.5]) {
    glow.box(F, x, FOOT + 3, -2.84, 1.4, 1.5, 0.1, WARM, FLAT);
    solid.box(F, x, FOOT + 3, -2.92, 0.12, 1.5, 0.08, t.dark, FLAT);
    solid.box(F, x, FOOT + 2.12, -2.95, 1.8, 0.2, 0.26, t.stone, FLAT);
  }
  for (const x of [4.5, 5.6, 6.7]) solid.box(F, x, FOOT - 1.7, 0, 0.9, 2.7, 4.2, t.dark);
  solid.box(F, 0, up(0) + 2, 0, 0.3, 4, 0.3, g, FLAT);
  glow.box(F, 0, up(0) + 4.2, 0, 0.8, 0.8, 0.8, WARM, FLAT);
  glow.box(F, L, up(L) + 0.8, 0, 0.8, 0.8, 0.8, WARM, FLAT);
  /* The carriage under the arm with the driver's cab, the ropes, the block, and the screw. */
  const C = sub(F, -8.7, FOOT, 0);
  solid.box(C, 0, -0.85, 0, 3.6, 0.8, 5.2, t.dark);
  solid.box(C, 2.9, -2, -1, 2, 2.3, 2.4, CREAM);
  glow.box(C, 2.9, -1.8, -2.24, 1.6, 1.1, 0.1, WARM, FLAT);
  for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.5]) solid.box(C, x, -5.7, z, 0.16, 9, 0.16, INK, FLAT);
  solid.box(C, 0, -10.6, 0, 2.2, 1.5, 1.6, t.rust);
  solid.box(C, 0, -11.7, 0, 0.5, 1.2, 0.5, INK);
  /* Its face is turned to the ride: a boss, and four round blades set at a slant. */
  const W = sub(C, 0, -15.8, 0, -0.35);
  for (const s of [-1, 1]) bar(solid, W, [0, 3.7, 0], [s * 1, 0.7, 0], 0.14, INK);
  round(solid, ramp(W, 0, 0, 0, HALF), 0, 0.95, 2, CREAM, 4);
  for (let k = 0; k < 4; k++) {
    const B = tilt(W, 0, 0, 0, k * HALF + 0.6);
    solid.box(sub(B, 0, 0, 0, 0.5), 0, 1.5, 0, 0.9, 1.8, 0.3, bone(t), FLAT);
    round(solid, ramp(sub(B, 0.2, 2.6, 0, 0.5), 0, 0, 0, HALF), 0, 1.25, 0.32, bone(t), 4);
  }
}

/** A cluster of piles for a ship to lie against, bound together under a cap. */
function dolphin({ solid }: Site, F: Frame, t: Tint, h = 3.4) {
  for (let k = 0; k < 4; k++) {
    const A = sub(F, 0, 0, 0, k * HALF + 0.4);
    bar(solid, A, [0, -0.8, 1.5], [0, h, 0.6], 0.55, t.wood);
  }
  solid.box(F, 0, h * 0.72, 0, 2, 0.24, 2, t.dark, FLAT);
  solid.box(F, 0, h + 0.1, 0, 1.9, 0.5, 1.9, t.plank);
  round(solid, F, h + 0.75, 0.35, 0.8, t.pale, 2);
}

/** A stone breakwater that runs along the patch for `len`, with a beacon at its far end. */
function breakwater({ solid, glow }: Site, F: Frame, len: number, t: Tint) {
  const r = dice(19);
  solid.box(F, 0, 0.7, 0, 5, 4.6, len, t.rock, STONE);
  solid.box(F, 0, 3.12, 0, 5.4, 0.3, len + 0.3, t.stone, STONE);
  solid.box(F, -2.1, 3.9, 0, 0.9, 1.4, len, t.stone, STONE);
  /* Boulders dumped along both sides to break the waves. */
  for (let z = -len / 2; z < len / 2; z += 1.15)
    for (const s of [-1, 1]) {
      const w = 1.7 + r() * 1.7;
      const S = ramp(tilt(sub(F, s * (3.2 + r() * 1.9), 0, z, r() * 3), 0, 0.4 + r() * 0.9, 0, (r() - 0.5) * 0.9), 0, 0, 0, (r() - 0.5) * 0.9);
      solid.box(S, 0, 0, 0, w, 2, w * (0.7 + r() * 0.5), mix(t.rock, r() < 0.5 ? t.dark : t.stone, r() * 0.45), PLAIN);
    }
  const B = sub(F, 0, 3.2, len / 2 - 3.4);
  round(solid, B, 0, 4.4, 5.6, t.rock, 6, STONE);
  round(solid, B, 0.5, 2.6, 0.9, t.stone, 6);
  for (let k = 0; k < 5; k++) round(solid, B, 1.9 + k * 1.9, 1.75 - k * 0.16, 1.9, k % 2 ? CREAM : t.brick, 6);
  round(solid, B, 10.6, 1.9, 0.4, t.dark, 6);
  for (let k = 0; k < 8; k++) {
    const A = sub(B, 0, 0, 0, (k * Math.PI) / 4);
    solid.box(A, 0, 11.3, 1.75, 0.1, 1.1, 0.1, t.dark, FLAT);
    solid.box(A, 0, 11.8, 1.75, 1.45, 0.1, 0.1, t.dark, FLAT);
  }
  round(glow, B, 11.8, 0.8, 1.9, WARM, 4);
  round(solid, B, 12.9, 1.15, 0.35, t.dark, 4);
  round(solid, B, 13.3, 0.6, 0.5, t.brick, 4);
  solid.box(B, 0, 14.2, 0, 0.12, 1.5, 0.12, t.dark, FLAT);
}

/** A long timber pier out over the water, along the patch's x, with fishermen's sheds on it. */
function sheds(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const r = dice(23);
  const D = 2.6;
  solid.box(F, 0, D - 0.15, 0, 38, 0.3, 9, t.plank, PLANK);
  for (const z of [-4.2, 0, 4.2]) solid.box(F, 0, D - 0.55, z, 38, 0.5, 0.5, t.wood);
  for (let x = -18; x <= 18; x += 4) {
    for (const z of [-4.2, 4.2]) solid.box(F, x, 0.9, z, 0.5, 4, 0.5, t.wood, FLAT);
    bar(solid, F, [x, D - 0.8, -4.2], [x, -0.6, 4.2], 0.26, t.wood);
    bar(solid, F, [x, D - 0.8, 4.2], [x, -0.6, -4.2], 0.26, t.wood);
  }
  for (const [x, w, d, h, up] of [[-13, 9, 6.4, 5, 2.6], [-2.5, 7, 5.6, 4, 2.2], [7.5, 8, 6, 6.8, 2.6]] as const) {
    const S = sub(F, x, D, 0.9);
    const tone = mix(t.brick, r() < 0.5 ? t.dark : t.pale, 0.15 + r() * 0.25);
    solid.box(S, 0, h / 2, 0, w, h, d, tone, PLANK);
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) solid.box(S, e * (w / 2 - 0.2), h + ((k + 0.5) * up) / 5, 0, 0.4, up / 5 + 0.02, d * (1 - (k + 0.6) / 5), tone, FLAT);
    const a = Math.atan2(up, d / 2);
    for (const e of [-1, 1]) {
      const R = ramp(S, 0, h + up / 2 + 0.1, e * (d / 4 + 0.2), e * a);
      solid.box(R, 0, 0, 0, w + 0.9, 0.24, Math.hypot(up, d / 2) + 0.7, t.roof, PLANK);
      for (let k = 0; k < 5; k++) solid.box(R, -w / 2 + (k * w) / 4, 0.17, 0, 0.16, 0.12, Math.hypot(up, d / 2) + 0.7, t.steel, FLAT);
    }
    const W = sub(S, 0, 0, -d / 2);
    solid.box(W, -w * 0.18, 1.4, -0.08, 2, 2.8, 0.14, t.dark, PLANK);
    solid.box(W, -w * 0.18, 2.95, -0.12, 2.5, 0.24, 0.24, t.pale);
    light(site, W, w * 0.27, 1.9, 1.3, 1.3, r() < 0.7, t, 11 + x);
    if (h > 6) for (const e of [-0.27, 0.27]) light(site, W, w * e, 5, 1.1, 1.3, e > 0, t, 15 + e);
    solid.box(S, w * 0.28, h + up * 0.8, 1.2, 0.5, 2.6, 0.5, t.dark, FLAT);
    solid.box(S, w * 0.28, h + up * 0.8 + 1.5, 1.2, 0.8, 0.2, 0.8, t.dark, FLAT);
  }
  for (let k = 0; k < 9; k++) crate(solid, F, -17 + k * 3.9 + r(), D, -3.4 + r() * 0.8, 0.8 + r() * 0.5, t.plank, t.dark);
  /* A mast crane at the end for landing the catch. */
  solid.box(F, 15.5, D + 4, 1, 0.45, 8, 0.45, t.wood, FLAT);
  bar(solid, F, [15.5, D + 1.4, 1], [18.6, D + 8.6, -5], 0.34, t.wood);
  bar(solid, F, [15.5, D + 7.9, 1], [18.6, D + 8.6, -5], 0.1, INK);
  bar(solid, F, [18.6, D + 8.6, -5], [18.6, D + 1, -5], 0.1, INK);
  for (const x of [-18.5, -8, 2.5, 13]) {
    solid.box(F, x, D + 2, -4.2, 0.22, 4, 0.22, t.wood, FLAT);
    glow.box(F, x, D + 3.8, -4.55, 0.5, 0.6, 0.4, WARM, FLAT);
    solid.box(F, x, D + 4.2, -4.4, 0.8, 0.16, 0.9, t.dark, FLAT);
  }
}

/** The old wharf: three brick warehouses side by side, their gables to the water, each with a hoist over a column of loading doors. */
function wharf(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const r = dice(31);
  const Q = 2.6;
  solid.box(F, 2, Q / 2 - 0.6, 0, 22, Q + 1.2, 54, t.rock, STONE);
  solid.box(F, 2, Q + 0.12, 0, 22.4, 0.24, 54.4, t.stone, STONE);
  /* A timber apron on piles along the water, where the boats lie. */
  solid.box(F, -11.6, Q - 0.1, 0, 5, 0.3, 54, t.plank, PLANK);
  for (let z = -26; z <= 26; z += 4) {
    solid.box(F, -13.8, 0.9, z, 0.5, 4.2, 0.5, t.wood, FLAT);
    solid.box(F, -11.6, Q - 0.5, z, 4.8, 0.44, 0.44, t.wood, FLAT);
    if ((z + 26) % 8 === 0) round(solid, sub(F, -13.2, Q, z + 1.8), 0.4, 0.32, 0.8, t.dark, 3);
  }
  const face = sub(F, -7.5, Q + 0.2, 0, HALF);
  for (const [z, w, floors, tone] of [[-17.6, 16, 4, t.brick], [0, 17, 5, mix(t.brick, t.dark, 0.25)], [17.8, 16.4, 4, mix(t.brick, t.pale, 0.16)]] as const) {
    const [fh, deep] = [3.6, 16];
    const h = floors * fh + 1;
    const B = sub(F, 0.5, Q + 0.2, z);
    solid.box(B, 0, h / 2, 0, deep, h, w, tone, BRICK);
    /* P is the gable wall that looks at the rail. Its x runs back toward the start. */
    const P = sub(face, -z, 0, 0);
    /* The gable climbs in steps, each capped in stone, and the roof stands behind it. */
    const up = 5.4;
    for (let k = 0; k < 4; k++) {
      const sw = w * (1 - (k + 0.4) / 4.4);
      solid.box(P, 0, h + ((k + 0.5) * up) / 4, 0.4, sw, up / 4 + 0.02, 0.8, tone, BRICK);
      solid.box(P, 0, h + ((k + 1) * up) / 4 + 0.05, 0.4, sw + 0.3, 0.26, 1.1, t.stone);
    }
    const a = Math.atan2(up - 0.7, w / 2);
    for (const e of [-1, 1]) {
      const R = tilt(P, e * (w / 4), h + (up - 0.7) / 2, deep / 2 + 0.6, -e * a);
      solid.box(R, 0, 0, 0, Math.hypot(up - 0.7, w / 2) + 0.2, 0.3, deep - 0.6, t.roof, PLANK);
      solid.box(R, 0, 0.24, 2, 2.6, 0.3, 2, t.steel);
    }
    solid.box(P, w * 0.3, h + up * 0.75, deep * 0.6, 1.2, 4, 1.4, tone, BRICK);
    solid.box(P, w * 0.3, h + up * 0.75 + 2.1, deep * 0.6, 1.5, 0.3, 1.7, t.stone);
    /* Corner piers, a stone foot, and a band at every floor. */
    for (const e of [-1, 1]) solid.box(P, e * (w / 2 - 0.5), h / 2, -0.14, 1, h, 0.3, mix(tone, CREAM, 0.14), BRICK);
    solid.box(P, 0, 0.7, -0.12, w, 1.4, 0.3, t.stone, STONE);
    for (let f = 0; f < floors; f++) {
      const y = 2.5 + f * fh;
      if (f) solid.box(P, 0, f * fh + 0.35, -0.1, w - 2, 0.24, 0.22, t.stone);
      for (const x of [-0.36, -0.2, 0.2, 0.36]) light(site, P, w * x, y, 1.3, 1.9, r() < 0.42, t, Math.floor(r() * 250));
      /* A loading door on every floor, one above the other, with a ledge to land the goods. */
      const open = r() < 0.4;
      (open ? glow : solid).box(P, 0, y - 0.1, -0.05, 2, 2.7, 0.1, open ? WARM : t.dark, open ? GLASS : PLANK, 60 + f);
      for (const e of [-1, 1]) solid.box(P, e * 1.45, y - 0.1, -0.16, 0.8, 2.7, 0.14, t.rust, PLANK);
      solid.box(P, 0, y - 1.56, -0.5, 2.6, 0.2, 1, t.plank);
    }
    light(site, P, 0, h + 1.5, 1.5, 1.8, true, t, 88);
    /* The hoist beam under its little roof, its rope, and what is on the hook. */
    solid.box(P, 0, h + 3.5, -1.3, 0.4, 0.5, 3.4, t.dark);
    solid.box(P, 0, h + 3.95, -1.3, 1.8, 0.2, 3.2, t.roof);
    const drop = 4 + r() * 9;
    solid.box(P, 0, h + 3.3 - drop / 2, -2.6, 0.1, drop, 0.1, INK, FLAT);
    crate(solid, P, 0, h + 3.3 - drop - 1.4, -2.6, 1.4, t.plank, t.dark);
  }
  /* The long wall that looks back at the start, with its own rows of windows. */
  const E = sub(F, 0.5, Q + 0.2, -25.6);
  for (let f = 0; f < 4; f++) {
    for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) light(site, E, x, 2.5 + f * 3.6, 1.3, 1.9, r() < 0.4, t, Math.floor(r() * 250), false);
    if (f) solid.box(E, 0, f * 3.6 + 0.35, -0.1, 15.6, 0.24, 0.22, t.stone);
  }
  /* A water tank for the sprinklers stands on the middle roof. */
  const legs = sub(F, 5.4, Q + 0.2 + 5 * 3.6 + 1, 0);
  for (const e of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) solid.box(legs, e, 4.4, z, 0.34, 5, 0.34, t.dark, FLAT);
  for (const z of [-1.5, 1.5]) {
    bar(solid, legs, [-1.5, 3, z], [1.5, 6.6, z], 0.16, t.dark);
    bar(solid, legs, [1.5, 3, z], [-1.5, 6.6, z], 0.16, t.dark);
  }
  solid.box(legs, 0, 7, 0, 4.2, 0.3, 4.2, t.dark);
  round(solid, legs, 9.2, 2.1, 4.2, t.plank, 5);
  for (const y of [7.8, 9.2, 10.6]) round(solid, legs, y, 2.17, 0.16, t.dark, 5);
  for (let k = 0; k < 4; k++) round(solid, legs, 11.45 + k * 0.4, 2.3 - k * 0.6, 0.42, t.roof, 5);
  /* Goods waiting on the apron. */
  for (let k = 0; k < 14; k++) crate(solid, F, -10.4 - r() * 1.6, Q + 0.06, -24 + k * 3.6 + r(), 1 + r() * 0.7, r() < 0.5 ? t.plank : t.brick, t.dark);
  for (const z of [-22, -9, 9, 22]) {
    solid.box(F, -9.4, Q + 2.6, z, 0.24, 5, 0.24, t.dark, FLAT);
    solid.box(F, -10, Q + 5.1, z, 1.6, 0.18, 0.18, t.dark, FLAT);
    glow.box(F, -10.6, Q + 4.7, z, 0.6, 0.6, 0.6, WARM, FLAT);
  }
}

/** A gas holder: a drum that rises out of its tank inside a ring of iron columns. `full` is how far it has risen, 0 to 1. */
function gasholder(site: Site, F: Frame, r: number, h: number, full: number, t: Tint) {
  const { solid, glow } = site;
  solid.box(F, 0, 0.4, 0, r * 2 + 4, 4, r * 2 + 4, t.rock, STONE);
  round(solid, F, 3.4, r + 0.5, 2.2, t.stone, 9);
  const lift = 5 + full * (h - 9);
  const steps = 3;
  for (let k = 0; k < steps; k++) {
    const rr = r - 0.7 - k * 0.5;
    round(solid, F, 4 + ((k + 0.5) * lift) / steps, rr, lift / steps, mix(t.brick, t.pale, 0.1 + k * 0.1), 9);
    round(solid, F, 4 + ((k + 1) * lift) / steps - 0.2, rr + 0.18, 0.45, t.steel, 9);
  }
  for (let k = 0; k < 4; k++) round(solid, F, 4.25 + lift + k * 0.45, (r - 1.8) * Math.sqrt(1 - ((k + 0.6) / 4.6) ** 2), 0.5, mix(t.brick, t.pale, 0.34), 9);
  const n = 14;
  const spot = (k: number, y: number): Spot => [Math.sin((k * 2 * Math.PI) / n) * (r + 0.6), y, Math.cos((k * 2 * Math.PI) / n) * (r + 0.6)];
  const rows = [4.5, 4.5 + (h - 4.5) / 3, 4.5 + ((h - 4.5) * 2) / 3, h];
  for (let k = 0; k < n; k++) {
    bar(solid, F, spot(k, 4), spot(k, h + 0.6), 0.55, t.light);
    const [x, , z] = spot(k, 0);
    solid.box(F, x, h + 0.9, z, 0.9, 0.7, 0.9, t.light);
    for (let j = 1; j < 4; j++) {
      bar(solid, F, spot(k, rows[j]!), spot(k + 1, rows[j]!), 0.42, t.light);
      bar(solid, F, spot(k, rows[j - 1]!), spot(k + 1, rows[j]!), 0.14, t.light);
      bar(solid, F, spot(k + 1, rows[j - 1]!), spot(k, rows[j]!), 0.14, t.light);
    }
  }
  /* A caged ladder up one column, with a landing at every ring, and the valve house at the foot. */
  const A = sub(F, 0, 0, 0, Math.PI);
  for (const e of [-0.4, 0.4]) bar(solid, A, [e, 4, r + 1.15], [e, h + 0.8, r + 1.15], 0.12, t.dark);
  for (let y = 5; y < h; y += 0.9) solid.box(A, 0, y, r + 1.15, 0.8, 0.12, 0.12, t.dark, FLAT);
  for (let j = 1; j < 4; j++) {
    solid.box(A, 0, rows[j]! + 0.3, r + 1.5, 3, 0.16, 1.4, t.steel, FLAT);
    railing(solid, A, [-1.4, rows[j]! + 0.35, r + 2.15], [1.4, rows[j]! + 0.35, r + 2.15], 3, t.dark);
  }
  const V = sub(F, -r - 0.2, 2.4, -r - 0.2);
  solid.box(V, 0, 1.4, 0, 3, 2.8, 2.6, t.brick, BRICK);
  solid.box(V, 0, 2.95, 0, 3.6, 0.3, 3.2, t.roof);
  light(site, sub(V, 0, 0, -1.3), 0, 1.6, 1.2, 1.2, true, t, 21);
  glow.box(F, 0, 6.4 + lift, 0, 0.6, 0.6, 0.6, WARM, FLAT);
  solid.box(F, 0, 5.9 + lift, 0, 0.3, 1, 0.3, t.dark, FLAT);
}

/** The grain elevator: two rows of concrete silos under a long gallery, a tall working house at the water, and the leg that lifts grain out of a ship. */
function elevator(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const r = dice(53);
  const Q = 2.8;
  solid.box(F, 0, Q / 2 - 0.6, 0, 34, Q + 1.2, 22, t.rock, STONE);
  solid.box(F, 0, Q + 0.12, 0, 34.4, 0.24, 22.4, t.stone, STONE);
  for (let x = -15; x <= 15; x += 5) solid.box(F, x, 0.9, -11.3, 0.5, 4.2, 0.5, t.wood, FLAT);
  const [R, H] = [3.15, 25];
  const wall = mix(t.pale, t.stone, 0.4);
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const S = sub(F, -2.6 + i * 6.1, Q, s * 3.1);
      round(solid, S, H / 2, R, H, s < 0 ? wall : t.stone, 6);
      round(solid, S, 1.2, R + 0.25, 2.4, t.steel, 6);
      if (s < 0) for (const y of [7, 12.5, 18]) round(solid, S, y, R + 0.05, 0.22, t.stone, 6);
      round(solid, S, H + 0.2, R + 0.2, 0.5, t.stone, 6);
    }
  /* The gallery along the top, where a belt drops grain into each silo. */
  const G = sub(F, 6.6, Q + H + 0.4, 0);
  solid.box(G, 0, 2.2, 0, 25, 4.4, 7, t.brick, PLAIN);
  solid.box(G, 0, 4.55, 0, 25.6, 0.3, 7.8, t.roof);
  for (let k = 0; k < 9; k++) light(site, sub(G, 0, 0, -3.5), -11 + k * 2.75, 2.3, 1.5, 1.5, r() < 0.5, t, 20 + k, false);
  for (const x of [-6, 2, 9]) {
    round(solid, sub(G, x, 4.7, 0), 0.9, 0.9, 1.8, t.steel, 4);
    round(solid, sub(G, x, 4.7, 0), 2, 1.2, 0.3, t.dark, 4);
  }
  /* The working house, tall and narrow, with a stepped top. */
  const W = sub(F, -10.4, Q, 0);
  solid.box(W, 0, 18, 0, 9.4, 36, 12, wall, PLAIN);
  solid.box(W, 0, 0.9, 0, 9.8, 1.8, 12.4, t.steel, STONE);
  solid.box(W, 0, 36.2, 0, 10.2, 0.6, 12.8, t.stone);
  solid.box(W, 0.6, 38.4, 0, 6.4, 4, 8, t.brick);
  solid.box(W, 0.6, 40.6, 0, 7, 0.4, 8.6, t.roof);
  for (const e of [-1, 1]) for (const z of [-1, 1]) solid.box(W, e * 4.6, 18, z * 5.9, 0.7, 36, 0.7, t.stone);
  const faces: [Frame, number[]][] = [[sub(W, 0, 0, -6), [-2.6, 0, 2.6]], [sub(W, -4.7, 0, 0, HALF), [-3.6, -1.2, 1.2, 3.6]]];
  for (const [P, xs] of faces)
    for (let f = 0; f < 8; f++) {
      if (f) solid.box(P, 0, 1.3 + f * 4.3, -0.06, 8.6, 0.24, 0.14, t.stone);
      for (const x of xs) light(site, P, x, 3.6 + f * 4.3, 1.3, 1.9, r() < 0.34, t, Math.floor(r() * 250), false);
    }
  light(site, sub(W, 0.6, 0, -4), 0, 38.6, 3.6, 1.6, true, t, 5);
  glow.box(W, 0.6, 46.2, 0, 0.6, 0.6, 0.6, WARM, FLAT);
  solid.box(W, 0.6, 43.3, 0, 0.26, 5.4, 0.26, t.dark, FLAT);
  /* Grain cars drawn up on the quay in front of the silos. */
  for (const z of [-9.4, -8]) solid.box(F, 5, Q + 0.3, z, 23, 0.16, 0.24, t.dark, FLAT);
  for (let k = 0; k < 3; k++) {
    const K = sub(F, -1.6 + k * 6.6, Q + 0.3, -8.7);
    solid.box(K, 0, 2, 0, 5.6, 2.4, 2.3, k % 2 ? t.rust : t.brick, PLANK);
    solid.box(K, 0, 3.3, 0, 5.9, 0.2, 2.6, t.roof);
    solid.box(K, 0, 0.7, 0, 5.8, 0.3, 1.6, t.dark);
    for (const e of [-1.9, 1.9]) for (const z of [-0.7, 0.7]) solid.box(K, e, 0.42, z, 1.6, 0.7, 0.24, INK, FLAT);
    solid.box(K, 0, 2, -1.2, 1.5, 2, 0.12, t.dark, FLAT);
  }
  /* The marine leg: a tower on rails with a long spout that dips toward the water. */
  const M = sub(F, -14, Q, -8.6);
  for (const x of [-1.8, 1.8]) for (const z of [-1.8, 1.8]) bar(solid, M, [x, 0, z], [x * 0.7, 19, z * 0.7], 0.5, t.light);
  for (let k = 0; k < 4; k++)
    for (const z of [-1, 1]) {
      const [a, c] = [1.8 - k * 0.13, 1.8 - (k + 1) * 0.13];
      bar(solid, M, [-a, k * 4.7, z * a], [c, (k + 1) * 4.7, z * c], 0.22, t.light);
      bar(solid, M, [a, k * 4.7, z * a], [-c, (k + 1) * 4.7, z * c], 0.22, t.light);
      bar(solid, M, [-c, (k + 1) * 4.7, z * c], [c, (k + 1) * 4.7, z * c], 0.3, t.light);
    }
  solid.box(M, 0, 21, 0, 4, 4, 4.4, t.brick);
  solid.box(M, 0, 23.2, 0, 4.6, 0.4, 5, t.roof);
  light(site, sub(M, -2, 0, 0, HALF), 0, 21.2, 2, 1.4, true, t, 9);
  bar(solid, M, [0, 20.5, -2], [0, 5, -7], 1.1, t.brick);
  bar(solid, M, [0, 23, -2], [0, 8, -6.6], 0.14, INK);
  bar(solid, M, [2, 21.4, 0], [4, 30, 4], 1.3, t.steel);
}

/** The power house: a long brick hall with tall lit windows, a raised roof, and three chimneys behind it. */
function powerhouse(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const r = dice(67);
  const Q = 2.6;
  solid.box(F, 0, Q / 2 - 0.6, 0, 34, Q + 1.2, 16, t.rock, STONE);
  solid.box(F, 0, Q + 0.12, 0, 34.4, 0.24, 16.4, t.stone, STONE);
  const B = sub(F, 0, Q + 0.2, -1);
  const h = 12;
  solid.box(B, 0, h / 2, 0, 30, h, 11, t.brick, BRICK);
  solid.box(B, 0, 0.8, 0, 30.5, 1.6, 11.5, t.stone, STONE);
  solid.box(B, 0, h + 0.2, 0, 31, 0.5, 12, t.stone);
  solid.box(B, 0, h + 1.5, 0, 26, 2.4, 5, t.pier);
  solid.box(B, 0, h + 2.85, 0, 27, 0.3, 6, t.roof);
  for (const e of [-1, 1]) solid.box(ramp(B, 0, h + 0.9, e * 4.2, e * 0.2), 0, 0, 0, 30, 0.24, 3.8, t.roof, PLANK);
  for (let k = 0; k < 10; k++) (k % 3 ? glow : solid).box(B, -11.7 + k * 2.6, h + 1.5, -2.54, 1.9, 1.4, 0.1, k % 3 ? WARM : t.dark, GLASS, k * 7);
  /* Tall windows with round heads, on the side that faces the start and the end that faces the rail. */
  const faces: [Frame, number, number][] = [[sub(B, 0, 0, -5.5), 30, 8], [sub(B, 15, 0, 0, -HALF), 11, 3]];
  for (const [P, w, n] of faces)
    for (let k = 0; k <= n; k++) {
      solid.box(P, -w / 2 + (k * w) / n, h / 2, -0.16, 0.8, h, 0.34, t.pier, BRICK);
      solid.box(P, -w / 2 + (k * w) / n, h - 0.7, -0.2, 1.1, 0.5, 0.5, t.stone);
      if (k === n) break;
      const x = -w / 2 + ((k + 0.5) * w) / n;
      const on = r() < 0.7;
      const b = on ? glow : solid;
      b.box(P, x, 5.2, -0.04, 1.9, 6, 0.08, on ? WARM : t.dark, FLAT);
      b.box(P, x, 8.5, -0.04, 1.5, 0.6, 0.08, on ? WARM : t.dark, FLAT);
      b.box(P, x, 9, -0.04, 0.9, 0.4, 0.08, on ? WARM : t.dark, FLAT);
      solid.box(P, x, 2.05, -0.14, 2.4, 0.3, 0.3, t.stone);
      for (const y of [3.7, 5.2, 6.7, 8.2]) solid.box(P, x, y, -0.1, 1.9, 0.14, 0.08, t.dark, FLAT);
      for (const e of [-0.32, 0.32]) solid.box(P, x + e, 5.2, -0.1, 0.13, 6, 0.09, t.dark, FLAT);
      for (const e of [-1, 1]) solid.box(tilt(P, x + e * 0.72, 9.15, -0.12, -e * 0.62), 0, 0, 0, 1.6, 0.4, 0.24, t.stone, FLAT);
    }
  /* The chimneys: a square foot, a round shaft that narrows, bands of iron and a flared top. */
  [-10, 0, 10].forEach((x, i) => {
    const C = sub(F, x, Q, 6.2);
    const tall = [36, 41, 33][i]!;
    solid.box(C, 0, 3, 0, 4.4, 6, 3.4, t.pier, BRICK);
    solid.box(C, 0, 6.1, 0, 4.8, 0.4, 3.6, t.stone);
    const n = 7;
    for (let k = 0; k < n; k++) {
      const rr = 1.75 - k * 0.1;
      const hh = (tall - 6) / n;
      round(solid, C, 6 + (k + 0.5) * hh, rr, hh, k === n - 2 ? CREAM : t.brick, 5);
      round(solid, C, 6 + k * hh + 0.2, rr + 0.1, 0.24, t.dark, 5);
    }
    round(solid, C, tall + 0.2, 1.5, 0.8, t.stone, 5);
    round(solid, C, tall + 0.8, 1.2, 0.5, INK, 5);
  });
  /* Coal heaped at the end of the quay, held between two timber walls. */
  for (const z of [-6.2, 5.2]) solid.box(F, 16, Q + 1.1, z, 2.2, 2, 0.4, t.wood, PLANK);
  for (let k = 0; k < 9; k++) solid.box(ramp(sub(F, 16, 0, -5 + k * 1.15, r() * 3), 0, Q + 0.5 + r() * 0.5, 0, r() - 0.5), 0, 0, 0, 1.7, 1.3, 1.6, k % 2 ? t.dark : INK, PLAIN);
}

/** A floating crane: a wide pontoon with a house, a leaning boom held by stays, and a girder on the hook. */
function floating({ solid, glow }: Site, F: Frame, t: Tint) {
  solid.box(F, 0, 0.8, 0, 11, 3, 24, t.rust);
  solid.box(F, 0, 2.4, 0, 11.4, 0.3, 24.4, t.steel, PLANK);
  for (let z = -10; z <= 10; z += 4) for (const s of [-1, 1]) solid.box(F, s * 5.7, 1.4, z, 0.4, 1.6, 0.9, INK, FLAT);
  for (const s of [-1, 1]) railing(solid, F, [s * 5.3, 2.5, -11.5], [s * 5.3, 2.5, 11.5], 8, t.dark);
  const H = sub(F, 0, 2.5, 6.4);
  solid.box(H, 0, 2.4, 0, 7, 4.8, 8, CREAM);
  solid.box(H, 0, 4.95, 0, 7.8, 0.3, 8.8, t.steel);
  solid.box(H, 0, 6.3, -2, 4.2, 2.6, 3, t.brick);
  solid.box(H, 0, 7.7, -2, 4.9, 0.24, 3.7, t.dark);
  glow.box(H, 0, 6.5, -3.54, 3.4, 1.1, 0.1, WARM, GLASS, 6);
  for (const s of [-1, 1]) for (const z of [-2.4, 0, 2.4]) glow.box(H, s * 3.54, 2.7, z, 0.1, 1, 1, WARM, GLASS, 30 + z);
  round(solid, H, 7.4, 0.9, 5, t.rust, 5);
  round(solid, H, 9, 0.94, 0.8, CREAM, 5);
  /* The boom is two trusses that meet at the tip. */
  const tip: Spot = [0, 33, -15];
  const foot: Spot = [0, 3, -3];
  for (const s of [-1, 1]) {
    bar(solid, F, [s * 3.2, foot[1], foot[2]], [s * 0.4, tip[1], tip[2]], 0.6, t.light);
    bar(solid, F, [s * 2.4, foot[1] + 4, foot[2] + 1.8], [s * 0.4, tip[1], tip[2]], 0.44, t.light);
    bar(solid, F, [s * 3, 2.6, 1.6], [s * 1.2, 21, 5], 0.5, t.light);
    bar(solid, F, [s * 1.2, 21, 5], [s * 0.4, tip[1], tip[2]], 0.14, INK);
    bar(solid, F, [s * 1.2, 21, 5], [s * 3, 7.6, 10.2], 0.14, INK);
  }
  const at = (u: number, s: number, up: number): Spot => {
    const w = up ? 2.4 : 3.2;
    const y = foot[1] + (up ? 4 : 0);
    const z = foot[2] + (up ? 1.8 : 0);
    return [s * (w + (0.4 - w) * u), y + (tip[1] - y) * u, z + (tip[2] - z) * u];
  };
  for (let k = 0; k < 9; k++) {
    const [a, c] = [k / 9.4, (k + 1) / 9.4];
    bar(solid, F, at(a, k % 2 ? 1 : -1, 0), at(c, k % 2 ? -1 : 1, 0), 0.22, t.light);
    bar(solid, F, at(c, -1, 0), at(c, 1, 0), 0.26, t.light);
    for (const s of [-1, 1]) bar(solid, F, at(a, s, k % 2), at(c, s, (k + 1) % 2), 0.2, t.light);
  }
  for (const y of [9, 15, 21]) bar(solid, F, [-2.6 + y * 0.065, y, 2 + y * 0.14], [2.6 - y * 0.065, y, 2 + y * 0.14], 0.3, t.light);
  solid.box(F, 0, 33, -15.2, 1.4, 1.2, 1.4, t.dark);
  glow.box(F, 0, 34.1, -15, 0.5, 0.6, 0.5, WARM, FLAT);
  for (const s of [-0.3, 0.3]) solid.box(F, s, 22.4, -15.4, 0.1, 20, 0.1, INK, FLAT);
  solid.box(F, 0, 12, -15.4, 1.1, 1.4, 0.8, t.rust);
  for (const s of [-1, 1]) bar(solid, F, [0, 11.4, -15.4], [s * 4, 8.6, -15.4], 0.12, INK);
  truss(solid, F, [-6, 8.5, -15.4], [6, 8.5, -15.4], 1.6, 7, 0.32, t.pale);
}

/** A floating dry dock: a U of steel with a ship lifted out of the water inside it, held on blocks. */
function drydock(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  solid.box(F, 0, 0.3, 0, 22, 3, 32, t.steel);
  for (const s of [-1, 1]) {
    solid.box(F, s * 9.4, 6.4, 0, 3.2, 9.4, 32, t.steel);
    solid.box(F, s * 9.4, 11.2, 0, 3.8, 0.3, 32.4, t.pale);
    for (let z = -14; z <= 14; z += 4) for (const e of [-1, 1]) solid.box(F, s * 9.4 + e * 1.7, 6.2, z, 0.24, 9, 0.5, t.dark, FLAT);
    for (const y of [3.4, 8.6]) solid.box(F, s * 11.1, y, 0, 0.2, 0.4, 32, t.pale, FLAT);
    for (const e of [-1, 1]) railing(solid, F, [s * 9.4 + e * 1.7, 11.3, -16], [s * 9.4 + e * 1.7, 11.3, 16], 9, t.dark);
    solid.box(F, s * 9.4, 13, s * 9, 2.6, 3.4, 4, CREAM);
    solid.box(F, s * 9.4, 14.8, s * 9, 3.2, 0.2, 4.6, t.brick);
    glow.box(F, s * 9.4, 13.3, s * 9 - 2.04, 1.6, 1, 0.1, WARM, GLASS, 12);
    /* A small crane on each wall. */
    const C = sub(F, s * 9.4, 11.3, -s * 5);
    solid.box(C, 0, 2.6, 0, 1.2, 5.2, 1.2, t.light);
    solid.box(C, 0, 6, 0.6, 2, 2, 2.6, t.brick);
    bar(solid, C, [0, 6.2, -0.6], [-s * 5, 12, -6], 0.4, t.light);
    bar(solid, C, [0, 7.4, 1], [-s * 5, 12, -6], 0.1, INK);
    bar(solid, C, [-s * 5, 12, -6], [-s * 5, 6, -6], 0.1, INK);
  }
  /* The ship, bow toward the start: rows of plate that draw in toward the keel and the ends. */
  const S = sub(F, 0, 1.8, 1);
  for (let z = -11; z <= 11; z += 2.2) solid.box(S, 0, 0.5, z, 2.4, 1, 0.9, t.wood, FLAT);
  for (let j = 0; j < 5; j++) {
    const v = (j + 0.5) / 5;
    const tone = j < 3 ? t.brick : j === 3 ? CREAM : t.dark;
    const wide = 4.9 * (0.62 + 0.38 * v ** 0.5);
    for (let k = 0; k < 9; k++) {
      const z = -13 + (k + 0.5) * (25 / 9);
      const u = Math.max(0, (-z - 1) / 12);
      const w = wide * (1 - u ** 2 * (1.05 - 0.1 * v)) * (z > 8 ? 0.88 : 1);
      if (w > 0.2) solid.box(S, 0, 1 + (j + 0.5) * 1.35, z, w * 2, 1.36, 25 / 9 + 0.01, tone, FLAT);
    }
  }
  bar(solid, S, [0, 1, -11.4], [0, 8.6, -14.4], 0.6, t.dark);
  solid.box(S, 0, 9.6, 5, 6.4, 3.6, 8, CREAM);
  solid.box(S, 0, 11.5, 5, 7.2, 0.24, 8.8, t.brick);
  solid.box(S, 0, 12.7, 3.4, 4.8, 2.3, 3.6, CREAM);
  glow.box(S, 0, 12.9, 1.56, 4, 0.9, 0.1, WARM, GLASS, 3);
  for (const s of [-1, 1]) for (const z of [2.2, 4.4, 6.6]) glow.box(S, s * 3.24, 9.9, z, 0.1, 0.9, 0.9, WARM, GLASS, 40 + z);
  solid.box(S, 0, 13.98, 3.4, 5.4, 0.24, 4.2, t.brick);
  round(solid, S, 13.6, 1.1, 4.4, t.brick, 5);
  round(solid, S, 15, 1.14, 0.8, CREAM, 5);
  solid.box(S, 0, 13, -6, 0.3, 10, 0.3, t.wood, FLAT);
  bar(solid, S, [0, 17.6, -6], [0, 8.4, -13], 0.08, INK);
  bar(solid, S, [0, 17.6, -6], [0, 15, 4.6], 0.08, INK);
  for (let z = -8; z <= 10; z += 3) for (const s of [-1, 1]) bar(solid, S, [s * 7.6, 4.6, z], [s * 4.6, 4.2, z], 0.26, t.plank);
}

/**
 * The shore between the rail and the city, from the start to MetaOrtho: an old
 * working waterfront. Everything stands in the water on rock, stone or piles.
 */
export function shoreA(site: Site) {
  const a = tint(0, 0.42);
  const b = tint(1, 0.2);
  /* On the left: the breakwater and the fishing pier, the lighthouse, the shipyard, its great crane, and the power house. */
  breakwater(site, sea(-14, -57, 0.1), 50, a);
  sheds(site, sea(27, -72), a);
  lighthouse(site, sea(66, -53), b);
  shipyard(site, sea(118.4, -69), b);
  hammerhead(site, sea(90, -50), b);
  powerhouse(site, sea(90, -78), b);
  /* On the right: the dry dock, the floating crane, the warehouses, two gas holders and the grain elevator. */
  drydock(site, sea(-31, 58), a);
  floating(site, sea(1, 62, 1.2), a);
  wharf(site, sea(43, 58), a);
  gasholder(site, sea(90, 58), 10, 30, 0.75, b);
  gasholder(site, sea(96, 81), 8, 25, 0.25, b);
  elevator(site, sea(125, 59.6), b);
  for (const [d, out, h] of [[-30, -46, 3.4], [38, -48, 4], [44, -48, 3], [42, -62, 3.4], [76, 44, 3.6], [101, 44, 3.4], [16, 44, 3.4]] as const) dolphin(site, sea(d, out), d < 45 ? a : b, h);
}
