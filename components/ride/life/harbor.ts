import * as THREE from "three";
import { curve, LEN, stops, WATER } from "@/lib/ride";
import { Build, FLAT, GLASS, mix, point, ramp, sub, tilt, type Frame } from "../kit";
import { CREAM, drum, HOME, INK, rod, WARM, type Site } from "../parts";

/**
 * What is on the water: thirteen vessels, no two alike, sailing the two lanes of
 * open water either side of the ride, and the buoys that mark the lanes.
 * A boat passes through several levels with different colors, so every boat is
 * built from cream, ink and mixes of the two, with warm light. A buoy stays where
 * it is, so it wears the colors of the stop it is nearest.
 * On a boat's patch, x is its right side, y is up from the waterline and z runs to
 * its bow. Boats use no plank or brick, because the shader draws those from where
 * a point is in the world and they would slide along a moving hull.
 */

/** A shade between ink at 0 and cream at 1. */
const shade = (k: number) => mix(INK, CREAM, k);
const TAR = shade(0.03);
const DARK = shade(0.09);
const STEEL = shade(0.2);
const WOOD = shade(0.34);
const DECK = shade(0.48);
const PALE = shade(0.74);
/* White water, from the stem to the end of the wash. The water is dark, so each is a shade nearer to it. */
const FOAM = shade(0.34);
const FOAM_DIM = shade(0.17);
const FOAM_LAST = shade(0.09);

const P = (x: number, y: number, z: number) => point(HOME, x, y, z);

/* ------------------------------------------------------------------ hulls */

/** A plate laid between four points: two along its foot and two along its top. A hull's side is a row of these, so it curves, flares and rises like the real thing. */
function plate(b: Build, p0: THREE.Vector3, p1: THREE.Vector3, q0: THREE.Vector3, q1: THREE.Vector3, t: number, color: string) {
  const x = p1.clone().add(q1).sub(p0).sub(q0);
  const w = (p0.distanceTo(p1) + q0.distanceTo(q1)) / 2;
  x.normalize();
  const y = q0.clone().add(q1).sub(p0).sub(p1).multiplyScalar(0.5);
  y.addScaledVector(x, -y.dot(x));
  const h = y.length();
  y.normalize();
  const o = p0.clone().add(p1).add(q0).add(q1).multiplyScalar(0.25);
  b.box({ o, x, y, z: new THREE.Vector3().crossVectors(x, y) }, 0, 0, 0, w + 0.03, h + 0.02, t, color, FLAT);
}

type Hull = {
  len: number;
  beam: number;
  /** Height of the side amidships, and how much more it has at the bow and the stern. */
  free: number;
  bow: number;
  stern: number;
  /** Width of the flat stern, as a share of the beam. */
  transom: number;
  /** Where the side starts to turn in toward the bow, 0 at the stern to 1. */
  turn: number;
  /** Height of the deck. */
  deck: number;
  side: string;
  boot: string;
  cap: string;
  floor: string;
  /** A band along the side, under the rail. */
  band?: string;
  /** How far the stem leans forward. */
  rake?: number;
};

const STATIONS = [0, 0.2, 0.52, 0.73, 0.88, 1];

/** A hull: a dark foot at the waterline, sides that flare and rise to the bow, a rail along the top, a flat stern, a stem and a deck. Hands back half its width and the height of its rail at any z. */
function hull(b: Build, h: Hull) {
  const S = (z: number) => z / h.len + 0.5;
  const half = (s: number) => {
    const aft = h.transom + (1 - h.transom) * Math.sin((Math.min(1, s / 0.4) * Math.PI) / 2);
    const fore = s <= h.turn ? 1 : 1 - ((s - h.turn) / (1 - h.turn)) ** 2.1;
    return (h.beam / 2) * Math.min(aft, fore) + 0.03;
  };
  const top = (s: number) => h.free + h.bow * Math.max(0, (s - 0.45) / 0.55) ** 2 + h.stern * Math.max(0, (0.35 - s) / 0.35) ** 2;
  /* v is 0 at the foot, just under the water, and 1 at the rail. */
  const at = (s: number, side: number, y: number) => {
    const v = (y + 0.3) / (top(s) + 0.3);
    return P(side * half(s) * (0.8 + 0.2 * v), y, (s - 0.5) * h.len - (1 - v) * (h.rake ?? 0.7) * 0.6 * s ** 5);
  };
  const line = 0.2;
  for (let i = 0; i + 1 < STATIONS.length; i++) {
    const [a, c] = [STATIONS[i]!, STATIONS[i + 1]!];
    for (const s of [-1, 1]) {
      plate(b, at(a, s, -0.3), at(c, s, -0.3), at(a, s, line), at(c, s, line), 0.1, h.boot);
      /* The last stretch before the stem is two plates high, so it can follow the lean of the stem. */
      const rows = c === 1 ? 2 : 1;
      for (let r = 0; r < rows; r++) {
        const y = (q: number, k: number) => line + ((top(q) - line) * k) / rows;
        plate(b, at(a, s, y(a, r)), at(c, s, y(c, r)), at(a, s, y(a, r + 1)), at(c, s, y(c, r + 1)), 0.08, h.side);
      }
      rod(b, at(a, s, top(a) + 0.02), at(c, s, top(c) + 0.02), 0.13, h.cap);
      if (h.band) rod(b, at(a, s * 1.02, line + (top(a) - line) * 0.62), at(c, s * 1.02, line + (top(c) - line) * 0.62), 0.09, h.band);
    }
  }
  const t = half(0);
  b.box(HOME, 0, (top(0) - 0.3) / 2, -h.len / 2, t * 1.9, top(0) + 0.3, 0.1, h.side);
  b.box(HOME, 0, top(0) + 0.02, -h.len / 2, t * 2 + 0.08, 0.12, 0.16, h.cap, FLAT);
  rod(b, at(1, 0, -0.3), at(1, 0, top(1) + 0.12), 0.14, h.cap);
  /* The deck, in slices narrow enough to follow the curve of the bow. Each lies inside the hull at the height of the deck, where the bow is shorter than it is at the rail. */
  const flat = (s: number) => {
    const i = Math.max(1, STATIONS.findIndex((q) => q >= s));
    const [a, c] = [at(STATIONS[i - 1]!, 1, h.deck), at(STATIONS[i]!, 1, h.deck)];
    return a.lerp(c, (s - STATIONS[i - 1]!) / (STATIONS[i]! - STATIONS[i - 1]!));
  };
  let s0 = 0.005;
  while (s0 < 0.97) {
    const s1 = Math.min(0.98, s0 + (s0 < h.turn - 0.02 ? Math.max(0.1, Math.min(0.32, h.turn - s0)) : 0.075));
    const [a, c] = [flat(s0), flat(s1)];
    const w = 2 * Math.min(a.x, c.x) + 0.02;
    b.box(HOME, 0, h.deck - 0.04, -(a.z + c.z) / 2, w - 0.02, 0.08, Math.abs(c.z - a.z) + 0.01, h.floor, FLAT);
    s0 = s1;
  }
  /* `line` is where the side meets the water, and `stem` is where the bow does. */
  return { half: (z: number) => half(S(z)), top: (z: number) => top(S(z)), line: (z: number) => at(S(z), 1, 0).x, stem: -at(1, 0, 0).z };
}

/** One streak of white water, from one spot on the surface to another. It is a thin sheet whose top lies a finger above the water, and it reaches down so the swell never lifts it off. */
function streak(b: Build, x0: number, z0: number, x1: number, z1: number, w: number, y: number, color: string) {
  const f = sub(HOME, (x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0));
  b.box(f, 0, y - 0.12, 0, w, 0.24, Math.hypot(x1 - x0, z1 - z0) + w * 0.4, color, FLAT);
}

/**
 * White water. A thin line starts where the stem cuts the water, clings to the
 * hull and dies away before amidships. Behind the stern a few thin lines draw
 * together and sink back to the color of the water. It all stays within the width
 * of the boat, so it brushes no buoy. A square barge has no stem, so it has no bow line.
 */
function wake(b: Build, len: number, beam: number, run = 1, h?: { line: (z: number) => number; stem: number }) {
  const end = -len / 2 + 0.05;
  for (const s of [-1, 1]) {
    if (h) {
      const z = [h.stem - 0.02, h.stem - len * 0.1, h.stem - len * 0.24] as const;
      const x = (q: number) => s * (h.line(q) + 0.03);
      streak(b, x(z[0]), z[0], x(z[1]), z[1], 0.1, 0.066, FOAM);
      streak(b, x(z[1]), z[1], x(z[2]), z[2], 0.07, 0.06, FOAM_DIM);
    }
    streak(b, s * beam * 0.34, end, s * beam * 0.27, end - 1.4 * run, 0.06, 0.056, FOAM_DIM);
    streak(b, s * beam * 0.27, end - 1.4 * run, s * beam * 0.12, end - 3 * run, 0.04, 0.05, FOAM_LAST);
  }
  streak(b, 0, end, 0, end - 1 * run, beam * 0.3, 0.046, FOAM_LAST);
}

/* ------------------------------------------------------------ small fittings */

/** A lamp with a cap over it. */
function lamp(solid: Build, glow: Build, x: number, y: number, z: number, s = 1) {
  glow.box(HOME, x, y, z, 0.15 * s, 0.18 * s, 0.15 * s, WARM, FLAT);
  solid.box(HOME, x, y + 0.13 * s, z, 0.24 * s, 0.06 * s, 0.24 * s, TAR, FLAT);
}

