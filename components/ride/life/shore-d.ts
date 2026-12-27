import * as THREE from "three";
import { along, stops, WATER } from "@/lib/ride";
import { Build, dice, FLAT, frame, GLASS, mix, PLAIN, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { CREAM, HALF, HOME, INK, rod, WARM, type Site } from "../parts";

/** A spot in a patch: right, up, along. */
type Spot = [number, number, number];

/** The colors of one end of the waterfront, all mixed from its level's four. */
type Tint = { wall: string; stone: string; pale: string; dark: string; iron: string; steel: string; roof: string; wood: string; plank: string; paint: string; bright: string; wet: string };
const tint = (i: number): Tint => {
  const c = stops[i]!;
  return {
    wall: mix(mix(c.top, c.horizon, 0.6), CREAM, 0.5),
    stone: mix(mix(c.top, c.horizon, 0.45), CREAM, 0.22),
    pale: mix(c.horizon, CREAM, 0.75),
    dark: mix(c.deep, c.top, 0.5),
    iron: mix(c.deep, c.top, 0.8),
    steel: mix(c.top, c.horizon, 0.45),
    roof: mix(c.top, c.horizon, 0.24),
    wood: mix(c.deep, c.horizon, 0.22),
    plank: mix(mix(c.top, c.horizon, 0.45), CREAM, 0.12),
    paint: mix(c.horizon, c.top, 0.08),
    bright: c.accent,
    wet: mix(c.deep, c.horizon, 0.1),
  };
};

/** A patch on the water, d units past a stop and out to the side of the rail. */
const sea = (stop: number, d: number, out: number, turn = 0): Frame => {
  const f = frame(along(stop, d), out, 0, turn);
  f.o.y = WATER;
  return f;
};
/** A straight bar between two spots of a patch. */
const bar = (b: Build, F: Frame, p: Spot, q: Spot, t: number, color: string) => rod(b, point(F, ...p), point(F, ...q), t, color);
/** A round thing with 2n sides, made of n slabs through one middle. */
const round = (b: Build, F: Frame, y: number, r: number, h: number, color: string, n = 6, kind = FLAT) => {
  for (let k = 0; k < n; k++) b.box(sub(F, 0, 0, 0, (k * Math.PI) / n), 0, y, 0, r * 2, h, 2 * r * Math.tan(Math.PI / (2 * n)), color, kind);
};
/** A patch turned about its middle so that x points out from it at an angle and z runs round the circle. */
const spoke = (F: Frame, a: number): Frame => sub(F, 0, 0, 0, -a);
/** An iron railing between two spots: a top bar, a middle bar and posts. */
const railing = (b: Build, F: Frame, p: Spot, q: Spot, n: number, color: string, h = 1.1) => {
  for (const y of [h, h * 0.5]) bar(b, F, [p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], 0.09, color);
  for (let k = 0; k <= n; k++) {
    const s = k / n;
    b.box(F, p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s + h / 2, p[2] + (q[2] - p[2]) * s, 0.11, h, 0.11, color, FLAT);
  }
};
/** A string of bulbs big enough to see from the ride, hung between two spots. */
const garland = (site: Site, F: Frame, p: Spot, q: Spot, sag: number, n: number, wire: string, size = 0.3) => {
  const at = (k: number): Spot => {
    const t = k / n;
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t];
  };
  for (let k = 0; k < n; k++) {
    bar(site.solid, F, at(k), at(k + 1), 0.06, wire);
    if (k) site.glow.box(F, at(k)[0], at(k)[1] - 0.17, at(k)[2], size, size, size, WARM, FLAT);
  }
};
/** A promenade lamp: a fluted post on a foot, two arms and three globes. */
const lamp = (site: Site, F: Frame, x: number, y: number, z: number, h: number, t: Tint, heads = 3) => {
  const { solid, glow } = site;
  solid.box(F, x, y + 0.4, z, 0.6, 0.8, 0.6, t.dark);
  solid.box(F, x, y + h / 2, z, 0.2, h, 0.2, t.iron, FLAT);
  if (heads > 1) solid.box(F, x, y + h - 0.7, z, 0.14, 0.14, 2, t.iron, FLAT);
  for (let k = 0; k < heads; k++) {
    const e = heads > 1 ? k - 1 : 0;
    const top = y + h + (e ? -0.3 : 0.25);
    glow.box(F, x, top, z + e, 0.5, 0.55, 0.5, WARM, FLAT);
    solid.box(F, x, top + 0.34, z + e, 0.6, 0.12, 0.6, t.dark, FLAT);
  }
};
/** A window seen from far off: glass, a sill and a lintel, and one cross of bars. P is on the wall with z going into it. */
const light = (site: Site, P: Frame, x: number, y: number, w: number, h: number, on: boolean, t: Tint, seed: number) => {
  (on ? site.glow : site.solid).box(P, x, y, -0.04, w, h, 0.08, on ? WARM : t.dark, GLASS, seed);
  site.solid.box(P, x, y - h / 2 - 0.09, -0.12, w + 0.4, 0.18, 0.24, t.pale);
  site.solid.box(P, x, y + h / 2 + 0.11, -0.1, w + 0.4, 0.22, 0.2, t.pale);
  site.solid.box(P, x, y, -0.1, 0.1, h, 0.08, t.iron, FLAT);
  site.solid.box(P, x, y + h * 0.14, -0.11, w, 0.1, 0.08, t.iron, FLAT);
};
/** A hipped roof with four true slopes. Each slope is laid in lapped courses, the corners are capped, and a board closes it underneath. */
const hipped = (b: Build, F: Frame, y: number, w: number, d: number, h: number, n: number, color: string, alt = color, trim = alt) => {
  const run = Math.min(w, d) * 0.47;
  const pitch = Math.atan2(h, run);
  const long = Math.hypot(run, h) / n + 0.08;
  b.box(F, 0, y + 0.02, 0, w - 0.06, 0.14, d - 0.06, trim);
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    const c = k % 2 ? alt : color;
    /* Its ends stop a little short of the corner at the top, so they stay under the cap. */
    const v = u + 0.1 / n;
    /* A course lies a little flatter than the slope, so its lower edge stands proud of the one below. */
    for (const s of [-1, 1]) {
      b.box(ramp(F, 0, y + u * h, s * (d / 2 - run * u), s * (pitch - 0.05)), 0, 0, 0, w - 2 * run * v, 0.12, long, c);
      b.box(tilt(F, s * (w / 2 - run * u), y + u * h, 0, -s * (pitch - 0.05)), 0, 0, 0, long, 0.12, d - 2 * run * v, c);
    }
  }
  /* A cap is a flat board down each hip, as wide as one course steps in, so the square ends of the courses finish under it. */
  const cap = Math.max(0.2, (h / n) * 0.36);
  const wide = Math.min(0.85, Math.max(cap, (run / n) * 0.8));
  const hip = Math.hypot(run * Math.SQRT2, h) + 0.1;
  for (let k = 0; k < 4; k++) {
    const [p, q] = [k % 2 ? 1 : -1, k > 1 ? 1 : -1];
    const C = sub(F, p * (w / 2 - run / 2), y + h / 2, q * (d / 2 - run / 2), Math.atan2(-p, -q));
    b.box(ramp(C, 0, 0, 0, -Math.atan2(h, run * Math.SQRT2)), 0, 0.09, 0, wide, 0.2, hip, trim, FLAT);
  }
  b.box(F, 0, y + h + 0.06, 0, w - 2 * run + cap, cap, d - 2 * run + cap, trim, FLAT);
};
/** One tier of a round wall or roof that narrows as it rises: flat staves set edge to edge, each leaning in. */
const staves = (b: Build, F: Frame, y0: number, r0: number, y1: number, r1: number, n: number, color: (k: number) => string, kind = FLAT) => {
  const lean = Math.atan2(r0 - r1, y1 - y0);
  for (let k = 0; k < n; k++) b.box(tilt(spoke(F, (k / n) * Math.PI * 2), (r0 + r1) / 2, (y0 + y1) / 2, 0, lean), -0.12, 0, 0, 0.24, Math.hypot(r0 - r1, y1 - y0) + 0.03, 2 * Math.max(r0, r1) * Math.tan(Math.PI / n), color(k), kind);
};
/** The same, for a tier that narrows fast. Each side is two boards, one laid along each of its slanting edges, so no corner sticks out past the next side. */
const gores = (b: Build, F: Frame, y0: number, r0: number, y1: number, r1: number, n: number, color: (k: number) => string) => {
  const wide = Math.tan(Math.PI / n);
  const long = Math.hypot(r0 - r1, y1 - y0);
  const slant = Math.atan2((r0 - r1) * wide, long);
  for (let k = 0; k < n; k++) {
    const P = tilt(spoke(F, (k / n) * Math.PI * 2), (r0 + r1) / 2, (y0 + y1) / 2, 0, Math.atan2(r0 - r1, y1 - y0));
    for (const s of [-1, 1]) b.box(ramp(P, 0, 0, (s * (r0 + r1) * wide) / 2, -s * slant), -0.1, 0, (-s * (r0 * wide + 0.03)) / 2, 0.2, long / Math.cos(slant), r0 * wide + 0.03, color(k), FLAT);
  }
};
/** A pitched roof over a hut: a square stood on its corner fills both gables, two slopes lie on it, and a cap runs along the ridge. `y` is the top of the walls. */
const gabled = (b: Build, F: Frame, y: number, w: number, d: number, wall: string, roof: string, trim: string) => {
  const half = w / 2 + 0.28;
  b.box(tilt(F, 0, y, 0, HALF / 2), 0, 0, 0, w / Math.SQRT2 - 0.04, w / Math.SQRT2 - 0.04, d - 0.06, wall, FLAT);
  for (const s of [-1, 1]) b.box(tilt(F, (s * half) / 2, y + w / 2 - half / 2 + 0.07, 0, -s * (HALF / 2)), 0, 0, 0, half * Math.SQRT2, 0.12, d + 0.6, roof);
  b.box(F, 0, y + w / 2 + 0.13, 0, 0.2, 0.14, d + 0.68, trim, FLAT);
};
/** The trim on one gable of such a hut: a bargeboard down each slope and a finial where they meet. `s` is which end. */
const barge = (b: Build, F: Frame, y: number, w: number, d: number, s: number, color: string) => {
  const half = w / 2 + 0.28;
  const z = s * (d / 2 + 0.33);
  for (const e of [-1, 1]) b.box(tilt(F, (e * half) / 2, y + w / 2 - half / 2 - 0.05, z + e * 0.012, -e * (HALF / 2)), 0, 0, 0, half * Math.SQRT2 + 0.06, 0.3, 0.1, color, FLAT);
  b.box(F, 0, y + w / 2 + 0.2, z + s * 0.05, 0.14, 1.1, 0.14, color, FLAT);
};
/** A timber pier on rows of braced piles. x runs across it and z along it. */
const jetty = (site: Site, F: Frame, w: number, len: number, top: number, t: Tint, step = 5) => {
  const { solid } = site;
  solid.box(F, 0, top - 0.15, 0, w, 0.3, len, t.plank, PLANK);
  solid.box(F, 0, top - 0.55, 0, w - 0.5, 0.5, len - 0.5, t.wood);
  for (const s of [-1, 1]) solid.box(F, s * (w / 2 - 0.15), top + 0.12, 0, 0.3, 0.24, len, t.wood);
  const n = Math.max(2, Math.round(len / step));
  const m = Math.max(1, Math.round(w / step));
  for (let i = 0; i <= n; i++) {
    const z = -len / 2 + 0.6 + ((len - 1.2) * i) / n;
    for (let k = 0; k <= m; k++) solid.pile(F, -w / 2 + 0.6 + ((w - 1.2) * k) / m, z, 0.45, 0.45, top - 0.7, t.wood, FLAT);
    solid.box(F, 0, top - 1, z, w - 0.4, 0.4, 0.5, t.wood, FLAT);
    bar(solid, F, [-w / 2 + 0.6, top - 1, z], [w / 2 - 0.6, 0.3, z], 0.2, t.wet);
    bar(solid, F, [w / 2 - 0.6, top - 1, z], [-w / 2 + 0.6, 0.3, z], 0.2, t.wet);
  }
};

