import * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { Build, dice, FLAT, frame, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { CREAM, crate, drum, G, HALF, INK, pane, rod, WARM, type Look } from "../parts";

/** How many lamps stand in each of the six sections of the pier. The code says 28 biomarkers across six body systems, and does not say how they divide, so the sections are as even as 28 allows. */
const GROUPS = [5, 5, 5, 5, 4, 4];
/** From one lamp to the next, and the longer step where a new section begins. */
const STEP = 1.15;
const GAP = 3.5;
/** Where the first lamp stands, and where the pier begins and ends. It ends against the river wall of the Dumbo street. */
const FIRST = 3.4;
const [START, END] = [-6, 60.3];
/** Half the width of the deck, how far out the lamps stand, and how far out the railing runs. */
const EDGE = 3.6;
const LAMP = 3;
const RAIL = 3.46;

/** MetaOrtho: a timber pier in six sections, 28 lamps along it, and at the end a small clinic with one round gauge beside it, over the way out. Lit things go on `glow`. */
export function metaortho(solid: Build, lamps: { at: THREE.Vector3; u: number }[], glow: Build) {
  const c = stops[2]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(2, d), out, G + lift, turn);
  const plank = mix(c.top, c.horizon, 0.34);
  const timber = mix(c.top, c.horizon, 0.5);
  const beam = mix(c.deep, c.horizon, 0.2);
  const dark = mix(c.deep, c.horizon, 0.12);
  const iron = mix(c.deep, INK, 0.4);
  const pale = mix(c.accent, CREAM, 0.45);
  const slate = mix(c.top, c.horizon, 0.22);
  const shine = mix(WARM, "#ffffff", 0.45);
  const rope = mix(CREAM, c.horizon, 0.3);
  const lit = glow;
  const stone = mix(pale, c.horizon, 0.3);

  /* Where each section begins, halfway across the longer step. */
  const starts: number[] = [];
  const spots: number[] = [];
  let next = FIRST;
  for (const n of GROUPS) {
    starts.push(next - GAP / 2);
    for (let i = 0; i < n; i++) spots.push(next + i * STEP);
    next += (n - 1) * STEP + GAP;
  }

  /* ---------- Small parts used all along the pier ---------- */

  /** A bar on a slant that keeps clear of its neighbors. */
  const bar = (f: Frame, a: [number, number, number], b: [number, number, number], t: number, color: string) => rod(solid, point(f, ...a), point(f, ...b), t, color);
  /** A railing between two points on a deck: posts with caps, a handrail, a foot rail and thin uprights. */
  const railing = (f: Frame, a: THREE.Vector3, b: THREE.Vector3, last = true) => {
    const n = Math.max(1, Math.round(a.distanceTo(b) / 1.3));
    const m = n * 5;
    for (let k = 0; k <= m; k++) {
      if (k === m && !last) break;
      const p: Frame = { ...f, o: a.clone().lerp(b, k / m) };
      if (k % 5) solid.box(p, 0, 0.53, 0, 0.03, 0.74, 0.03, iron, FLAT);
      else {
        solid.box(p, 0, 0.5, 0, 0.12, 1, 0.12, timber);
        solid.box(p, 0, 1.05, 0, 0.18, 0.05, 0.18, beam, FLAT);
      }
    }
    for (const [y, t] of [[0.94, 0.08], [0.17, 0.06]] as const) rod(solid, a.clone().setY(a.y + y), b.clone().setY(b.y + y), t, timber);
  };
  /** A life ring hung flat against something, facing the way the patch faces. */
  const ring = (f: Frame, x: number, y: number, z: number, r = 0.27) => {
    for (let k = 0; k < 12; k++) {
      const a = ((k + 0.5) / 12) * Math.PI * 2;
      solid.box(tilt(f, x + Math.cos(a) * r, y + Math.sin(a) * r, z, a), 0, 0, 0, 0.12, r * 0.56, 0.09, k % 3 ? CREAM : c.horizon, FLAT);
    }
  };
  /** An iron cleat bolted to the kerb. */
  const cleat = (f: Frame, y: number) => {
    solid.box(f, 0, y + 0.02, 0, 0.16, 0.04, 0.34, iron, FLAT);
    for (const z of [-0.08, 0.08]) solid.box(f, 0, y + 0.09, z, 0.07, 0.12, 0.06, iron, FLAT);
    solid.box(f, 0, y + 0.17, 0, 0.08, 0.06, 0.5, iron, FLAT);
  };
  /** A mooring post with an iron cap and three turns of rope. */
  const bollard = (f: Frame, h = 0.8) => {
    drum(solid, f, h / 2, 0.17, h, beam);
    drum(solid, f, h + 0.04, 0.21, 0.08, iron);
    for (let k = 0; k < 3; k++) drum(solid, f, h * 0.42 + k * 0.075, 0.2 + (k % 2) * 0.015, 0.06, rope);
  };
  /** A coil of thin rope lying on the deck, with its loose end trailing off. */
  const coil = (f: Frame) => {
    const cord = mix(rope, beam, 0.58);
    const lay = (a: number, r: number): [number, number, number] => [Math.cos(a) * r, 0.022, Math.sin(a) * r];
    for (let i = 0; i < 33; i++) {
      const a = (i / 11) * Math.PI * 2;
      bar(f, lay(a, 0.1 + i * 0.0051), lay(a + 0.59, 0.1051 + i * 0.0051), i % 2 ? 0.034 : 0.036, i % 3 ? cord : mix(cord, beam, 0.35));
    }
    const end = (33 / 11) * Math.PI * 2;
    const tail: [number, number, number][] = [lay(end, 0.268), lay(end + 0.55, 0.33), lay(end + 0.8, 0.44), lay(end + 0.75, 0.56), lay(end + 0.95, 0.66)];
    for (let i = 0; i + 1 < tail.length; i++) bar(f, tail[i]!, tail[i + 1]!, 0.034, cord);
  };
  /** The legs under a deck: piles down into the water, tied together at every stage and crossed between. `down` is how far the water is. */
  const bent = (f: Frame, xs: number[], top: number) => {
    const down = f.o.y + 7;
    const [a, b] = [xs[0]!, xs[xs.length - 1]!];
    for (const x of xs) {
      solid.pile(f, x, 0, 0.34, 0.34, top, beam);
      solid.box(f, x, top - 0.12, 0, 0.42, 0.1, 0.42, iron, FLAT);
      /* The band the tide leaves. */
      solid.box(f, x, 0.9 - down, 0, 0.4, 1.5, 0.4, dark, FLAT);
    }
    /* The cap beam is two timbers bolted either side of the piles. */
    for (const z of [-0.25, 0.25]) solid.box(f, (a + b) / 2, top - 0.36, z, b - a + 0.9, 0.3, 0.14, beam);
    const stages = 3;
    const y0 = top - 0.6;
    const h = (down + y0 - 1.6) / stages;
    for (let k = 0; k < stages; k++) {
      const y = y0 - k * h;
      solid.box(f, (a + b) / 2, y - h, 0.23, b - a + 0.5, 0.2, 0.12, beam);
      bar(f, [a, y - 0.1, -0.23], [b, y - h + 0.1, -0.23], 0.13, beam);
      bar(f, [b, y - 0.1, 0.23], [a, y - h + 0.1, 0.23], 0.13, beam);
    }
  };
  /** A side platform: planks on joists on piles, with a kerb round it. x0 to x1 is its reach across, and the patch is its middle along the pier. */
  const platform = (f: Frame, x0: number, x1: number, len: number, seed: number) => {
    const [lo, hi] = [Math.min(x0, x1), Math.max(x0, x1)];
    const roll = dice(seed);
    const n = Math.round(len / 0.36);
    for (let k = 0; k < n; k++) solid.box(f, (lo + hi) / 2, -0.06, -len / 2 + ((k + 0.5) * len) / n, hi - lo, 0.12, len / n - 0.02, mix(plank, k % 2 ? c.top : c.horizon, roll() * 0.14));
    for (let x = lo + 0.25; x < hi; x += (hi - lo - 0.5) / Math.max(2, Math.round((hi - lo) / 1.4))) solid.box(f, x, -0.24, 0, 0.14, 0.24, len - 0.1, beam);
    for (const s of [-1, 1]) solid.box(f, (lo + hi) / 2, -0.16, s * (len / 2 + 0.05), hi - lo + 0.1, 0.34, 0.1, timber);
    const far = Math.abs(x1) > Math.abs(x0) ? x1 : x0;
    solid.box(f, far + Math.sign(far) * 0.05, -0.16, 0, 0.1, 0.34, len + 0.2, timber);
    for (const z of [-len / 2 + 0.4, len / 2 - 0.4]) bent(sub(f, 0, 0, z), [lo + 0.5, hi - 0.4], -0.36);
  };

  /** A tight sprig on a stem: a dark heart with small leaves close round it. Each leaf starts inside the heart, so none hangs in the air. */
  const greens = [mix(c.horizon, c.accent, 0.12), mix(c.horizon, c.accent, 0.4), mix(c.horizon, c.top, 0.2)];
  const shade = mix(c.top, c.horizon, 0.3);
  const sprig = (o: THREE.Vector3, n: number, size: number, roll: () => number) => {
    const F: Frame = { ...at(0), o };
    solid.box(tilt(sub(F, 0, 0, 0, roll() * 3), 0, 0, 0, roll()), 0, 0, 0, size * 1.1, size * 1.1, size * 1.1, shade, FLAT);
    for (let i = 0; i < n; i++) {
      const L = tilt(sub(F, 0, 0, 0, i * 2.4 + roll()), 0, 0, 0, roll() * 2 - 0.8);
      solid.box(L, size * 0.62, 0, 0, size * 0.72, size * 0.5, size * 0.85, greens[Math.floor(roll() * 3)]!, FLAT);
    }
  };
  /** A clipped shrub: a dark mound on short stems, covered all over in small leaves. w and d are the soil it covers and h is how tall it grows. */
  const shrub = (f: Frame, y: number, w: number, d: number, h: number, n: number, seed: number) => {
    const roll = dice(seed);
    for (const e of [-0.28, 0.28]) solid.box(f, w > d ? e * w : 0, y + h * 0.14, w > d ? 0 : e * d, 0.05, h * 0.34, 0.05, beam, FLAT);
    const [a, b, e] = [w * 0.56, h * 0.42, d * 0.56];
    const mid = y + h * 0.58;
    for (const [k, q] of [[1.2, 1.5], [1.5, 1.1], [1.62, 0.6]] as const) solid.box(f, 0, mid, 0, a * k, b * q, e * k, shade, FLAT);
    for (let i = 0; i < n; i++) {
      const v = 1 - (2 * (i + 0.5)) / n;
      const u = Math.sqrt(1 - v * v);
      const t = i * 2.39996;
      const p = point(f, Math.cos(t) * u * a, mid + v * b, Math.sin(t) * u * e);
      const size = 0.13 + roll() * 0.06;
      solid.box(tilt(sub({ ...f, o: p }, 0, 0, 0, roll() * 3), 0, 0, 0, roll() * 1.4), 0, 0, 0, size, size * 0.8, size, greens[v < -0.3 ? 2 : Math.floor(roll() * 3)]!, FLAT);
    }
  };
  /** A hipped roof laid in courses of slate, with a pale ridge down each corner. */
  const hipped = (f: Frame, y: number, half: number, rise: number, rows: number) => {
    const roll = dice(41);
    const a = Math.atan2(rise, half);
    const run = Math.hypot(rise, half) / rows;
    for (let q = 0; q < 4; q++) {
      const F = sub(f, 0, 0, 0, q * HALF);
      for (let i = 0; i < rows; i++) {
        const t = (i + 0.5) / rows;
        const w = 2 * half * (1 - i / rows);
        const S = ramp(F, 0, y + rise * t + 0.03, -half * (1 - t), -a + 0.07);
        const n = Math.max(1, Math.round(w / 0.36));
        for (let k = 0; k < n; k++) solid.box(S, -w / 2 + ((k + 0.5) * w) / n, 0, 0, w / n - 0.015, 0.05, run * 1.14, mix(slate, roll() < 0.5 ? c.horizon : c.top, roll() * 0.22), FLAT);
      }
      bar(F, [-half, y + 0.05, -half], [0, y + rise + 0.05, 0], 0.09, pale);
      solid.box(F, 0, y - 0.02, -half + 0.02, half * 2 + 0.06, 0.12, 0.08, pale);
    }
    /* The underside, so there is no looking up into it. */
    solid.box(f, 0, y - 0.04, 0, half * 2 - 0.1, 0.05, half * 2 - 0.1, beam);
  };

  /* ---------- The deck ---------- */

  /* One board at a time, so the pier bends and falls with the rail. Each course is two boards, and the joint between them moves from course to course. The boards of every second section are a shade lighter. */
  const roll = dice(28);
  const courses = Math.round((END - START) / 0.4);
  for (let k = 0; k < courses; k++) {
    const d = START + (k + 0.5) * 0.4;
    const f = at(d);
    const ground = starts.filter((a) => a < d).length % 2 ? plank : mix(plank, pale, 0.09);
    const joint = [-1.6, 0.9, 2, -0.7][k % 4]!;
    for (const [a, b] of [[-EDGE, joint], [joint, EDGE]] as const) {
      const tone = mix(ground, roll() < 0.5 ? c.top : c.horizon, roll() * 0.16);
      solid.box(f, (a + b) / 2, -0.06, 0, b - a - 0.02, 0.12, 0.38, tone);
      /* A pair of nails where two boards meet. The outer ends lie under the railing, where nobody would see any. */
      for (const x of [a === -EDGE ? b - 0.14 : a + 0.14]) for (const z of [-0.1, 0.1]) if (Math.abs(x) > 1) solid.box(f, x, 0.003, z, 0.035, 0.012, 0.035, dark, FLAT);
    }
  }
  /* Under the boards: four stringers, and a kerb raised on blocks so rain runs off. Then the legs, every four units. */
  for (let d = START; d < END - 0.1; d += 2) {
    const e = Math.min(END, d + 2);
    const p = at(d);
    const q = at(e);
    for (const x of [-3.3, -1.15, 1.15, 3.3]) rod(solid, point(p, x, -0.24, 0), point(q, x, -0.24, 0), 0.22, beam);
  }
  const bents: Frame[] = [];
  for (let d = START + 0.6; d < END; d += 3.95) {
    const f = at(d);
    bents.push(f);
    bent(f, [-3.3, -1.15, 1.15, 3.3], -0.36);
  }
  for (let i = 0; i + 1 < bents.length; i++) {
    const [p, q] = [bents[i]!, bents[i + 1]!];
    for (const x of [-3.52, 3.52]) {
      for (const y of [-5.2, -9.8]) rod(solid, point(p, x, y, 0), point(q, x, y, 0), 0.14, beam);
      rod(solid, point(p, x, i % 2 ? -5.2 : -0.8, 0), point(q, x, i % 2 ? -0.8 : -5.2, 0), 0.12, beam);
    }
  }

  /* The kerb and the railing run the whole way, and stop where a side platform opens off the pier. */
  const bays: { d: number; s: 1 | -1; len: number; reach: number }[] = [
    { d: 1, s: -1, len: 3.9, reach: 9.6 },
    { d: 9.7, s: -1, len: 3.9, reach: 7.2 },
    { d: 17.5, s: -1, len: 4.2, reach: 7.2 },
    { d: 25.95, s: 1, len: 2.6, reach: 8.6 },
    { d: 34.4, s: 1, len: 4.4, reach: 10 },
    { d: 51.2, s: 1, len: 12.4, reach: 12.2 },
    { d: 42.5, s: -1, len: 3.7, reach: 7 },
  ];
  /* The way down to the landing stage. */
  const LADDER = 36.95;
  for (const s of [-1, 1] as const) {
    const gaps = bays.filter((b) => b.s === s).map((b): [number, number] => [b.d - b.len / 2, b.d + b.len / 2]);
    if (s < 0) gaps.push([LADDER - 0.5, LADDER + 0.5]);
    gaps.sort((a, b) => a[0] - b[0]);
    let d = START + 0.1;
    for (const [a, b] of [...gaps, [END, END] as [number, number]]) {
      const n = Math.max(1, Math.round((a - d) / 2.6));
      for (let k = 0; k < n; k++) {
        const [p, q] = [at(d + ((a - d) * k) / n), at(d + ((a - d) * (k + 1)) / n)];
        railing(p, point(p, s * RAIL, 0, 0), point(q, s * RAIL, 0, 0), k === n - 1);
        rod(solid, point(p, s * (EDGE - 0.32), 0.12, 0), point(q, s * (EDGE - 0.32), 0.12, 0), 0.12, beam);
        solid.box(p, s * (EDGE - 0.32), 0.03, 0, 0.14, 0.06, 0.3, dark, FLAT);
      }
      d = b;
    }
  }

  /* ---------- The 28 lamps ---------- */

  /* A post on an iron shoe, a collar, a bar for the lamplighter's ladder, and a cage with a stepped cap round the light. */
  spots.forEach((d, i) => {
    const s = i % 2 ? 1 : -1;
    const f = at(d, s * LAMP);
    const post = starts.filter((a) => a < d).length % 2 ? timber : mix(timber, pale, 0.5);
    solid.box(f, 0, 0.05, 0, 0.34, 0.1, 0.34, iron);
    solid.box(f, 0, 0.24, 0, 0.24, 0.3, 0.24, beam);
    solid.box(f, 0, 0.42, 0, 0.29, 0.05, 0.29, iron, FLAT);
    solid.box(f, 0, 1.1, 0, 0.12, 1.36, 0.12, post);
    solid.box(f, 0, 1.06, 0, 0.17, 0.06, 0.17, iron, FLAT);
    solid.box(f, 0, 1.62, 0, 0.42, 0.045, 0.045, iron, FLAT);
    for (const e of [-1, 1]) solid.box(f, e * 0.22, 1.62, 0, 0.06, 0.07, 0.07, iron, FLAT);
    solid.box(f, 0, 1.76, 0, 0.2, 0.06, 0.2, iron, FLAT);
    solid.box(f, 0, 1.83, 0, 0.36, 0.06, 0.36, iron);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(f, a * 0.15, 2.06, b * 0.15, 0.03, 0.4, 0.03, iron, FLAT);
    solid.box(f, 0, 2.28, 0, 0.42, 0.06, 0.42, iron);
    solid.box(f, 0, 2.34, 0, 0.29, 0.07, 0.29, iron, FLAT);
    solid.box(f, 0, 2.41, 0, 0.16, 0.07, 0.16, iron, FLAT);
    solid.box(f, 0, 2.5, 0, 0.06, 0.12, 0.06, pale, FLAT);
    lamps.push({ at: point(f, 0, 2.06, 0), u: along(2, d) });
  });

  /* ---------- A pair of stone markers where each section begins ---------- */

  /* They stand in the two rows of lamps and no taller, so the boards behind stay in view. One lit slot at the first section, two at the second, up to six, and each pair has its own cap. */
  starts.forEach((d, i) => {
    for (const s of [-1, 1]) {
      const g = at(d, s * LAMP);
      solid.box(g, 0, 0.12, 0, 0.66, 0.24, 0.66, mix(pale, c.horizon, 0.5), STONE);
      solid.box(g, 0, 0.04, 0, 0.76, 0.08, 0.76, stone);
      solid.box(g, 0, 0.27, 0, 0.56, 0.06, 0.56, pale, FLAT);
      solid.box(g, 0, 1.385, 0, 0.53, 0.05, 0.53, stone, FLAT);
      /* A thin frame round the panel of slots. */
      for (const e of [-1, 1]) {
        solid.box(g, e * 0.165, 0.86, -0.25, 0.03, 1.08, 0.07, pale, FLAT);
        solid.box(g, 0, 0.86 + e * 0.525, -0.25, 0.3, 0.03, 0.066, pale, FLAT);
      }
      solid.box(g, 0, 0.86, 0, 0.46, 1.12, 0.46, stone, STONE);
      solid.box(g, 0, 0.86, -0.24, 0.3, 1.02, 0.04, dark, FLAT);
      for (let k = 0; k <= i; k++) lit.box(g, 0, 0.445 + k * 0.166, -0.27, 0.22, 0.09, 0.04, WARM, FLAT);
      solid.box(g, 0, 1.46, 0, 0.6, 0.1, 0.6, pale);
      solid.box(g, 0, 1.55, 0, 0.42, 0.08, 0.42, stone);
      const top = sub(g, 0, 1.59, 0);
      if (i === 0) {
        /* A turned stone ball on a short neck. */
        drum(solid, top, 0.05, 0.09, 0.12, stone);
        for (let k = 0; k < 7; k++) drum(solid, top, 0.11 + (k + 0.5) * 0.055, 0.2 * Math.sqrt(1 - ((k - 3) / 3.7) ** 2), 0.056, pale);
      }
      if (i === 1) for (let k = 0; k < 5; k++) solid.box(top, 0, 0.05 + k * 0.09, 0, 0.38 - k * 0.075, 0.09, 0.38 - k * 0.075, k % 2 ? stone : pale, FLAT);
      if (i === 2) for (let k = 0; k < 4; k++) solid.box(tilt(top, 0, 0.24, 0, (k * Math.PI) / 4), 0, 0, 0, 0.44, 0.18, 0.16 - k * 0.004, pale, FLAT);
      if (i === 3) solid.box(tilt(top, 0, 0.23, 0, HALF / 2), 0, 0, 0, 0.32, 0.32, 0.3, pale);
      if (i === 4) for (const e of [-1, 1]) {
        /* Two short round columns, each with a foot and a cap. */
        const q = sub(top, e * 0.115, 0, 0);
        solid.box(q, 0, 0.025, 0, 0.2, 0.05, 0.22, stone, FLAT);
        drum(solid, q, 0.18, 0.07, 0.28, pale);
        drum(solid, q, 0.3, 0.085, 0.03, stone);
        solid.box(q, 0, 0.345, 0, 0.19, 0.05, 0.21, pale, FLAT);
      }
      /* A stone urn with a wide lip and a lid. No light in it: only the 28 lamps are lamps. */
      if (i === 5) for (const [y, r, h] of [[0.03, 0.15, 0.06], [0.09, 0.075, 0.08], [0.155, 0.14, 0.06], [0.215, 0.19, 0.07], [0.285, 0.215, 0.08], [0.35, 0.265, 0.05], [0.4, 0.17, 0.05], [0.445, 0.1, 0.05], [0.495, 0.05, 0.06]] as const) drum(solid, top, y, r, h, y === 0.09 || y === 0.35 ? stone : pale);
    }
    /* The same count again in short brass strips let into the boards by the right kerb. */
    for (let k = 0; k <= i; k++) solid.box(at(d - 0.55 - k * 0.2, 2.98), 0, 0.006, 0, 0.36, 0.02, 0.08, pale, FLAT);
  });

  /* ---------- Section 1: the pier keeper's kiosk ---------- */
  {
    const b = bays[0]!;
    const f = at(b.d);
    platform(f, -EDGE, -b.reach, b.len, 5);
    railing(f, point(f, -b.reach + 0.12, 0, -b.len / 2 + 0.1), point(f, -b.reach + 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, -b.reach + 0.12, 0, e * (b.len / 2 - 0.1)), point(f, -EDGE - 0.1, 0, e * (b.len / 2 - 0.1)));
    /* It stands well out from the pier, so its roof is clear of the line from the rider to the billboard past the far end. */
    const k = sub(f, -8, 0, 0.1);
    const [w, h] = [2.1, 2.34];
    solid.box(k, 0, 0.08, 0, w + 0.2, 0.16, w + 0.2, beam);
    solid.box(k, 0, 0.6, 0, w, 0.9, w, timber, PLANK);
    solid.box(k, 0, 1.08, 0, w + 0.14, 0.08, w + 0.14, pale);
    solid.box(k, 0, 1.75, 0, w - 0.3, 1.3, w - 0.3, dark, FLAT);
    solid.box(k, 0, h - 0.02, 0, w + 0.06, 0.2, w + 0.06, timber);
    for (const x of [-1, 1]) for (const z of [-1, 1]) solid.box(k, x * (w / 2 - 0.07), 1.22, z * (w / 2 - 0.07), 0.18, 2.22, 0.18, beam);
    /* A window on each face, with a lit pane, bars and a sill, and a shutter propped open over it. */
    for (const turn of [0, -HALF, HALF, Math.PI]) {
      const F = sub(k, 0, 0, 0, turn);
      const z = -w / 2 + 0.13;
      lit.box(F, 0, 1.72, z, 1.5, 1, 0.05, WARM, FLAT);
      for (const x of [-0.75, -0.25, 0.25, 0.75]) solid.box(F, x, 1.72, z - 0.05, 0.06, 1.1, 0.08, beam, FLAT);
      for (const y of [1.2, 1.9, 2.24]) solid.box(F, 0, y, z - 0.06, 1.6, 0.05, 0.07, beam, FLAT);
      const S = ramp(F, 0, 2.3, -w / 2 - 0.3, -0.5);
      solid.box(S, 0, 0, 0, 1.6, 0.05, 0.72, slate, PLANK);
      for (const x of [-0.7, 0.7]) bar(F, [x, 1.2, -w / 2], [x, 2.14, -w / 2 - 0.56], 0.035, iron);
    }
    /* A slate roof with a small slatted vent on top. */
    hipped(k, h + 0.12, w / 2 + 0.34, 0.72, 5);
    solid.box(k, 0, h + 0.86, 0, 0.34, 0.12, 0.34, pale);
    solid.box(k, 0, h + 1, 0, 0.2, 0.18, 0.2, beam, FLAT);
    for (let i = 0; i < 3; i++) solid.box(k, 0, h + 0.95 + i * 0.055, 0, 0.25, 0.025, 0.25, pale, FLAT);
    solid.box(k, 0, h + 1.13, 0, 0.36, 0.06, 0.36, slate);
    solid.box(k, 0, h + 1.23, 0, 0.05, 0.16, 0.05, pale, FLAT);
    /* A gutter pipe down one corner, and a bench by the door. */
    solid.box(k, w / 2 + 0.06, 1.2, w / 2 + 0.06, 0.07, 2.4, 0.07, iron, FLAT);
    for (let i = 0; i < 3; i++) solid.box(f, -6.1 + i * 0.14, 0.45, 1.05, 0.12, 0.05, 1.3, pale, FLAT);
    for (const z of [0.55, 1.55]) solid.box(f, -5.96, 0.21, z, 0.36, 0.42, 0.07, iron);
  }

  /* ---------- Section 2: a waiting shelter ---------- */
  {
    const b = bays[1]!;
    const f = at(b.d);
    platform(f, -EDGE, -b.reach, b.len, 9);
    for (const e of [-1, 1]) railing(f, point(f, -b.reach + 0.12, 0, e * (b.len / 2 - 0.1)), point(f, -EDGE - 0.1, 0, e * (b.len / 2 - 0.1)));
    const k = sub(f, -5.6, 0, 0);
    /* It is kept lower than the lamps, so the billboard past the end of the pier stays in view over it. Its ridge runs across the pier, so the rider sees the slope of the roof first and the open side in passing. */
    const [w, d, h] = [2.6, 3, 2.02];
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      solid.box(k, (x * w) / 2, h / 2, (z * d) / 2, 0.16, h, 0.16, timber);
      solid.box(k, (x * w) / 2, 0.1, (z * d) / 2, 0.26, 0.2, 0.26, iron);
      bar(k, [(x * w) / 2, h - 0.7, (z * d) / 2], [(x * w) / 2, h - 0.05, (z * d) / 2 - z * 0.65], 0.09, timber);
    }
    for (const x of [-1, 1]) solid.box(k, (x * w) / 2, h, 0, 0.18, 0.2, d + 0.7, beam);
    for (const z of [-1, 1]) solid.box(k, 0, h, (z * d) / 2, w + 0.4, 0.18, 0.16, beam);
    const rise = 0.42;
    const run = d / 2 + 0.4;
    const len = Math.hypot(rise, run);
    const ang = Math.atan2(rise, run);
    for (const z of [-1, 1]) {
      const R = ramp(k, 0, h + 0.14 + rise / 2, (z * run) / 2, z * ang);
      for (let i = 0; i < 7; i++) solid.box(R, 0, 0.02 * (i % 2), -len / 2 + ((i + 0.5) * len) / 7, w + 0.8, 0.09, len / 7 + 0.03, i % 2 ? slate : mix(slate, c.horizon, 0.14));
      for (const x of [-1, 1]) solid.box(R, x * (w / 2 + 0.44), 0, 0, 0.08, 0.2, len, pale, FLAT);
    }
    solid.box(k, 0, h + 0.2 + rise, 0, w + 0.96, 0.12, 0.24, pale);
    for (const x of [-1, 1]) for (let i = 0; i < 5; i++) solid.box(k, (x * w) / 2, h + 0.14 + (i * rise) / 5.4, 0, 0.07, rise / 5.4, d * (1 - i / 5), timber);
    /* A light strip tucked up behind the eave beam, so the bench is lit and no lamp shows. */
    lit.box(k, 0, h - 0.115, -d / 2 + 0.16, w - 0.5, 0.04, 0.08, WARM, FLAT);
    /* The back is boarded to shoulder height, with open slats above it, and a bench runs along it. */
    for (let i = 0; i < 9; i++) solid.box(k, -w / 2, 0.75, -d / 2 + ((i + 0.5) * d) / 9, 0.07, 1.4, d / 9 - 0.03, i % 2 ? plank : timber);
    for (let i = 0; i < 2; i++) solid.box(k, -w / 2, 1.6 + i * 0.2, 0, 0.06, 0.08, d, timber, FLAT);
    for (let i = 0; i < 3; i++) solid.box(k, -w / 2 + 0.24 + i * 0.17, 0.5, 0, 0.14, 0.06, d - 0.3, pale);
    for (const z of [-1.2, 0, 1.2]) solid.box(k, -w / 2 + 0.4, 0.24, z, 0.42, 0.46, 0.08, iron);
    for (let i = 0; i < 2; i++) solid.box(k, -w / 2 + 0.12, 0.78 + i * 0.2, 0, 0.05, 0.14, d - 0.3, pale);
    ring(sub(k, 0, 0, 0, HALF), -d / 2 - 0.02, 1.35, w / 2 - 0.02 - w - 0.1, 0.25);
  }

  /* ---------- Section 3: a pergola with planters ---------- */
  {
    const b = bays[2]!;
    const f = at(b.d);
    platform(f, -EDGE, -b.reach, b.len, 13);
    railing(f, point(f, -b.reach + 0.12, 0, -b.len / 2 + 0.1), point(f, -b.reach + 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, -b.reach + 0.12, 0, e * (b.len / 2 - 0.1)), point(f, -EDGE - 0.1, 0, e * (b.len / 2 - 0.1)));
    const k = sub(f, -5.45, 0, 0);
    for (const x of [-1.25, 1.25]) {
      for (const z of [-1.6, 0, 1.6]) {
        solid.box(k, x, 1.1, z, 0.18, 2.2, 0.18, pale);
        solid.box(k, x, 0.16, z, 0.28, 0.32, 0.28, timber);
        solid.box(k, x, 2.05, z, 0.26, 0.08, 0.26, timber, FLAT);
      }
      for (const e of [-1, 1]) solid.box(k, x + e * 0.13, 2.26, 0, 0.08, 0.24, 4.5, timber);
    }
    for (let i = 0; i < 12; i++) {
      const z = -2.1 + (i * 4.2) / 11;
      solid.box(k, 0, 2.45, z, 3.5, 0.2, 0.08, i % 2 ? pale : mix(pale, c.horizon, 0.25));
      for (const e of [-1, 1]) solid.box(k, e * 1.82, 2.49, z, 0.14, 0.12, 0.08, pale, FLAT);
    }
    for (const x of [-0.9, 0, 0.9]) solid.box(k, x, 2.58, 0, 0.07, 0.08, 4.4, timber, FLAT);
    /* Clipped shrubs in two planters, and a vine that climbs a post at each end and runs along the rafters, in the level's own blue greens. */
    for (const z of [-0.8, 0.8]) {
      solid.box(k, -1.2, 0.3, z, 0.6, 0.5, 1.2, timber, PLANK);
      solid.box(k, -1.2, 0.57, z, 0.68, 0.06, 1.28, beam);
      solid.box(k, -1.2, 0.605, z, 0.5, 0.03, 1.1, dark, FLAT);
      shrub(sub(k, -1.2, 0, z), 0.61, 0.5, 1.1, 0.7, 48, 33 + Math.round(z * 10));
    }
    const leaf = dice(33);
    const vine = (pts: [number, number, number][], every: number) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        bar(k, pts[i]!, pts[i + 1]!, 0.05, beam);
        const [a, b] = [point(k, ...pts[i]!), point(k, ...pts[i + 1]!)];
        const n = Math.max(1, Math.round(a.distanceTo(b) / every));
        for (let j = 0; j < n; j++) sprig(a.clone().lerp(b, (j + 0.5) / n), 5, 0.12, leaf);
      }
    };
    for (const [x, z] of [[-1.25, -1.6], [1.25, 1.6]] as const) {
      const climb: [number, number, number][] = [];
      for (let i = 0; i <= 8; i++) climb.push([x + (i & 2 ? 0.12 : -0.12), 0.02 + i * 0.29, z + ((i + 1) & 2 ? 0.12 : -0.12)]);
      vine(climb, 0.2);
      vine([climb[8]!, [x * 0.85, 2.64, z * 0.9], [x * 0.5, 2.66, z * 0.4], [x * 0.7, 2.66, -z * 0.3], [x * 0.2, 2.66, -z]], 0.17);
      /* Two shoots that hang from the rafters. */
      vine([[x * 0.5, 2.66, z * 0.4], [x * 0.52, 2.2, z * 0.42]], 0.13);
      vine([[x * 0.7, 2.66, -z * 0.3], [x * 0.72, 2.1, -z * 0.28]], 0.13);
    }
    for (let i = 0; i < 3; i++) solid.box(k, -0.1 + i * 0.17, 0.48, 0, 0.14, 0.06, 1.7, timber);
    for (const z of [-0.65, 0.65]) solid.box(k, 0.07, 0.23, z, 0.42, 0.44, 0.08, iron);
  }

  /* ---------- Section 4: a timber derrick on its own stage, with its arm out over the water ---------- */
  /* It stands well off the pier on the right. Nearer in, its arm would cross the skyline and be cut by the top of the picture. */
  {
    const b = bays[3]!;
    const f = at(b.d);
    platform(f, EDGE, b.reach, b.len, 19);
    railing(f, point(f, b.reach - 0.12, 0, -b.len / 2 + 0.1), point(f, b.reach - 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, b.reach - 0.12, 0, e * (b.len / 2 - 0.1)), point(f, EDGE + 0.1, 0, e * (b.len / 2 - 0.1)));
    /* The arm runs along x on this patch, out over the water and a little ahead. */
    const m = sub(f, 7.1, 0, 0, -0.6);
    const top = 4.9;
    for (const a of [0, HALF]) solid.box(sub(m, 0, 0, 0, a), 0, 0.1 + (a ? 0.012 : 0), 0, 1.7, 0.2, 0.24, beam);
    drum(solid, m, 0.27, 0.46, 0.14, iron);
    drum(solid, m, 0.38, 0.36, 0.08, beam);
    solid.box(m, 0, (0.4 + top + 1.2) / 2, 0, 0.28, top + 0.8, 0.28, timber);
    for (const y of [0.9, 2.5, top - 0.25, top + 1]) solid.box(m, 0, y, 0, 0.35, 0.08, 0.35, iron, FLAT);
    solid.box(m, 0, top + 1.25, 0, 0.4, 0.08, 0.4, pale, FLAT);
    const [tip, tail] = [4.3, -1.7];
    for (const z of [-0.21, 0.21]) solid.box(m, (tip + tail) / 2, top, z, tip - tail, 0.24, 0.1, timber);
    for (let i = 0; i <= 8; i++) solid.box(m, 0.4 + ((tip - 0.5) * i) / 8, top, 0, 0.08, 0.16, 0.34, beam, FLAT);
    for (const s of [-1, 1]) bar(m, [0, 3.5, 0], [s * 1.25, top - 0.1, 0], 0.13, timber);
    for (const z of [-0.17, 0.17]) for (const x of [tip - 0.3, 2.1, tail + 0.3]) bar(m, [0, top + 1.1, z * 0.5], [x, top + 0.12, z], 0.035, iron);
    /* The weight at the back of the arm is slabs of stone in a cradle. */
    for (let i = 0; i < 4; i++) solid.box(m, tail + 0.14 + i * 0.2, top - 0.42, 0, 0.18, 0.6, 0.7, mix(pale, c.horizon, 0.45 + (i % 2) * 0.15), STONE);
    solid.box(m, tail + 0.44, top - 0.76, 0, 1, 0.08, 0.8, iron, FLAT);
    for (const x of [tail - 0.02, tail + 0.9]) for (const z of [-0.37, 0.37]) solid.box(m, x, top - 0.4, z, 0.05, 0.8, 0.05, iron, FLAT);
    /* The winch on the mast with its two cranks, the rope over a wheel at the tip, and a crate in its sling. */
    const w = sub(m, 0.32, 0, 0, HALF);
    for (const z of [-0.26, 0.26]) solid.box(m, 0.2, 1.3, z, 0.6, 0.34, 0.05, iron, FLAT);
    for (let k = 0; k < 4; k++) solid.box(tilt(w, 0, 1.3, 0, 0), 0, 0, 0, 0.46, 0.24 - k * 0.03, 0.12 + k * 0.045, rope, FLAT);
    for (const s of [-1, 1]) bar(m, [0.32, 1.3, s * 0.32], [0.32 + s * 0.2, 1.3 + s * 0.24, s * 0.32], 0.035, pale);
    bar(m, [0.36, 1.42, 0], [0.75, top + 0.18, 0], 0.03, rope);
    bar(m, [0.75, top + 0.18, 0], [tip - 0.2, top + 0.18, 0], 0.03, rope);
    for (let k = 0; k < 3; k++) solid.box(tilt(m, tip - 0.14, top + 0.04, 0, (k * Math.PI) / 3), 0, 0, 0, 0.32, 0.18, 0.07 + k * 0.003, iron, FLAT);
    solid.box(m, tip + 0.02, top - 1, 0, 0.03, 2, 0.03, rope, FLAT);
    solid.box(m, tip + 0.02, top - 2.02, 0, 0.14, 0.18, 0.1, iron, FLAT);
    for (const a of [-1, 1]) for (const e of [-1, 1]) bar(m, [tip + 0.02, top - 2.08, 0], [tip + 0.02 + a * 0.36, top - 2.75, e * 0.36], 0.03, rope);
    crate(solid, m, tip + 0.02, top - 3.52, 0, 0.78, plank, dark);
  }

  /* ---------- Section 5: a boat shelter under a round roof, on the right ---------- */
  {
    const b = bays[4]!;
    const f = at(b.d);
    platform(f, EDGE, b.reach, b.len, 17);
    railing(f, point(f, b.reach - 0.12, 0, -b.len / 2 + 0.1), point(f, b.reach - 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, b.reach - 0.12, 0, e * (b.len / 2 - 0.1)), point(f, EDGE + 0.1, 0, e * (b.len / 2 - 0.1)));
    /* It stands well out, so the rider sees past it to the clinic. */
    const k = sub(f, 7.75, 0, 0);
    const [R, spring, d] = [1.6, 1.9, 3.5];
    for (const x of [-1, 1]) {
      for (const z of [-1, 0, 1]) {
        solid.box(k, x * R, spring / 2, (z * d) / 2, 0.16, spring, 0.16, timber);
        solid.box(k, x * R, 0.1, (z * d) / 2, 0.26, 0.2, 0.26, iron);
      }
      solid.box(k, x * R, spring + 0.02, 0, 0.2, 0.18, d + 0.5, beam);
    }
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI;
      const S = tilt(k, Math.cos(a) * (R + 0.1), spring + 0.1 + Math.sin(a) * (R + 0.1), 0, a - HALF);
      solid.box(S, 0, 0, 0, (Math.PI * (R + 0.2)) / n, 0.09, d + 0.7, i % 2 ? slate : mix(slate, c.horizon, 0.16));
      for (const z of [-1, 0, 1]) solid.box(S, 0, -0.13, (z * d) / 2, (Math.PI * R) / n, 0.16, 0.14, pale, FLAT);
      for (const z of [-1, 1]) solid.box(S, 0, 0.02, z * (d / 2 + 0.38), (Math.PI * (R + 0.24)) / n, 0.17, 0.07, pale, FLAT);
    }
    for (const z of [-1, 1]) {
      solid.box(k, 0, spring + 0.04, (z * d) / 2, R * 2, 0.14, 0.12, beam);
      solid.box(k, 0, spring + 0.8, (z * d) / 2, 0.12, 1.4, 0.1, beam);
    }
    /* A light strip along the back of the front beam, over the boat. */
    lit.box(k, 0, spring - 0.05, -d / 2 + 0.14, 2.6, 0.04, 0.08, WARM, FLAT);
    /* A rowing boat keel up on two trestles, with its oars in the rafters. */
    for (const z of [-0.95, 0.95]) {
      solid.box(k, 0, 0.62, z, 1.5, 0.1, 0.12, beam);
      for (const s of [-1, 1]) bar(k, [s * 0.45, 0.6, z], [s * 0.72, 0, z], 0.08, beam);
    }
    for (let i = 0; i < 9; i++) {
      const z = -1.4 + (i * 2.8) / 8;
      const t = 1 - Math.abs((i - 4.4) / 5.2) ** 2.2;
      for (let j = 0; j < 4; j++) solid.box(k, 0, 0.72 + j * 0.13, z, 1.25 * t * [1, 0.93, 0.74, 0.42][j]!, 0.13, 0.36, j % 2 ? CREAM : pale, FLAT);
    }
    solid.box(k, 0, 1.24, 0, 0.09, 0.1, 2.7, c.horizon, FLAT);
    for (const x of [-0.5, -0.3]) {
      solid.box(k, x, spring + 0.16, 0, 0.05, 0.05, 3.3, pale, FLAT);
      solid.box(k, x, spring + 0.16, -1.55, 0.16, 0.05, 0.6, pale, FLAT);
    }
    ring(sub(k, 0, 0, 0), -R, 1.3, -d / 2 - 0.13);
    /* A small hoist at the outer corner, with a hook over the water. */
    const h = sub(f, b.reach - 0.35, 0, 1.6);
    solid.box(h, 0, 1.4, 0, 0.16, 2.8, 0.16, iron);
    bar(h, [0, 2.7, 0], [1.7, 3.1, 0], 0.12, iron);
    bar(h, [0, 1.5, 0], [1.1, 2.94, 0], 0.08, iron);
    solid.box(h, 1.6, 1.9, 0, 0.03, 2.3, 0.03, iron, FLAT);
    solid.box(h, 1.6, 0.7, 0, 0.16, 0.22, 0.1, pale, FLAT);
    drum(solid, sub(h, 0, 0, -0.18), 1.1, 0.13, 0.2, rope);
  }

  /* ---------- Section 6: a garden seat under a round arbor ---------- */
  /* It is on the left and no taller than the lamps. Anything taller here would cross the clinic on the right or the billboard on the left. */
  {
    const b = bays[6]!;
    const f = at(b.d);
    platform(f, -EDGE, -b.reach, b.len, 29);
    railing(f, point(f, -b.reach + 0.12, 0, -b.len / 2 + 0.1), point(f, -b.reach + 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, -b.reach + 0.12, 0, e * (b.len / 2 - 0.1)), point(f, -EDGE - 0.1, 0, e * (b.len / 2 - 0.1)));
    const k = sub(f, -5.3, 0, 0);
    const [R, spring, n] = [1.3, 1.12, 12];
    const arc = (i: number, r: number) => {
      const a = (i / n) * Math.PI;
      return tilt(k, Math.cos(a) * r, spring + Math.sin(a) * r, 0, a - HALF);
    };
    for (const z of [-1.2, 0, 1.2]) {
      for (const x of [-R, R]) {
        solid.box(k, x, spring / 2, z, 0.13, spring, 0.13, pale);
        solid.box(k, x, 0.09, z, 0.22, 0.18, 0.22, iron, FLAT);
      }
      for (let i = 0; i < n; i++) solid.box(arc(i + 0.5, R), 0, 0, z, (Math.PI * (R + 0.07)) / n + 0.01, 0.13, 0.11, pale, FLAT);
    }
    for (let i = 0; i < 17; i++) solid.box(arc(((i + 0.5) * n) / 17, R + 0.1), 0, 0, 0, 0.11, 0.05, 2.9, i % 2 ? timber : mix(timber, pale, 0.3), FLAT);
    /* Lattice between the posts on the side toward the water, and a seat in front of it. */
    for (const y of [0.24, spring]) solid.box(k, -R, y, 0, 0.09, 0.09, 2.4, pale, FLAT);
    for (const z of [-0.6, 0.6]) for (let j = 0; j < 4; j++) for (const e of [-1, 1]) bar(k, [-R + e * 0.02, 0.27, z - e * (0.52 - j * 0.26)], [-R + e * 0.02, spring - 0.03, z - e * (0.26 - j * 0.26)], 0.03, pale);
    for (let i = 0; i < 3; i++) solid.box(k, -R + 0.24 + i * 0.16, 0.46, 0, 0.14, 0.06, 2.1, timber);
    for (const z of [-0.9, 0, 0.9]) solid.box(k, -R + 0.4, 0.21, z, 0.4, 0.42, 0.08, iron);
    /* A vine up two posts and round the shoulder of the arch, stopping short of the crown so the hoops stay clear, and a tub either side of the way in. */
    const leaf = dice(61);
    for (const [z, s] of [[-1.2, 1], [1.2, -1]] as const) {
      let from = point(k, s * (R + 0.09), 0.02, z);
      const steps: THREE.Vector3[] = [point(k, s * (R + 0.09), 0.4, z + 0.05), point(k, s * (R + 0.09), 0.8, z - 0.05), point(k, s * (R + 0.09), spring, z)];
      for (let i = 1; i < 6; i++) steps.push(point(arc(s > 0 ? i : n - i, R + 0.15), 0, 0, z + s * i * 0.05));
      for (const to of steps) {
        rod(solid, from, to, 0.045, beam);
        for (const e of [0.33, 0.67, 1]) sprig(from.clone().lerp(to, e), 5, 0.115, leaf);
        from = to;
      }
      const tub = sub(k, R + 0.05, 0, s * -1.52);
      drum(solid, tub, 0.2, 0.22, 0.4, timber);
      drum(solid, tub, 0.33, 0.235, 0.05, iron);
      drum(solid, tub, 0.4, 0.19, 0.03, dark);
      shrub(tub, 0.41, 0.38, 0.38, 0.5, 28, 71 + s);
    }
  }

  /* ---------- The clinic at the end of the pier, on the right ---------- */
  {
    const b = bays[5]!;
    /* Its floor is level with the pier where you step on, and the pier falls away past it. */
    const f = at(b.d, 0, 0.2);
    platform(f, EDGE + 0.05, b.reach, b.len, 21);
    solid.box(f, EDGE + 0.02, -0.2, 0, 0.08, 0.5, b.len, timber);
    railing(f, point(f, b.reach - 0.12, 0, -b.len / 2 + 0.1), point(f, b.reach - 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, b.reach - 0.12, 0, e * (b.len / 2 - 0.1)), point(f, EDGE + 0.2, 0, e * (b.len / 2 - 0.1)));
    /* K is the middle of the floor. Its front looks back down the pier, its left side opens on the rail. */
    const K = sub(f, 8.1, 0, 0.7);
    const [W, D, H] = [6, 8.4, 3.3];
    const white = mix(WARM, timber, 0.07);
    solid.box(K, 0, 0.07, 0, W + 0.5, 0.14, D + 0.5, pale);
    for (let i = 0; i < 12; i++) solid.box(K, 0, 0.16, -D / 2 + ((i + 0.5) * D) / 12, W - 0.1, 0.05, D / 12 - 0.02, i % 2 ? timber : mix(timber, CREAM, 0.12), FLAT);
    /* The two far walls are boarded outside and pale inside, so the room reads as lit. */
    solid.box(K, W / 2 - 0.06, H / 2, 0, 0.14, H, D, timber, PLANK);
    solid.box(K, 0, H / 2, D / 2 - 0.06, W, H, 0.14, timber, PLANK);
    lit.box(K, W / 2 - 0.16, H / 2 + 0.1, 0, 0.04, H - 0.2, D - 0.3, white, FLAT);
    lit.box(K, 0, H / 2 + 0.1, D / 2 - 0.16, W - 0.3, H - 0.2, 0.04, white, FLAT);
    /* Each has paneling to waist height with a rail on top, and a band where it meets the ceiling. */
    solid.box(K, 0, 0.65, D / 2 - 0.2, W - 0.36, 0.95, 0.05, pale);
    solid.box(K, W / 2 - 0.2, 0.65, 0, 0.05, 0.95, D - 0.36, pale);
    for (const [y, t] of [[1.15, 0.07], [3.2, 0.12]] as const) {
      solid.box(K, 0, y, D / 2 - 0.21, W - 0.36, t, 0.08, timber, FLAT);
      solid.box(K, W / 2 - 0.21, y, 0, 0.08, t, D - 0.36, timber, FLAT);
    }
    for (let i = 1; i < 7; i++) solid.box(K, W / 2 - 0.23, 0.65, -D / 2 + (i * D) / 7, 0.03, 0.86, 0.05, timber, FLAT);
    /* The three windows of the far wall from inside, dark with the night behind them. */
    for (const z of [-2.6, 0, 2.6]) {
      solid.box(K, W / 2 - 0.19, 1.95, z, 0.04, 1.4, 1.2, slate, FLAT);
      for (const e of [-1, 1]) solid.box(K, W / 2 - 0.21, 1.95, z + e * 0.63, 0.09, 1.5, 0.07, timber, FLAT);
      for (const y of [1.25, 2.66]) solid.box(K, W / 2 - 0.21, y, z, 0.1, 0.07, 1.36, timber, FLAT);
      solid.box(K, W / 2 - 0.22, 1.95, z, 0.05, 0.05, 1.2, timber, FLAT);
      solid.box(K, W / 2 - 0.22, 1.95, z, 0.045, 1.4, 0.04, timber, FLAT);
    }
    /* A curtain drawn across behind the couch, in folds on a rail hung from the ceiling. The couch and the scale show pale against it. */
    for (let i = 0; i < 19; i++) solid.box(K, -1.35 + i * 0.17, 1.42, -1.62 + (i % 2) * 0.07, 0.15, 2.05, 0.07, i % 2 ? c.horizon : mix(c.horizon, c.top, 0.25), FLAT);
    solid.box(K, 0.18, 2.5, -1.59, 3.4, 0.05, 0.05, iron, FLAT);
    for (const x of [-1.4, 1.75]) solid.box(K, x, 3, -1.59, 0.03, 1, 0.03, iron, FLAT);
    /* Glazing: a low boarded panel, slim bars, a rail at door height and a row of lit panes above it. */
    const glazed = (F: Frame, w: number, n: number, door: number) => {
      for (let i = 0; i <= n; i++) {
        const big = i === 0 || i === n;
        solid.box(F, -w / 2 + (i * w) / n, H / 2 + 0.1, 0, big ? 0.26 : 0.1, H, big ? 0.26 : 0.14, big ? beam : timber);
      }
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / n;
        const p = w / n - 0.12;
        lit.box(F, x, H - 0.36, 0.02, p, 0.5, 0.04, shine, FLAT);
        solid.box(F, x, H - 0.36, -0.03, 0.04, 0.5, 0.05, timber, FLAT);
        if (i === door) continue;
        solid.box(F, x, 0.42, 0, p, 0.46, 0.08, timber, PLANK);
        solid.box(F, x, 0.68, -0.02, p + 0.04, 0.07, 0.16, pale, FLAT);
        /* The edge of the pane, and one bright glint across a corner of it. */
        for (const s of [-1, 1]) solid.box(F, x + s * (p / 2 - 0.02), 1.75, 0, 0.03, 2.1, 0.04, pale, FLAT);
        if (i % 2) for (const e of [0, 0.13]) bar(F, [x - p * 0.38 + e, 2.1 + e, -0.01], [x - p * 0.12 + e, 2.5 + e, -0.01], 0.014, c.accent);
      }
      solid.box(F, 0, H - 0.67, -0.02, w, 0.1, 0.16, timber);
      solid.box(F, 0, H - 0.06, 0, w + 0.1, 0.14, 0.2, beam);
    };
    glazed(sub(K, 0, 0, -D / 2), W, 4, -1);
    glazed(sub(K, -W / 2, 0, 0, HALF), D, 6, 0);
    /* A flat roof that reaches out over the deck, with a slatted underside and a pale edge. */
    const roof = H + 0.1;
    solid.box(K, -0.2, roof + 0.18, -0.2, W + 1.7, 0.22, D + 1.7, slate);
    solid.box(K, -0.2, roof + 0.33, -0.2, W + 1.9, 0.12, D + 1.9, pale);
    /* The roof itself is slate gray sheet inside that pale edge. */
    const [rw, rd] = [W + 1.62, D + 1.62];
    const sheet = mix(slate, c.top, 0.25);
    const lead = mix(slate, pale, 0.35);
    for (let i = 0; i < 12; i++) solid.box(K, -0.2, roof + 0.4, -0.2 - rd / 2 + ((i + 0.5) * rd) / 12, rw, 0.06, rd / 12 - 0.012, i % 2 ? sheet : mix(sheet, c.horizon, 0.07), FLAT);
    /* A lit strip along the front edge and the edge over the rail. It stands clear of the roof's own shadow. */
    lit.box(K, -0.2, roof + 0.18, -0.2 - (D + 1.7) / 2 - 0.02, W + 1.4, 0.1, 0.05, shine, FLAT);
    lit.box(K, -0.2 - (W + 1.7) / 2 - 0.02, roof + 0.18, -0.2, 0.05, 0.1, D + 1.4, shine, FLAT);
    for (let i = 0; i < 26; i++) solid.box(K, -0.2, roof + 0.04, -D / 2 - 0.95 + (i * (D + 1.5)) / 25, W + 1.5, 0.08, 0.1, timber, FLAT);
    for (const z of [-D / 2 - 0.8, 0, D / 2]) {
      solid.box(K, -W / 2 - 0.8, roof / 2 + 0.05, z, 0.14, roof - 0.1, 0.14, timber);
      solid.box(K, -W / 2 - 0.8, 0.1, z, 0.24, 0.2, 0.24, iron);
    }
    solid.box(K, W / 2 - 0.3, roof / 2 + 0.05, -D / 2 - 0.8, 0.14, roof - 0.1, 0.14, timber);
    /* Fine raised seams where the sheets meet, a strip of flashing round the edge, and a gutter along the back with a bracket at every other seam. */
    for (let i = 1; i < 24; i++) solid.box(K, -0.2, roof + 0.445, -0.2 - rd / 2 + (i * rd) / 24, rw - 0.1, 0.05, 0.028, i % 2 ? mix(slate, c.horizon, 0.3) : lead, FLAT);
    for (const s of [-1, 1]) {
      solid.box(K, -0.2 + s * (rw / 2 - 0.04), roof + 0.42, -0.2, 0.09, 0.07, rd, lead, FLAT);
      solid.box(K, -0.2, roof + 0.42, -0.2 + s * (rd / 2 - 0.04), rw - 0.2, 0.066, 0.09, lead, FLAT);
    }
    const eave = -0.2 + (W + 1.9) / 2;
    solid.box(K, eave + 0.09, roof + 0.2, -0.2, 0.18, 0.04, D + 1.9, iron, FLAT);
    solid.box(K, eave + 0.19, roof + 0.27, -0.2, 0.035, 0.18, D + 1.9, iron, FLAT);
    for (let i = 0; i < 12; i++) solid.box(K, eave + 0.1, roof + 0.33, -0.2 - rd / 2 + ((i + 0.5) * rd) / 12, 0.2, 0.03, 0.05, lead, FLAT);
    /* On the roof: a skylight with a flashed kerb, and a vent with slats on all four sides under a cap. */
    const top = roof + 0.43;
    solid.box(K, 1.4, top + 0.03, 1.6, 2.1, 0.07, 2.7, lead, FLAT);
    solid.box(K, 1.4, top + 0.16, 1.6, 1.8, 0.3, 2.4, beam);
    lit.box(K, 1.4, top + 0.32, 1.6, 1.6, 0.05, 2.2, WARM, FLAT);
    for (const z of [0.5, 1.05, 1.6, 2.15, 2.7]) solid.box(K, 1.4, top + 0.35, z, 1.7, 0.05, 0.06, beam, FLAT);
    for (const x of [0.54, 1.4, 2.26]) solid.box(K, x, top + 0.352, 1.6, 0.06, 0.06, 2.3, beam, FLAT);
    const vent = sub(K, 1.9, top, -1.6);
    solid.box(vent, 0, 0.03, 0, 1.16, 0.07, 1.16, lead, FLAT);
    solid.box(vent, 0, 0.38, 0, 0.66, 0.72, 0.66, dark, FLAT);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(vent, a * 0.37, 0.38, b * 0.37, 0.1, 0.72, 0.1, timber, FLAT);
    for (let q = 0; q < 4; q++) {
      const F = sub(vent, 0, 0, 0, q * HALF);
      solid.box(F, 0, 0.12, -0.37, 0.64, 0.12, 0.08, timber, FLAT);
      for (let i = 0; i < 5; i++) solid.box(ramp(F, 0, 0.25 + i * 0.105, -0.37, 0.6), 0, 0, 0, 0.64, 0.025, 0.12, lead, FLAT);
    }
    solid.box(vent, 0, 0.77, 0, 1.02, 0.07, 1.02, slate);
    solid.box(vent, 0, 0.85, 0, 0.66, 0.09, 0.66, sheet, FLAT);
    solid.box(vent, 0, 0.93, 0, 0.3, 0.07, 0.3, lead, FLAT);
    /* Inside: an examination couch with its lamp, a desk, and two chairs for the two physicians. */
    const floor = 0.19;
    const chair = (x: number, z: number, turn: number) => {
      const q = sub(K, x, floor, z, turn);
      for (const a of [-1, 1]) for (const e of [-1, 1]) solid.box(q, a * 0.27, 0.22, e * 0.25, 0.06, 0.44, 0.06, iron, FLAT);
      solid.box(q, 0, 0.49, 0, 0.68, 0.14, 0.64, c.horizon);
      const back = ramp(q, 0, 0.98, 0.33, 0.12);
      solid.box(back, 0, 0, 0, 0.68, 0.86, 0.11, c.horizon);
      solid.box(back, 0, 0.45, 0, 0.72, 0.06, 0.14, timber, FLAT);
      for (const a of [-1, 1]) {
        solid.box(q, a * 0.37, 0.74, -0.02, 0.07, 0.05, 0.56, timber, FLAT);
        solid.box(q, a * 0.37, 0.6, -0.25, 0.05, 0.3, 0.05, timber, FLAT);
      }
    };
    /* They sit by the glass on the rail side, turned to the rider, with a small table between. */
    chair(-1.95, 0.05, 0.85);
    chair(-1.95, 1.75, 0.85);
    const t = sub(K, -2.2, floor, 0.95);
    drum(solid, t, 0.24, 0.05, 0.48, iron);
    drum(solid, t, 0.5, 0.34, 0.05, timber);
    solid.box(t, 0.04, 0.54, 0, 0.24, 0.03, 0.32, CREAM, FLAT);
    /* The couch stands side on just inside the front glass, high enough to clear the boarded panel: a cupboard base, a pale mattress with its head end raised, a paper sheet and a pillow. */
    const couch = sub(K, -0.75, floor, -2.85, HALF);
    solid.box(couch, 0, 0.05, 0, 0.62, 0.1, 1.9, iron, FLAT);
    solid.box(couch, 0, 0.42, 0, 0.72, 0.66, 2, c.horizon);
    for (const z of [-0.66, 0, 0.66]) {
      solid.box(couch, 0.37, 0.42, z, 0.03, 0.54, 0.6, mix(c.horizon, c.top, 0.3), FLAT);
      solid.box(couch, 0.395, 0.6, z, 0.03, 0.04, 0.24, CREAM, FLAT);
    }
    solid.box(couch, 0, 0.79, 0, 0.84, 0.08, 2.24, iron, FLAT);
    solid.box(couch, 0, 0.92, -0.36, 0.86, 0.18, 1.5, pale);
    const rest = ramp(couch, 0, 1.12, 0.68, -0.62);
    solid.box(rest, 0, 0, 0, 0.86, 0.17, 0.92, pale);
    solid.box(rest, 0, 0.13, 0.22, 0.6, 0.12, 0.34, CREAM);
    for (const x of [-0.3, 0.3]) bar(couch, [x, 0.8, 1.02], [x, 1.3, 0.98], 0.05, iron);
    solid.box(couch, 0, 1.02, -0.36, 0.5, 0.025, 1.52, CREAM, FLAT);
    solid.box(couch, 0, 0.9, -1.13, 0.5, 0.24, 0.025, CREAM, FLAT);
    /* The lamp: a wheeled foot, a post, a bent arm and a round head with a lit face. */
    const L = sub(couch, -0.75, 0, 0.9);
    for (const a of [0, HALF]) solid.box(sub(L, 0, 0, 0, a + 0.4), 0, 0.06, 0, 0.7, 0.06, 0.08, iron, FLAT);
    solid.box(L, 0, 1.05, 0, 0.06, 2, 0.06, iron, FLAT);
    bar(L, [0, 2.02, 0], [0.4, 2.5, -0.35], 0.055, iron);
    bar(L, [0.4, 2.5, -0.35], [0.75, 2.24, -0.85], 0.055, iron);
    const head = ramp(L, 0.75, 2.14, -0.9, 0.5);
    drum(solid, head, 0.05, 0.36, 0.12, pale);
    drum(lit, head, -0.03, 0.29, 0.05, WARM);
    /* A desk against the back wall, with a screen, a closed cupboard and two framed certificates, one for each physician. */
    const desk = sub(K, -0.7, floor, 3.3);
    solid.box(desk, 0, 0.78, 0, 2.2, 0.08, 0.8, timber);
    for (const x of [-0.95, 0.75]) solid.box(desk, x, 0.38, 0, x < 0 ? 0.08 : 0.5, 0.76, 0.7, pale);
    for (let i = 0; i < 3; i++) solid.box(desk, 0.75, 0.16 + i * 0.23, -0.37, 0.42, 0.19, 0.04, timber, FLAT);
    solid.box(desk, -0.2, 1.24, 0.1, 0.9, 0.56, 0.06, iron);
    solid.box(desk, -0.2, 1.24, 0.06, 0.8, 0.46, 0.03, c.accent, FLAT);
    solid.box(desk, -0.2, 0.9, 0.12, 0.08, 0.2, 0.06, iron, FLAT);
    solid.box(K, 1.9, 1.2, D / 2 - 0.45, 1.6, 2, 0.5, pale);
    solid.box(K, 1.9, 2.24, D / 2 - 0.45, 1.7, 0.08, 0.56, timber, FLAT);
    for (const y of [0.72, 1.68]) for (const x of [1.51, 2.29]) {
      solid.box(K, x, y, D / 2 - 0.71, 0.72, 0.86, 0.03, mix(pale, c.horizon, 0.22), FLAT);
      solid.box(K, x + (x < 1.9 ? 0.27 : -0.27), y, D / 2 - 0.74, 0.04, 0.2, 0.04, iron, FLAT);
    }
    for (const x of [-1.9, 0.55]) {
      solid.box(K, x, 2.1, D / 2 - 0.2, 0.62, 0.5, 0.05, iron, FLAT);
      solid.box(K, x, 2.1, D / 2 - 0.235, 0.52, 0.4, 0.03, CREAM, FLAT);
      for (const [y, w] of [[0.1, 0.3], [0.03, 0.36], [-0.04, 0.36]] as const) solid.box(K, x, 2.1 + y, D / 2 - 0.255, w, 0.022, 0.015, c.horizon, FLAT);
      solid.box(K, x + 0.15, 1.97, D / 2 - 0.255, 0.07, 0.07, 0.015, c.accent, FLAT);
    }
    /* The tall scale, by the glass at the corner nearest the rider: a plate, a post, the beam with its two weights, and the rod that measures height. */
    const scale = sub(K, -2.35, floor, -3.35, 0.8);
    solid.box(scale, 0, 0.08, 0, 0.62, 0.16, 0.74, pale);
    solid.box(scale, 0, 0.175, -0.04, 0.54, 0.03, 0.58, iron, FLAT);
    solid.box(scale, 0, 0.72, 0.28, 0.12, 1.1, 0.1, pale);
    /* The head is one wide dark case on top of the post, so it never reads as a cross. */
    solid.box(scale, 0, 1.4, 0.26, 0.84, 0.3, 0.12, iron, FLAT);
    solid.box(scale, 0, 1.33, 0.18, 0.76, 0.06, 0.05, pale, FLAT);
    solid.box(scale, 0, 1.46, 0.18, 0.76, 0.045, 0.05, pale, FLAT);
    solid.box(scale, 0.14, 1.33, 0.16, 0.1, 0.13, 0.07, c.accent, FLAT);
    solid.box(scale, -0.16, 1.46, 0.16, 0.07, 0.1, 0.07, c.accent, FLAT);
    solid.box(scale, 0.3, 1.85, 0.28, 0.035, 0.62, 0.03, iron, FLAT);
    solid.box(scale, 0.3, 2.14, 0.08, 0.05, 0.03, 0.42, iron, FLAT);
    for (const x of [-1.4, 1.2]) {
      solid.box(K, x, H - 0.45, 0, 0.03, 0.7, 0.03, iron, FLAT);
      solid.box(K, x, H - 0.8, 0, 0.6, 0.08, 0.6, iron);
      lit.box(K, x, H - 0.88, 0, 0.44, 0.08, 0.44, WARM, FLAT);
    }
    /* The two walls the rider sees only in passing: boarding with battens, trim at the corners, lit windows, a back door and the rain pipes. */
    const trim: Look = { wall: timber, pier: stone, stone: pale, dark, metal: beam };
    const back = sub(K, 0, 0, D / 2 + 0.03, Math.PI);
    const far = sub(K, W / 2 + 0.03, 0, 0, -HALF);
    for (const [F, w, gaps] of [[back, W, [-1.4, 1.5]], [far, D, [-2.6, 0, 2.6]]] as const) {
      for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) solid.box(F, x, H / 2 + 0.05, -0.05, 0.2, H, 0.12, pale);
      solid.box(F, 0, 0.34, -0.05, w, 0.36, 0.1, beam);
      solid.box(F, 0, 0.55, -0.07, w, 0.06, 0.16, pale, FLAT);
      solid.box(F, 0, H - 0.1, -0.05, w, 0.22, 0.1, pale);
      const n = Math.round(w / 0.42);
      for (let i = 1; i < n; i++) {
        const x = -w / 2 + (i * w) / n;
        if (gaps.every((g) => Math.abs(g - x) > 0.95)) solid.box(F, x, H / 2 + 0.2, -0.02, 0.06, H - 0.6, 0.05, slate, FLAT);
      }
      /* The rain pipe, with a hopper at the top and straps. */
      const x = w / 2 - 0.42;
      solid.box(F, x, H / 2, -0.15, 0.1, H - 0.3, 0.1, iron, FLAT);
      solid.box(F, x, H - 0.24, -0.16, 0.26, 0.24, 0.2, iron);
      for (const y of [0.8, 1.7, 2.6]) solid.box(F, x, y, -0.13, 0.2, 0.06, 0.14, beam, FLAT);
      solid.box(ramp(F, x, 0.2, -0.24, 0.6), 0, 0, 0, 0.1, 0.1, 0.26, iron, FLAT);
    }
    for (const x of [-2.6, 0, 2.6]) {
      pane(solid, lit, sub(far, x, 1.1, 0), 1.3, 1.6, true, 7 + Math.round(x), trim, false);
      solid.box(far, x, 0.86, -0.14, 1.4, 0.2, 0.26, beam);
    }
    pane(solid, lit, sub(back, -1.4, 1.1, 0), 1.3, 1.6, true, 12, trim, false);
    /* The back door: a frame, two panels, a lit pane, a handle, a step and a light strip under the lintel. */
    const door = sub(back, 1.5, 0.14, 0);
    solid.box(door, 0, 1.1, -0.03, 1, 2.2, 0.08, beam);
    for (const s of [-1, 1]) solid.box(door, s * 0.57, 1.14, -0.07, 0.14, 2.3, 0.16, pale);
    solid.box(door, 0, 2.32, -0.08, 1.42, 0.18, 0.2, pale);
    solid.box(door, 0, 0.55, -0.08, 0.7, 0.6, 0.03, timber, FLAT);
    lit.box(door, 0, 1.5, -0.08, 0.6, 0.8, 0.03, WARM, FLAT);
    solid.box(door, 0, 1.5, -0.105, 0.04, 0.8, 0.03, timber, FLAT);
    solid.box(door, 0.38, 1.02, -0.1, 0.05, 0.16, 0.06, CREAM, FLAT);
    solid.box(door, 0, -0.02, -0.3, 1.3, 0.1, 0.56, pale);
    lit.box(door, 0, 2.215, -0.13, 0.9, 0.03, 0.06, WARM, FLAT);
  }

  /* ---------- One score ---------- */

  /* One score, from 0 to 100: a round gauge on a mast where the pier ends, reached by a gangway from the clinic's roof. All 28 lamps lead to it. It hangs just right of the rail because that is the one gap between the sign boards, on a phone as well as a wide screen, so it is in the picture from the moment the marble stops here. The band runs from 0 at the lower left round to 100 at the lower right, in three parts for the three risk tiers, with a mark at every five and one needle. */
  {
    const [D, X, mid, rim] = [59.55, 1.42, 6.04, 1.34];
    const g = at(D, X, 0, 0.04);
    const q = rim / 1.58;
    const mast = 1.86;
    /* The mast is a pile that carries on up, with iron collars, and two arms that hold the case at its head and foot. */
    solid.pile(g, mast, 0.1, 0.34, 0.34, 8.7, timber);
    solid.box(g, mast, 0.06, 0.1, 0.62, 0.12, 0.62, iron);
    solid.box(g, mast, 0.3, 0.1, 0.46, 0.4, 0.46, beam);
    for (const y of [0.54, 2.6, 4.25, mid, 7.9]) solid.box(g, mast, y, 0.1, 0.41, 0.09, 0.41, iron, FLAT);
    solid.box(g, mast, 8.74, 0.1, 0.46, 0.08, 0.46, pale, FLAT);
    for (let k = 0; k < 3; k++) solid.box(g, mast, 8.82 + k * 0.08, 0.1, 0.3 - k * 0.09, 0.08, 0.3 - k * 0.09, k % 2 ? pale : stone, FLAT);
    const [head, foot] = [mid + rim + 0.3, mid - rim - 0.17];
    for (const z of [-0.12, 0.32]) {
      solid.box(g, 0.55, head, z, 2.9, 0.16, 0.1, timber);
      solid.box(g, 1.02, foot, z, 1.96, 0.14, 0.1, timber);
      bar(g, [mast, 8.55, z * 0.5 + 0.05], [-0.7, head + 0.06, z], 0.04, iron);
      bar(g, [mast, 8.55, z * 0.5 + 0.05], [0.6, head + 0.06, z], 0.04, iron);
    }
    for (const x of [-0.82, -0.3, 0.3, 0.95]) solid.box(g, x, head, 0.1, 0.09, 0.1, 0.36, beam, FLAT);
    bar(g, [mast, foot - 0.95, 0.1], [0.98, foot - 0.04, 0.1], 0.13, timber);
    for (const x of [-0.3, 0.3]) solid.box(g, x, (head + mid + rim * 0.95) / 2, 0.1, 0.09, head - mid - rim * 0.95, 0.12, iron, FLAT);
    for (const x of [0.1, 0.4]) solid.box(g, x, (foot + mid - rim * 0.95) / 2, 0.1, 0.09, mid - rim * 0.95 - foot, 0.12, iron, FLAT);
    for (const y of [-0.42, 0.42]) solid.box(g, (rim * 0.9 + mast) / 2, mid + y, 0.12, mast - rim * 0.9, 0.12, 0.14, iron, FLAT);

    /* The case. Its back is a solid pale drum with a raised cover in the middle and bolts all round. */
    for (let k = 0; k < 8; k++) {
      solid.box(tilt(g, 0, mid, 0.08, (k * Math.PI) / 8), 0, 0, 0, rim * 2, rim * 0.4, 0.22 + k * 0.001, INK, FLAT);
      solid.box(tilt(g, 0, mid, 0.29, (k * Math.PI) / 8), 0, 0, 0, rim * 2, rim * 0.4, 0.2 + k * 0.001, stone, FLAT);
      solid.box(tilt(g, 0, mid, 0.42, (k * Math.PI) / 8), 0, 0, 0, 1.3, 0.262, 0.08 + k * 0.001, pale, FLAT);
    }
    const around = (a: number, rad: number, z: number) => tilt(g, Math.cos(a) * rad, mid + Math.sin(a) * rad, z, a);
    const ring32 = (r: number) => (Math.PI * 2 * r) / 32 + 0.01;
    for (let k = 0; k < 32; k++) solid.box(around(((k + 0.5) / 32) * Math.PI * 2, rim, 0.09), 0, 0, 0, 0.15, ring32(rim + 0.08), 0.56, pale, FLAT);
    for (let k = 0; k < 20; k++) solid.box(around((k / 20) * Math.PI * 2, rim - 0.16, 0.405), 0, 0, 0, 0.07, 0.07, 0.05, iron, FLAT);
    for (let k = 0; k < 8; k++) solid.box(around(((k + 0.5) / 8) * Math.PI * 2, 0.54, 0.47), 0, 0, 0, 0.05, 0.05, 0.04, iron, FLAT);
    solid.box(g, 0, mid, 0.48, 0.3, 0.07, 0.06, iron, FLAT);
    /* How far round the band a score is. */
    const turn = (score: number) => (1.25 - (score / 100) * 1.5) * Math.PI;
    for (let k = 0; k < 30; k++) {
      const tier = Math.floor(k / 10);
      const score = tier * 34.4 + ((k % 10) + 0.5) * 3.12;
      lit.box(around(turn(score), 1.19 * q, -0.08), 0, 0, 0, 0.46 * q, 0.202 * q, 0.08, [c.horizon, c.accent, WARM][tier]!, FLAT);
    }
    for (let k = 0; k <= 20; k++) lit.box(around(turn(k * 5), (k % 2 ? 0.93 : 0.9) * q, -0.07), 0, 0, 0, (k % 10 ? (k % 2 ? 0.07 : 0.13) : 0.2) * q, k % 2 ? 0.025 : 0.045, 0.05, CREAM, FLAT);
    /* A bright line let into the front of the rim. It is what the eye finds first from the far end of the pier. */
    for (let k = 0; k < 32; k++) lit.box(around(((k + 0.5) / 32) * Math.PI * 2, rim, -0.19), 0, 0, 0, 0.1, ring32(rim + 0.05), 0.04, shine, FLAT);
    /* The needle, its tail and its hub. Where it points is only a place to rest, not a real reading. */
    const N = tilt(g, 0, mid, -0.15, turn(62));
    for (const [x, len, h] of [[-0.12, 0.5, 0.17], [0.32, 0.5, 0.14], [0.74, 0.5, 0.09]] as const) lit.box(N, x * q, 0, 0, len * q, h * q, 0.05, shine, FLAT);
    for (let k = 0; k < 4; k++) solid.box(tilt(g, 0, mid, -0.2, (k * Math.PI) / 4), 0, 0, 0, 0.34 * q, 0.14 * q, 0.08 + k * 0.001, pale, FLAT);
    /* A lit bar in the open part of the band, at the foot of the face. */
    lit.box(g, 0, mid - 1.02 * q, -0.07, 0.7 * q, 0.16 * q, 0.05, shine, FLAT);

    /* The gangway from the corner of the clinic's roof to the mast: two beams, boards across, a rail on the outer side, and rungs on up the mast. */
    const from = point(at(56.5, 4.6), 0, 3.99, 0);
    const to = point(g, mast + 0.55, 3.99, 0.1);
    const F: Frame = { ...at(58), o: from };
    const run = to.clone().sub(from);
    const len = run.length();
    F.z = run.clone().normalize();
    F.x = new THREE.Vector3().crossVectors(F.z, F.y).normalize();
    F.y = new THREE.Vector3().crossVectors(F.x, F.z).normalize();
    for (const x of [-0.27, 0.27]) solid.box(F, x, 0, len / 2, 0.09, 0.16, len + 0.3, beam);
    const boards = Math.round(len / 0.24);
    for (let k = 0; k < boards; k++) solid.box(F, 0, 0.105, ((k + 0.5) * len) / boards, 0.72, 0.05, len / boards - 0.03, k % 2 ? plank : timber, FLAT);
    for (let k = 0; k <= 4; k++) solid.box(F, 0.33, 0.55, 0.06 + (k * (len - 0.12)) / 4, 0.05, 0.9, 0.05, iron, FLAT);
    for (const y of [0.58, 1]) solid.box(F, 0.33, y, len / 2, 0.055, 0.05, len, iron, FLAT);
    solid.box(g, mast + 0.36, 3.97, 0.1, 0.5, 0.14, 0.74, beam);
    for (let y = 4.5; y < 7.7; y += 0.3) solid.box(g, mast + 0.2, y, 0.1, 0.05, 0.05, 0.46, iron, FLAT);
  }

  /* ---------- Things a working pier has ---------- */

  /* Crates, barrels and rope where the pier begins. */
  const s0 = at(-3.6);
  /* The crates are stacked by the keeper's kiosk, off the pier, so they do not crowd the marble where it rests. */
  const s1 = at(1);
  crate(solid, s1, -5, 0, -1.2, 0.8, plank, dark);
  crate(solid, sub(s1, -5.05, 0.83, -1.2, 0.3), 0, 0, 0, 0.55, mix(plank, CREAM, 0.25), dark);
  crate(solid, sub(s1, -4.15, 0, -1.25, 0.2), 0, 0, 0, 0.62, timber, dark);
  for (const [x, z] of [[2.75, 0.3], [2.8, 1.1]] as const) {
    const q = sub(s0, x, 0, z);
    drum(solid, q, 0.42, 0.32, 0.84, timber, PLANK);
    for (const y of [0.12, 0.42, 0.72]) drum(solid, q, y, 0.335, 0.05, iron);
  }
  coil(sub(s0, 2.7, 0, -0.7));
  for (const [d, s] of [[6.85, -1], [14.95, 1], [23.05, -1], [28.85, 1], [38.1, 1], [39.6, -1], [49.2, -1], [54.5, -1]] as const) cleat(at(d, s * (EDGE - 0.32)), 0.18);
  for (const [d, s] of [[-1.4, 1], [12.65, 1], [30, -1], [48, -1], [52.6, -1], [58.4, -1], [58.8, 1]] as const) bollard(at(d, s * LAMP));
  for (const [d, s] of [[0.5, 1], [27.4, -1], [58, 1]] as const) coil(at(d, s * 2.75));
  /* Life rings on boards fixed to the railing. */
  for (const [d, s] of [[8, 1], [20.75, -1], [32.5, -1], [46.7, -1], [56.2, -1]] as const) {
    const q = at(d, s * (RAIL - 0.12), 0, s * -HALF);
    /* The board faces the rail, turned a little toward whoever is coming. */
    const F = sub(q, 0, 0, 0, Math.PI - s * 0.7);
    solid.box(F, 0, 0.95, 0.05, 0.12, 1.5, 0.06, timber);
    solid.box(F, 0, 1.3, 0.02, 0.8, 0.8, 0.04, dark);
    ring(F, 0, 1.3, -0.06);
  }

  /* On a phone two legs of the sign boards come up through the deck, one from the MetaOrtho board and one from the board after it. Each comes up through a hatch let flush into the boards in an iron frame. On a wide screen the sign boards stand elsewhere, and it is a shut hatch. */
  for (const [d, out, turn, x] of [[24, 3.4, 0.25, -1.532], [along(3, -14), -4.6, 0.3, 3.206]] as const) {
    const base = d < 1 ? (d - along(2, 0)) / (along(2, 1) - along(2, 0)) : d;
    const q = at(base - x * Math.sin(turn) + 0.6 * Math.cos(turn), out + x * Math.cos(turn) + 0.6 * Math.sin(turn), 0, turn);
    solid.box(q, 0, 0.006, 0, 0.72, 0.022, 0.72, mix(plank, c.top, 0.3), FLAT);
    for (const s of [-1, 1]) {
      solid.box(q, s * 0.38, 0.008, 0, 0.05, 0.03, 0.81, iron, FLAT);
      solid.box(q, 0, 0.008, s * 0.38, 0.71, 0.028, 0.05, iron, FLAT);
      solid.box(q, 0, 0.016, s * 0.12, 0.62, 0.02, 0.018, dark, FLAT);
    }
    /* The ring that lifts it. On a phone the leg stands where the ring is. */
    solid.box(q, 0, 0.024, 0, 0.16, 0.02, 0.05, iron, FLAT);
  }

  /* Where the pier looks out over the water on the left: a viewer on a stand, and a bench. */
  {
    const q = at(50.6, -2.95, 0, -0.9);
    solid.box(q, 0, 0.04, 0, 0.5, 0.08, 0.5, iron);
    drum(solid, q, 0.12, 0.17, 0.1, iron);
    drum(solid, q, 0.58, 0.065, 0.9, pale);
    drum(solid, q, 1.05, 0.1, 0.08, iron);
    /* The yoke holds the glasses by both sides, so they can tip. */
    solid.box(q, 0, 1.11, 0, 0.56, 0.05, 0.12, iron, FLAT);
    for (const s of [-1, 1]) {
      solid.box(q, s * 0.265, 1.27, 0, 0.035, 0.34, 0.11, iron, FLAT);
      solid.box(q, s * 0.295, 1.4, 0, 0.05, 0.08, 0.08, pale, FLAT);
    }
    /* Two round barrels, wide at the water end and narrow at the eye end, with a bridge between them. */
    const v = ramp(q, 0, 1.4, 0, -0.08);
    for (const x of [-0.125, 0.125]) {
      const B = ramp(v, x, 0, 0, HALF);
      for (const [y, r, h, tone] of [[0.03, 0.095, 0.44, pale], [0.29, 0.118, 0.1, pale], [0.35, 0.124, 0.05, iron], [0.372, 0.09, 0.02, c.accent], [-0.21, 0.1, 0.05, iron], [-0.27, 0.06, 0.09, pale], [-0.33, 0.076, 0.06, iron]] as const) drum(solid, B, y, r, h, tone);
    }
    for (const z of [-0.08, 0.14]) solid.box(v, 0, 0.015, z, 0.2, 0.06, 0.07, iron, FLAT);
    drum(solid, sub(v, 0, 0, 0.03), 0.075, 0.035, 0.07, iron);
    const b = at(55.2, -2.75, 0, -HALF);
    for (const x of [-0.8, 0.8]) {
      solid.box(b, x, 0.22, 0, 0.08, 0.44, 0.46, iron);
      solid.box(ramp(b, x, 0.72, 0.27, 0.16), 0, 0, 0, 0.06, 0.62, 0.06, iron, FLAT);
      solid.box(b, x, 0.66, -0.03, 0.08, 0.05, 0.5, iron, FLAT);
    }
    for (let i = 0; i < 4; i++) solid.box(b, 0, 0.47, -0.21 + i * 0.13, 1.9, 0.05, 0.11, pale, FLAT);
    for (let i = 0; i < 3; i++) solid.box(ramp(b, 0, 0.62 + i * 0.16, 0.22 + i * 0.026, 0.16), 0, 0, 0, 1.9, 0.13, 0.04, pale, FLAT);
  }

  /* A ladder down to a floating stage on the left, with a boat tied to it. */
  {
    const f = at(LADDER, -EDGE - 0.12);
    const down = f.o.y + 7;
    for (const z of [-0.24, 0.24]) solid.box(f, 0, 0.45 - down / 2, z, 0.07, down + 0.9, 0.07, iron, FLAT);
    for (let y = 0.7; y > -down + 0.4; y -= 0.34) solid.box(f, 0, y, 0, 0.05, 0.05, 0.46, iron, FLAT);
    const g = sub(f, -1.7, -down, 0);
    for (let k = 0; k < 14; k++) solid.box(g, 0, 0.42, -2.6 + k * 0.4, 2.8, 0.1, 0.37, k % 2 ? plank : timber);
    for (const x of [-1, 0, 1]) solid.box(g, x, 0.12, 0, 0.6, 0.5, 5.4, dark);
    for (const z of [-2.3, 2.3]) bollard(sub(g, -1.2, 0.47, z), 0.5);
    const q = sub(g, -2.6, 0, 0);
    for (let i = 0; i < 11; i++) {
      const t = 1 - Math.abs((i - 4.6) / 6.4) ** 2.4;
      const z = -2 + i * 0.4;
      solid.box(q, 0, 0.1, z, 1 * t, 0.3, 0.42, CREAM, FLAT);
      for (const s of [-1, 1]) solid.box(q, s * 0.62 * t, 0.38, z, 0.1, 0.46, 0.42, pale, FLAT);
    }
    for (const z of [-1, 0.4, 1.3]) solid.box(q, 0, 0.44, z, 1.1, 0.06, 0.3, timber);
  }

  /* Groups of three piles lashed together out in the water, for a ship to lie against. */
  for (const [d, x, h] of [[-2, 12, 5.5], [8, 13.5, 6], [27, 13, 5.5], [6, -13, 6], [24, -14, 5.5], [42, -12.5, 6]] as const) {
    const f = at(d, x);
    const y = h - 7 - f.o.y;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      const top = point(f, Math.cos(a) * 0.2, y - k * 0.25, Math.sin(a) * 0.2);
      rod(solid, point(f, Math.cos(a) * 1.1, y - h - 0.8, Math.sin(a) * 1.1), top, 0.4, beam);
    }
    for (const e of [0.9, 1.05, 1.2]) solid.box(f, 0, y - e, 0, 0.95, 0.1, 0.95, rope, FLAT);
    solid.box(f, 0, y + 0.05, 0, 0.7, 0.12, 0.7, pale);
    /* A stubby cap, so rain runs off the heads of the piles. No light. */
    solid.box(f, 0, y + 0.15, 0, 0.46, 0.09, 0.46, iron, FLAT);
    solid.box(f, 0, y + 0.23, 0, 0.2, 0.08, 0.2, pale, FLAT);
  }
}