/** A deckhouse with a row of windows in each wall, a sill under them and a roof that hangs over. A count of 0 leaves that wall blank. */
function cabin(solid: Build, glow: Build, x: number, y: number, z: number, w: number, h: number, d: number, o: { fore: number; side: number; aft: number; wall?: string; roof?: string; high?: number; from?: number; lit?: boolean }) {
  const wall = o.wall ?? CREAM;
  solid.box(HOME, x, y + h / 2, z, w, h, d, wall);
  solid.box(HOME, x, y + h + 0.05, z, w + 0.22, 0.1, d + 0.26, o.roof ?? STEEL);
  const wh = o.high ?? h * 0.42;
  const wy = y + (o.from ?? h * 0.44) + wh / 2;
  const b = o.lit === false ? solid : glow;
  const c = o.lit === false ? DARK : WARM;
  const face = (n: number, span: number, put: (t: number, ww: number, seed: number) => void) => {
    for (let k = 0; k < n; k++) put(((k + 0.5) / n - 0.5) * span * 0.94, (span * 0.94) / n - 0.1, k * 37 + Math.round(span * 50));
  };
  face(o.fore, w, (t, ww, seed) => b.box(HOME, x + t, wy, z + d / 2 + 0.012, ww, wh, 0.03, c, GLASS, seed));
  face(o.aft, w, (t, ww, seed) => b.box(HOME, x + t, wy, z - d / 2 - 0.012, ww, wh, 0.03, c, GLASS, seed));
  for (const s of [-1, 1]) face(o.side, d, (t, ww, seed) => b.box(HOME, x + s * (w / 2 + 0.012), wy, z + t, 0.03, wh, ww, c, GLASS, seed + s));
  if (o.side) solid.box(HOME, x, wy - wh / 2 - 0.04, z, w + 0.08, 0.05, d + 0.08, o.roof ?? STEEL, FLAT);
}

/** A guard rail along one line: thin posts and two wires. */
function guard(b: Build, x0: number, z0: number, x1: number, z1: number, y: number, n: number, h = 0.5, color = PALE) {
  const [a, c] = [P(x0, y, z0), P(x1, y, z1)];
  for (let k = 0; k <= n; k++) {
    const o = a.clone().lerp(c, k / n);
    b.box({ ...HOME, o }, 0, h / 2, 0, 0.04, h, 0.04, color, FLAT);
  }
  rod(b, P(x0, y + h, z0), P(x1, y + h, z1), 0.045, color);
  rod(b, P(x0, y + h * 0.5, z0), P(x1, y + h * 0.5, z1), 0.025, color);
}

/** A round thing on end: a funnel, a barrel, a bollard. A thin one is two square posts through one middle, one turned halfway. */
function post(b: Build, x: number, y: number, z: number, r: number, h: number, color: string) {
  if (r > 0.27) drum(b, sub(HOME, x, 0, z), y + h / 2, r, h, color);
  else for (const a of [0, Math.PI / 4]) b.box(sub(HOME, x, 0, z, a), 0, y + h / 2 + a * 0.004, 0, r * 1.72, h, r * 1.72, color, FLAT);
}

/** Old tires hung along both sides, so the hull can lean on a quay. */
function tires(b: Build, half: (z: number) => number, y: number, at: number[]) {
  for (const z of at) for (const s of [-1, 1]) b.box(sub(HOME, s * (half(z) + 0.05), y, z), 0, 0, 0, 0.14, 0.42, 0.42, TAR);
}

/** A lifebelt: a pale ring with a dark middle, flat against a wall that faces out to x. */
function belt(b: Build, x: number, y: number, z: number, out: number) {
  for (const a of [0, Math.PI / 4]) b.box(ramp(HOME, x + out * 0.03, y, z, a), 0, 0, 0, 0.06 + a * 0.01, 0.3, 0.3, PALE, FLAT);
  b.box(HOME, x + out * 0.05, y, z, 0.07, 0.15, 0.15, DARK, FLAT);
}

/** A person, seen from far off: legs, a coat, a head and a cap. */
function sailor(b: Build, x: number, y: number, z: number, coat: string) {
  b.box(HOME, x, y + 0.36, z, 0.26, 0.72, 0.2, DARK, FLAT);
  b.box(HOME, x, y + 0.98, z, 0.42, 0.56, 0.26, coat, FLAT);
  b.box(HOME, x, y + 1.4, z, 0.22, 0.24, 0.22, PALE, FLAT);
  b.box(HOME, x, y + 1.54, z + 0.03, 0.26, 0.08, 0.3, TAR, FLAT);
}

/**
 * A sail cut from level cloths. `luff` and `leech` give its front and back edge
 * at a share of its height, in the patch's z. Each edge that slants is bound
 * with a strip of its own, so it runs clean and hides the ends of the cloths.
 */
function sail(b: Build, f: Frame, y0: number, y1: number, n: number, luff: (k: number) => number, leech: (k: number) => number, tint: number, bound = [leech]) {
  const h = (y1 - y0) / n;
  /* Each cloth is turned a little more than the one below, which is how a sail twists in the wind. */
  const F = (k: number) => sub(f, 0, y0 + k * (y1 - y0), luff(k), k * 0.12);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const front = Math.min(luff(i / n), luff((i + 1) / n));
    const back = Math.max(leech(i / n), leech((i + 1) / n));
    if (front - back > 0.05) b.box(F(k), 0, 0, (front + back) / 2 - luff(k), 0.05, h - 0.012, front - back, shade(tint + (i % 2) * 0.05 + k * 0.08), FLAT);
  }
  for (const edge of bound) {
    const way = edge === luff ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const [k, m] = [i / 3, (i + 1) / 3];
      const step = Math.max(0.12, Math.abs(edge(k) - edge(m)) / (n / 3)) * 1.15;
      const wide = Math.min(step, Math.abs(luff((k + m) / 2) - leech((k + m) / 2)) * 0.7);
      const on = (q: number, inn: number) => point(F(q), 0, 0, edge(q) + way * inn - luff(q));
      plate(b, on(k, 0), on(m, 0), on(k, wide), on(m, wide), 0.07, shade(tint + 0.03));
    }
  }
}

/* ---------------------------------------------------------------- the fleet */

type Shape = (solid: Build, glow: Build) => void;

/** A double-ended harbor ferry: two decks of lit windows, a wheelhouse at each end and one tall funnel. */
const ferry: Shape = (solid, glow) => {
  const h = hull(solid, { len: 11, beam: 3, free: 0.95, bow: 0.35, stern: 0.3, transom: 0.62, turn: 0.72, deck: 0.8, side: DARK, boot: TAR, cap: CREAM, floor: DECK, band: PALE });
  cabin(solid, glow, 0, 0.8, -0.2, 2.45, 1.15, 7.4, { fore: 3, side: 9, aft: 3, roof: PALE });
  cabin(solid, glow, 0, 2.05, -0.3, 2, 0.95, 5, { fore: 2, side: 6, aft: 2, roof: STEEL });
  for (const s of [-1, 1]) {
    guard(solid, s * 1.25, -3.8, s * 1.25, 3.4, 2.05, 9, 0.42, STEEL);
    belt(solid, s * 1.23, 1.03, 3.2, s);
    belt(solid, s * 1.23, 1.03, -3.55, s);
    /* A boat under a cover on each side of the top deck. */
    solid.box(HOME, s * 0.78, 3.38, -1.55, 0.42, 0.26, 1.5, CREAM);
    solid.box(HOME, s * 0.78, 3.53, -1.55, 0.3, 0.08, 1.3, STEEL, FLAT);
  }
  for (const z of [-3.8, 3.4]) guard(solid, -1.25, z, 1.25, z, 2.05, 3, 0.42, STEEL);
  for (const [z, fore, aft] of [[1.55, 3, 1], [-2.7, 1, 3]] as const) {
    cabin(solid, glow, 0, 3.1, z, 1.15, 0.85, 0.9, { fore, side: 2, aft, roof: STEEL, high: 0.4, from: 0.34 });
  }
  /* The funnel, with a band round it and a steam pipe behind. */
  post(solid, 0, 3.1, -0.55, 0.42, 1.7, CREAM);
  post(solid, 0, 4.2, -0.55, 0.45, 0.24, DARK);
  post(solid, 0, 4.72, -0.55, 0.46, 0.2, TAR);
  solid.box(HOME, 0, 4.1, -1.05, 0.08, 2, 0.08, STEEL, FLAT);
  /* The mast, with its lamp, and the flag at the stern. */
  solid.box(HOME, 0, 4.9, 1.5, 0.07, 1.9, 0.07, TAR, FLAT);
  solid.box(HOME, 0, 5.3, 1.5, 0.9, 0.05, 0.05, TAR, FLAT);
  lamp(solid, glow, 0, 5.9, 1.5);
  rod(solid, P(0, 1.2, -5.3), P(0, 2.7, -5.7), 0.05, STEEL);
  solid.box(HOME, 0, 2.45, -6, 0.03, 0.42, 0.7, CREAM, FLAT);
  for (const s of [-1, 1]) {
    lamp(solid, glow, s * 1.12, 3.25, 2.2, 0.8);
    solid.box(HOME, s * 0.3, h.top(4.6) - 0.1, 4.5, 0.12, 0.36, 0.12, TAR, FLAT);
  }
  wake(solid, 11, 3, 0.4, h);
};