/** The big wheel. F is on the deck under its middle, and the wheel lies across x. */
function wheel(site: Site, F: Frame, R: number, t: Tint) {
  const { solid, glow } = site;
  const H = R + 3.2;
  const N = 32;
  const W = 1.5;
  const at = (a: number, r: number, z: number): Spot => [Math.cos(a) * r, H + Math.sin(a) * r, z];
  for (const z of [-W, W]) {
    for (const [r, n, th] of [[R, N, 0.42], [R - 2, N, 0.26], [R * 0.42, 12, 0.22]] as const)
      for (let k = 0; k < n; k++) bar(solid, F, at((k / n) * Math.PI * 2, r, z), at(((k + 1) / n) * Math.PI * 2, r, z), th, th > 0.3 ? t.pale : t.paint);
    /* The rim is a lattice: a zigzag between its two rings. */
    for (let k = 0; k < N; k++) bar(solid, F, at((k / N) * Math.PI * 2, k % 2 ? R : R - 2, z), at(((k + 1) / N) * Math.PI * 2, k % 2 ? R - 2 : R, z), 0.16, t.paint);
    for (let k = 0; k < 16; k++) bar(solid, F, at((k / 16) * Math.PI * 2, 1.2, z * 0.7), at((k / 16) * Math.PI * 2, R - 2, z), 0.24, t.pale);
    /* Bulbs round the rim, and along every fourth spoke. */
    for (let k = 0; k < 32; k++) glow.box(F, ...at(((k + 0.5) / 32) * Math.PI * 2, R + 0.05, z * 1.26), 0.42, 0.42, 0.2, k % 3 ? WARM : t.bright, FLAT);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      if (k % 4 === 0) for (let j = 1; j < 5; j++) glow.box(F, ...at(a, R * 0.42 + (j * (R * 0.58 - 2)) / 5, z * 1.16), 0.3, 0.3, 0.2, WARM, FLAT);
    }
  }
  /* A cabin hangs level at the end of every spoke: a tub, a lit band of glass, corner posts and a round roof. */
  for (let k = 0; k < 16; k++) {
    const C = sub(F, ...at(((k + 0.5) / 16) * Math.PI * 2, R, 0));
    const color = [t.paint, t.pale, t.bright][k % 3]!;
    solid.box(C, 0, 0, 0, 0.24, 0.24, W * 2 + 0.6, t.iron, FLAT);
    solid.box(C, 0, -0.55, 0, 0.16, 0.9, 0.16, t.iron, FLAT);
    solid.box(C, 0, -1, 0, 2, 0.26, 2, t.paint);
    glow.box(C, 0, -1.55, 0, 1.6, 0.88, 1.6, WARM, GLASS, k);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(C, a * 0.82, -1.55, b * 0.82, 0.16, 0.9, 0.16, color, FLAT);
    solid.box(C, 0, -2.4, 0, 1.9, 0.85, 1.9, color);
  }
  /* The axle, and a starburst of light on each face of it. */
  const A: Frame = { o: point(F, 0, H, 0), x: F.x, y: F.z, z: F.y };
  round(solid, A, 0, 1.1, 6.4, t.iron, 4);
  for (const s of [-1, 1]) {
    round(solid, A, s * 3.3, 1.7, 0.4, t.paint, 5);
    round(glow, A, s * 3.55, 0.9, 0.2, t.bright, 5);
  }
  /* Two A-frames carry it, one on each side, tied across at three heights. A leg is two slim posts that draw together as they rise, laced to each other. */
  for (const z of [-1, 1]) {
    const leg = (s: number, y: number, e = 0): Spot => [s * (0.5 + 10.5 * (1 - y / H)) + e * (0.3 + 0.5 * (1 - y / H)), y, z * (3 + 2.6 * (1 - y / H))];
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) bar(solid, F, leg(s, 0, e), leg(s, H, e), 0.32, t.pale);
      for (let k = 0; k < 11; k++) bar(solid, F, leg(s, (H * (k + 0.4)) / 11.4, k % 2 ? 1 : -1), leg(s, (H * (k + 1.4)) / 11.4, k % 2 ? -1 : 1), 0.15, t.paint);
      solid.box(F, s * 11, 0.45, z * 5.6, 2.4, 0.9, 2, t.stone, STONE);
      for (let k = 1; k < 6; k++) glow.box(F, leg(s, (H * k) / 6, s)[0], (H * k) / 6, leg(s, (H * k) / 6)[2] + z * 0.24, 0.34, 0.34, 0.14, WARM, FLAT);
    }
    for (const u of [0.28, 0.56, 0.78]) bar(solid, F, leg(-1, H * u, -1), leg(1, H * u, 1), 0.3, t.paint);
    bar(solid, F, leg(-1, H * 0.28), leg(1, H * 0.56), 0.18, t.paint);
    bar(solid, F, leg(1, H * 0.28), leg(-1, H * 0.56), 0.18, t.paint);
  }
  /* The platform people board from, with a ticket booth. */
  solid.box(F, 0, 0.35, 0, 7, 0.7, 5, t.stone);
  for (const s of [-1, 1]) railing(solid, F, [-3.4, 0.7, s * 2.4], [3.4, 0.7, s * 2.4], 6, t.pale);
}

/** A helter-skelter: a slim boarded tower with a slide wound round it, and a bell-shaped tent of a roof. It is kept shorter than the wheel beside it. */
function helter(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const TALL = 15;
  const wide = (y: number) => 3.5 - (y / TALL) * 1.2;
  const stripe = (k: number) => (k % 2 ? t.paint : CREAM);
  round(solid, F, 0.5, 5.4, 1, t.stone, 6);
  /* The wall is boards from foot to top, painted in turn, with three iron hoops round it. */
  gores(solid, F, 1, wide(0), 1 + TALL, wide(TALL), 12, stripe);
  for (let k = 0; k < 3; k++) {
    const a = (k * TALL) / 3;
    round(solid, F, 1.12 + a, wide(a) + 0.12, 0.24, t.iron, 6);
  }
  /* The slide: a thin floor, a low wall with a pale lip along it, and an iron bracket under every third length. */
  const turns = 2.75;
  const m = 42;
  const from = -HALF + 0.55;
  for (let k = 0; k < m; k++) {
    const u = (k + 0.5) / m;
    const y = 1.5 + u * (TALL - 1.7);
    const r = wide(y) + 0.85;
    const S = spoke(F, from + u * turns * Math.PI * 2);
    const len = ((r + 0.75) * turns * Math.PI * 2) / m;
    const rise = (TALL - 1.7) / m;
    const P = ramp(S, r, y, 0, -Math.atan2(rise, (r * turns * Math.PI * 2) / m));
    const long = Math.hypot(len, rise) + 0.06;
    solid.box(P, 0, 0, 0, 1.5, 0.1, long, t.bright, FLAT);
    solid.box(P, 0.75, 0.32, 0, 0.1, 0.7, long, t.paint, FLAT);
    solid.box(P, 0.75, 0.72, 0, 0.2, 0.12, long, CREAM, FLAT);
    if (k % 2) glow.box(P, 0.75, 0.9, 0, 0.26, 0.26, 0.26, WARM, FLAT);
    if (k % 3 === 0) bar(solid, S, [r - 0.9, y - 1.3, 0], [r + 0.6, y - 0.08, 0], 0.14, t.iron);
  }
  /* The room at the top: a balcony on brackets, an open lantern of posts, and the roof. */
  const T = 1 + TALL;
  round(solid, F, T + 0.1, 3.2, 0.24, t.iron, 6);
  round(glow, F, T + 1.45, 1.4, 2.4, WARM, 6);
  for (let k = 0; k < 12; k++) {
    const S = spoke(F, (k / 12) * Math.PI * 2);
    solid.box(S, 3.05, T + 0.72, 0, 0.1, 1, 0.1, CREAM, FLAT);
    solid.box(S, 3.05, T + 1.22, 0, 0.12, 0.1, 1.66, CREAM, FLAT);
    bar(solid, S, [2.2, T - 1.3, 0], [3.05, T, 0], 0.14, t.iron);
    if (k % 2) solid.box(S, 2.1, T + 1.5, 0, 0.2, 2.7, 0.2, CREAM, FLAT);
    glow.box(S, 3.2, T + 2.66, 0, 0.26, 0.26, 0.26, WARM, FLAT);
  }
  round(solid, F, T + 2.86, 3.2, 0.14, t.iron, 6);
  for (const [y0, r0, y1, r1] of [[2.9, 3.6, 4.1, 1.95], [4.1, 1.95, 6.6, 0.75]] as const) {
    gores(solid, F, T + y0, r0, T + y1, r1, 12, () => t.paint);
    /* Pale seams run down every other joint. */
    for (let k = 0; k < 6; k++) bar(solid, spoke(F, ((k + 0.25) / 6) * Math.PI * 2), [r0 * 1.03, T + y0, 0], [r1 * 1.03, T + y1, 0], 0.13, CREAM);
  }
  round(solid, F, T + 6.62, 0.86, 0.2, CREAM, 6);
  round(solid, F, T + 6.95, 0.42, 0.5, t.bright, 3);
  solid.box(F, 0, T + 8, 0, 0.1, 1.8, 0.1, t.iron, FLAT);
  solid.box(F, 0.6, T + 8.55, 0, 1.1, 0.6, 0.06, t.bright, FLAT);
  /* The door, under a little roof of its own, on the side the ride comes from. */
  const D = sub(F, 0, 1, -3.45);
  solid.box(D, 0, 1.3, 0.1, 2, 2.6, 0.5, t.pale);
  glow.box(D, 0, 1.15, -0.18, 1.2, 2.1, 0.08, WARM, GLASS, 3);
  solid.box(ramp(D, 0, 2.75, -0.5, -0.4), 0, 0, 0, 2.6, 0.14, 1.4, t.paint);
}

