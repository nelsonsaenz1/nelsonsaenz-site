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

/** MetaOrtho: a timber pier in six sections, 28 lamps along it, and a small clinic at the end with one round gauge on its roof. Lit things go on `glow` when the ride hands it over, and on the shaded mesh when it does not. */
export function metaortho(solid: Build, lamps: { at: THREE.Vector3; u: number }[], glow: Build = solid) {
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
  /* Lit things are warm boxes that face the rider, so they stay bright on the shaded mesh too, where the light that rides with the camera falls full on them. */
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
  /** A coil of rope lying on the deck. */
  const coil = (f: Frame) => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + k * 0.3;
      const r = 0.26 - k * 0.03;
      solid.box(sub(f, Math.cos(a) * r, 0, Math.sin(a) * r, -a), 0, 0.03 + k * 0.055, 0, 0.055, 0.05, 0.18, k % 2 ? mix(rope, beam, 0.45) : rope, FLAT);
    }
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

  /** Leaves that grow out of a point on a stem. Each one starts inside the stem, so none hangs in the air. */
  const greens = [mix(c.top, c.horizon, 0.45), mix(c.top, c.horizon, 0.62), mix(c.top, c.accent, 0.42)];
  const leaves = (o: THREE.Vector3, n: number, size: number, roll: () => number) => {
    const F: Frame = { ...at(0), o };
    for (let i = 0; i < n; i++) solid.box(tilt(sub(F, 0, 0, 0, i * 2.4 + roll()), 0, 0, 0, roll() * 1.5 - 0.5), size * 0.45, 0, 0, size, 0.035, size * 0.62, greens[Math.floor(roll() * 3)]!, FLAT);
  };
  /** A shrub: stems from the soil, and on each a dense clump with leaves growing out of it. w and d are the soil it covers and h is how tall it grows. */
  const shrub = (f: Frame, y: number, w: number, d: number, h: number, n: number, seed: number) => {
    const roll = dice(seed);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const long = d > w;
      const x = long ? (i % 2 ? 0.22 : -0.22) * w : t * w * 0.8;
      const z = long ? t * d * 0.84 : (i % 2 ? 0.22 : -0.22) * d;
      const up = h * (0.62 + roll() * 0.38);
      const top = point(f, x * 1.15, y + up * 0.72, z * 1.05);
      rod(solid, point(f, x * 0.6, y - 0.04, z * 0.8), top, 0.045, beam);
      const F: Frame = { ...f, o: top };
      const g = greens[i % 3]!;
      for (let k = 0; k < 3; k++) solid.box(tilt(sub(F, 0, 0, 0, k * 1.1 + roll()), 0, (k - 1) * up * 0.17, 0, (roll() - 0.5) * 0.7), 0, 0, 0, 0.34 - k * 0.05, up * 0.32, 0.3 - k * 0.04, k === 1 ? g : mix(g, c.top, 0.18), FLAT);
      for (const e of [-0.2, 0.02, 0.24]) leaves(point(F, 0, e * up, 0), 5, 0.27, roll);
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
      /* A pair of nails at each end of the board. */
      for (const x of [a + 0.14, b - 0.14]) for (const z of [-0.1, 0.1]) if (Math.abs(x) > 1) solid.box(f, x, 0.003, z, 0.035, 0.012, 0.035, dark, FLAT);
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
      solid.box(g, 0, 0.27, 0, 0.56, 0.06, 0.56, pale, FLAT);
      solid.box(g, 0, 0.86, 0, 0.46, 1.12, 0.46, stone, STONE);
      solid.box(g, 0, 0.86, -0.24, 0.3, 1.02, 0.04, dark, FLAT);
      for (let k = 0; k <= i; k++) lit.box(g, 0, 0.445 + k * 0.166, -0.27, 0.22, 0.09, 0.04, WARM, FLAT);
      solid.box(g, 0, 1.46, 0, 0.6, 0.1, 0.6, pale);
      solid.box(g, 0, 1.55, 0, 0.42, 0.08, 0.42, stone);
      const top = sub(g, 0, 1.59, 0);
      if (i === 0) for (const [y, r] of [[0.07, 0.13], [0.2, 0.19], [0.33, 0.13]] as const) drum(solid, top, y, r, 0.14, pale);
      if (i === 1) for (let k = 0; k < 5; k++) solid.box(top, 0, 0.05 + k * 0.09, 0, 0.38 - k * 0.075, 0.09, 0.38 - k * 0.075, k % 2 ? stone : pale, FLAT);
      if (i === 2) for (let k = 0; k < 4; k++) solid.box(tilt(top, 0, 0.24, 0, (k * Math.PI) / 4), 0, 0, 0, 0.44, 0.18, 0.16 - k * 0.004, pale, FLAT);
      if (i === 3) solid.box(tilt(top, 0, 0.23, 0, HALF / 2), 0, 0, 0, 0.32, 0.32, 0.3, pale);
      if (i === 4) for (const e of [-1, 1]) {
        solid.box(top, e * 0.12, 0.17, 0, 0.13, 0.34, 0.24, pale);
        solid.box(top, e * 0.12, 0.37, 0, 0.18, 0.06, 0.29, stone, FLAT);
      }
      if (i === 5) {
        for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(top, a * 0.14, 0.15, b * 0.14, 0.07, 0.3, 0.07, pale, FLAT);
        lit.box(top, 0, 0.15, 0, 0.18, 0.26, 0.18, WARM, FLAT);
        solid.box(top, 0, 0.33, 0, 0.42, 0.07, 0.42, pale);
        solid.box(top, 0, 0.4, 0, 0.2, 0.08, 0.2, stone, FLAT);
      }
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
    /* A window on each face that can be seen, with a lit pane, bars and a sill, and a shutter propped open over it. */
    for (const turn of [0, -HALF, Math.PI]) {
      const F = sub(k, 0, 0, 0, turn);
      const z = -w / 2 + 0.13;
      lit.box(F, 0, 1.72, z, 1.5, 1, 0.05, WARM, FLAT);
      for (const x of [-0.75, -0.25, 0.25, 0.75]) solid.box(F, x, 1.72, z - 0.05, 0.06, 1.1, 0.08, beam, FLAT);
      for (const y of [1.2, 1.9, 2.24]) solid.box(F, 0, y, z - 0.06, 1.6, 0.05, 0.07, beam, FLAT);
      const S = ramp(F, 0, 2.3, -w / 2 - 0.3, -0.5);
      solid.box(S, 0, 0, 0, 1.6, 0.05, 0.72, slate, PLANK);
      for (const x of [-0.7, 0.7]) bar(F, [x, 1.2, -w / 2], [x, 2.14, -w / 2 - 0.56], 0.035, iron);
    }
    /* A slate roof with a small lantern on top. */
    hipped(k, h + 0.12, w / 2 + 0.34, 0.72, 5);
    solid.box(k, 0, h + 0.86, 0, 0.34, 0.12, 0.34, pale);
    lit.box(k, 0, h + 1, 0, 0.17, 0.18, 0.17, WARM, FLAT);
    for (const x of [-0.11, 0.11]) for (const z of [-0.11, 0.11]) solid.box(k, x, h + 1, z, 0.04, 0.2, 0.04, iron, FLAT);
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
      shrub(sub(k, -1.2, 0, z), 0.61, 0.5, 1.1, 0.75, 5, 33 + Math.round(z * 10));
    }
    const leaf = dice(33);
    const vine = (pts: [number, number, number][], every: number) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        bar(k, pts[i]!, pts[i + 1]!, 0.05, beam);
        const [a, b] = [point(k, ...pts[i]!), point(k, ...pts[i + 1]!)];
        const n = Math.max(1, Math.round(a.distanceTo(b) / every));
        for (let j = 0; j < n; j++) leaves(a.clone().lerp(b, (j + 0.5) / n), 4, 0.24, leaf);
      }
    };
    for (const [x, z] of [[-1.25, -1.6], [1.25, 1.6]] as const) {
      const climb: [number, number, number][] = [];
      for (let i = 0; i <= 8; i++) climb.push([x + (i & 2 ? 0.12 : -0.12), 0.02 + i * 0.29, z + ((i + 1) & 2 ? 0.12 : -0.12)]);
      vine(climb, 0.3);
      vine([climb[8]!, [x * 0.85, 2.64, z * 0.9], [x * 0.5, 2.66, z * 0.4], [x * 0.7, 2.66, -z * 0.3], [x * 0.2, 2.66, -z]], 0.22);
      vine([[x * 0.5, 2.66, z * 0.4], [-x * 0.2, 2.66, z * 0.75], [-x * 0.8, 2.66, z * 0.5]], 0.22);
      /* Two shoots that hang from the rafters. */
      vine([[x * 0.5, 2.66, z * 0.4], [x * 0.52, 2.2, z * 0.42]], 0.2);
      vine([[x * 0.7, 2.66, -z * 0.3], [x * 0.72, 2.1, -z * 0.28]], 0.2);
    }
    for (let i = 0; i < 3; i++) solid.box(k, -0.1 + i * 0.17, 0.48, 0, 0.14, 0.06, 1.7, timber);
    for (const z of [-0.65, 0.65]) solid.box(k, 0.07, 0.23, z, 0.42, 0.44, 0.08, iron);
  }

  /* ---------- Section 4: a timber derrick with its arm out over the rail ---------- */
  /* It stands on the right. On the left a tall post would cut across the billboard past the end of the pier. */
  {
    const f = at(starts[3]!);
    const X = 4.3;
    const top = 6.3;
    for (const z of [-0.55, 0.55]) {
      solid.pile(f, X, z, 0.34, 0.34, 2.4, timber);
      solid.box(f, X, 0.3, z, 0.42, 0.1, 0.42, iron, FLAT);
      for (const y of [-0.24, 2.2]) solid.box(f, X - (y < 0 ? 0.45 : 0), y, z * 1.42, y < 0 ? 1.7 : 1, 0.26, 0.14, beam);
      bar(f, [X, 0.3, z], [X, 2.1, -z], 0.12, timber);
    }
    solid.box(f, X, 2.46, 0, 1.1, 0.16, 1.7, beam);
    drum(solid, sub(f, X, 0, 0), 2.62, 0.5, 0.18, iron);
    /* The mast, banded with iron, and the arm hung from its head by two ties. */
    solid.box(f, X, (2.7 + top + 1.3) / 2, 0, 0.34, top - 1.4, 0.34, timber);
    for (const y of [3.1, 4.6, top + 0.02, top + 1.1]) solid.box(f, X, y, 0, 0.44, 0.1, 0.44, iron, FLAT);
    solid.box(f, X, top + 1.42, 0, 0.5, 0.1, 0.5, pale, FLAT);
    const [tip, tail] = [-2.9, X + 2.6];
    for (const z of [-0.26, 0.26]) solid.box(f, (tip + tail) / 2, top, z, tail - tip, 0.3, 0.14, timber);
    for (let i = 0; i <= 9; i++) solid.box(f, tip + 0.1 + ((X - 0.5 - tip) * i) / 9, top, 0, 0.12, 0.22, 0.4, beam, FLAT);
    for (const s of [-1, 1]) bar(f, [X, 4.4, 0], [X + s * 1.6, top - 0.12, 0], 0.18, timber);
    for (const z of [-0.2, 0.2]) {
      bar(f, [X, top + 1.25, z * 0.5], [tip + 0.5, top + 0.15, z], 0.05, iron);
      bar(f, [X, top + 1.25, z * 0.5], [0.9, top + 0.15, z], 0.05, iron);
      bar(f, [X, top + 1.25, z * 0.5], [tail - 0.4, top + 0.15, z], 0.05, iron);
    }
    /* The weight at the back of the arm is slabs of stone in a cradle. */
    for (let i = 0; i < 4; i++) solid.box(f, tail - 1.05 + i * 0.27, top - 0.5, 0, 0.24, 0.8, 0.9, mix(pale, c.horizon, 0.45 + (i % 2) * 0.15), STONE);
    solid.box(f, tail - 0.64, top - 0.95, 0, 1.3, 0.1, 1, iron, FLAT);
    /* The winch on the mast, the rope along the arm, and the hook drawn up out of the way of the rail. */
    drum(solid, sub(f, X - 0.36, 0, 0), 3.7, 0.2, 0.42, rope);
    for (const y of [3.46, 3.94]) solid.box(f, X - 0.3, y, 0, 0.62, 0.05, 0.46, iron, FLAT);
    bar(f, [X - 0.4, 3.9, 0], [X - 0.75, top + 0.24, 0], 0.035, rope);
    bar(f, [X - 0.75, top + 0.24, 0], [tip + 0.3, top + 0.24, 0], 0.035, rope);
    solid.box(f, tip + 0.3, top + 0.12, 0, 0.3, 0.3, 0.1, iron, FLAT);
    solid.box(f, tip + 0.18, top - 0.45, 0, 0.035, 0.9, 0.035, rope, FLAT);
    solid.box(f, tip + 0.18, top - 0.95, 0, 0.2, 0.24, 0.14, pale, FLAT);
    solid.box(f, tip + 0.18, top - 1.13, 0, 0.06, 0.14, 0.06, iron, FLAT);
    solid.box(f, tip + 0.24, top - 1.21, 0, 0.18, 0.05, 0.06, iron, FLAT);
  }

  /* ---------- Section 5: a boat shelter under a round roof, on the right ---------- */
  {
    const b = bays[3]!;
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
    const b = bays[5]!;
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
    /* A vine up two posts and over the crown, and a tub either side of the way in. */
    const leaf = dice(61);
    for (const [z, s] of [[-1.2, 1], [1.2, -1]] as const) {
      let from = point(k, s * (R + 0.09), 0.02, z);
      const steps: THREE.Vector3[] = [point(k, s * (R + 0.09), 0.4, z + 0.05), point(k, s * (R + 0.09), 0.8, z - 0.05), point(k, s * (R + 0.09), spring, z)];
      for (let i = 1; i < 9; i++) steps.push(point(arc(s > 0 ? i : n - i, R + 0.15), 0, 0, z + s * i * 0.13));
      for (const to of steps) {
        rod(solid, from, to, 0.045, beam);
        leaves(from.clone().lerp(to, 0.5), 5, 0.23, leaf);
        leaves(to, 5, 0.25, leaf);
        from = to;
      }
      const tub = sub(k, R + 0.05, 0, s * -1.52);
      drum(solid, tub, 0.2, 0.22, 0.4, timber);
      drum(solid, tub, 0.33, 0.235, 0.05, iron);
      drum(solid, tub, 0.4, 0.19, 0.03, dark);
      shrub(tub, 0.41, 0.3, 0.3, 0.55, 2, 71 + s);
    }
    solid.box(k, 0, spring + R - 0.22, -1.2, 0.03, 0.34, 0.03, iron, FLAT);
    solid.box(k, 0, spring + R - 0.4, -1.2, 0.24, 0.05, 0.24, iron);
    lit.box(k, 0, spring + R - 0.51, -1.2, 0.16, 0.17, 0.16, WARM, FLAT);
  }

  /* ---------- The clinic at the end of the pier, on the right ---------- */
  {
    const b = bays[4]!;
    /* Its floor is level with the pier where you step on, and the pier falls away past it. */
    const f = at(b.d, 0, 0.2);
    platform(f, EDGE + 0.05, b.reach, b.len, 21);
    solid.box(f, EDGE + 0.02, -0.2, 0, 0.08, 0.5, b.len, timber);
    railing(f, point(f, b.reach - 0.12, 0, -b.len / 2 + 0.1), point(f, b.reach - 0.12, 0, b.len / 2 - 0.1));
    for (const e of [-1, 1]) railing(f, point(f, b.reach - 0.12, 0, e * (b.len / 2 - 0.1)), point(f, EDGE + 0.2, 0, e * (b.len / 2 - 0.1)));
    /* K is the middle of the floor. Its front looks back down the pier, its left side opens on the rail. */
    const K = sub(f, 8.1, 0, 0.7);
    const [W, D, H] = [6, 8.4, 3.5];
    const white = shine;
    solid.box(K, 0, 0.07, 0, W + 0.5, 0.14, D + 0.5, pale);
    for (let i = 0; i < 12; i++) solid.box(K, 0, 0.16, -D / 2 + ((i + 0.5) * D) / 12, W - 0.1, 0.05, D / 12 - 0.02, i % 2 ? timber : mix(timber, CREAM, 0.12), FLAT);
    /* The two far walls are boarded outside and pale inside, so the room reads as lit. */
    solid.box(K, W / 2 - 0.06, H / 2, 0, 0.14, H, D, timber, PLANK);
    solid.box(K, 0, H / 2, D / 2 - 0.06, W, H, 0.14, timber, PLANK);
    lit.box(K, W / 2 - 0.16, H / 2 + 0.1, 0, 0.04, H - 0.2, D - 0.3, white, FLAT);
    lit.box(K, 0, H / 2 + 0.1, D / 2 - 0.16, W - 0.3, H - 0.2, 0.04, white, FLAT);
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
        bar(F, [x - p * 0.38, 2.1, -0.01], [x - p * 0.05, 2.62, -0.01], 0.025, c.accent);
      }
      solid.box(F, 0, H - 0.67, -0.02, w, 0.1, 0.16, timber);
      solid.box(F, 0, H - 0.06, 0, w + 0.1, 0.14, 0.2, beam);
    };
    glazed(sub(K, 0, 0, -D / 2), W, 4, -1);
    glazed(sub(K, -W / 2, 0, 0, HALF), D, 6, 4);
    /* A flat roof that reaches out over the deck, with a slatted underside and a pale edge. */
    const roof = H + 0.1;
    solid.box(K, -0.2, roof + 0.18, -0.2, W + 1.7, 0.22, D + 1.7, slate);
    solid.box(K, -0.2, roof + 0.33, -0.2, W + 1.9, 0.12, D + 1.9, pale);
    /* A lit strip along the front edge and the edge over the rail. It stands clear of the roof's own shadow. */
    lit.box(K, -0.2, roof + 0.18, -0.2 - (D + 1.7) / 2 - 0.02, W + 1.4, 0.1, 0.05, shine, FLAT);
    lit.box(K, -0.2 - (W + 1.7) / 2 - 0.02, roof + 0.18, -0.2, 0.05, 0.1, D + 1.4, shine, FLAT);
    for (let i = 0; i < 26; i++) solid.box(K, -0.2, roof + 0.04, -D / 2 - 0.95 + (i * (D + 1.5)) / 25, W + 1.5, 0.08, 0.1, timber, FLAT);
    for (const z of [-D / 2 - 0.8, 0, D / 2]) {
      solid.box(K, -W / 2 - 0.8, roof / 2 + 0.05, z, 0.14, roof - 0.1, 0.14, timber);
      solid.box(K, -W / 2 - 0.8, 0.1, z, 0.24, 0.2, 0.24, iron);
    }
    solid.box(K, W / 2 - 0.3, roof / 2 + 0.05, -D / 2 - 0.8, 0.14, roof - 0.1, 0.14, timber);
    /* Raised seams where the sheets of the roof meet. */
    for (let i = 0; i < 9; i++) solid.box(K, -0.2, roof + 0.415, -2.3 + i * 0.86, W + 1.8, 0.05, 0.05, stone, FLAT);
    /* On the roof: a skylight, a vent and a low rail. */
    solid.box(K, 1.4, roof + 0.55, 1.6, 1.8, 0.34, 2.4, beam);
    lit.box(K, 1.4, roof + 0.74, 1.6, 1.6, 0.05, 2.2, WARM, FLAT);
    for (const z of [0.9, 1.6, 2.3]) solid.box(K, 1.4, roof + 0.78, z, 1.7, 0.05, 0.06, beam, FLAT);
    solid.box(K, -1.6, roof + 0.7, 2.4, 0.9, 0.64, 0.9, pale);
    for (let i = 0; i < 4; i++) solid.box(K, -1.6, roof + 0.48 + i * 0.13, 1.93, 0.74, 0.05, 0.05, iron, FLAT);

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
    chair(-1.9, -2.3, 0.35);
    chair(-0.6, -2.3, -0.35);
    const t = sub(K, -1.25, floor, -3.2);
    drum(solid, t, 0.24, 0.05, 0.48, iron);
    drum(solid, t, 0.5, 0.34, 0.05, timber);
    solid.box(t, 0.04, 0.54, 0, 0.24, 0.03, 0.32, CREAM, FLAT);
    const couch = sub(K, 1.7, floor, -1.5);
    for (const z of [-0.75, 0.75]) solid.box(couch, 0, 0.3, z, 0.7, 0.6, 0.12, iron);
    solid.box(couch, 0, 0.3, 0, 0.5, 0.4, 1.4, pale);
    solid.box(couch, 0, 0.68, 0.15, 0.86, 0.16, 1.7, c.horizon);
    solid.box(ramp(couch, 0, 0.9, 1.15, -0.6), 0, 0, 0, 0.86, 0.14, 0.76, c.horizon);
    solid.box(couch, 0, 0.77, 0.1, 0.5, 0.03, 1.6, CREAM, FLAT);
    solid.box(couch, -0.7, 0.1, -0.2, 0.44, 0.2, 0.5, iron);
    /* The lamp: a wheeled foot, a post, a bent arm and a round head with a lit face. */
    const L = sub(couch, -0.9, 0, 0.9);
    for (const a of [0, HALF]) solid.box(sub(L, 0, 0, 0, a + 0.4), 0, 0.06, 0, 0.7, 0.06, 0.08, iron, FLAT);
    solid.box(L, 0, 1.05, 0, 0.06, 2, 0.06, iron, FLAT);
    bar(L, [0, 2.02, 0], [0.45, 2.42, -0.25], 0.055, iron);
    bar(L, [0.45, 2.42, -0.25], [0.86, 2.12, -0.55], 0.055, iron);
    const head = ramp(L, 0.86, 2.02, -0.6, 0.5);
    drum(solid, head, 0.05, 0.36, 0.12, pale);
    drum(lit, head, -0.03, 0.29, 0.05, WARM);
    /* A desk against the back wall, with a screen, a stool, a cupboard and a tall scale. */
    const desk = sub(K, -0.7, floor, 3.3);
    solid.box(desk, 0, 0.78, 0, 2.2, 0.08, 0.8, timber);
    for (const x of [-0.95, 0.75]) solid.box(desk, x, 0.38, 0, x < 0 ? 0.08 : 0.5, 0.76, 0.7, pale);
    for (let i = 0; i < 3; i++) solid.box(desk, 0.75, 0.16 + i * 0.23, -0.37, 0.42, 0.19, 0.04, timber, FLAT);
    solid.box(desk, -0.2, 1.24, 0.1, 0.9, 0.56, 0.06, iron);
    solid.box(desk, -0.2, 1.24, 0.06, 0.8, 0.46, 0.03, c.accent, FLAT);
    solid.box(desk, -0.2, 0.9, 0.12, 0.08, 0.2, 0.06, iron, FLAT);
    for (let r = 0; r < 3; r++) {
      solid.box(K, 1.9, 0.95 + r * 0.62, D / 2 - 0.42, 1.6, 0.06, 0.42, timber);
      for (let i = 0; i < 7; i++) solid.box(K, 1.25 + i * 0.21, 1.1 + r * 0.62, D / 2 - 0.42, 0.13, 0.2 + ((i * 5 + r) % 3) * 0.06, 0.16, [c.horizon, CREAM, c.accent][(i + r) % 3]!, FLAT);
    }
    const scale = sub(K, 2.4, floor, 0.9);
    solid.box(scale, 0, 0.07, 0, 0.5, 0.14, 0.6, iron);
    solid.box(scale, 0.18, 1, 0.2, 0.07, 1.9, 0.07, pale, FLAT);
    solid.box(scale, 0, 1.6, 0.2, 0.66, 0.08, 0.08, pale, FLAT);
    for (const x of [-1.4, 1.2]) {
      solid.box(K, x, H - 0.45, 0, 0.03, 0.7, 0.03, iron, FLAT);
      solid.box(K, x, H - 0.8, 0, 0.6, 0.08, 0.6, iron);
      lit.box(K, x, H - 0.88, 0, 0.44, 0.08, 0.44, WARM, FLAT);
    }
    /* Out on the deck: a bench and two planters by the way in. */
    for (const z of [-5.2, 2.9]) {
      const q = sub(f, 4.5, 0, z);
      solid.box(q, 0, 0.3, 0, 0.6, 0.6, 0.6, pale);
      solid.box(q, 0, 0.62, 0, 0.7, 0.07, 0.7, timber);
      solid.box(q, 0, 0.665, 0, 0.5, 0.03, 0.5, dark, FLAT);
      shrub(q, 0.67, 0.5, 0.5, 0.95, 4, 151 + Math.round(z * 10));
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
    /* The back door: a frame, two panels, a lit pane, a handle, a step and a lamp. */
    const door = sub(back, 1.5, 0.14, 0);
    solid.box(door, 0, 1.1, -0.03, 1, 2.2, 0.08, beam);
    for (const s of [-1, 1]) solid.box(door, s * 0.57, 1.14, -0.07, 0.14, 2.3, 0.16, pale);
    solid.box(door, 0, 2.32, -0.08, 1.42, 0.18, 0.2, pale);
    solid.box(door, 0, 0.55, -0.08, 0.7, 0.6, 0.03, timber, FLAT);
    lit.box(door, 0, 1.5, -0.08, 0.6, 0.8, 0.03, WARM, FLAT);
    solid.box(door, 0, 1.5, -0.105, 0.04, 0.8, 0.03, timber, FLAT);
    solid.box(door, 0.38, 1.02, -0.1, 0.05, 0.16, 0.06, CREAM, FLAT);
    solid.box(door, 0, -0.02, -0.3, 1.3, 0.1, 0.56, pale);
    solid.box(door, -0.86, 1.95, -0.1, 0.14, 0.06, 0.2, iron, FLAT);
    lit.box(door, -0.86, 1.8, -0.14, 0.13, 0.2, 0.13, WARM, FLAT);

    /* One score, from 0 to 100: a round gauge on the corner of the roof nearest the rail, where the rider sees it whole. The band runs from 0 at the lower left round to 100 at the lower right, in three parts for the three risk tiers, with a mark at every ten and one needle. */
    const g = sub(K, -2.92, roof + 0.39, -3.7);
    const [mid, rim] = [1.76, 1.58];
    solid.box(g, 0, 0.09, 0.1, 2.2, 0.18, 1, beam);
    solid.box(g, 0, 0.22, 0.1, 1.9, 0.1, 0.8, pale);
    for (const s of [-1, 1]) {
      bar(g, [s * 0.86, 0.24, 0.16], [s * 0.72, 0.95, 0.16], 0.2, timber);
      bar(g, [s * 0.7, mid + 0.6, 0.24], [s * 0.7, 0.05, 1.9], 0.09, iron);
      solid.box(g, s * 0.7, 0.06, 1.9, 0.3, 0.12, 0.3, iron, FLAT);
    }
    bar(g, [-0.7, 1.2, 1.18], [0.7, 1.2, 1.18], 0.06, iron);
    /* The back of the case is stiffened with four ribs and a round cover. */
    for (let k = 0; k < 4; k++) solid.box(tilt(g, 0, mid, 0.31, (k * Math.PI) / 4), 0, 0, 0, rim * 1.9, 0.1, 0.08 + k * 0.002, beam, FLAT);
    for (let k = 0; k < 4; k++) solid.box(tilt(g, 0, mid, 0.36, (k * Math.PI) / 4), 0, 0, 0, 0.8, 0.33, 0.1 + k * 0.002, pale, FLAT);
    for (let k = 0; k < 8; k++) {
      const T = tilt(g, 0, mid, 0.12, (k * Math.PI) / 8);
      solid.box(T, 0, 0, 0, rim * 2, rim * 0.4, 0.3 + k * 0.001, INK, FLAT);
    }
    const around = (a: number, rad: number, z: number) => tilt(g, Math.cos(a) * rad, mid + Math.sin(a) * rad, z, a);
    for (let k = 0; k < 32; k++) solid.box(around(((k + 0.5) / 32) * Math.PI * 2, rim, 0.06), 0, 0, 0, 0.16, (Math.PI * 2 * (rim + 0.08)) / 32 + 0.01, 0.52, pale, FLAT);
    /* How far round the band a score is. */
    const turn = (score: number) => (1.25 - (score / 100) * 1.5) * Math.PI;
    for (let k = 0; k < 30; k++) {
      const tier = Math.floor(k / 10);
      const score = tier * 34.4 + ((k % 10) + 0.5) * 3.12;
      lit.box(around(turn(score), 1.2, -0.08), 0, 0, 0, 0.36, 0.196, 0.08, [c.horizon, c.accent, WARM][tier]!, FLAT);
    }
    for (let k = 0; k <= 10; k++) lit.box(around(turn(k * 10), 0.9, -0.07), 0, 0, 0, k % 5 ? 0.12 : 0.2, 0.05, 0.05, CREAM, FLAT);
    /* The needle, its tail and its hub. Where it points is only a place to rest, not a real reading. */
    const N = tilt(g, 0, mid, -0.15, turn(62));
    for (const [x, len, h] of [[-0.12, 0.5, 0.15], [0.32, 0.5, 0.12], [0.74, 0.5, 0.07]] as const) lit.box(N, x, 0, 0, len, h, 0.05, shine, FLAT);
    for (let k = 0; k < 4; k++) solid.box(tilt(g, 0, mid, -0.2, (k * Math.PI) / 4), 0, 0, 0, 0.34, 0.14, 0.08 + k * 0.001, pale, FLAT);
    /* A lit bar in the open part of the band, at the foot of the face. */
    lit.box(g, 0, mid - 1.02, -0.07, 0.7, 0.16, 0.05, shine, FLAT);
  }

  /* ---------- Things a working pier has ---------- */

  /* Crates, barrels and rope where the pier begins. */
  const s0 = at(-3.6);
  crate(solid, s0, -2.75, 0, 0.3, 0.8, plank, dark);
  crate(solid, sub(s0, -2.8, 0.8, 0.25, 0.3), 0, 0, 0, 0.55, mix(plank, CREAM, 0.25), dark);
  crate(solid, sub(s0, -2.75, 0, 1.35, 0.2), 0, 0, 0, 0.62, timber, dark);
  for (const [x, z] of [[2.75, 0.3], [2.8, 1.1]] as const) {
    const q = sub(s0, x, 0, z);
    drum(solid, q, 0.42, 0.32, 0.84, timber, PLANK);
    for (const y of [0.12, 0.42, 0.72]) drum(solid, q, y, 0.335, 0.05, iron);
  }
  coil(sub(s0, 2.7, 0, -0.7));
  for (const [d, s] of [[6.85, -1], [14.95, 1], [23.05, -1], [28.85, 1], [38.1, 1], [39.6, -1], [49.2, -1], [54.5, -1]] as const) cleat(at(d, s * (EDGE - 0.32)), 0.18);
  for (const [d, s] of [[-1.4, 1], [12.65, 1], [30, -1], [48, -1], [52.6, -1], [58.4, -1], [58.8, 1]] as const) bollard(at(d, s * LAMP));
  for (const [d, s] of [[-0.3, 1], [27.4, -1], [58, 1]] as const) coil(at(d, s * 2.9));
  /* Life rings on boards fixed to the railing. */
  for (const [d, s] of [[8, 1], [20.75, -1], [32.5, -1], [46.7, -1], [56.2, -1]] as const) {
    const q = at(d, s * (RAIL - 0.12), 0, s * -HALF);
    /* The board faces the rail, turned a little toward whoever is coming. */
    const F = sub(q, 0, 0, 0, Math.PI - s * 0.7);
    solid.box(F, 0, 0.95, 0.05, 0.12, 1.5, 0.06, timber);
    solid.box(F, 0, 1.3, 0.02, 0.8, 0.8, 0.04, dark);
    ring(F, 0, 1.3, -0.06);
  }

  /* On a phone two legs of the sign boards come up through the deck, one from the MetaOrtho board and one from the board after it. Each has an iron plate let into the boards with a timber collar round the hole. On a wide screen the boards stand elsewhere, and the plate is a cover over an empty socket. */
  for (const [d, out, turn, x] of [[24, 3.4, 0.25, -1.532], [along(3, -14), -4.6, 0.3, 3.206]] as const) {
    const base = d < 1 ? (d - along(2, 0)) / (along(2, 1) - along(2, 0)) : d;
    const q = at(base - x * Math.sin(turn) + 0.6 * Math.cos(turn), out + x * Math.cos(turn) + 0.6 * Math.sin(turn), 0, turn);
    solid.box(q, 0, 0.012, 0, 0.78, 0.03, 0.78, iron, FLAT);
    for (const s of [-1, 1]) {
      solid.box(q, s * 0.24, 0.05, 0, 0.12, 0.08, 0.6, timber);
      solid.box(q, 0, 0.05, s * 0.24, 0.36, 0.07, 0.12, timber);
      for (const e of [-1, 1]) solid.box(q, s * 0.34, 0.035, e * 0.34, 0.06, 0.03, 0.06, pale, FLAT);
    }
  }

  /* Where the pier looks out over the water on the left: a viewer on a stand, and a bench. */
  {
    const q = at(50.6, -2.95, 0, -0.9);
    solid.box(q, 0, 0.04, 0, 0.5, 0.08, 0.5, iron);
    solid.box(q, 0, 0.6, 0, 0.13, 1.1, 0.13, pale);
    solid.box(q, 0, 1.16, 0, 0.3, 0.07, 0.2, iron, FLAT);
    const v = ramp(q, 0, 1.4, 0, 0.08);
    for (const x of [-0.14, 0.14]) {
      solid.box(v, x, 0, 0, 0.24, 0.26, 0.56, pale);
      solid.box(v, x, 0, 0.33, 0.18, 0.18, 0.1, iron, FLAT);
      solid.box(v, x, 0, -0.29, 0.2, 0.2, 0.04, iron, FLAT);
    }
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
  }
}