/** A tug with its nose against a barge of crates, pushing. One rigid tow, so it turns as one. */
const tow: Shape = (solid, glow) => {
  /* The barge: a square box with a raked front, a coaming round the load and posts to tie up to. */
  const z = 2.1;
  solid.box(HOME, 0, 0.32, z, 3, 1.24, 7.4, DARK);
  solid.box(ramp(HOME, 0, 0.42, z + 3.95, -0.55), 0, 0, 0, 2.98, 1, 0.5, DARK);
  solid.box(HOME, 0, 0.12, z, 3.06, 0.14, 7.44, STEEL, FLAT);
  solid.box(HOME, 0, 0.97, z + 0.15, 3.1, 0.1, 7.8, STEEL);
  for (const s of [-1, 1]) {
    solid.box(HOME, s * 1.32, 1.16, z, 0.1, 0.3, 6.6, WOOD);
    solid.box(HOME, 0, 1.16, z + s * 3.3, 2.7, 0.3, 0.1, WOOD);
    for (const e of [-3.55, 3.75]) post(solid, s * 1.2, 1, z + e, 0.12, 0.3, TAR);
    for (const e of [-2.4, 0, 2.4]) solid.box(HOME, s * 1.52, 0.5, z + e, 0.1, 0.8, 0.14, STEEL, FLAT);
  }
  /* The load: crates of three sizes in rows, some two and three high, and one stack under a sheet. */
  const box = (x: number, y: number, at: number, s: number, k: number) => {
    solid.box(HOME, x, y + s / 2, z + at, s, s, s, shade(k));
    solid.box(HOME, x, y + s / 2, z + at, s + 0.05, 0.09, s + 0.05, STEEL, FLAT);
    solid.box(HOME, x, y + s / 2, z + at, 0.09, s + 0.04, s + 0.04, STEEL, FLAT);
  };
  const load: [number, number, number, number, number][] = [
    [-0.7, 0, 2.55, 1, 0.42], [0.55, 0, 2.5, 1.1, 0.3], [-0.65, 0, 1.3, 1.1, 0.34], [0.6, 0, 1.25, 1, 0.5], [-0.65, 1.1, 1.35, 0.85, 0.5],
    [0.62, 0, 0.05, 1.15, 0.38], [0.6, 1.15, 0.05, 0.95, 0.3], [-0.7, 0, 0, 1, 0.46], [-0.68, 1, 0.1, 0.9, 0.36], [0.62, 1, 1.25, 0.8, 0.42],
  ];
  for (const [x, y, at, s, k] of load) box(x, 1.02 + y, at, s, k);
  solid.box(HOME, 0, 1.6, z - 1.95, 2.3, 1.15, 2.2, shade(0.58));
  solid.box(HOME, 0, 2.2, z - 1.95, 1.9, 0.12, 1.8, shade(0.66), FLAT);
  for (const e of [-0.75, 0, 0.75]) solid.box(HOME, 0, 1.63, z - 1.95 + e, 2.36, 1.3, 0.05, STEEL, FLAT);
  for (const s of [-1, 1]) lamp(solid, glow, s * 1.35, 1.45, z + 3.75);

  /* The tug: a high wheelhouse to see over the load, a fat funnel and a wall of tires at the bow. */
  const f = -4.1;
  const T = { ...HOME, o: P(0, 0, f) };
  for (const s of [-1, 1]) {
    plate(solid, point(T, s * 0.8, -0.3, -2), point(T, s * 1.05, -0.3, 0.6), point(T, s * 1, 0.85, -2.1), point(T, s * 1.25, 1, 0.6), 0.12, DARK);
    plate(solid, point(T, s * 1.05, -0.3, 0.6), point(T, s * 0.7, -0.3, 2), point(T, s * 1.25, 1, 0.6), point(T, s * 0.85, 1.35, 2.1), 0.12, DARK);
    rod(solid, point(T, s * 1.02, 0.88, -2.1), point(T, s * 1.27, 1.02, 0.6), 0.14, CREAM);
    rod(solid, point(T, s * 1.27, 1.02, 0.6), point(T, s * 0.87, 1.38, 2.1), 0.14, CREAM);
    for (const e of [-1.4, -0.5, 0.4]) solid.box(T, s * (1.17 + e * 0.05), 0.55, e, 0.16, 0.44, 0.44, TAR);
    solid.box(T, s * 0.45, 0.95, 2.18, 0.4, 0.9, 0.2, TAR);
  }
  solid.box(T, 0, 0.3, -2.05, 2, 1.15, 0.12, DARK);
  solid.box(T, 0, 0.6, 0, 2.05, 0.1, 4.1, DECK, FLAT);
  solid.box(T, 0, 0.7, 2.02, 1.7, 1.3, 0.14, DARK);
  cabin(solid, glow, 0, 0.65, f + 0.15, 1.6, 1.1, 2.1, { fore: 0, side: 3, aft: 1, roof: STEEL });
  cabin(solid, glow, 0, 1.85, f + 0.55, 1.35, 1.15, 1.15, { fore: 3, side: 2, aft: 2, roof: STEEL, high: 0.52, from: 0.46 });
  post(solid, 0, 1.8, f - 0.55, 0.36, 1.25, CREAM);
  post(solid, 0, 2.6, f - 0.55, 0.39, 0.22, DARK);
  post(solid, 0, 3.02, f - 0.55, 0.39, 0.14, TAR);
  solid.box(T, 0, 3.9, 0.4, 0.07, 1.7, 0.07, TAR, FLAT);
  solid.box(T, 0, 4.2, 0.4, 0.7, 0.05, 0.05, TAR, FLAT);
  for (const y of [3.55, 4.05, 4.8]) lamp(solid, glow, 0, y, f + 0.52, 0.85);
  post(solid, 0, 0.65, f - 1.45, 0.16, 0.45, TAR);
  solid.box(T, 0, 1, -1.45, 0.7, 0.08, 0.1, TAR, FLAT);
  wake(solid, 12.2, 2.4, 0.5);
};

/** A fishing boat: wheelhouse aft of a high bow, a mast with a boom, a heap of net, floats and boxes of fish. */
const fisher: Shape = (solid, glow) => {
  const h = hull(solid, { len: 7.6, beam: 2.6, free: 0.85, bow: 0.95, stern: 0.12, transom: 0.72, turn: 0.56, deck: 0.55, side: PALE, boot: TAR, cap: DARK, floor: WOOD, band: DARK, rake: 1 });
  cabin(solid, glow, 0, 0.55, 0.95, 1.45, 1.75, 1.5, { fore: 3, side: 2, aft: 1, roof: DARK, high: 0.55, from: 0.95 });
  solid.box(HOME, 0, 0.98, 2.1, 1.2, 0.5, 0.8, CREAM);
  solid.box(HOME, 0, 1.26, 2.1, 0.7, 0.08, 0.5, DARK, FLAT);
  /* The mast stands behind the wheelhouse. Its boom reaches aft over the deck and holds up the net. */
  solid.box(HOME, 0, 3, 0.02, 0.13, 4.9, 0.13, WOOD, FLAT);
  rod(solid, P(0, 1.9, 0), P(0, 3.7, -3.3), 0.1, WOOD);
  rod(solid, P(0, 5.3, 0), P(0, 3.7, -3.3), 0.03, STEEL);
  rod(solid, P(0, 5.3, 0), P(0, h.top(3.6), 3.7), 0.03, STEEL);
  for (const s of [-1, 1]) {
    rod(solid, P(0, 5.1, 0), P(s * 1.2, 0.95, -0.3), 0.03, STEEL);
    /* The long arms that swing out to pull the lines, folded up. */
    rod(solid, P(s * 0.5, 1, 0.1), P(s * 1.5, 4.7, -0.5), 0.07, WOOD);
    rod(solid, P(s * 1.5, 4.7, -0.5), P(0, 4.2, 0), 0.025, STEEL);
  }
  /* The net hangs from the boom in folds, and the rest lies in a heap with its floats. */
  for (let k = 0; k < 8; k++) {
    const z = -1.1 - k * 0.24;
    const top = 2.42 + k * 0.13;
    const foot = 0.95 + Math.abs(k - 3.5) * 0.12;
    solid.box(sub(HOME, 0, 0, z, k % 2 ? 0.6 : -0.6), 0, (top + foot) / 2, 0, 0.05, top - foot, 0.32, shade(k % 2 ? 0.2 : 0.29), FLAT);
  }
  solid.box(sub(HOME, 0.1, 0, -2.1, 0.3), 0, 0.76, 0, 1.4, 0.42, 1.5, STEEL, FLAT);
  solid.box(sub(HOME, -0.1, 0, -2, -0.4), 0, 0.98, 0, 0.95, 0.34, 1, shade(0.26), FLAT);
  for (let k = 0; k < 7; k++) solid.box(sub(HOME, Math.cos(k * 1.3) * 0.72, 0, -2.05 + Math.sin(k * 1.3) * 0.78, k), 0, 0.95 + (k % 2) * 0.12, 0, 0.18, 0.18, 0.18, CREAM, FLAT);
  for (const [x, z, y] of [[-0.85, -0.55, 0], [-0.85, -0.55, 0.25], [0.85, -0.6, 0]] as const) {
    solid.box(HOME, x, 0.67 + y, z, 0.5, 0.22, 0.7, CREAM);
    solid.box(HOME, x, 0.75 + y, z, 0.4, 0.1, 0.6, STEEL, FLAT);
  }
  /* The winch, the drum of wire at the stern, and a stove pipe. */
  solid.box(HOME, 0, 1, -3.2, 1.3, 0.12, 0.12, TAR, FLAT);
  for (const s of [-1, 1]) solid.box(HOME, s * 0.6, 0.85, -3.2, 0.1, 0.65, 0.5, TAR);
  solid.box(HOME, 0, 1, -3.2, 0.9, 0.34, 0.34, STEEL, FLAT);
  solid.box(HOME, 0.45, 2.75, 0.55, 0.13, 0.7, 0.13, TAR, FLAT);
  tires(solid, h.half, 0.55, [-1.8, 0.2]);
  lamp(solid, glow, 0, 5.5, 0);
  lamp(solid, glow, 0, 3.35, -3.2, 0.9);
  for (const s of [-1, 1]) lamp(solid, glow, s * 0.7, 2.6, 1.5, 0.75);
  sailor(solid, 0.75, 0.55, -1.5, CREAM);
  wake(solid, 7.6, 2.6, 1, h);
};