/** A kiosk: a striped counter, a lit hatch, a scalloped awning and a stepped roof. Its hatch looks back down z. */
function kiosk(site: Site, F: Frame, t: Tint, k: number) {
  const { solid, glow } = site;
  const color = [t.paint, t.bright, t.steel][k % 3]!;
  solid.box(F, 0, 1.6, 0.1, 3.2, 3.2, 2.8, t.wall);
  for (let j = 0; j < 5; j++) solid.box(F, -1.28 + j * 0.64, 0.6, -1.36, 0.64, 1.2, 0.12, j % 2 ? CREAM : color, FLAT);
  solid.box(F, 0, 1.26, -1.5, 3.4, 0.14, 0.5, t.wood);
  glow.box(F, 0, 2, -1.33, 2.7, 1.3, 0.06, WARM, GLASS, k * 7);
  for (let j = 0; j < 5; j++) solid.box(ramp(F, -1.4 + j * 0.7, 2.75, -1.75, -0.45), 0, 0, 0, 0.7, 0.1, 1.2, j % 2 ? CREAM : color, FLAT);
  hipped(solid, F, 3.2, 3.8, 3.4, 1.5, 2, color, mix(color, t.dark, 0.2), mix(color, t.dark, 0.1));
  glow.box(F, 0, 4.95, 0, 0.4, 0.5, 0.4, WARM, FLAT);
}

/** The amusement pier. x runs along it, out from the shore toward the rail, so its near end is at +x. */
function funfair(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const Y = 4;
  const [W, L] = [21, 48];
  jetty(site, sub(F, 0, 0, 0, HALF), W, L, Y, t, 6);
  /* The wheel stands toward the rail, where the ride at stop 6 sees it whole beside the sun. The helter-skelter is behind it, just inside the gate. */
  const D = sub(F, 0, Y, 0);
  wheel(site, sub(D, 6.2, 0, 0.5), 15, t);
  helter(site, sub(D, -14.8, 0, 0), t);
  for (const [k, x] of [-20.6, -6.6, 18.5].entries()) kiosk(site, sub(D, x, 0, -7.4), t, k);
  for (const [k, x] of [-20.6].entries()) kiosk(site, sub(D, x, 0, 8, Math.PI), t, k + 1);
  /* The way in from the shore: two towers and a lit arch between them. */
  const G = sub(D, -22.4, 0, 0, HALF);
  for (const s of [-1, 1]) {
    solid.box(G, s * 4.4, 3, 0, 1.8, 6, 1.8, t.wall);
    solid.box(G, s * 4.4, 6.2, 0, 2.3, 0.4, 2.3, t.paint);
    hipped(solid, sub(G, s * 4.4, 0, 0), 6.4, 2.3, 2.3, 1.8, 3, t.paint, mix(t.paint, t.dark, 0.2));
  }
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * Math.PI;
    const S = tilt(G, Math.cos(a) * 3.9, 4.6 + Math.sin(a) * 3.4, 0, a);
    solid.box(S, 0, 0, 0, 0.7, 1.15, 1, k % 2 ? t.bright : t.paint, FLAT);
    glow.box(S, 0, 0, -0.56, 0.36, 0.36, 0.1, WARM, FLAT);
  }
  /* Railings along the edges, lamps, and bulbs strung from lamp to lamp. */
  for (const s of [-1, 1]) {
    const z = s * (W / 2 - 0.4);
    railing(solid, D, [-L / 2 + 0.4, 0.1, z], [L / 2 - 0.4, 0.1, z], 10, t.pale);
    const xs = [-22, -13, -4, 5, 14, 23];
    xs.forEach((x, k) => {
      lamp(site, D, x, 0, z - s * 0.6, 5, t, 1);
      if (k) garland(site, D, [xs[k - 1]!, 5, z - s * 0.6], [x, 5, z - s * 0.6], 0.9, 4, t.iron);
    });
  }
  railing(solid, D, [L / 2 - 0.4, 0.1, -W / 2 + 0.4], [L / 2 - 0.4, 0.1, W / 2 - 0.4], 6, t.pale);
  garland(site, D, [-8.9, 5, -W / 2 + 1], [-8.9, 5, W / 2 - 1], 0.6, 7, t.iron);
  /* Benches at the end of the pier, to watch the harbor from. */
  for (const z of [-2.4, 2.4]) {
    solid.box(D, 22, 0.55, z, 0.8, 0.14, 2.4, t.pale, PLANK);
    solid.box(D, 22, 0.27, z, 0.3, 0.5, 1.8, t.iron, FLAT);
  }
}

/** The shape of the timber coaster, as a loop on the map with a height at every point. `s` runs 0 to 1 round it. */
const LEG = 37;
const BEND = 11.5;
const ROUND = 2 * LEG + 2 * Math.PI * BEND;
/** How high the track is at a distance round the loop: up the lift hill, over the top, then smaller and smaller hills. */
const HILLS: [number, number][] = [[0, 7], [39, 29], [43, 29.4], [64, 8], [80, 19.5], [94, 6.5], [107, 14.5], [120, 6], [131, 10], [ROUND - 4, 7], [ROUND, 7]];
const course = (s: number): Spot => {
  const l = (((s % 1) + 1) % 1) * ROUND;
  let x = -BEND;
  let z = l - LEG / 2;
  const arc = Math.PI * BEND;
  if (l > LEG && l <= LEG + arc) {
    const a = Math.PI - (l - LEG) / BEND;
    x = Math.cos(a) * BEND;
    z = LEG / 2 + Math.sin(a) * BEND;
  } else if (l > LEG + arc && l <= 2 * LEG + arc) {
    x = BEND;
    z = LEG / 2 - (l - LEG - arc);
  } else if (l > 2 * LEG + arc) {
    const a = -(l - 2 * LEG - arc) / BEND;
    x = Math.cos(a) * BEND;
    z = -LEG / 2 + Math.sin(a) * BEND;
  }
  let i = 0;
  while (i < HILLS.length - 2 && l > HILLS[i + 1]![0]) i++;
  const [a, b] = [HILLS[i]!, HILLS[i + 1]!];
  const u = (l - a[0]) / (b[0] - a[0]);
  /* The lift is a straight climb with soft ends. Every other stretch swells like a wave. */
  const soft = (1 - Math.cos(Math.PI * u)) / 2;
  return [x, a[1] + (b[1] - a[1]) * (i ? soft : u * 0.75 + soft * 0.25), z];
};

/**
 * Lets a moving thing tip its nose up and down. The scene only turns a mover to
 * left and right, so this keeps hold of the mover's two shapes and turns their
 * corners itself. It always starts from the level shape, so nothing drifts.
 */
const tipper = () => {
  const held: { g: THREE.BufferGeometry; pos: THREE.BufferAttribute; nor: THREE.BufferAttribute }[] = [];
  const v = new THREE.Vector3();
  const across = new THREE.Vector3(1, 0, 0);
  return {
    hold(b: Build) {
      const make = b.geometry.bind(b);
      b.geometry = () => {
        const g = make();
        held.push({ g, pos: g.attributes.position!.clone() as THREE.BufferAttribute, nor: g.attributes.normal!.clone() as THREE.BufferAttribute });
        return g;
      };
    },
    tip(angle: number) {
      for (const { g, pos, nor } of held)
        for (const [from, to] of [[pos, g.attributes.position!], [nor, g.attributes.normal!]] as const) {
          for (let i = 0; i < from.count; i++) {
            v.fromBufferAttribute(from, i).applyAxisAngle(across, angle);
            to.setXYZ(i, v.x, v.y, v.z);
          }
          to.needsUpdate = true;
        }
    },
  };
};

/** The timber coaster: a forest of braced trestles under a loop of track, with one lift hill along the side the ride sees. */
function coaster(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const N = 46;
  const wood = mix(t.pale, t.plank, 0.35);
  const brace = mix(t.pale, t.steel, 0.6);
  const patch = (s: number): Frame => {
    const p = course(s - 0.003);
    const q = course(s + 0.003);
    const c = course(s);
    return sub(F, c[0], 0, c[2], Math.atan2(q[0] - p[0], q[2] - p[2]));
  };
  const STEP = 7.2;
  const spread = (y: number, top: number) => 1.1 + (top - y) * 0.09;
  let before: { B: Frame; h: number } | null = null;
  for (let k = 0; k <= N; k++) {
    const s = k / N;
    const h = course(s)[1];
    const B = patch(s);
    const under = h - 0.5;
    if (k < N) {
      /* A bent: two legs that lean together, tied across at every level, with one long brace in each bay. */
      for (const e of [-1, 1]) {
        bar(solid, B, [e * spread(-0.8, under), -0.8, 0], [e * 1.1, under, 0], 0.36, wood);
      }
      solid.box(B, 0, under, 0, 2.9, 0.34, 0.4, wood, FLAT);
      for (let y = 2.5, j = k; y < under; y += STEP, j++) {
        const [a, b] = [y, Math.min(under, y + STEP)];
        solid.box(B, 0, y, 0, spread(y, under) * 2 + 0.3, 0.26, 0.24, brace, FLAT);
        const e = j % 2 ? 1 : -1;
        bar(solid, B, [-e * spread(a, under), a, 0], [e * spread(b, under), b, 0], 0.18, brace);
      }
    }
    if (before) {
      const A = before.B;
      const g = before.h;
      const join = (x: number, y0: number, y1: number, th: number, color: string) => rod(solid, point(A, x, y0, 0), point(B, x, y1, 0), th, color);
      /* The track: two rails on stringers, ties between them, and a handrail along the walkway. */
      for (const x of [-0.75, 0.75]) join(x, g, h, 0.26, t.paint);
      join(1.35, g + 0.85, h + 0.85, 0.1, t.pale);
      solid.box(B, 1.35, h + 0.15, 0, 0.1, 1.4, 0.1, t.pale, FLAT);
      for (const u of [0.25, 0.75]) {
        const C = patch((k - 1 + u) / N);
        solid.box(C, 0, course((k - 1 + u) / N)[1] - 0.26, 0, 2.7, 0.16, 0.4, wood, FLAT);
      }
      /* Long timbers tie each bent to the next on the outer side, level by level, with a brace in every other bay. */
      const low = Math.min(g, h) - 0.6;
      for (let y = 2.5, j = 0; y < low; y += STEP, j++) {
        rod(solid, point(A, spread(y, g - 0.5) * (k % 2 ? 1 : -1), y, 0), point(B, spread(y, h - 0.5) * (k % 2 ? 1 : -1), y, 0), 0.22, brace);
        if ((j + k) % 2) rod(solid, point(A, -spread(y, g - 0.5), y, 0), point(B, -spread(Math.min(low, y + STEP), h - 0.5), Math.min(low, y + STEP), 0), 0.16, brace);
      }
      /* Bulbs mark the line of the track. */
      const C = patch((k - 0.5) / N);
      glow.box(C, -1.5, course((k - 0.5) / N)[1] + 0.15, 0, 0.42, 0.42, 0.42, k % 2 ? WARM : t.bright, FLAT);
    }
    before = { B, h };
  }
  /* The station, at the foot of the lift: a deck beside the track, a roof on posts, and flags. */
  const S = sub(F, -BEND, 0, -LEG / 2 + 3);
  for (const e of [-1, 1]) {
    solid.box(S, e * 3, 6.7, 0, 2.6, 0.4, 11, t.plank, PLANK);
    for (const z of [-5, 0, 5]) {
      solid.pile(S, e * 4, z, 0.4, 0.4, 11.2, wood, FLAT);
      solid.pile(S, e * 2, z, 0.4, 0.4, 6.5, wood, FLAT);
    }
    /* The roof is five lapped courses on each side, under standing ribs, with a board along the eave and up each gable. */
    const R = tilt(S, e * 2.6, 12.1, 0, -e * 0.42);
    for (let j = 0; j < 5; j++) solid.box(R, e * (-2.36 + j * 1.18), 0.16 - j * 0.07, 0, 1.24, 0.22, 12.6, j % 2 ? mix(t.paint, t.roof, 0.3) : t.paint);
    for (let j = 0; j < 5; j++) solid.box(R, 0, 0.2, -5 + j * 2.5, 5.7, 0.26, 0.16, mix(t.paint, t.roof, 0.6), FLAT);
    for (const z of [-6.36, 6.36]) solid.box(R, 0, 0, z, 6.1, 0.6, 0.16, CREAM);
    solid.box(R, e * 3.02, -0.2, 0, 0.16, 0.5, 12.88, CREAM);
    /* A valance of small boards hangs under the eave. */
    for (let j = 0; j < 13; j++) solid.box(S, e * 5.3, 10.72, -5.88 + j * 0.98, 0.08, j % 2 ? 0.5 : 0.8, 0.96, j % 2 ? t.bright : CREAM, FLAT);
    garland(site, S, [e * 4, 10.9, -5], [e * 4, 10.9, 5], 0.4, 8, t.iron);
  }
  solid.box(S, 0, 13.35, 0, 0.6, 0.34, 12.9, t.pale);
  for (const z of [-6, 6]) {
    solid.box(S, 0, 14.9, z, 0.14, 3, 0.14, t.iron, FLAT);
    solid.box(S, 0.8, 15.8, z, 1.5, 0.9, 0.08, t.bright, FLAT);
  }
  /* A flag over the top of the lift, on a pole stepped on the bent that stands there. */
  const T = sub(patch(13 / N), 0, course(13 / N)[1], 0);
  solid.box(T, -1.4, 2.2, 0, 0.18, 5.6, 0.18, t.iron, FLAT);
  solid.box(T, -0.3, 4.3, 0, 2, 1.2, 0.08, t.bright, FLAT);
  /* One train of three cars goes round without stopping, slow up the lift and quicker down. */
  const at = (time: number, back: number) => {
    /* Time is shared out round the loop so the climb takes nearly half of it. */
    const u = (((time / 46) % 1) + 1) % 1;
    const cut = 40 / ROUND;
    const s = u < 0.46 ? (u / 0.46) * cut : cut + ((u - 0.46) / 0.54) * (1 - cut);
    return s - back / ROUND;
  };
  for (let k = 0; k < 3; k++) {
    const lean = tipper();
    site.mover(
      (b, g) => {
        lean.hold(b);
        lean.hold(g);
        /* The nose is toward -z: a raised front board, then two seat backs. Only the lead car has a headlight. */
        b.box(HOME, 0, 0.5, 0, 1.5, 0.6, 2, k % 2 ? t.bright : t.paint);
        b.box(HOME, 0, 0.95, 0.8, 1.5, 0.7, 0.3, t.iron);
        for (const z of [0, -0.8]) b.box(HOME, 0, 0.95, z, 1.3, 0.6, 0.24, t.iron);
        b.box(HOME, 0, 0.2, 0, 1.2, 0.2, 1.4, t.iron, FLAT);
        if (!k) g.box(HOME, 0, 0.55, 1.03, 0.8, 0.3, 0.1, WARM, FLAT);
        else g.box(HOME, 0, 0.35, 0, 1.56, 0.1, 1.8, WARM, FLAT);
      },
      (time, to) => {
        const s = at(time, k * 2.4);
        /* The car lies along the track under its two axles. */
        const back = course(s - 0.8 / ROUND);
        const front = course(s + 0.8 / ROUND);
        lean.tip(Math.atan2(front[1] - back[1], Math.hypot(front[0] - back[0], front[2] - back[2])));
        to.copy(point(F, ...course(s)));
      },
    );
  }
}

/** A moored boat, bow toward +z. A boat with a mast is a yacht with its sail furled along the boom. Without one it is a motor launch. */
function boat(site: Site, F: Frame, l: number, mast: number, t: Tint, seed: number) {
  const { solid, glow } = site;
  const w = l * 0.29;
  const hull = [CREAM, t.paint, t.pale, t.iron, t.bright][seed % 5]!;
  const trim = seed % 5 === 3 ? CREAM : t.iron;
  solid.box(F, 0, 0.35, -l * 0.12, w, 1.3, l * 0.62, hull);
  solid.box(F, 0, 0.12, -l * 0.12, w + 0.06, 0.24, l * 0.63, trim, FLAT);
  /* The bow: two sides that come together, and the deck between them. */
  for (const s of [-1, 1]) solid.box(sub(F, s * w * 0.27, 0, l * 0.31, -s * 0.52), 0, 0.42, 0, w * 0.4, 1.3, l * 0.36, hull);
  /* The deck is scrubbed paler than the pontoons. A capping rail runs round it, and the well for the crew is a dark hollow at the stern. */
  solid.box(F, 0, 1.05, -l * 0.1, w * 0.92, 0.12, l * 0.66, mix(t.plank, CREAM, 0.4), PLANK);
  for (const s of [-1, 1]) {
    solid.box(F, s * (w / 2 - 0.05), 1.14, -l * 0.12, 0.14, 0.32, l * 0.62, trim, FLAT);
    solid.box(sub(F, s * w * 0.27, 0, l * 0.31, -s * 0.52), s * (w * 0.2 - 0.05), 1.16, 0, 0.16, 0.22, l * 0.34, trim, FLAT);
  }
  solid.box(F, 0, 1.13, -l * 0.27, w * 0.55, 0.06, l * 0.2, t.dark, FLAT);
  solid.box(F, 0, 1.45, l * 0.02, w * 0.62, 0.8, l * 0.3, CREAM);
  (seed % 3 ? glow : solid).box(F, 0, 1.52, l * 0.02, w * 0.64, 0.32, l * 0.24, seed % 3 ? WARM : t.dark, GLASS, seed);
  solid.box(F, 0, 1.92, l * 0.02, w * 0.72, 0.14, l * 0.34, seed % 2 ? CREAM : hull);
  if (!mast) {
    /* A launch has a wheelhouse with a raked windscreen, and a rail round the bow. */
    solid.box(F, 0, 2.5, -l * 0.04, w * 0.56, 0.14, l * 0.2, hull);
    solid.box(ramp(F, 0, 2.2, l * 0.07, 0.4), 0, 0, 0, w * 0.52, 0.6, 0.1, t.dark, GLASS, seed);
    for (const s of [-1, 1]) solid.box(F, s * w * 0.24, 2.2, -l * 0.12, 0.1, 0.5, 0.1, CREAM, FLAT);
    solid.box(F, 0, 1.6, l * 0.4, 0.08, 1, 0.08, CREAM, FLAT);
    for (const s of [-1, 1]) bar(solid, F, [0, 2.05, l * 0.42], [s * w * 0.42, 1.95, l * 0.16], 0.07, CREAM);
    return;
  }
  const z = l * 0.12;
  solid.box(F, 0, 1.2 + mast / 2, z, 0.2, mast, 0.2, CREAM, FLAT);
  bar(solid, F, [0, 2.7, z], [0, 2.6, -l * 0.4], 0.14, CREAM);
  bar(solid, F, [0, 2.95, z - 0.2], [0, 2.82, -l * 0.36], 0.36, seed % 2 ? t.paint : t.pale);
  bar(solid, F, [0, 1.2 + mast, z], [0, 1.1, l * 0.47], 0.06, t.iron);
  bar(solid, F, [0, 1.2 + mast, z], [0, 1.1, -l * 0.42], 0.06, t.iron);
  if (mast > 6) {
    solid.box(F, 0, 1.2 + mast * 0.62, z, w * 0.62, 0.1, 0.1, CREAM, FLAT);
    for (const s of [-1, 1]) bar(solid, F, [0, 1.2 + mast * 0.95, z], [s * w * 0.46, 1.1, z - 0.3], 0.06, t.iron);
    glow.box(F, 0, 1.4 + mast, z, 0.26, 0.26, 0.26, WARM, FLAT);
  }
}

/** A floating pontoon: planks on floats, held by tall posts it can slide up and down. z runs along it. */
function pontoon(site: Site, F: Frame, w: number, len: number, t: Tint) {
  const { solid } = site;
  solid.box(F, 0, 0.62, 0, w, 0.24, len, t.plank, PLANK);
  for (const s of [-1, 1]) solid.box(F, s * (w / 2 - 0.35), 0.15, 0, 0.6, 0.7, len - 0.4, t.dark);
  const n = Math.max(1, Math.round(len / 9));
  for (let k = len < 12 ? n : 0; k <= n; k++) {
    solid.pile(F, w / 2 + 0.2, -len / 2 + 0.5 + ((len - 1) * k) / n, 0.36, 0.36, 2.6, t.wood, FLAT);
    solid.box(F, w / 2 + 0.2, 2.68, -len / 2 + 0.5 + ((len - 1) * k) / n, 0.5, 0.16, 0.5, CREAM, FLAT);
  }
}