/** A sloop: one tall mast, a mainsail on a boom that swings out, a jib, a low cabin and someone at the tiller. */
const sloop: Shape = (solid, glow) => {
  const h = hull(solid, { len: 7.4, beam: 2.1, free: 0.72, bow: 0.4, stern: 0.12, transom: 0.55, turn: 0.42, deck: 0.62, side: CREAM, boot: DARK, cap: WOOD, floor: WOOD, band: STEEL, rake: 1.2 });
  cabin(solid, glow, 0, 0.6, 0.2, 1.15, 0.5, 2.2, { fore: 1, side: 3, aft: 0, roof: WOOD, high: 0.2, from: 0.2 });
  /* The well the crew sit in. */
  solid.box(HOME, 0, 0.66, -1.9, 1.05, 0.06, 1.7, DARK, FLAT);
  for (const s of [-1, 1]) solid.box(HOME, s * 0.58, 0.8, -1.9, 0.12, 0.3, 1.8, WOOD);
  const mz = 0.9;
  const tall = 9;
  solid.box(HOME, 0, tall / 2 + 0.5, mz, 0.12, tall, 0.12, WOOD, FLAT);
  const swing = sub(HOME, 0, 0, mz, 0.3);
  solid.box(swing, 0, 1.62, -1.95, 0.11, 0.11, 3.9, WOOD, FLAT);
  sail(solid, swing, 1.75, 9.1, 13, () => -0.1, (k) => -3.7 * (1 - k) ** 0.8 - 0.14, 0.82);
  /* Battens stiffen the back edge of the sail. */
  for (const k of [0.25, 0.5, 0.72]) solid.box(sub(swing, 0, 1.75 + 7.35 * k, 0, k * 0.12), 0, 0, -3.7 * (1 - k) ** 0.8 * 0.6, 0.08, 0.04, 3.7 * (1 - k) ** 0.8 * 0.76, WOOD, FLAT);
  /* The jib runs down the forestay to the bow. */
  const bow = 3.55;
  const J = sub(HOME, 0, 0, bow, 0.1);
  const slant = (k: number) => -(k * (bow - mz)) - 0.05;
  sail(solid, J, 1.35, 7.7, 10, slant, (k) => -(bow - mz) - (1 - k) * 0.75 + 0.1, 0.72, [slant, (k) => -(bow - mz) - (1 - k) * 0.75 + 0.1]);
  rod(solid, P(0, 1.15, bow), P(0, 8.2, mz), 0.03, STEEL);
  rod(solid, P(0, 9.5, mz), P(0, 0.85, -3.6), 0.025, STEEL);
  for (const s of [-1, 1]) {
    rod(solid, P(0, 9.2, mz), P(s * 0.95, 0.8, mz - 0.3), 0.025, STEEL);
    rod(solid, P(0, 5.6, mz), P(s * 0.95, 0.8, mz + 0.1), 0.025, STEEL);
    guard(solid, s * h.half(-3.2), -3.3, s * h.half(1.6), 1.6, 0.74, 5, 0.42, PALE);
  }
  solid.box(HOME, 0, 5.7, mz, 0.9, 0.05, 0.05, WOOD, FLAT);
  solid.box(HOME, 0, 9.75, mz - 0.25, 0.02, 0.2, 0.5, PALE, FLAT);
  rod(solid, P(0, 0.95, -3.5), P(0.25, 1.05, -2.5), 0.06, WOOD);
  sailor(solid, 0.38, 0.45, -2.35, DARK);
  lamp(solid, glow, 0, 9.55, mz, 0.7);
  lamp(solid, glow, 0, 1.15, -3.6, 0.8);
  wake(solid, 7.4, 1.9, 0.8, h);
};

/** A rowing boat: lapped sides, three seats, one person at the oars and a lantern in the bow. */
const rower: Shape = (solid, glow) => {
  const h = hull(solid, { len: 4.4, beam: 1.45, free: 0.48, bow: 0.26, stern: 0.12, transom: 0.6, turn: 0.45, deck: 0.1, side: WOOD, boot: DARK, cap: CREAM, floor: DARK, band: DECK, rake: 0.5 });
  for (const z of [-1.5, -0.2, 1.1]) solid.box(HOME, 0, 0.36, z, z > 1 ? 1.05 : 1.3, 0.07, 0.3, DECK);
  /* The rower faces the stern, leaning into the stroke. */
  const lean = ramp(HOME, 0, 0.4, -0.15, 0.22);
  solid.box(lean, 0, 0.36, 0, 0.44, 0.66, 0.28, CREAM, FLAT);
  solid.box(lean, 0, 0.84, -0.02, 0.24, 0.26, 0.24, PALE, FLAT);
  solid.box(lean, 0, 0.98, -0.04, 0.4, 0.06, 0.42, STEEL, FLAT);
  solid.box(lean, 0, 1.05, 0, 0.24, 0.1, 0.24, STEEL, FLAT);
  for (const s of [-1, 1]) {
    solid.box(HOME, s * 0.13, 0.42, -0.6, 0.16, 0.16, 0.75, DARK, FLAT);
    rod(solid, P(s * 0.24, 0.95, -0.2), P(s * 0.3, 0.72, -0.78), 0.11, CREAM);
    /* An oar: a loom through the lock on the rail, and a blade that dips in the water. */
    rod(solid, P(s * 0.12, 0.76, -0.85), P(s * 1.62, 0.14, -0.26), 0.06, DECK);
    rod(solid, P(s * 1.57, 0.15, -0.28), P(s * 2.1, -0.08, -0.07), 0.17, CREAM);
    solid.box(HOME, s * 0.74, 0.62, -0.62, 0.07, 0.2, 0.1, TAR, FLAT);
  }
  /* A basket and a coil of rope in the stern, and the lantern on its pole. */
  solid.box(HOME, -0.2, 0.32, -1.1, 0.4, 0.34, 0.36, DECK);
  post(solid, 0.3, 0.14, -1.05, 0.2, 0.14, PALE);
  rod(solid, P(0, 0.4, 1.75), P(0, 1.45, 1.85), 0.05, TAR);
  lamp(solid, glow, 0, 1.35, 1.98, 1.1);
  wake(solid, 4.4, 1.2, 0.5, h);
};

/** A water taxi: a low fast hull, a long cabin of glass, a striped side and benches in the open stern. */
const taxi: Shape = (solid, glow) => {
  const h = hull(solid, { len: 7.6, beam: 2.3, free: 0.75, bow: 0.5, stern: 0, transom: 0.92, turn: 0.55, deck: 0.55, side: CREAM, boot: TAR, cap: DARK, floor: DECK, rake: 1.3 });
  /* A row of dark and pale squares down each side, as on a cab. */
  for (let k = 0; k < 14; k++) for (const s of [-1, 1]) solid.box(HOME, s * 1.17, 0.46 + (k % 2) * 0.14, -3.2 + k * 0.28, 0.04, 0.14, 0.28, TAR, FLAT);
  cabin(solid, glow, 0, 0.55, 0.05, 1.8, 1.25, 3.6, { fore: 2, side: 5, aft: 1, roof: DARK, high: 0.62, from: 0.48 });
  /* The windscreen leans back, and the skipper sits behind it. */
  solid.box(ramp(HOME, 0, 1.2, 2.2, -0.6), 0, -0.1, 0, 1.7, 0.6, 0.05, STEEL, GLASS, 90);
  solid.box(HOME, 0, 0.75, 2.3, 1.5, 0.3, 0.9, CREAM);
  solid.box(HOME, 0, 1.98, -0.2, 1.1, 0.1, 2, PALE);
  for (const s of [-1, 1]) {
    solid.box(HOME, s * 0.78, 0.85, -2.6, 0.36, 0.1, 1.5, WOOD);
    solid.box(HOME, s * 0.98, 1.12, -2.6, 0.07, 0.42, 1.5, WOOD);
    guard(solid, s * 0.45, 3.3, s * 1, 1.9, h.top(2.8) - 0.1, 2, 0.4, PALE);
    lamp(solid, glow, s * 0.8, 2.05, 1.55, 0.75);
  }
  /* The lit box on the roof that says it is for hire. */
  glow.box(HOME, 0, 2.22, 0.7, 0.9, 0.26, 0.28, WARM, FLAT);
  solid.box(HOME, 0, 2.38, 0.7, 1, 0.06, 0.38, TAR, FLAT);
  rod(solid, P(0.5, 1.95, -1.3), P(0.5, 3.6, -1.7), 0.035, TAR);
  solid.box(HOME, 0, 1, -3.65, 1.2, 0.6, 0.35, TAR);
  sailor(solid, 0, 0.55, -3, DARK);
  belt(solid, 0.93, 0.78, -1.5, 1);
  belt(solid, -0.93, 0.78, -1.5, -1);
  wake(solid, 7.6, 2.3, 0.8, h);
};

/** A pilot boat: a dark hull with a pale house well forward, rails all round, a radar bar and a ladder to climb a ship by. */
const pilot: Shape = (solid, glow) => {
  const h = hull(solid, { len: 6.8, beam: 2.3, free: 0.8, bow: 0.65, stern: 0.05, transom: 0.86, turn: 0.52, deck: 0.7, side: DARK, boot: TAR, cap: PALE, floor: STEEL, band: CREAM, rake: 1.2 });
  cabin(solid, glow, 0, 0.7, 0.35, 1.55, 0.75, 2.6, { fore: 2, side: 3, aft: 1, roof: PALE, high: 0.26, from: 0.3 });
  cabin(solid, glow, 0, 1.5, 0.45, 1.3, 0.95, 1.4, { fore: 3, side: 2, aft: 2, roof: DARK, high: 0.48, from: 0.32 });
  for (const s of [-1, 1]) {
    guard(solid, s * 1.02, -3.2, s * 1.02, 0.6, 0.75, 5, 0.55, CREAM);
    guard(solid, s * 1.02, 0.6, s * 0.3, 2.9, 0.95, 3, 0.55, CREAM);
    lamp(solid, glow, s * 0.72, 2.62, 0.95, 0.75);
    belt(solid, s * 0.8, 1.02, -0.75, s);
  }
  /* The mast: a tripod with a radar bar and two lamps, one over the other, which is how a pilot boat is known at night. */
  for (const [x, z] of [[-0.35, -0.1], [0.35, -0.1], [0, 0.5]] as const) rod(solid, P(x, 2.5, z), P(0, 3.6, 0.1), 0.06, PALE);
  solid.box(HOME, 0, 3.66, 0.1, 0.4, 0.1, 0.4, PALE);
  solid.box(sub(HOME, 0, 0, 0.1, 0.5), 0, 3.8, 0, 1.3, 0.12, 0.14, CREAM, FLAT);
  solid.box(HOME, 0, 4.4, 0.02, 0.06, 1.3, 0.06, TAR, FLAT);
  lamp(solid, glow, 0, 4.35, 0.12, 1.1);
  lamp(solid, glow, 0, 4.95, 0.02, 1.1);
  rod(solid, P(0.5, 2.5, -0.1), P(0.6, 4.5, -0.6), 0.03, TAR);
  /* The boarding ladder stands on the after deck. */
  for (const x of [-0.2, 0.2]) rod(solid, P(x, 0.7, -2.7), P(x, 2.5, -1.6), 0.05, PALE);
  for (let k = 0; k < 6; k++) rod(solid, P(-0.2, 0.95 + k * 0.28, -2.55 + k * 0.17), P(0.2, 0.95 + k * 0.28, -2.55 + k * 0.17), 0.04, PALE);
  sailor(solid, 0.55, 0.7, -2.1, CREAM);
  tires(solid, h.half, 0.6, [-1.6, 0.2]);
  wake(solid, 6.8, 2.3, 1.5, h);
};