/** The small-boat harbor on the left. Nothing on it is more than six units above the water, so the big wheel shows over it from the ride. */
function smallcraft(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const [X0, X1] = [-15.2, 20];
  /* The main walk, and four fingers off each side of it with a boat in every berth. */
  pontoon(site, sub(F, (X0 + X1) / 2, 0, 0, HALF), 2.4, X1 - X0, t);
  let seed = 3;
  for (let k = 0; k < 4; k++) {
    const x = X0 + 5.4 + k * 8.4;
    for (const s of [-1, 1]) {
      const P = sub(F, x, 0, s * 6.2);
      pontoon(site, P, 1, 10, t);
      const l = 7 + ((seed * 5) % 4);
      boat(site, sub(F, x + 3.4, 0.05, s * 6.4, s > 0 ? 0 : Math.PI), l, seed % 3 ? 0 : 4, t, seed++);
      solid.box(P, 0, 1.2, s * 4.6, 0.2, 1, 0.2, t.iron, FLAT);
      glow.box(P, 0, 1.85, s * 4.6, 0.36, 0.36, 0.36, WARM, FLAT);
    }
  }
  /* The mole that keeps the swell out: a paved walk between two copings, on a bank of small rock that is wet and dark at the waterline. */
  const M = sub(F, (X0 + X1) / 2 + 1, 0, 17);
  const long = X1 - X0 + 2;
  const r = dice(17);
  solid.box(M, 0, 0.1, 0, long, 2.6, 2.6, mix(t.stone, t.dark, 0.3), STONE);
  solid.box(M, 0, 1.5, 0, long - 0.1, 0.22, 2.3, mix(t.stone, CREAM, 0.12), STONE);
  for (const s of [-1, 1]) {
    solid.box(M, 0, 1.6, s * 1.32, long + 0.1, 0.34, 0.42, mix(t.stone, CREAM, 0.3), STONE);
    for (const [row, n] of [[0, 20], [1, 24]] as const)
      for (let k = 0; k < n; k++) {
        const x = -long / 2 + ((k + 0.5 + (r() - 0.5) * 0.5) * long) / n;
        const R = ramp(tilt(sub(M, x, row ? 0.05 : 0.72, s * ((row ? 2.75 : 1.95) + r() * 0.3), r() * 3), 0, 0, 0, (r() - 0.5) * 0.8), 0, 0, 0, (r() - 0.5) * 0.8);
        solid.box(R, 0, 0, 0, 1.1 + r() * 0.6, 0.75 + r() * 0.4, 0.9 + r() * 0.5, row ? mix(t.wet, t.stone, 0.04 + r() * 0.14) : mix(t.stone, t.dark, 0.35 + r() * 0.35));
      }
  }
  /* A small round light stands on a drum at each end. */
  for (const s of [-1, 1]) {
    const E = sub(M, s * (long / 2 - 0.4), 0, 0);
    round(solid, E, 0.6, 2.2, 3, mix(t.stone, t.dark, 0.15), 5, STONE);
    round(solid, E, 2.2, 2.35, 0.24, mix(t.stone, CREAM, 0.3), 5);
    round(solid, E, 3.5, 0.62, 2.5, s < 0 ? t.paint : CREAM, 4);
    glow.box(E, 0, 5.05, 0, 0.7, 0.7, 0.7, WARM, FLAT);
    solid.box(E, 0, 5.5, 0, 1.1, 0.22, 1.1, t.iron);
  }
  /* The harbor office, on piles at the shore end. */
  const O = sub(F, X0 - 1, 0, 0);
  jetty(site, O, 7, 9, 1.8, t);
  solid.box(O, -0.4, 2.8, 0, 4.6, 2, 5.6, t.wall);
  for (const z of [-1.5, 1.5]) light(site, sub(O, 1.9, 0, 0, -HALF), z, 2.9, 1.2, 1, true, t, 5);
  for (const x of [-1.4, 0.6]) light(site, sub(O, x, 0, -2.8), 0, 2.9, 1.1, 1, x > 0, t, 6);
  hipped(solid, sub(O, -0.4, 0, 0), 3.8, 5.6, 6.6, 1.8, 3, t.paint, mix(t.paint, t.roof, 0.3), t.pale);
}

/** The lido: a sea-water pool on a stone deck, with striped changing cabins, a diving stage and strings of bulbs. All of it is low, because the sun sets behind it, but for one slim tower at the far corner. */
function lido(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const Y = 2;
  const [W, L] = [40, 27];
  const [PW, PL] = [23, 12];
  const [px, pz] = [4, -2.5];
  /* The deck is four slabs round the pool, each faced in stone at the water. */
  const slab = (x0: number, x1: number, z0: number, z1: number) => solid.box(F, (x0 + x1) / 2, Y / 2 - 1, (z0 + z1) / 2, x1 - x0, Y + 2, z1 - z0, mix(t.stone, CREAM, 0.38), STONE);
  slab(-W / 2, W / 2, -L / 2, pz - PL / 2);
  slab(-W / 2, W / 2, pz + PL / 2, L / 2);
  slab(-W / 2, px - PW / 2, pz - PL / 2, pz + PL / 2);
  slab(px + PW / 2, W / 2, pz - PL / 2, pz + PL / 2);
  const P = sub(F, px, 0, pz);
  /* The water is the indigo of the sky overhead, taken several steps further from the sea's color and let down with a little cream, so it is cooler than the deck and paler than the sea. Cream alone turns it gray. It is on the lit mesh, because the lamps in its walls light it from inside. It pales toward the edge, where the lamps are. */
  const deep = mix(stops[7]!.deep, stops[7]!.top, 7);
  const pool = mix(deep, CREAM, 0.03);
  glow.box(P, 0, 0.6, 0, PW, 1.6, PL, mix(deep, CREAM, 0.22), FLAT);
  glow.box(P, 0, 1.4, 0, PW - 1.6, 0.04, PL - 1.6, mix(deep, CREAM, 0.1), FLAT);
  glow.box(P, 0, 1.42, 0, PW - 3.6, 0.04, PL - 3.6, pool, FLAT);
  /* Each lamp in the wall lays a short pool of light on the water, and small ripples catch it close by. */
  const wave = dice(41);
  for (const e of [-1, 1])
    for (let k = 0; k < 7; k++) {
      const x = -PW / 2 + 1.7 + k * 3.27;
      glow.box(P, x, 1.42, e * (PL / 2 - 0.35), 0.9, 0.06, 0.7, mix(deep, WARM, 0.55), FLAT);
      for (let j = 0; j < 2; j++) glow.box(P, x + (wave() - 0.5) * 1.5, 1.45, e * (PL / 2 - 1 - j * 0.55 - wave() * 0.3), 0.3 + wave() * 0.35, 0.03, 0.08, mix(deep, CREAM, 0.5 - j * 0.15), FLAT);
    }
  /* Two lane ropes, each a line of floats. */
  for (const z of [-3.1, -1.3]) for (let k = 0; k < 9; k++) solid.box(P, -PW / 2 + 1.278 + k * 2.556, 1.48, z, 2.5, 0.16, 0.16, k % 2 ? CREAM : t.paint, FLAT);
  /* A swimmers' raft and a rubber ring float in the middle. */
  const raft = sub(P, 4.6, 1.5, 2, 0.35);
  solid.box(raft, 0, 0.1, 0, 2.6, 0.24, 1.9, CREAM, PLANK);
  solid.box(raft, 0, -0.06, 0, 2.3, 0.2, 2.1, t.paint, FLAT);
  for (const [x, z, c] of [[-3.4, 2.2, t.bright]] as const) {
    round(solid, sub(P, x, 0, z), 1.46, 0.75, 0.3, c, 4);
    round(glow, sub(P, x, 0, z), 1.62, 0.36, 0.04, pool, 2);
  }
  for (const s of [-1, 1]) {
    solid.box(P, 0, Y + 0.08, s * (PL / 2 + 0.4), PW + 1.6, 0.16, 0.8, CREAM);
    solid.box(P, s * (PW / 2 + 0.4), Y + 0.08, 0, 0.8, 0.16, PL, CREAM);
    for (let k = 0; k < 7; k++) glow.box(P, -PW / 2 + 1.7 + k * 3.27, 1.7, s * (PL / 2 - 0.04), 0.7, 0.3, 0.1, WARM, FLAT);
    /* Ladders at the corners. */
    for (const e of [-0.3, 0.3]) solid.box(P, s * (PW / 2 - 2) + e, Y + 0.4, PL / 2 - 0.1, 0.1, 1.4, 0.1, t.iron, FLAT);
  }
  /* The diving stage at the shore end of the pool: two boards, one above the other. */
  const S = sub(P, -PW / 2 - 1.6, Y, 0);
  for (const z of [-1, 1]) for (const x of [-0.8, 0.8]) solid.box(S, x, 1.6, z, 0.24, 3.2, 0.24, CREAM, FLAT);
  solid.box(S, 0, 1.6, 0, 2.2, 0.2, 2.4, CREAM);
  solid.box(S, 0, 3.05, 0, 2.2, 0.2, 2.4, CREAM);
  solid.box(S, 2.2, 1.78, -0.6, 4.2, 0.14, 0.7, t.bright, FLAT);
  solid.box(S, 2, 3.23, 0.5, 3.6, 0.14, 0.7, t.paint, FLAT);
  for (let k = 0; k < 8; k++) solid.box(S, -1.05, 0.3 + k * 0.38, 0, 0.1, 0.08, 0.9, t.iron, FLAT);
  /* A long row of changing cabins across the far side, with striped doors and one stepped roof each. */
  for (let k = 0; k < 10; k++) {
    const C = sub(F, -W / 2 + 2.2 + k * 3.24, Y, L / 2 - 2.2);
    const color = [t.paint, t.bright, t.steel][k % 3]!;
    solid.box(C, 0, 1.1, 0, 2.5, 2.2, 2.4, CREAM);
    for (const x of [-0.95, 0.95]) solid.box(C, x, 1.1, -1.23, 0.32, 2.2, 0.08, color, FLAT);
    /* The door stands open and the light is on inside. */
    if (k % 4 !== 2) glow.box(C, 0, 1.05, -1.22, 1.1, 1.9, 0.08, WARM, FLAT);
    else solid.box(C, 0, 1.05, -1.22, 1.1, 1.9, 0.08, color, FLAT);
    gabled(solid, C, 2.2, 2.5, 2.4, CREAM, color, t.pale);
  }
  /* Steps to sit on, sunbeds and parasols. */
  for (let k = 0; k < 3; k++) solid.box(F, px, Y + 0.2 + k * 0.4, pz + PL / 2 + 3 + k * 0.9, PW, 0.4 + k * 0.01, 0.9, mix(t.stone, CREAM, 0.25), STONE);
  for (let k = 1; k < 5; k++) {
    const B = sub(F, -12 + k * 6.4, Y, -L / 2 + 2.2);
    for (const x of [-0.7, 0.7]) {
      solid.box(B, x, 0.35, 0, 0.8, 0.14, 1.9, CREAM, FLAT);
      solid.box(ramp(B, x, 0.6, 0.9, 0.7), 0, 0, 0, 0.8, 0.12, 0.9, CREAM, FLAT);
      solid.box(B, x, 0.15, 0, 0.6, 0.3, 1.4, t.iron, FLAT);
    }
    solid.box(B, 0, 1.3, 0.3, 0.1, 2.6, 0.1, t.pale, FLAT);
    const color = k % 2 ? t.paint : t.bright;
    /* A low cone of six panels, with a cap over the middle where they meet and a finial on the pole. */
    gores(solid, sub(B, 0, 0, 0.3), 2.2, 1.6, 2.66, 0.62, 6, () => color);
    round(solid, sub(B, 0, 0, 0.3), 2.62, 0.86, 0.2, color, 3);
    solid.box(B, 0, 2.95, 0.3, 0.2, 0.4, 0.2, CREAM, FLAT);
  }
  /* Posts round the deck with bulbs strung between them. */
  const xs = [-19.2, -9.6, 0, 9.6, 19.2];
  for (const z of [-L / 2 + 0.6, L / 2 - 4.6])
    xs.forEach((x, k) => {
      solid.box(F, x, Y + 1.8, z, 0.18, 3.6, 0.18, t.iron, FLAT);
      if (k) garland(site, F, [xs[k - 1]!, Y + 3.6, z], [x, Y + 3.6, z], 0.5, 4, t.iron, 0.42);
    });
  for (const x of [-19.2, 19.2]) garland(site, F, [x, Y + 3.6, -L / 2 + 0.6], [x, Y + 3.6, L / 2 - 4.6], 0.6, 5, t.iron, 0.42);
  /* Railings at the edge. */
  railing(solid, F, [-W / 2 + 0.3, Y, -L / 2 + 0.2], [W / 2 - 0.3, Y, -L / 2 + 0.2], 10, CREAM);
  railing(solid, F, [W / 2 - 0.2, Y, -L / 2 + 0.3], [W / 2 - 0.2, Y, L / 2 - 5], 7, CREAM);
  /* A yacht lies along the wall on the rail's side, dressed with lights from bow to masthead to stern. */
  const B = sub(F, W / 2 + 1.9, 0.05, -5);
  boat(site, B, 8.4, 4.5, t, 5);
  for (let j = 1; j < 5; j++) {
    const u = j / 5;
    glow.box(B, 0, 5.75 - u * 4.4, 1.01 + u * 2.94, 0.34, 0.34, 0.34, WARM, FLAT);
    glow.box(B, 0, 5.75 - u * 4.4, 1.01 - u * 4.5, 0.34, 0.34, 0.34, WARM, FLAT);
  }
  highdive(site, sub(F, 17, Y, 11.2), t);
}

/**
 * The high-diving tower at the far corner of the lido, for jumping into the open
 * sea: four stages on concrete posts round a lit stair, and a flagstaff dressed
 * with bulbs. It is the one tall thing at the lido. From the last stop it stands
 * just left of the sun and never in front of it. x is toward the rail.
 */
function highdive(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const STEP = 3.7;
  const TOP = STEP * 4;
  solid.box(F, 0, 0.2, 0, 4.5, 0.4, 4.5, t.stone, STONE);
  for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) solid.box(F, x, TOP / 2, z, 0.4, TOP, 0.4, CREAM);
  /* The stair well is a shaft of lit glass, with one iron bar down the middle of each side and a band at each half landing. */
  glow.box(F, 0, TOP / 2, 0, 3, TOP - 0.4, 3, WARM, FLAT);
  for (let k = 0; k < 4; k++) solid.box(F, 0, (k + 0.5) * STEP, 0, 3.1, 0.14, 3.1, t.iron, FLAT);
  solid.box(F, 0, TOP / 2, 0, 0.14, TOP - 0.3, 3.14, t.iron, FLAT);
  solid.box(F, 0, TOP / 2, 0, 3.14, TOP - 0.3, 0.14, t.iron, FLAT);
  for (let k = 1; k < 5; k++) {
    const y = k * STEP;
    solid.box(F, 0, y, 0, 4.6, 0.3, 4.6, CREAM);
    /* A line of lamps under the edge of every stage marks it from far off. */
    glow.box(F, 0, y - 0.26, -2.2, 4.1, 0.22, 0.16, WARM, FLAT);
    glow.box(F, 2.2, y - 0.26, 0, 0.16, 0.22, 4.1, WARM, FLAT);
    railing(solid, F, [-2.2, y + 0.15, -2.2], [2.2, y + 0.15, -2.2], 2, t.paint, 1);
    /* The boards reach out over the sea toward the rail, each a little longer than the one above. */
    solid.box(F, 3.6 - k * 0.2, y + 0.24, k % 2 ? -0.9 : 0.9, 5 - k * 0.4, 0.24, 0.9, k % 2 ? t.dark : t.paint, FLAT);
  }
  /* The flagstaff, with a yard, a pennant and two strings of bulbs from its head. */
  const H = TOP + 9;
  solid.box(F, 0, TOP + 4.5, 0, 0.36, 9, 0.36, CREAM, FLAT);
  solid.box(F, 0, TOP + 5.6, 0, 4.4, 0.2, 0.2, CREAM, FLAT);
  glow.box(F, 0, H + 0.3, 0, 0.9, 0.9, 0.9, WARM, FLAT);
  solid.box(F, 1.3, H - 1, 0, 2.2, 1.1, 0.08, t.paint, FLAT);
  for (const [q, n] of [[[5.2, STEP + 0.3, -0.9], 9], [[-8.9, 3.7, -0.2], 10]] as [Spot, number][]) {
    bar(solid, F, [0, H, 0], q, 0.07, t.iron);
    for (let k = 1; k < n; k++) glow.box(F, (q[0] * k) / n, H + ((q[1] - H) * k) / n, (q[2] * k) / n, 0.6, 0.6, 0.6, WARM, FLAT);
  }
}