/** A slow container barge: a long low hull stacked with boxes, its wheelhouse right at the stern. */
const coaster: Shape = (solid, glow) => {
  const h = hull(solid, { len: 12, beam: 3, free: 0.85, bow: 0.5, stern: 0.25, transom: 0.8, turn: 0.78, deck: 0.7, side: DARK, boot: TAR, cap: STEEL, floor: STEEL, band: PALE, rake: 0.8 });
  /* The boxes: ribbed sides, and a dark gap between each and the next. */
  const can = (x: number, y: number, z: number, k: number) => {
    solid.box(HOME, x, y + 0.5, z, 1.16, 0.96, 2.35, shade(k));
    const rib = shade(k * 0.72);
    for (let i = 0; i < 3; i++) solid.box(HOME, x, y + 0.5, z - 0.72 + i * 0.72, 1.2, 0.84, 0.07, rib, FLAT);
  };
  const piles: [number, number[], number[]][] = [
    [3.35, [0.5, 0.2], [0.14]],
    [0.85, [0.7, 0.32, 0.55], [0.24, 0.6]],
    [-1.65, [0.18, 0.62], [0.42, 0.82, 0.3]],
  ];
  for (const [z, left, right] of piles) {
    left.forEach((k, i) => can(-0.62, 0.74 + i, z, k));
    right.forEach((k, i) => can(0.62, 0.74 + i, z, k));
  }
  for (const s of [-1, 1]) {
    solid.box(HOME, s * 1.27, 0.9, 0.85, 0.08, 0.4, 7.7, WOOD);
    guard(solid, s * 1.36, -5.6, s * 1.42, -3.2, 0.95, 3, 0.45, PALE);
    lamp(solid, glow, s * 1.15, 3.5, -3.85, 0.8);
    post(solid, s * 0.5, 0.7, 5, 0.12, 0.35, TAR);
  }
  cabin(solid, glow, 0, 0.7, -4.35, 2.3, 1.2, 2, { fore: 0, side: 3, aft: 3, roof: PALE });
  cabin(solid, glow, 0, 2, -4.1, 2, 1.15, 1.3, { fore: 4, side: 2, aft: 2, roof: STEEL, high: 0.5, from: 0.44 });
  /* The wheelhouse has a wing each side to look down from. */
  solid.box(HOME, 0, 2.08, -4.1, 2.9, 0.08, 0.7, STEEL);
  post(solid, 0.6, 2, -5.05, 0.24, 1.3, DARK);
  post(solid, 0.6, 2.9, -5.05, 0.26, 0.18, CREAM);
  solid.box(HOME, 0, 4, -4.1, 0.07, 1.6, 0.07, TAR, FLAT);
  solid.box(HOME, 0, 3.95, -4.1, 1, 0.09, 0.12, CREAM, FLAT);
  lamp(solid, glow, 0, 4.85, -4.1);
  solid.box(HOME, 0, 1.75, 5.1, 0.07, 1.9, 0.07, TAR, FLAT);
  lamp(solid, glow, 0, 2.7, 5.1);
  solid.box(HOME, 0, h.top(4.5) - 0.2, 4.6, 0.9, 0.3, 0.4, TAR);
  wake(solid, 12, 2.9, 1, h);
};

/** A dredger at work: a square pontoon held by two tall legs, with a cab, a lattice boom and a grab on its cable. */
const dredger: Shape = (solid, glow) => {
  solid.box(HOME, 0, 0.3, 0, 3, 1.2, 9.4, DARK);
  solid.box(HOME, 0, 0.94, 0, 3.12, 0.1, 9.52, STEEL);
  solid.box(HOME, 0, 0.14, 0, 3.05, 0.12, 9.45, STEEL, FLAT);
  for (const s of [-1, 1]) for (const z of [-3.4, -1.1, 1.2, 3.5]) solid.box(HOME, s * 1.55, 0.5, z, 0.16, 0.44, 0.44, TAR);
  /* The legs go down to the bed of the river. Each slides in a collar. */
  for (const [x, z] of [[-1.15, 4.1], [1.15, -4.1]] as const) {
    solid.box(HOME, x, 3, z, 0.32, 7, 0.32, WOOD);
    solid.box(HOME, x, 1.4, z, 0.62, 0.9, 0.62, STEEL);
    solid.box(HOME, x, 6.55, z, 0.42, 0.14, 0.42, TAR, FLAT);
    for (const y of [2.6, 3.6, 4.6, 5.6]) solid.box(HOME, x, y, z, 0.35, 0.08, 0.35, DARK, FLAT);
    lamp(solid, glow, x, 6.75, z);
  }
  /* The crane: a turntable, a house with its weight behind, and a glass cab at the front. */
  const C = sub(HOME, 0, 0, 1.1, 0.5);
  post(solid, 0, 0.98, 1.1, 0.85, 0.3, TAR);
  solid.box(C, 0.1, 1.95, -0.45, 1.6, 1.3, 1.9, CREAM);
  solid.box(C, 0.1, 2.65, -0.45, 1.7, 0.1, 2, STEEL);
  solid.box(C, 0.1, 1.75, -1.55, 1.7, 0.85, 0.35, DARK);
  for (let k = 0; k < 4; k++) solid.box(C, 0.92, 1.7 + k * 0.2, -0.7, 0.04, 0.08, 1, STEEL, FLAT);
  solid.box(C, -0.55, 1.95, 0.75, 0.7, 1.2, 0.7, PALE);
  glow.box(C, -0.55, 2.1, 1.11, 0.56, 0.7, 0.03, WARM, GLASS, 40);
  glow.box(C, -0.91, 2.1, 0.75, 0.03, 0.7, 0.54, WARM, GLASS, 80);
  solid.box(C, 0.4, 2.95, -0.9, 0.16, 0.6, 0.16, TAR, FLAT);
  /* The boom is an open frame of four bars, laced. */
  const foot = [1.7, 0.55] as const;
  const tip = [6.6, 4.6] as const;
  const on = (k: number, x: number, e: number) => point(C, 0.3 + x * (1 - k * 0.6), foot[0] + (tip[0] - foot[0]) * k + e * 0.2 * (1 - k * 0.5), foot[1] + (tip[1] - foot[1]) * k - e * 0.22 * (1 - k * 0.5));
  for (const x of [-0.28, 0.28]) {
    for (const e of [-1, 1]) rod(solid, on(0, x, e), on(1, x, e), 0.075, WOOD);
    for (let i = 0; i < 7; i++) rod(solid, on(i / 7, x, i % 2 ? 1 : -1), on((i + 1) / 7, x, i % 2 ? -1 : 1), 0.045, WOOD);
  }
  for (let i = 1; i < 7; i += 2) rod(solid, on(i / 7, -0.28, 1), on(i / 7, 0.28, 1), 0.045, WOOD);
  const head = on(1, 0, 0);
  /* The frame behind the cab that the boom is held back by. */
  const back = point(C, 0.3, 4.3, -0.9);
  for (const x of [-0.2, 0.8]) rod(solid, point(C, x, 2.7, 0.2), back, 0.08, STEEL);
  rod(solid, point(C, 0.3, 2.7, -1.3), back, 0.06, STEEL);
  rod(solid, back, head, 0.04, STEEL);
  /* The grab: two jaws, half open, with weed hanging from them. */
  const G = { ...C, o: head };
  solid.box(G, 0, 0, 0, 0.5, 0.4, 0.4, TAR, FLAT);
  solid.box(G, 0, -1.7, 0, 0.05, 3.3, 0.05, TAR, FLAT);
  solid.box(G, 0, -3.35, 0, 0.5, 0.3, 0.36, STEEL);
  for (const s of [-1, 1]) {
    rod(solid, point(G, s * 0.1, -3.4, 0), point(G, s * 0.55, -3.9, 0), 0.1, STEEL);
    solid.box(tilt(G, s * 0.42, -4.1, 0, s * 0.5), 0, 0, 0, 0.16, 0.8, 0.8, DARK);
  }
  /* The hopper the mud goes in, heaped, and a little house for the crew. */
  for (const s of [-1, 1]) {
    solid.box(HOME, s * 1.15, 1.35, -1.65, 0.1, 0.75, 2, WOOD);
    solid.box(HOME, 0, 1.35, -1.65 + s, 2.4, 0.75, 0.1, WOOD);
  }
  solid.box(HOME, 0, 1.45, -1.65, 2.2, 0.4, 1.9, DARK, FLAT);
  solid.box(sub(HOME, 0.1, 0, -1.6, 0.4), 0, 1.75, 0, 1.2, 0.3, 1, STEEL, FLAT);
  cabin(solid, glow, -0.45, 1, -3.7, 1.5, 1.2, 1.3, { fore: 1, side: 2, aft: 1, roof: STEEL });
  guard(solid, -1.48, -3, -1.48, 3.4, 0.98, 7, 0.55, PALE);
  guard(solid, 1.48, -3.4, 1.48, 4.5, 0.98, 8, 0.55, PALE);
  sailor(solid, 0.9, 0.99, 3.6, CREAM);
};