/** The ferry terminal: a long hall of tall windows on a stone quay, a clock tower, and the ferry lying alongside. */
function terminal(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const Q = 2.6;
  const roll = dice(29);
  solid.box(F, 0, Q / 2 - 1, 0, 45, Q + 2, 21, t.stone, STONE);
  solid.box(F, 0, Q + 0.1, 0, 45.6, 0.24, 21.6, mix(t.stone, CREAM, 0.2), STONE);
  for (let x = -21; x < 22; x += 5.6) for (const s of [-1, 1]) solid.box(F, x, 1, s * 10.8, 0.5, 4, 0.5, t.wood, FLAT);
  for (let z = -8; z < 9; z += 4) solid.box(F, 22.8, 1, z, 0.5, 4, 0.5, t.wood, FLAT);
  /* The hall. Each bay is a tall lit window with a round head, between piers that stand proud of the wall. */
  const [W, D, H] = [32, 11, 9];
  const E = sub(F, 4.5, Q + 0.2, -1);
  solid.box(E, 0, H / 2, 0, W, H, D, t.wall);
  solid.box(E, 0, 0.5, 0, W + 0.5, 1, D + 0.5, t.stone, STONE);
  const side = (P: Frame, w: number, n: number) => {
    const b = w / n;
    for (let k = 0; k <= n; k++) {
      solid.box(P, -w / 2 + k * b, H / 2, -0.2, 0.9, H, 0.5, t.pale);
      solid.box(P, -w / 2 + k * b, H - 0.6, -0.34, 1.2, 0.5, 0.7, CREAM);
    }
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + (k + 0.5) * b;
      const ww = Math.min(b - 2, 4);
      const on = roll() < 0.85;
      const pane = (y: number, pw: number, h: number) => (on ? glow : solid).box(P, x, y, -0.04, pw, h, 0.08, on ? WARM : t.dark, GLASS, k * 11);
      pane(3.7, ww, 4.6);
      for (let j = 0; j < 3; j++) pane(6 + (j + 0.5) * (ww / 6), ww * Math.sqrt(1 - ((j + 0.5) / 3) ** 2), ww / 6);
      for (let j = 0; j < 5; j++) {
        const a = ((j + 0.5) / 5) * Math.PI;
        solid.box(tilt(P, x + Math.cos(a) * (ww / 2 + 0.2), 6 + Math.sin(a) * (ww / 2 + 0.2), -0.14, a), 0, 0, 0, 0.45, (Math.PI * (ww / 2 + 0.4)) / 5, 0.3, j === 2 ? t.bright : CREAM, FLAT);
      }
      for (const e of [-1, 0, 1]) solid.box(P, x + (e * ww) / 4, 3.9, -0.12, 0.12, 5.4, 0.1, t.iron, FLAT);
      for (const y of [2.6, 4.2, 5.9]) solid.box(P, x, y, -0.13, ww, 0.14, 0.1, t.iron, FLAT);
      solid.box(P, x, 1.32, -0.24, ww + 0.5, 0.26, 0.5, CREAM);
    }
    solid.box(P, 0, H + 0.2, -0.3, w + 1.2, 0.5, 0.8, CREAM);
    for (let x = -w / 2; x < w / 2 - 1; x += 2.75) solid.box(P, x + 1.375, H - 0.18, -0.4, 0.4, 0.26, 0.3, t.pale, FLAT);
  };
  side(sub(E, 0, 0, -D / 2), W, 6);
  side(sub(E, 0, 0, D / 2, Math.PI), W, 4);
  side(sub(E, W / 2, 0, 0, -HALF), D, 2);
  /* The roof, with a long glass lantern along its ridge. */
  hipped(solid, E, H + 0.45, W + 1.4, D + 1.4, 3.2, 6, t.roof, mix(t.roof, t.dark, 0.35), t.steel);
  solid.box(E, 0, H + 3.7, 0, 20, 1.7, 3, t.iron);
  for (let k = 0; k < 10; k++) for (const s of [-1, 1]) glow.box(E, -9 + k * 2, H + 3.9, s * 1.53, 1.5, 0.9, 0.08, WARM, GLASS, k);
  hipped(solid, E, H + 4.62, 20.8, 3.8, 0.9, 2, t.roof, mix(t.roof, t.dark, 0.35), t.steel);
  /* The clock tower. */
  const T = sub(F, -17.4, Q + 0.2, -1);
  const TH = 23;
  solid.box(T, 0, 1.2, 0, 7.6, 2.4, 7.6, t.stone, STONE);
  solid.box(T, 0, TH / 2, 0, 6, TH, 6, t.wall);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(T, a * 2.8, TH / 2, b * 2.8, 1, TH, 1, t.pale);
  for (const y of [9, 16.2]) solid.box(T, 0, y, 0, 7, 0.4, 7, CREAM);
  solid.box(T, 0, TH, 0, 7.8, 0.6, 7.8, CREAM);
  solid.box(T, 0, TH + 0.5, 0, 7.2, 0.5, 7.2, t.pale);
  for (let k = 0; k < 4; k++) {
    const P = sub(sub(T, 0, 0, 0, k * HALF), 0, 0, -3);
    for (const y of [5.4, 12.6]) for (const x of [-0.9, 0.9]) light(site, P, x, y, 0.9, 1.7, (y + x + k) % 3 < 1.6, t, k * 5 + y);
    /* A clock face, lit from inside, with a stone ring, twelve marks and two hands. */
    const C: Frame = { o: point(P, 0, 19.6, 0), x: P.x, y: P.z, z: P.y };
    round(solid, C, -0.12, 2.6, 0.3, t.iron, 6);
    round(glow, C, -0.25, 2.25, 0.16, WARM, 6);
    const K = sub(P, 0, 19.6, -0.38);
    for (let j = 0; j < 12; j += k > 1 ? 3 : 1) solid.box(tilt(K, 0, 0, 0, (j * Math.PI) / 6), 0, 1.85, 0, j % 3 ? 0.14 : 0.24, 0.5, 0.08, INK, FLAT);
    solid.box(tilt(K, 0, 0, -0.04, -1.05), 0, 0.6, 0, 0.3, 1.4, 0.08, INK, FLAT);
    solid.box(tilt(K, 0, 0, -0.08, 0.95), 0, 0.85, 0, 0.2, 1.9, 0.08, INK, FLAT);
  }
  /* The belfry above it: open arches with a light inside, a steep roof and a finial. */
  glow.box(T, 0, TH + 2.4, 0, 2.4, 2.6, 2.4, WARM, FLAT);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(T, a * 2.2, TH + 2.5, b * 2.2, 1, 3.6, 1, t.pale);
  for (const s of [-1, 1]) {
    railing(solid, T, [-2, TH + 0.7, s * 2.6], [2, TH + 0.7, s * 2.6], 3, t.iron, 1);
    railing(solid, T, [s * 2.6, TH + 0.7, -2], [s * 2.6, TH + 0.7, 2], 3, t.iron, 1);
  }
  solid.box(T, 0, TH + 4.5, 0, 6.2, 0.5, 6.2, CREAM);
  hipped(solid, T, TH + 4.82, 5.8, 5.8, 7, 6, t.roof, mix(t.roof, t.dark, 0.35), t.steel);
  solid.box(T, 0, TH + 12.8, 0, 0.2, 3, 0.2, t.bright, FLAT);
  solid.box(T, 0, TH + 13, 0, 0.7, 0.7, 0.7, t.bright, FLAT);
  /* Lamps along the quay, bollards, and a canopy over the way to the boat. */
  for (const x of [-9, 5, 19]) lamp(site, F, x, Q + 0.2, -9.3, 4.6, t);
  for (const x of [-14, -5, 5, 14]) solid.box(F, x, Q + 0.55, 9.9, 0.5, 0.7, 0.5, t.dark);
  solid.box(F, 5, Q + 3.6, 7.4, 26, 0.24, 4, t.roof);
  for (let k = 0; k < 9; k++) solid.box(F, -7.8 + k * 3.2, Q + 3.74, 7.4, 0.12, 0.14, 4.06, t.steel, FLAT);
  solid.box(F, 5, Q + 3.6, 9.44, 26.1, 0.4, 0.1, CREAM, FLAT);
  for (let x = -6; x <= 17; x += 4.6) solid.box(F, x, Q + 1.8, 9, 0.24, 3.4, 0.24, t.iron, FLAT);
  for (let x = -6; x <= 17; x += 3.45) glow.box(F, x + 1, Q + 3.4, 7.4, 0.5, 0.16, 0.5, WARM, FLAT);

  /* The ferry: a broad double-ended hull, a car deck open at both ends, a saloon of windows, two wheelhouses and a funnel. */
  const B = sub(F, 3, 0, 16.4);
  const [BL, BW] = [32, 8];
  solid.box(B, 0, 0.9, 0, BL - 8, 3, BW, t.iron);
  /* Each end is two plates that draw in to a blunt stem, with a pale rubbing strake carried right round. */
  solid.box(B, 0, 1.75, 0, BL - 8, 0.26, BW + 0.24, t.pale, FLAT);
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      const A = sub(B, s * (BL / 2 - 2.83), 0, e * 2.65, s * e * 0.735);
      solid.box(A, 0, 0.9, 0, 3.62, 2.98, 0.4, t.iron, FLAT);
      solid.box(A, 0, 1.75, e * 0.16, 3.66, 0.26, 0.4, t.pale, FLAT);
    }
    solid.box(B, s * (BL / 2 - 1.6), 0.9, 0, 0.4, 2.96, 3.5, t.iron, FLAT);
    solid.box(B, s * (BL / 2 - 1.44), 1.75, 0, 0.4, 0.26, 3.6, t.pale, FLAT);
  }
  solid.box(B, 0, 0.25, 0, BL - 7.8, 0.4, BW + 0.08, t.paint, FLAT);
  solid.box(B, 0, 2.5, 0, BL - 3, 0.24, BW + 0.3, t.pale);
  solid.box(B, 0, 3.9, 0, BL - 9, 2.6, BW - 0.8, CREAM);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) (k % 4 === 2 ? solid : glow).box(B, -9.6 + k * 2.4, 4.1, s * (BW / 2 - 0.37), 1.6, 1.1, 0.08, k % 4 === 2 ? t.dark : WARM, GLASS, k * 3);
  solid.box(B, 0, 5.32, 0, BL - 6, 0.24, BW + 0.3, t.pale);
  for (const s of [-1, 1]) railing(solid, B, [-(BL - 6.4) / 2, 5.4, s * BW * 0.5], [(BL - 6.4) / 2, 5.4, s * BW * 0.5], 7, CREAM);
  for (const s of [-1, 1]) {
    solid.box(B, s * 8.6, 6.6, 0, 3.2, 2.3, 4.6, CREAM);
    glow.box(B, s * 8.6, 6.95, 0, 3.26, 0.9, 4.66, WARM, GLASS, 8);
    solid.box(B, s * 8.6, 7.85, 0, 4, 0.24, 5.4, t.paint);
    solid.box(B, s * 8.6, 9.4, 0, 0.16, 3, 0.16, t.iron, FLAT);
    glow.box(B, s * 8.6, 11, 0, 0.3, 0.3, 0.3, WARM, FLAT);
  }
  round(solid, sub(B, 0, 0, 0), 7.3, 1.3, 3.8, t.bright, 5);
  round(solid, sub(B, 0, 0, 0), 8.6, 1.36, 0.9, t.iron, 5);
  for (const x of [-4.4, 4.4]) for (const s of [-1, 1]) {
    bar(solid, B, [x - 1.4, 6.1, s * 3.2], [x + 1.4, 6.1, s * 3.2], 0.8, CREAM);
    for (const e of [-1, 1]) solid.box(B, x + e * 1.3, 6, s * 3.7, 0.14, 1.5, 0.14, t.iron, FLAT);
  }
  /* Benches for the crossing, back to back on the open deck, with a skylight at each end of the row. */
  for (const x of [-5.6, 5.6]) solid.box(B, x, 5.6, 0, 1.2, 0.36, 1.6, t.iron, GLASS, 4);
  for (const x of [-3.6, -2.4, 2.4, 3.6]) solid.box(B, x, 5.72, 0, 0.5, 0.4, 3.6, t.plank, PLANK);
  /* The gangway down to it. */
  bar(solid, F, [12, Q + 0.4, 10.4], [12, 2.8, 12.8], 0.3, t.pale);
  solid.box(F, 12, 2.7, 11.6, 2.4, 0.16, 3, t.plank, PLANK);
}