/** A schooner: two masts, sails hung from slanting spars, two jibs out to a long bowsprit, and a dark hull with a pale line. */
const schooner: Shape = (solid, glow) => {
  const h = hull(solid, { len: 9, beam: 2.4, free: 0.95, bow: 0.55, stern: 0.35, transom: 0.55, turn: 0.45, deck: 0.7, side: DARK, boot: shade(0.4), cap: CREAM, floor: DECK, band: CREAM, rake: 1.5 });
  const nose = P(0, 2.1, 6.4);
  rod(solid, P(0, 1.4, 3.6), nose, 0.13, WOOD);
  rod(solid, P(0, 0.4, 4), nose, 0.03, STEEL);
  cabin(solid, glow, 0, 0.7, -1.9, 1.2, 0.55, 1.7, { fore: 1, side: 3, aft: 1, roof: WOOD, high: 0.24, from: 0.2 });
  cabin(solid, glow, 0, 0.7, 0.45, 1, 0.45, 1.1, { fore: 0, side: 2, aft: 0, roof: WOOD, high: 0.2, from: 0.16 });
  /* Each lower sail has four corners: its spar slants up and back from the mast. */
  const gaff = (z: number, tall: number, long: number, n: number, tint: number) => {
    const F = sub(HOME, 0, 0, z, 0.26);
    solid.box(HOME, 0, tall / 2 + 0.6, z, 0.15, tall, 0.15, WOOD, FLAT);
    solid.box(F, 0, 1.75, -long / 2, 0.1, 0.1, long, WOOD, FLAT);
    const top = tall * 0.68;
    sail(solid, F, 1.88, top, n, () => -0.12, (k) => -long * (1 - 0.22 * k), tint);
    rod(solid, point(F, 0, top - 0.1, -0.1), point(F, 0.02, top + 1.1, -long * 0.8), 0.09, WOOD);
    /* The three-cornered piece that fills the slant, and the topsail over it. */
    for (let i = 0; i < 4; i++) {
      const k = (i + 0.5) / 4;
      solid.box(sub(F, 0, 0, -0.12, 0.12), 0, top + k * 1.05, -long * (0.78 - 0.33 * (1 - k)), 0.05, 0.27, long * 0.66 * (1 - k), shade(tint + 0.06), FLAT);
    }
    /* A strip along the spar binds the slant. */
    const S = sub(F, 0, 0, -0.12, 0.12);
    plate(solid, point(S, 0, top - 0.42, -0.1), point(S, 0, top + 0.62, -long * 0.77), point(S, 0, top, 0), point(S, 0, top + 1.05, -long * 0.8), 0.07, shade(tint + 0.03));
    rod(solid, P(0, tall + 0.4, z), point(F, 0.02, top + 1.1, -long * 0.8), 0.025, STEEL);
    for (const s of [-1, 1]) {
      rod(solid, P(0, tall * 0.82, z), P(s * h.half(z), h.top(z), z - 0.35), 0.03, STEEL);
      rod(solid, P(0, tall * 0.82, z), P(s * h.half(z), h.top(z), z + 0.15), 0.03, STEEL);
      for (const k of [0.2, 0.4, 0.6]) {
        const a = P(0, tall * 0.82, z);
        rod(solid, P(s * h.half(z), h.top(z), z - 0.35).lerp(a, k), P(s * h.half(z), h.top(z), z + 0.15).lerp(a, k), 0.025, STEEL);
      }
    }
  };
  gaff(-0.6, 8.2, 3.5, 9, 0.8);
  gaff(2, 7.4, 2.35, 8, 0.74);
  const jib = (z0: number, y0: number, y1: number, run: number, foot: number, n: number, tint: number) => {
    const slant = (k: number) => -run * k;
    const back = (k: number) => -foot - (run - foot) * k;
    sail(solid, sub(HOME, 0, 0, z0, 0.12), y0, y1, n, slant, back, tint, [slant, back]);
  };
  jib(6.1, 2.25, 6.6, 3.9, 2.2, 9, 0.86);
  jib(4.6, 1.95, 5.6, 2.5, 1.9, 7, 0.7);
  rod(solid, nose, P(0, 7.4, 2), 0.03, STEEL);
  rod(solid, P(0, 1.6, 4.55), P(0, 6.2, 2), 0.03, STEEL);
  rod(solid, P(0, 7.6, 2), P(0, 8.4, -0.6), 0.025, STEEL);
  solid.box(HOME, 0, 8.75, -0.9, 0.02, 0.24, 0.6, CREAM, FLAT);
  /* The wheel and the hand at it. */
  for (const a of [0, Math.PI / 4]) solid.box(tilt(HOME, 0, 1.35, -3.3, a), 0, 0, 0, 0.6, 0.6, 0.05 + a * 0.01, WOOD, FLAT);
  sailor(solid, 0, 0.7, -3.75, PALE);
  lamp(solid, glow, 0, h.top(-4.4) + 0.3, -4.4, 1.2);
  lamp(solid, glow, 0, 8.05, 2, 0.8);
  for (const s of [-1, 1]) lamp(solid, glow, s * 1.05, 1.8, 1.8, 0.8);
  wake(solid, 9, 2.1, 0.9, h);
};

/** A fireboat: a red one in life, dark here, with four water guns, a tower and a hose reel. */
const fireboat: Shape = (solid, glow) => {
  const h = hull(solid, { len: 9, beam: 2.7, free: 0.9, bow: 0.6, stern: 0.1, transom: 0.78, turn: 0.56, deck: 0.7, side: STEEL, boot: TAR, cap: CREAM, floor: DECK, band: CREAM, rake: 1 });
  cabin(solid, glow, 0, 0.7, 0.1, 1.9, 1, 4.2, { fore: 2, side: 5, aft: 2, roof: STEEL, high: 0.4, from: 0.36 });
  cabin(solid, glow, 0, 1.8, 1, 1.6, 1.05, 1.5, { fore: 4, side: 2, aft: 2, roof: DARK, high: 0.52, from: 0.36 });
  /* A gun: a pedestal, a swivel, a long barrel with a wide mouth, and the wheel that aims it. */
  const gun = (x: number, y: number, z: number, turn: number, s: number) => {
    const F = ramp(sub(HOME, x, y, z, turn), 0, 0.55 * s, 0, -0.5);
    post(solid, x, y, z, 0.15 * s, 0.5 * s, STEEL);
    solid.box(F, 0, 0, 0, 0.3 * s, 0.26 * s, 0.34 * s, CREAM, FLAT);
    solid.box(F, 0, 0, 0.6 * s, 0.13 * s, 0.13 * s, 1.1 * s, CREAM, FLAT);
    solid.box(F, 0, 0, 1.15 * s, 0.2 * s, 0.2 * s, 0.16 * s, TAR, FLAT);
    solid.box(F, 0, 0, -0.3 * s, 0.36 * s, 0.36 * s, 0.05, TAR, FLAT);
  };
  gun(0, 0.75, 3, 0, 1.15);
  gun(0.55, 1.8, -0.4, 0.7, 0.9);
  gun(-0.55, 1.8, -0.4, -0.7, 0.9);
  /* The tower: a ladder of four posts with the biggest gun on top. */
  for (const x of [-0.32, 0.32]) for (const z of [-1.45, -0.85]) solid.box(HOME, x, 3.1, z, 0.07, 2.8, 0.07, CREAM, FLAT);
  for (let k = 0; k < 5; k++) {
    for (const x of [-0.32, 0.32]) solid.box(HOME, x, 2.1 + k * 0.55, -1.15, 0.05, 0.05, 0.6, CREAM, FLAT);
    for (const z of [-1.45, -0.85]) solid.box(HOME, 0, 2.1 + k * 0.55, z, 0.64, 0.05, 0.05, CREAM, FLAT);
  }
  solid.box(HOME, 0, 4.53, -1.15, 0.95, 0.08, 0.95, STEEL);
  gun(0, 4.55, -1.15, 0.2, 0.9);
  /* The reel of hose on the after deck. */
  for (const s of [-1, 1]) solid.box(HOME, s * 0.5, 1.15, -3, 0.08, 0.9, 0.9, CREAM);
  solid.box(HOME, 0, 1.18, -3, 0.9, 0.66, 0.66, WOOD, FLAT);
  solid.box(ramp(HOME, 0, 1.18, -3, Math.PI / 4), 0, 0, 0, 0.88, 0.66, 0.66, WOOD, FLAT);
  solid.box(HOME, 0, 3.6, 1.1, 0.06, 1.4, 0.06, TAR, FLAT);
  solid.box(HOME, 0, 3.5, 1.1, 1, 0.1, 0.12, CREAM, FLAT);
  lamp(solid, glow, 0, 4.4, 1.1);
  for (const s of [-1, 1]) {
    glow.box(HOME, s * 0.5, 3.05, 1.5, 0.3, 0.16, 0.2, WARM, FLAT);
    lamp(solid, glow, s * 0.9, 2.1, 1.9, 0.75);
    guard(solid, s * 1.2, -4.2, s * 1.22, -2.2, 0.82, 2, 0.5, CREAM);
  }
  tires(solid, h.half, 0.55, [-2.4, 0]);
  wake(solid, 9, 2.6, 0.5, h);
};

/** A narrowboat: long, thin and low, a row of small lit windows, pots of plants on the roof, and smoke pipe at the front. */
const narrow: Shape = (solid, glow) => {
  const h = hull(solid, { len: 10.4, beam: 1.8, free: 0.62, bow: 0.4, stern: 0.2, transom: 0.7, turn: 0.8, deck: 0.4, side: TAR, boot: DARK, cap: CREAM, floor: WOOD, rake: 0.6 });
  cabin(solid, glow, 0, 0.4, 0, 1.4, 1.25, 7.2, { fore: 1, side: 7, aft: 0, wall: STEEL, roof: PALE, high: 0.42, from: 0.6 });
  /* A painted panel under each window, and a rail along the roof. */
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) solid.box(HOME, s * 0.72, 0.76, -2.6 + k * 1.75, 0.03, 0.24, 1.4, CREAM, FLAT);
    rod(solid, P(s * 0.62, 1.84, -3.4), P(s * 0.62, 1.84, 3.4), 0.05, CREAM);
  }
  /* On the roof: a pole, a plank, pots, wood for the stove and a bicycle's worth of odds and ends. */
  rod(solid, P(-0.3, 1.84, -2.8), P(-0.3, 1.84, 2.4), 0.07, WOOD);
  solid.box(HOME, 0.3, 1.8, 1.5, 0.3, 0.06, 2.4, WOOD, FLAT);
  for (const z of [-2.6, -2, -1.4]) {
    solid.box(HOME, 0.28, 1.88, z, 0.3, 0.22, 0.3, CREAM);
    solid.box(sub(HOME, 0.28, 0, z, 0.6), 0, 2.12, 0, 0.36, 0.3, 0.36, DARK, FLAT);
  }
  for (let k = 0; k < 5; k++) solid.box(HOME, 0.18 + (k % 3) * 0.16, 1.84 + (k > 2 ? 0.13 : 0), -0.5, 0.13, 0.13, 0.6, k % 2 ? WOOD : DECK, FLAT);
  post(solid, 0.3, 1.75, 2.95, 0.13, 0.75, TAR);
  post(solid, 0.3, 2.42, 2.95, 0.18, 0.08, CREAM);
  /* The stern: double doors, a tiller with a bend in it, and the one who holds it. */
  for (const s of [-1, 1]) solid.box(HOME, s * 0.28, 1.05, -3.63, 0.5, 1, 0.05, CREAM);
  rod(solid, P(0, 0.6, -5.15), P(0, 1.45, -5), 0.08, TAR);
  rod(solid, P(0, 1.45, -5), P(0, 1.5, -4.1), 0.07, CREAM);
  sailor(solid, 0.3, 0.42, -4.35, PALE);
  lamp(solid, glow, 0, 1.5, 3.9, 1.2);
  solid.box(HOME, 0, 1.05, 3.9, 0.06, 0.8, 0.06, TAR, FLAT);
  lamp(solid, glow, 0, h.top(-5) + 0.25, -5.1);
  wake(solid, 10.4, 1.6, 0.7, h);
};

/** A small tanker: round-topped tanks in a row under a walkway, pipes, a derrick for the hose, and a house at the stern. */
const tanker: Shape = (solid, glow) => {
  const h = hull(solid, { len: 11, beam: 2.8, free: 0.7, bow: 0.95, stern: 0.45, transom: 0.7, turn: 0.72, deck: 0.62, side: PALE, boot: DARK, cap: DARK, floor: STEEL, band: DARK, rake: 0.8 });
  for (let k = 0; k < 4; k++) {
    const z = 2.9 - k * 1.55;
    /* A tank lying across the hull. Four slabs through one line make it round. */
    for (let a = 0; a < 4; a++) solid.box(ramp(HOME, 0, 0.98, z, (a * Math.PI) / 4), 0, 0, 0, 2.3 - a * 0.02, 1.3, 0.54, k % 2 ? CREAM : PALE, FLAT);
    for (const x of [-0.75, 0.75]) solid.box(HOME, x, 1.05, z, 0.1, 1.32, 1.36, STEEL, FLAT);
    solid.box(HOME, 0.42, 1.72, z, 0.36, 0.2, 0.36, DARK);
  }
  /* The walkway over the tanks. */
  solid.box(HOME, 0, 1.98, 0.6, 0.5, 0.06, 6.6, WOOD, FLAT);
  for (let k = 0; k < 5; k++) solid.box(HOME, 0, 1.3, -2.5 + k * 1.55, 0.36, 1.32, 0.07, STEEL, FLAT);
  guard(solid, -0.25, -2.6, -0.25, 3.8, 2, 6, 0.42, CREAM);
  for (const x of [-1.2, 1.2]) rod(solid, P(x, 0.85, -2.6), P(x, 0.85, 4), 0.1, CREAM);
  /* The derrick amidships. */
  solid.box(HOME, -0.55, 2.7, 0.55, 0.13, 3.6, 0.13, DARK, FLAT);
  rod(solid, P(-0.55, 2, 0.55), P(-0.35, 3.9, 2.9), 0.09, DARK);
  rod(solid, P(-0.55, 4.4, 0.55), P(-0.35, 3.9, 2.9), 0.03, STEEL);
  rod(solid, P(-0.35, 3.9, 2.9), P(-0.35, 2.4, 2.95), 0.05, TAR);
  cabin(solid, glow, 0, 0.62, -4, 2.1, 1.2, 1.9, { fore: 2, side: 3, aft: 3, roof: DARK });
  cabin(solid, glow, 0, 1.92, -3.8, 1.8, 1.05, 1.2, { fore: 4, side: 2, aft: 1, roof: DARK, high: 0.5, from: 0.36 });
  post(solid, 0, 1.9, -4.75, 0.3, 1.6, DARK);
  post(solid, 0, 2.9, -4.75, 0.33, 0.24, CREAM);
  solid.box(HOME, 0, 3.7, -3.8, 0.07, 1.3, 0.07, TAR, FLAT);
  lamp(solid, glow, 0, 4.4, -3.8);
  solid.box(HOME, 0, h.top(4.6) + 0.5, 4.7, 0.07, 1.4, 0.07, TAR, FLAT);
  lamp(solid, glow, 0, h.top(4.6) + 1.25, 4.7);
  for (const s of [-1, 1]) {
    lamp(solid, glow, s * 0.98, 2.2, -3.1, 0.75);
    post(solid, s * 0.4, 0.8, 4.2, 0.1, 0.4, TAR);
  }
  wake(solid, 11, 2.7, 1, h);
};

/* ------------------------------------------------------------- where they go */

/** A point on the water, `d` units along from the start of the rail and `out` to the right of it. It runs straight on past both ends. */
function spot(d: number, out: number) {
  const c = Math.min(LEN, Math.max(0, d));
  const p = curve.getPointAt(c / LEN);
  const t = curve.getTangentAt(c / LEN);
  const z = new THREE.Vector3(t.x, 0, t.z).normalize();
  p.addScaledVector(z, d - c).setY(WATER);
  return { p: p.add(new THREE.Vector3(-z.z * out, 0, z.x * out)), z };
}

/** The same as a patch to build on, level with the water. */
function moor(d: number, out: number, turn = 0): Frame {
  const { p, z } = spot(d, out);
  return sub({ o: p, x: new THREE.Vector3(-z.z, 0, z.x), y: HOME.y, z }, 0, 0, 0, turn);
}

/** A closed path over the water, cut into even steps so a boat keeps one speed all the way round. */
class Course {
  private at: THREE.Vector3[];
  readonly length: number;
  constructor(marks: [number, number][]) {
    const c = new THREE.CatmullRomCurve3(marks.map(([d, out]) => spot(d, out).p), true, "centripetal");
    c.arcLengthDivisions = marks.length * 12;
    this.length = c.getLength();
    const n = Math.round(this.length);
    this.at = c.getSpacedPoints(n).slice(0, n);
  }
  /** How far round the course the nearest point to a spot is. */
  near(d: number, out: number) {
    const { p } = spot(d, out);
    let best = 0;
    this.at.forEach((q, i) => {
      if (q.distanceToSquared(p) < this.at[best]!.distanceToSquared(p)) best = i;
    });
    return (best / this.at.length) * this.length;
  }
  /** The point `s` units round, on a smooth line through the steps, so the bow turns without a flick. */
  put(s: number, to: THREE.Vector3) {
    const n = this.at.length;
    const f = (((s / this.length) % 1) + 1) % 1;
    const i = Math.floor(f * n) % n;
    const k = f * n - Math.floor(f * n);
    const [a, b, c, d] = [this.at[(i + n - 1) % n]!, this.at[i]!, this.at[(i + 1) % n]!, this.at[(i + 2) % n]!];
    const mixed = (p: number, q: number, r: number, t: number) => 0.5 * (2 * q + (r - p) * k + (2 * p - 5 * q + 4 * r - t) * k * k + (3 * q - p - 3 * r + t) * k * k * k);
    return to.set(mixed(a.x, b.x, c.x, d.x), WATER, mixed(a.z, b.z, c.z, d.z));
  }
}

/** Half a circle across a lane, from the side a boat goes away on to the side it comes back on, or the other way round. */
const round = (d: number, mid: number, r: number, way: 1 | -1): [number, number][] => [0.25, 0.5, 0.75].map((k) => [d + way * r * Math.sin(k * Math.PI), mid + way * r * Math.cos(k * Math.PI)]);

/**
 * A course up one side of a lane and back down the other. Boats keep to the
 * right, so they go away on the side with the larger `out`. `lane` gives the two
 * sides at a distance along, since a few places come out into the lane and the
 * boats must stand off from them. `far` is how it turns at the far end.
 */
function there(d0: number, d1: number, lane: (d: number) => [number, number], far?: [number, number][]) {
  const marks: [number, number][] = [];
  const step = (d1 - d0) / Math.round((d1 - d0) / 9);
  for (let d = d0; d <= d1 + 0.01; d += step) marks.push([d, lane(d)[1]]);
  const turn = (d: number, way: 1 | -1) => {
    const [a, b] = lane(d);
    return round(d, (a + b) / 2, (b - a) / 2, way);
  };
  marks.push(...(far ?? turn(d1, 1)));
  for (let d = d1; d >= d0 - 0.01; d -= step) marks.push([d, lane(d)[0]]);
  marks.push(...turn(d0, -1));
  return new Course(marks);
}

const ease = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);