/** The promenade on its sea wall: lamps, shelters, a row of beach huts and a bandstand on its own round bay. z runs along it, and the rail is on its left. */
function promenade(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const Y = 3.2;
  const [W, L] = [13, 56];
  solid.box(F, 0, Y / 2 - 1, 0, W, Y + 2, L, t.stone, STONE);
  solid.box(F, 0, Y + 0.1, 0, W + 0.6, 0.24, L + 0.6, mix(t.stone, CREAM, 0.22), STONE);
  /* Buttresses along the wall, with a dark tide line. */
  for (let z = -L / 2 + 2; z < L / 2; z += 5) if (Math.abs(z) > 7) solid.box(ramp(F, -W / 2 - 0.4, 1, z, 0), 0, 0, 0, 1, 4, 1.2, t.stone, STONE);
  solid.box(F, 0, 0.35, 0, W + 0.12, 0.7, L + 0.12, t.wet, FLAT);
  const E = sub(F, 0, Y + 0.2, 0);
  for (const s of [-1, 1]) {
    railing(solid, E, [-W / 2 + 0.2, 0, s * 7.4], [-W / 2 + 0.2, 0, s * (L / 2 - 0.4)], 9, CREAM);
    for (let k = 0; k < 3; k++) lamp(site, E, -W / 2 + 1.2, 0, s * (9.4 + k * 8), 5.2, t);
    /* A shelter: a glass back, a bench on each side of it, and a roof on iron brackets. */
    const S = sub(E, -1.6, 0, s * 18);
    solid.box(S, 0, 0.5, 0, 1.7, 0.14, 5.4, t.plank, PLANK);
    solid.box(S, 0, 0.25, 0, 0.7, 0.5, 5, t.iron, FLAT);
    solid.box(S, 0, 1.7, 0, 0.1, 2.2, 5.2, t.steel, GLASS, 2);
    for (const z of [-2.7, 0, 2.7]) {
      solid.box(S, 0, 1.6, z, 0.22, 3.2, 0.22, CREAM, FLAT);
      for (const e of [-1, 1]) bar(solid, S, [0, 2.3, z], [e * 1.4, 3.1, z], 0.12, CREAM);
    }
    hipped(solid, S, 3.2, 3.8, 7, 1.1, 3, t.roof, mix(t.roof, t.paint, 0.3));
    glow.box(S, 0, 2.95, 0, 0.4, 0.3, 0.4, WARM, FLAT);
  }
  /* Beach huts, each painted its own way, with a pitched roof and a step. */
  for (let k = 0; k < 11; k++) {
    const C = sub(E, W / 2 - 2, 0, -L / 2 + 3.4 + k * 4.92, HALF);
    const color = [t.paint, t.iron, t.bright, t.steel][k % 4]!;
    solid.box(C, 0, 1.4, 0, 2.6, 2.4, 2.8, k % 2 ? CREAM : color, PLANK);
    /* Every third hut is in use: its light is on and its door stands open. */
    solid.box(C, 0, 1.3, -1.42, 1.5, 2.2, 0.06, k % 2 ? color : CREAM, FLAT);
    if (k % 3 === 1) {
      glow.box(C, 0, 1.25, -1.45, 1.15, 1.95, 0.06, WARM, FLAT);
      solid.box(sub(C, -0.62, 0, -1.48, 0.5), 0, 1.25, -0.55, 0.08, 1.95, 1.1, k % 2 ? color : CREAM);
    } else solid.box(C, 0, 1.25, -1.45, 1.15, 1.95, 0.08, k % 2 ? CREAM : color);
    gabled(solid, C, 2.6, 2.6, 2.8, k % 2 ? CREAM : color, k % 2 ? color : CREAM, t.pale);
    for (const e of [-1, 1]) barge(solid, C, 2.6, 2.6, 2.8, e, k % 2 ? CREAM : color);
    /* A small window at the back looks out over the yachts. */
    solid.box(C, 0, 1.75, 1.42, 1.16, 1.06, 0.1, k % 2 ? color : CREAM, FLAT);
    (k % 3 === 1 ? glow : solid).box(C, 0, 1.75, 1.47, 0.84, 0.74, 0.08, k % 3 === 1 ? WARM : t.dark, GLASS, k);
    solid.box(C, 0, 1.75, 1.5, 0.1, 0.74, 0.1, k % 2 ? color : CREAM, FLAT);
    solid.box(C, 0, 0.12, -1.9, 1.8, 0.24, 1, t.plank, PLANK);
  }
  /* The bandstand: a round plinth in a bay of the sea wall, eight iron columns, and a dome of stepped rings. */
  const B = sub(F, -W / 2 + 0.6, 0, 0);
  round(solid, B, Y / 2 - 0.9, 7.2, Y + 2.2, t.stone, 8, STONE);
  round(solid, B, Y + 0.3, 7.4, 0.24, mix(t.stone, CREAM, 0.3), 8);
  round(solid, B, Y + 0.9, 5, 1.2, t.wall, 8);
  round(solid, B, Y + 1.55, 5.3, 0.2, mix(t.plank, CREAM, 0.25), 8);
  const T = Y + 1.65;
  for (let k = 0; k < 16; k++) {
    const S = spoke(B, ((k + 0.5) / 16) * Math.PI * 2);
    solid.box(S, 4.8, T + 0.9, 0, 0.1, 0.1, 1.95, t.iron, FLAT);
    solid.box(S, 4.8, T + 0.45, 0, 0.1, 0.9, 0.1, t.iron, FLAT);
    glow.box(S, 5.2, T + 4.85, 0, 0.32, 0.32, 0.32, WARM, FLAT);
    if (k % 2) continue;
    solid.box(S, 4.8, T + 2.4, 0, 0.26, 4.8, 0.26, CREAM, FLAT);
    solid.box(S, 4.8, T + 0.3, 0, 0.5, 0.6, 0.5, t.iron, FLAT);
    for (const e of [-1, 1]) bar(solid, S, [4.8, T + 3.8, 0], [4.7, T + 4.7, e * 0.9], 0.14, t.iron);
  }
  round(solid, B, T + 5.05, 5.6, 0.4, CREAM, 8);
  /* The dome is twelve gores of sheet metal, each bent in four places. */
  const bend = [0, 0.4, 0.8, 1.15, 1.45].map((a) => [T + 5.2 + Math.sin(a) * 3.2, 5.3 * Math.cos(a)] as const);
  for (let k = 0; k < 4; k++) {
    const [[y0, r0], [y1, r1]] = [bend[k]!, bend[k + 1]!];
    gores(solid, B, y0, r0, y1, r1, 12, () => mix(t.roof, t.paint, 0.2));
    /* A raised seam covers every other joint. */
    for (let j = 0; j < 6; j++) bar(solid, spoke(B, ((j + 0.25) / 6) * Math.PI * 2), [r0 * 1.035, y0, 0], [r1 * 1.035, y1, 0], 0.18, t.paint);
  }
  /* The band has gone home and left its music stands, each with its lamp lit. */
  for (let k = 0; k < 4; k++) {
    const S = spoke(B, HALF + 0.6 + k * 0.6);
    solid.box(S, 3, T + 0.55, 0, 0.08, 1.1, 0.08, t.iron, FLAT);
    solid.box(tilt(S, 3, T + 1.2, 0, 0.4), 0, 0, 0, 0.08, 0.5, 0.7, t.iron, FLAT);
    glow.box(S, 2.86, T + 1.5, 0, 0.2, 0.1, 0.5, WARM, FLAT);
  }
  round(solid, B, T + 8.7, 0.9, 1, CREAM, 5);
  round(solid, B, T + 9.4, 0.6, 0.6, t.paint, 5);
  solid.box(B, 0, T + 10.6, 0, 0.14, 2, 0.14, t.bright, FLAT);
  glow.box(B, 0, T + 4.4, 0, 1.2, 0.5, 1.2, WARM, FLAT);
}

/** The yacht harbor behind the promenade: one long pontoon with tall masts along both sides. */
function yachts(site: Site, F: Frame, t: Tint) {
  pontoon(site, F, 2, 50, t);
  for (let k = 0; k < 4; k++)
    for (const s of [-1, 1]) {
      const l = 8.4 + ((k * 7 + s) % 4) * 0.7;
      boat(site, sub(F, s * (l / 2 + 1.7), 0.05, -18 + k * 12, s * HALF), l, 11 + ((k * 5 + s * 3 + 4) % 5) * 1.1, t, k * 3 + s + 2);
    }
}

/** The light at the harbor mouth: a slim banded tower at the end of a stone arm. x runs out along the arm, away from the rail. */
function mouth(site: Site, F: Frame, t: Tint) {
  const { solid, glow } = site;
  const r = dice(61);
  /* The arm: a paved walk on a heap of boulders. It meets the near side of the tower's foot. */
  const A = sub(F, 0, 0, -2);
  for (let k = 0; k < 8; k++) {
    solid.box(A, 6 + k * 5, 1.3, 0, 5, 5, 4.6, mix(t.stone, t.dark, 0.1 + (k % 2) * 0.08), STONE);
    solid.box(A, 6 + k * 5, 3.92, 0, 4.9, 0.24, 5, mix(t.stone, CREAM, 0.2), STONE);
    if (k % 2) lamp(site, A, 6 + k * 5, 4, 1.7, 3.6, t, 1);
    for (const s of [-1, 1]) for (let j = 0; j < (s < 0 ? 2 : 1); j++) solid.box(tilt(sub(A, 4 + k * 5 + j * 2.5, 0, s * (2.8 + r()), r() * 3), 0, 0.3, 0, r() - 0.5), 0, 0, 0, 2.6, 2.4, 2.8, mix(t.stone, t.dark, 0.2 + r() * 0.5), PLAIN);
  }
  round(solid, F, 1.2, 4.6, 5.4, t.stone, 8, STONE);
  round(solid, F, 4, 4.8, 0.4, mix(t.stone, CREAM, 0.25), 8);
  for (let k = 0; k < 12; k++) {
    const S = spoke(F, (k / 12) * Math.PI * 2);
    solid.box(S, 4.5, 4.7, 0, 0.12, 1.1, 0.12, CREAM, FLAT);
    solid.box(S, 4.5, 5.2, 0, 0.1, 0.1, 2.4, CREAM, FLAT);
  }
  /* The tower tapers, in five smooth bands. */
  const [n, H] = [5, 34];
  const wide = (y: number) => 3.1 - (y / H) * 1.25;
  for (let k = 0; k < n; k++) staves(solid, F, 4.2 + (k * H) / n, wide((k * H) / n), 4.2 + ((k + 1) * H) / n, wide(((k + 1) * H) / n), 12, () => (k % 2 ? t.paint : CREAM));
  for (const [y, a] of [[8, 0], [15, HALF / 3], [22, 0], [29, HALF / 3]] as const) light(site, sub(sub(F, 0, 0, 0, a), 0, 4.2 + y, -wide(y - 0.8)), 0, 0, 0.8, 1.6, true, t, y);
  const D = sub(F, 0, 4.2, -3.1);
  solid.box(D, 0, 1.4, 0, 1.9, 2.8, 0.7, t.pale);
  solid.box(D, 0, 1.2, -0.38, 1.1, 2.2, 0.1, t.iron);
  /* The gallery on brackets, the lamp in its cage of glass, and the dome. */
  const T = 4.2 + H;
  round(solid, F, T + 0.25, 3.1, 0.5, t.iron, 8);
  for (let k = 0; k < 12; k++) {
    const S = spoke(F, (k / 12) * Math.PI * 2);
    bar(solid, S, [1.8, T - 1.3, 0], [2.9, T, 0], 0.2, t.iron);
    solid.box(S, 2.95, T + 1.05, 0, 0.12, 1.1, 0.12, CREAM, FLAT);
    solid.box(S, 2.95, T + 1.55, 0, 0.12, 0.12, 1.6, CREAM, FLAT);
    if (k % 2) solid.box(S, 1.75, T + 2.6, 0, 0.16, 3.2, 0.16, t.iron, FLAT);
  }
  round(solid, F, T + 0.9, 1.8, 0.9, CREAM, 6);
  round(glow, F, T + 2.7, 1.45, 2.8, WARM, 6);
  round(solid, F, T + 4.2, 2.3, 0.24, t.iron, 6);
  for (const [y0, r0, y1, r1] of [[4.3, 2.2, 5.1, 1.7], [5.1, 1.7, 5.8, 0.5]] as const) staves(solid, F, T + y0, r0, T + y1, r1, 12, () => t.paint);
  round(solid, F, T + 5.95, 0.55, 0.5, t.iron, 4);
  solid.box(F, 0, T + 6.8, 0, 0.16, 2, 0.16, t.iron, FLAT);
}

/**
 * The grand waterfront between the rail and the city, from King & Company to
 * past the end of the line. On the left a ferry terminal, then a boat harbor,
 * kept low so that the big wheel on the amusement pier shows whole behind it,
 * then a lido, kept low because the sun sets behind it. On the right a promenade, a yacht harbor, a timber coaster
 * and the light at the harbor mouth.
 */
export function shoreD(site: Site) {
  const gold = tint(6);
  const dusk = tint(7);
  terminal(site, sea(6, 15, -68), gold);
  smallcraft(site, sea(6, 50, -66), dusk);
  funfair(site, sea(6, 88.5, -66.3), dusk);
  lido(site, sea(7, 54, -66), dusk);
  promenade(site, sea(6, 31, 55.4), gold);
  yachts(site, sea(6, 31, 77), gold);
  coaster(site, sea(7, 24, 60), dusk);
  mouth(site, sea(7, 65, 47), dusk);
}