/** What marks a lane: a float with a tower on it, a can, or a cone, each with a lamp on top. */
function buoy(solid: Build, glow: Build, f: Frame, kind: number, body: string, band: string) {
  const eight = (y: number, r: number, h: number, color: string) => {
    for (const a of [0, Math.PI / 4]) solid.box(sub(f, 0, 0, 0, a), 0, y + a * 0.006, 0, r * 1.7, h, r * 1.7, color, FLAT);
  };
  if (kind === 0) {
    /* A round float, and a tower of four legs leaning in to the lamp. */
    eight(0.1, 0.55, 0.62, body);
    for (const s of [-1, 1]) {
      rod(solid, point(f, s * 0.42, 0.4, 0), point(f, s * 0.1, 1.8, 0), 0.09, band);
      rod(solid, point(f, 0, 0.4, s * 0.42), point(f, 0, 1.8, s * 0.1), 0.09, band);
    }
    solid.box(f, 0, 1.3, 0, 0.5, 0.42, 0.5, body, FLAT);
  } else if (kind === 1) {
    eight(0.45, 0.42, 1.3, body);
    eight(0.72, 0.445, 0.28, band);
    solid.box(f, 0, 1.45, 0, 0.14, 0.74, 0.14, band, FLAT);
  } else {
    eight(0.25, 0.5, 0.9, body);
    solid.box(f, 0, 0.95, 0, 0.56, 0.5, 0.56, band, FLAT);
    solid.box(f, 0, 1.5, 0, 0.26, 0.66, 0.26, body, FLAT);
  }
  glow.box(f, 0, 1.94, 0, 0.22, 0.24, 0.22, WARM, FLAT);
  solid.box(f, 0, 2.1, 0, 0.32, 0.07, 0.32, INK, FLAT);
}

export function harbor(site: Site) {
  const { solid, glow } = site;
  const swell = (t: number, k: number) => 0.03 * Math.sin(t * (0.9 + (k % 4) * 0.07) + k * 1.7) + 0.01 * Math.sin(t * 1.7 + k);

  /*
   * Seven courses, none of which touches another. All the boats on a course go at
   * one speed, so none ever catches the one ahead.
   * Each course is short and lies where the ride can see the water between the
   * places, so a boat that sails out of view is soon back in it.
   * On the left the ice at Glacwell comes out into the lane, and on the right a
   * pier of the bridge behind Dumbo does, so no course runs there.
   */
  const leftStart = there(28, 140, () => [-38, -32.1]);
  const leftDumbo = there(170, 262, (d) => {
    const k = ease(d, 160, 186);
    return [-38.5, -31.6 - 1.2 * k];
  });
  const leftFar = there(336, 484, (d) => {
    /* The left shore has a wharf that comes out here too. */
    const wharf = ease(d, 376, 394) * (1 - ease(d, 414, 432));
    return [-37.9 + 1.5 * wharf, -31.6];
  });
  /* This one runs out past the end of the line, down the open water under the sun, where the last stop looks. */
  const sunset = there(512, 594, (d) => {
    const k = ease(d, 548, 582);
    return [-37.9 - 12 * k, -31.6 - 11 * k];
  });
  const rightNear = there(64, 172, () => [32.1, 38]);
  const rightSide = (d: number): [number, number] => {
    const k = ease(d, 258, 276) * (1 - ease(d, 326, 344));
    /* The wharf on the right shore comes out here, so boats on that side hold in a little. */
    const wharf = ease(d, 334, 352) * (1 - ease(d, 394, 412));
    return [31.9 + 2.9 * k, 38.5 + 1.1 * k - 1.9 * wharf];
  };
  const rightMiddle = there(262, 388, rightSide);
  const rightEnd = there(404, 512, rightSide, [[521, 37], [531, 33], [541, 26], [547, 17], [544, 9], [537, 8], [530, 15], [522, 25]]);

  /** Puts a vessel on a course, starting at a place on it. */
  let n = 0;
  const launch = (shape: Shape, on: Course, d: number, out: number, speed: number) => {
    const s0 = on.near(d, out);
    const k = n++;
    site.mover(shape, (t, to) => {
      on.put(s0 + t * speed, to).y += swell(t, k);
    });
  };
  /* The first view takes in the left lane from 40 units on, over the top of the scoreboard, so the sloop with its tall sail is there. */
  launch(sloop, leftStart, 60, -38, 2.4);
  launch(tow, leftStart, 54, -32, 2.4);
  launch(fisher, leftStart, 124, -38, 2.4);
  launch(ferry, rightNear, 100, 31, 3);
  launch(rower, rightNear, 84, 38, 3);
  launch(fireboat, leftDumbo, 190, -33, 3);
  launch(coaster, leftFar, 352, -38, 2.8);
  launch(tanker, leftFar, 420, -32, 2.8);
  launch(schooner, sunset, 552, -33, 2.6);
  launch(pilot, sunset, 566, -45, 2.6);
  launch(taxi, rightEnd, 440, 38, 3);
  launch(narrow, rightMiddle, 370, 32, 3);
  /* The dredger stands on its legs off the corner of Dumbo and does not sail. Only the swell moves it. */
  const pit = spot(197, 35.5).p;
  site.mover(dredger, (t, to) => {
    to.copy(pit).y += swell(t, 9) * 0.4;
  });

  /*
   * The buoys. Both edges of both lanes are marked every 25 units, the outer edge
   * half a step behind the inner one. Each lane has a light right edge and a
   * dark left edge. None is laid where the ice, a wharf or the bridge has taken the water.
   */
  const paint = (d: number) => stops[Math.min(stops.length - 1, Math.max(0, Math.round((d / LEN) * (stops.length - 1))))]!;
  const taken = (d: number, out: number) => (Math.abs(out) < 35 ? (d > 160 && d < 350) || (out < 0 && d > 490 && d < 505) : (out > 0 && ((d > 226 && d < 338) || (d > 358 && d < 394))) || (out < 0 && ((d > 104 && d < 130) || (d > 248 && d < 275) || (d > 326 && d < 340) || (d > 355 && d < 364) || (d > 476 && d < 512))));
  for (const out of [-41.3, -29, 29, 41.3]) {
    const outer = Math.abs(out) > 35;
    for (let i = 0; i < 23; i++) {
      const d = -28 + i * 25 + (outer ? 12.5 : 0);
      if (d > 516 || taken(d, out)) continue;
      const c = paint(d);
      const light = outer === out > 0;
      buoy(solid, glow, moor(d, out, i * 0.7), i % 3 === (outer ? 1 : 0) ? 0 : light ? 2 : 1, light ? mix(c.horizon, c.accent, 0.45) : mix(c.top, c.horizon, 0.35), light ? mix(c.top, c.deep, 0.5) : CREAM);
    }
  }
  /* Mooring buoys: a low drum with a ring on it to tie up to, and a mark round its middle. */
  for (const [d, out] of [[34, 41.2], [147, 41.2], [204, -41.2], [428, 41.3], [438, -41.2], [455, 41.2]] as const) {
    const c = paint(d);
    const f = moor(d, out, d);
    for (const a of [0, Math.PI / 4]) {
      solid.box(sub(f, 0, 0, 0, a), 0, 0.14 + a * 0.006, 0, 1.15, 0.72, 1.15, mix(c.horizon, CREAM, 0.4), FLAT);
      solid.box(sub(f, 0, 0, 0, a), 0, 0.26 + a * 0.006, 0, 1.19, 0.16, 1.19, mix(c.top, c.deep, 0.5), FLAT);
    }
    for (const s of [-1, 1]) solid.box(f, s * 0.13, 0.66, 0, 0.06, 0.34, 0.06, INK, FLAT);
    solid.box(f, 0, 0.84, 0, 0.32, 0.06, 0.06, INK, FLAT);
  }
  wreck(solid, glow, moor(117, -41.7, 0), paint(117));
}

/** An old boat gone down at the edge of the lane: its ribs, a piece of its bow, a leaning mast, and the lit cage that warns the others off. */
function wreck(solid: Build, glow: Build, f: Frame, c: (typeof stops)[number]) {
  const wood = mix(c.top, c.horizon, 0.3);
  const pale = mix(c.top, c.horizon, 0.55);
  const lie = tilt(f, 0, 0, 0, 0.16);
  for (let k = 0; k < 8; k++) {
    const z = -4.2 + k * 0.95;
    const wide = 0.82 - Math.abs(k - 3) * 0.09;
    for (const s of [-1, 1]) {
      const tall = [1.5, 0.9, 1.7, 1.2, 0.7, 1.8, 1.4, 1.9][(k + (s > 0 ? 3 : 0)) % 8]!;
      rod(solid, point(lie, s * wide * 0.7, -0.6, z), point(lie, s * wide, tall * 0.55, z), 0.17, wood);
      rod(solid, point(lie, s * wide, tall * 0.55 - 0.05, z), point(lie, s * wide * 0.92, tall, z), 0.14, pale);
    }
  }
  /* A few boards still hold to the ribs. */
  for (const [s, y, a, b] of [[-1, 0.35, -4.3, -0.6], [-1, 0.68, -2.5, 1.1], [1, 0.3, -1.5, 2.6], [1, 0.6, 0.4, 2.7]] as const) rod(solid, point(lie, s * 0.98, y, a), point(lie, s * 0.9, y + 0.08, b), 0.24, wood);
  /* The bow stands clear of the water. */
  rod(solid, point(lie, 0, -0.6, 3), point(lie, 0, 2.7, 4.5), 0.24, pale);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) rod(solid, point(lie, s * 0.8, 0.1 + k * 0.42, 2.4), point(lie, s * 0.06, 0.45 + k * 0.5, 3.45 + k * 0.24), 0.3, k % 2 ? wood : pale);
  /* The mast, its yard hanging by one end, and a loose stay. */
  const top = point(lie, 0.2, 6.2, -2.6);
  rod(solid, point(lie, 0, -0.6, -0.4), top, 0.2, wood);
  rod(solid, point(lie, -0.55, 4.9, -2), point(lie, 0.75, 3.5, -1.9), 0.11, wood);
  rod(solid, top, point(lie, 0, 2.5, 4.4), 0.03, pale);
  rod(solid, top, point(lie, -0.8, 0.4, -4.2), 0.03, pale);
  buoy(solid, glow, sub(f, 0.1, 0, 7), 0, mix(c.horizon, c.accent, 0.45), mix(c.top, c.deep, 0.5));
}
