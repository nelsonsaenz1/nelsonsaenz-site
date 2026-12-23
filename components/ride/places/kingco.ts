import type * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { Build, COBBLE, dice, FLAT, frame, GLASS, mix, PLAIN, PLANK, point, STONE, sub, tilt, type Frame } from "../kit";
import { CREAM, drum, G, HALF, INK, plane, rod, WARM, type Plane } from "../parts";

/** Where the gold gate stands. */
export const GATE = along(6, 16);

const K = stops[6]!;
/* A straight mix with gold turns navy brown, so the navies are lightened with a little cream. */
const NAVY = mix(K.top, CREAM, 0.025);
const SLATE = mix(K.top, CREAM, 0.07);
const NIGHT = mix(K.top, INK, 0.4);
const STONEWORK = mix(K.top, CREAM, 0.2);
const PALE = mix(K.top, CREAM, 0.42);
const SHADE = mix(K.top, CREAM, 0.1);
const GOLD = K.horizon;
const BRIGHT = K.accent;
const BRONZE = mix(K.top, K.horizon, 0.42);
const TIMBER = mix(K.top, K.horizon, 0.62);
const EARTH = mix(K.top, K.horizon, 0.2);
/* The level has no green, so the leaves have turned gold. */
const LEAF = mix(K.top, K.horizon, 0.46);
/* Scaffold poles are dark, so the gold frame behind them stays clear. */
const POLE = mix(K.top, CREAM, 0.045);
const LEAFLIT = mix(K.top, K.horizon, 0.62);
/* The hedges are a shade deeper than the trees, so they read as planting and not as metal. */
const HEDGE = mix(K.top, K.horizon, 0.24);
const HEDGELIT = mix(K.top, K.horizon, 0.32);
/* Falling water. */
const SPRAY = mix(K.top, CREAM, 0.72);

const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(6, d), out, lift, turn);

/** Four posts tied together by bars and slanting braces on every side, the way a steel mast is made. */
function laced(b: Build, F: Frame, w: number, d: number, y0: number, y1: number, n: number, post: number, color: string, brace: string) {
  const h = (y1 - y0) / n;
  const bar = post * 0.42;
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(F, (a * w) / 2, (y0 + y1) / 2, (e * d) / 2, post, y1 - y0, post, color);
  for (let k = 0; k < n; k++) {
    const y = y0 + k * h;
    const lean = k % 2 ? 1 : -1;
    for (const e of [-1, 1]) {
      b.box(F, 0, y, (e * d) / 2, w - post, bar * 1.3, bar, brace, FLAT);
      b.box(F, (e * w) / 2, y, 0, bar, bar * 1.3, d - post, brace, FLAT);
      rod(b, point(F, (-lean * w) / 2, y, (e * d) / 2), point(F, (lean * w) / 2, y + h, (e * d) / 2), bar, brace);
      rod(b, point(F, (e * w) / 2, y, (-lean * d) / 2), point(F, (e * w) / 2, y + h, (lean * d) / 2), bar, brace);
    }
  }
}

/** A round lamp in a small gold holder. */
function globe(b: Build, F: Frame, x: number, y: number, z: number, s = 1) {
  b.box(F, x, y - 0.2 * s, z, 0.22 * s, 0.07 * s, 0.22 * s, GOLD, FLAT);
  const P = sub(F, x, y, z);
  drum(b, P, 0, 0.19 * s, 0.16 * s, WARM);
  for (const e of [-1, 1]) drum(b, P, e * 0.115 * s, 0.14 * s, 0.09 * s, WARM);
  b.box(F, x, y + 0.19 * s, z, 0.16 * s, 0.07 * s, 0.16 * s, GOLD, FLAT);
}

/** A string of pennants hung between two points. */
function pennants(b: Build, F: Frame, from: THREE.Vector3, to: THREE.Vector3, sag: number, n: number) {
  const spot = (k: number) => {
    const p = from.clone().lerp(to, k / n);
    p.y -= sag * 4 * (k / n) * (1 - k / n);
    return p;
  };
  for (let k = 0; k < n; k++) {
    const p = spot(k);
    const q = spot(k + 1);
    rod(b, p, q, 0.025, SHADE);
    const P: Frame = { ...F, o: p.lerp(q, 0.5) };
    /* Five strips, each narrower than the one above, so each flag comes to a point. */
    const color = k % 2 ? GOLD : CREAM;
    for (let r = 0; r < 5; r++) b.box(P, 0, -0.045 - r * 0.07, 0, 0.29 - r * 0.058, 0.07, 0.03, color, FLAT);
  }
}

/** A stone railing along a patch's z: a foot, a coping, and a row of balusters. */
function balustrade(b: Build, F: Frame, len: number) {
  b.box(F, 0, 0.08, 0, 0.3, 0.16, len, STONEWORK);
  b.box(F, 0, 0.84, 0, 0.34, 0.12, len, PALE);
  const n = Math.max(1, Math.round(len / 0.5));
  for (let k = 0; k < n; k++) {
    const z = -len / 2 + ((k + 0.5) * len) / n;
    b.box(F, 0, 0.47, z, 0.1, 0.62, 0.1, STONEWORK, FLAT);
    b.box(F, 0, 0.36, z, 0.18, 0.22, 0.18, STONEWORK, FLAT);
  }
}

/** A stone post with a gold ball on it, where a railing ends or turns. */
function newel(b: Build, F: Frame) {
  b.box(F, 0, 0.5, 0, 0.42, 1, 0.42, STONEWORK);
  b.box(F, 0, 1.05, 0, 0.54, 0.1, 0.54, PALE);
  drum(b, F, 1.22, 0.15, 0.24, GOLD);
}

/** King & Company: an avenue over the water, a gold and navy gate to arrive through, and past it the next building, still going up. It is not finished because the job has not started yet. */
export function kingCompany(solid: Build, planes: Record<string, Plane>, glow: Build = solid) {
  causeway(solid);
  gate(solid, planes);
  site(solid);
  terrace(solid);
}

/** The avenue the rail runs down: paving on girders on braced piles, a railing on each side, and pairs of gold-capped pylons all the way in. */
function causeway(b: Build) {
  /* There is a slot in the paving at the gate, because the gold ring goes down through it. */
  const cuts = [-4, 0, 4, 8, 12, 15.2, 16.8, 20, 24, 28, 32, 36, 40, 44, 48, 52, 54];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const d0 = cuts[i]!;
    const len = cuts[i + 1]! - d0;
    const mid = d0 + len / 2;
    const f = at(mid, 0, G);
    const slot = i === 5;
    const long = len + 0.03;
    for (const s of [-1, 1]) {
      const inner = slot ? 3.75 : 2.35;
      b.box(f, (s * (inner + 5.8)) / 2, -0.09, 0, 5.8 - inner, 0.3, long, STONEWORK, STONE);
      if (!slot) b.box(f, s * 2.28, -0.05, 0, 0.14, 0.32, long, GOLD, FLAT);
      /* The edge beam, with a gold line under the lip. */
      b.box(f, s * 5.72, -0.5, 0, 0.3, 0.54, long, NAVY);
      b.box(f, s * 5.8, -0.27, 0, 0.24, 0.08, long, GOLD, FLAT);
      const open = (s < 0 && d0 === 36) || (s > 0 && d0 === 36);
      if (!open && !slot) balustrade(b, sub(f, s * 5.6, 0.06, 0), long);
      if (!slot) b.box(f, s * 2.7, -0.66, 0, 0.34, 0.8, long, SLATE);
    }
    if (slot) continue;
    b.box(f, 0, -0.26, 0, 4.4, 0.3, long, SLATE, COBBLE);
    b.box(f, 0, -0.44, 0, 11.2, 0.1, long, NAVY);
    for (let z = -len / 2 + 1; z < len / 2; z += 2) b.box(f, 0, -0.68, z, 11, 0.36, 0.22, SLATE);
    /* A band of pale stone across each walk. */
    for (const s of [-1, 1]) b.box(f, s * 4.05, 0.065, -len / 2 + 0.2, 3.3, 0.02, 0.24, PALE, FLAT);
  }
  /* The two ends of the slot, edged in gold. */
  for (const d of [15.2, 16.8]) b.box(at(d, 0, G), 0, -0.22, 0, 4.4, 0.42, 0.12, GOLD);
  /* Where the avenue begins there is a stone face to the water, and a post on each corner. */
  const head = at(-4, 0, G);
  b.box(head, 0, -0.62, -0.1, 11.9, 0.86, 0.2, STONEWORK, STONE);
  b.box(head, 0, -0.27, -0.16, 12, 0.1, 0.3, GOLD, FLAT);
  for (const s of [-1, 1]) newel(b, sub(head, s * 5.6, 0.06, 0.1));

  /* Its far end is finished the same way, short of the pier. */
  const tail = at(53.7, 0, G);
  b.box(tail, 0, -0.62, 0.1, 11.9, 0.86, 0.2, STONEWORK, STONE);
  b.box(tail, 0, -0.27, 0.16, 12, 0.1, 0.3, GOLD, FLAT);
  for (const s of [-1, 1]) newel(b, sub(tail, s * 5.6, 0.06, -0.1));

  /* The piles: four to a row, capped by a beam and braced across, with a wider foot at the waterline. */
  for (const d of [-3, 4, 11, 21, 28, 36, 44, 52]) {
    const f = at(d, 0, G);
    b.box(f, 0, -1.06, 0, 11.4, 0.42, 0.7, SLATE);
    for (const x of [-4.7, -1.7, 1.7, 4.7]) {
      b.pile(f, x, 0, 0.5, 0.5, -1.2, SLATE);
      b.pile(f, x, 0, 1.1, 1.1, -7.6, STONEWORK, STONE);
      b.box(f, x, -1.5, 0, 0.72, 0.4, 0.64, NAVY);
      for (const e of [-1, 1]) if (x + e * 1.3 > -6 && x + e * 1.3 < 6) rod(b, point(f, x, -2.6, 0), point(f, x + e * 1.2, -1.25, 0), 0.18, NAVY);
    }
    for (const s of [-1, 1]) {
      rod(b, point(f, s * 1.7, -3.2, -0.12), point(f, s * 4.7, -7, -0.12), 0.14, NAVY);
      rod(b, point(f, s * 1.7, -7, 0.12), point(f, s * 4.7, -3.2, 0.12), 0.14, NAVY);
    }
  }

  /* The pylons, in pairs, with a pair of lamps on each and pennants from one to the next. */
  const rhythm = [4, 10, 22, 28, 34, 40, 46, 52];
  for (const s of [-1, 1]) {
    let last: THREE.Vector3 | null = null;
    for (const d of rhythm) {
      const P = at(d, s * 4.85, G + 0.06);
      b.box(P, 0, 0.14, 0, 1, 0.28, 1, STONEWORK);
      b.box(P, 0, 0.55, 0, 0.78, 0.56, 0.78, PALE, STONE);
      b.box(P, 0, 0.88, 0, 0.88, 0.1, 0.88, GOLD);
      b.box(P, 0, 1.75, 0, 0.44, 1.65, 0.44, NAVY);
      for (const e of [-1, 1]) {
        /* A thin gold panel let into the front and back. */
        b.box(P, 0, 1.75, e * 0.225, 0.16, 1.2, 0.02, GOLD, FLAT);
        rod(b, point(P, e * 0.2, 2.5, 0), point(P, e * 0.58, 2.84, 0), 0.06, GOLD);
        b.box(P, e * 0.38, 2.86, 0, 0.5, 0.06, 0.06, GOLD, FLAT);
        globe(b, P, e * 0.6, 3.13, 0);
      }
      b.box(P, 0, 2.62, 0, 0.54, 0.1, 0.54, GOLD);
      b.box(P, 0, 3.4, 0, 0.32, 1.5, 0.32, NAVY);
      b.box(P, 0, 4.18, 0, 0.46, 0.1, 0.46, GOLD);
      b.box(P, 0, 4.32, 0, 0.32, 0.18, 0.32, GOLD);
      b.box(P, 0, 4.5, 0, 0.2, 0.2, 0.2, BRIGHT);
      b.box(P, 0, 4.72, 0, 0.1, 0.26, 0.1, BRIGHT, FLAT);
      const top = point(P, 0, 4.2, 0);
      if (last && d !== 22) pennants(b, sub(P, 0, 0, 0, HALF), last, top, 0.34, 11);
      last = top;
    }
    /* A clipped hedge in a long trough stands against the railing between each pair of pylons. The two ways off the avenue, at 38, are left open. */
    for (const d of [1, 7, 19.4, 25, 31, 43, 49]) {
      const P = at(d, s * 5.05, G + 0.06);
      const len = d === 19.4 ? 2 : 2.6;
      b.box(P, 0, 0.23, 0, 0.62, 0.4, len, NAVY);
      b.box(P, 0, 0.44, 0, 0.7, 0.06, len + 0.08, GOLD);
      for (const e of [-1, 1]) b.box(P, 0, 0.04, e * (len / 2 - 0.3), 0.5, 0.08, 0.2, GOLD, FLAT);
      hedge(b, sub(P, 0, 0.47, 0), len - 0.16, Math.round(d * 10) + (s > 0 ? 500 : 900));
    }
  }
}

/** Planting for a trough: a low hedge cut square, with small cones standing out of it, clipped the same way as the trees on the terrace. */
function hedge(b: Build, F: Frame, len: number, seed: number) {
  const leaf = dice(seed);
  b.box(F, 0, 0.1, 0, 0.5, 0.2, len, HEDGE, FLAT);
  for (let k = 0; k < 8; k++) b.box(F, k % 2 ? 0.25 : -0.25, 0.08 + leaf() * 0.06, -len / 2 + ((k + 0.5) * len) / 8, 0.05, 0.1, 0.16, HEDGELIT, FLAT);
  const n = len > 2 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const P = sub(F, 0, 0.2, -len / 2 + ((i + 0.5) * len) / n);
    for (let r = 0; r < 7; r++) {
      const R = 0.25 - r * 0.033;
      const L = sub(P, 0, 0, 0, r * 0.5 + i);
      const tone = r % 2 ? LEAF : LEAFLIT;
      b.box(L, 0, 0.055 + r * 0.115, 0, R * 1.9, 0.12, R * 1.35, tone, FLAT);
      b.box(L, 0, 0.055 + r * 0.115, 0, R * 1.35, 0.11, R * 1.9, tone, FLAT);
    }
  }
}

/** The finish gate: two laced steel towers on stone feet in the water, carrying a deep beam with the name on it. */
function gate(b: Build, planes: Record<string, Plane>) {
  const f = frame(GATE);
  for (const s of [-1, 1]) {
    const F = sub(f, s * 5.05, 0, 0);
    /* The foot steps in as it comes up out of the water. */
    b.pile(F, 0, 0, 3.6, 4.6, -7.4, STONEWORK, STONE);
    b.box(F, 0, -7.34, 0, 3.8, 0.16, 4.8, PALE);
    b.pile(F, 0, 0, 3, 3.8, -5.6, STONEWORK, STONE);
    b.box(F, 0, -5.52, 0, 3.2, 0.16, 4, PALE);
    b.pile(F, 0, 0, 2.5, 3, 0.62, STONEWORK, STONE);
    b.box(F, 0, G + 0.2, 0, 2.66, 0.36, 3.2, SHADE, STONE);
    b.box(F, 0, 0.7, 0, 2.66, 0.16, 3.2, GOLD);
    b.box(F, 0, 0.85, 0, 2.4, 0.16, 2.9, PALE);
    /* A navy panel in a gold frame on the front and back of each foot. */
    for (const e of [-1, 1]) {
      b.box(F, 0, 0.06, e * 1.51, 1.6, 0.8, 0.04, NAVY, FLAT);
      for (const k of [-1, 1]) {
        b.box(F, 0, 0.06 + k * 0.42, e * 1.52, 1.72, 0.06, 0.07, GOLD, FLAT);
        b.box(F, k * 0.83, 0.06, e * 1.52, 0.06, 0.8, 0.07, GOLD, FLAT);
      }
    }
    laced(b, F, 1.8, 2, 0.93, 6.35, 6, 0.32, NAVY, GOLD);
    for (const x of [-0.9, 0.9]) for (const z of [-1, 1]) {
      b.box(F, x, 1.06, z, 0.5, 0.26, 0.5, GOLD);
      b.box(F, x, 6.2, z, 0.48, 0.22, 0.48, GOLD);
      b.box(F, x, 3.64, z, 0.4, 0.12, 0.4, GOLD);
    }
    /* A solid mast stands inside the lacing, so the tower does not look empty. */
    b.box(F, 0, 3.6, 0, 0.62, 5.4, 0.62, SLATE);
    /* A lamp on a bracket at the front and the back. */
    for (const e of [-1, 1]) {
      b.box(F, 0, 2.75, e * 1.3, 0.09, 0.09, 1, GOLD, FLAT);
      rod(b, point(F, 0, 2.2, e * 0.95), point(F, 0, 2.72, e * 1.6), 0.06, GOLD);
      globe(b, F, 0, 3.12, e * 1.66, 1.5);
    }
    /* What each tower ends in: a stepped cap, a gold urn, and a spike. */
    b.box(F, 0, 7.36, 0, 2.3, 0.3, 2.5, NAVY);
    b.box(F, 0, 7.55, 0, 1.9, 0.12, 2.1, GOLD);
    b.box(F, 0, 7.8, 0, 1.3, 0.4, 1.4, NAVY);
    b.box(F, 0, 8.04, 0, 1.5, 0.1, 1.6, GOLD);
    drum(b, F, 8.2, 0.3, 0.24, GOLD);
    drum(b, F, 8.5, 0.52, 0.38, GOLD);
    drum(b, F, 8.78, 0.38, 0.2, BRIGHT);
    drum(b, F, 8.96, 0.2, 0.2, GOLD);
    b.box(F, 0, 9.5, 0, 0.09, 1, 0.09, BRIGHT, FLAT);
  }

  /* The beam between the towers. The name goes on the cream panel. */
  b.box(f, 0, 5.3, 0, 8.3, 1.9, 0.4, NAVY);
  b.box(f, 0, 5.3, -0.22, 7.6, 1.56, 0.06, CREAM, FLAT);
  for (const s of [-1, 1]) {
    b.box(f, 0, 5.3 + s * 0.84, -0.24, 7.76, 0.09, 0.12, GOLD, FLAT);
    b.box(f, s * 3.85, 5.3, -0.24, 0.09, 1.76, 0.12, GOLD, FLAT);
  }
  planes.kc = plane(sub(f, 0, 5.3, -0.26), 7, 1.3, along(6, -45));
  /* The back of the beam, seen from the building site: five sunk panels. */
  for (let k = -2; k <= 2; k++) {
    b.box(f, k * 1.55, 5.3, 0.21, 1.3, 1.3, 0.04, GOLD, FLAT);
    b.box(f, k * 1.55, 5.3, 0.24, 1.14, 1.14, 0.04, SLATE, FLAT);
  }
  /* Under it, a gold lip and the black and gold checks of a finish line. */
  b.box(f, 0, 4.4, 0, 8.1, 0.12, 0.64, GOLD);
  for (let i = 0; i < 16; i++) for (const r of [0, 1]) b.box(f, -3.75 + i * 0.5, 4.27 - r * 0.15, 0, 0.5, 0.15, 0.4, (i + r) % 2 ? GOLD : INK, FLAT);
  /* Curved brackets from the towers in under the beam. */
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * (HALF / 4);
    b.box(tilt(f, s * (3.35 + 0.56 * Math.sin(a) - 0.1), 3.35 + 0.95 * Math.cos(a), 0, s * (-0.35 - a * 0.7)), 0, 0, 0, 0.42, 0.12, 0.3, GOLD, FLAT);
  }

  /* The deep band over everything, from tower to tower: a frieze with gold blocks, a row of dentils, and a cornice that steps out. */
  b.box(f, 0, 6.62, 0, 12.9, 0.54, 2.4, NAVY);
  b.box(f, 0, 6.33, 0, 13.1, 0.12, 2.6, GOLD);
  for (const e of [-1, 1]) {
    for (let x = -6; x <= 6.01; x += 0.75) {
      for (const k of [-1, 0, 1]) b.box(f, x + k * 0.1, 6.62, e * 1.22, 0.06, 0.4, 0.06, GOLD, FLAT);
      if (x < 5.9) b.box(tilt(f, x + 0.375, 6.62, e * 1.21, Math.PI / 4), 0, 0, 0, 0.17, 0.17, 0.05, CREAM, FLAT);
    }
    for (let x = -6.4; x < 6.45; x += 0.32) b.box(f, x, 6.95, e * 1.27, 0.17, 0.14, 0.2, GOLD, FLAT);
  }
  b.box(f, 0, 7.08, 0, 13.4, 0.12, 2.9, GOLD);
  b.box(f, 0, 7.17, 0, 13.7, 0.08, 3.2, CREAM);
  /* A low stepped crown over the middle, with a gold sunburst of its own rays. */
  for (let k = 0; k < 4; k++) {
    b.box(f, 0, 7.36 + k * 0.32, 0, 6.6 - k * 1.45, 0.32, 1.3 - k * 0.12, k % 2 ? SLATE : NAVY);
    b.box(f, 0, 7.51 + k * 0.32, 0, 6.76 - k * 1.45, 0.06, 1.4 - k * 0.12, GOLD);
  }
  for (let k = -4; k <= 4; k++) {
    const R = tilt(f, 0, 8.55, 0, -k * 0.34);
    b.box(R, 0, 0.62 + (k % 2 ? 0 : 0.14), 0, 0.1, k % 2 ? 0.8 : 1.08, 0.1, k % 2 ? GOLD : BRIGHT, FLAT);
  }
  b.box(f, 0, 8.68, 0, 0.7, 0.28, 0.5, GOLD);

  /* A line of pennants from each tower down to a mast in the water. */
  for (const s of [-1, 1]) {
    const post = sub(f, s * 9.6, 0, -4);
    b.pile(post, 0, 0, 0.9, 0.9, -7.6, STONEWORK, STONE);
    b.pile(post, 0, 0, 0.2, 0.2, 1.6, NAVY);
    drum(b, post, 1.7, 0.2, 0.24, GOLD);
    pennants(b, f, point(f, s * 6.5, 7, -1.3), point(post, 0, 1.5, 0), 0.75, 13);
  }
}

/** A steel beam along x: two flanges and the web between them. */
function ibeam(b: Build, F: Frame, x: number, y: number, z: number, len: number, color: string, h = 0.4) {
  b.box(F, x, y + h / 2 - 0.03, z, len, 0.06, 0.26, color, FLAT);
  b.box(F, x, y - h / 2 + 0.03, z, len, 0.06, 0.26, color, FLAT);
  b.box(F, x, y, z, len, h - 0.12, 0.07, color, FLAT);
}

/** Scaffolding along a wall. F is at the foot of the wall with x along it and z pointing into it, so the scaffold stands toward -z. */
function scaffold(b: Build, F: Frame, len: number, lifts: number, h: number) {
  const n = Math.round(len / 1.7);
  const [near, far] = [-0.3, -1.4];
  const top = lifts * h + 1.1;
  for (let k = 0; k <= n; k++) {
    const x = -len / 2 + (k * len) / n;
    for (const z of [near, far]) {
      b.box(F, x, top / 2, z, 0.08, top, 0.08, POLE, FLAT);
      b.box(F, x, 0.05, z, 0.3, 0.1, 0.3, TIMBER, FLAT);
    }
    for (let r = 1; r <= lifts; r++) b.box(F, x, r * h - 0.1, (near + far) / 2, 0.06, 0.06, far - near - 0.2, POLE, FLAT);
  }
  for (let r = 1; r <= lifts; r++) {
    const y = r * h;
    b.box(F, 0, y, (near + far) / 2, len + 0.3, 0.07, 0.92, TIMBER, PLANK);
    b.box(F, 0, y + 0.14, far + 0.06, len + 0.3, 0.2, 0.04, TIMBER, FLAT);
    for (const e of [0.5, 0.95]) b.box(F, 0, y + e, far, len + 0.3, 0.05, 0.05, POLE, FLAT);
    /* One long brace a floor, leaning the other way each time. */
    const lean = r % 2 ? 1 : -1;
    rod(b, point(F, (-lean * len) / 2, y - h, far - 0.06), point(F, (lean * len) / 2, y, far - 0.06), 0.05, POLE);
    /* The ladder up to this floor. */
    const x = lean * (len * 0.28);
    for (const e of [-0.17, 0.17]) rod(b, point(F, x + e, y - h, -1.15), point(F, x + e, y + 0.7, -0.62), 0.05, CREAM);
    for (let k = 1; k < 9; k++) {
      const t = k / 9;
      b.box(F, x, y - h + t * (h + 0.7), -1.15 + t * 0.53, 0.34, 0.04, 0.04, CREAM, FLAT);
    }
  }
}

/** The next chapter: a steel frame going up on its own plot, with the crane that is building it. */
function site(b: Build) {
  /* The plot starts well past the gate, so a rider coming through sees the whole building at once before drawing level with it. */
  const S = at(45.2, 15.1, G);
  const [W, D] = [17.4, 26.4];
  platform(b, S, W, D);
  /* A timber ramp in from the avenue. */
  b.box(S, -W / 2 - 0.55, -0.02, -7.5, 3, 0.12, 3.2, TIMBER, PLANK);

  /* The building stands toward the avenue, so that even a phone's narrow view takes in its side. */
  const B = sub(S, -0.9, -0.24, 4.3);
  tower(b, B);
  crane(b, sub(S, -7.1, -0.24, 11.7));
  yard(b, sub(S, 0, -0.24, -7));

  /* The fence round the plot, with a way in at the ramp. */
  const post = (x: number, z: number) => {
    b.box(S, x, 0.75, z, 0.08, 1.7, 0.08, SLATE, FLAT);
    b.box(S, x, 1.63, z, 0.13, 0.08, 0.13, GOLD, FLAT);
  };
  for (let z = -5.6; z < 13; z += 1.6) {
    post(-W / 2, z);
    if (z > 11) break;
    for (const y of [0.25, 0.9, 1.5]) b.box(S, -W / 2, y, z + 0.8, 0.05, 0.05, 1.6, SLATE, FLAT);
    for (let k = 1; k < 5; k++) b.box(S, -W / 2, 0.88, z + k * 0.32, 0.03, 1.25, 0.03, SLATE, FLAT);
  }
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 10) {
    post(x, -D / 2);
    if (x > W / 2 - 1) break;
    for (const y of [0.25, 0.9, 1.5]) b.box(S, x + W / 20, y, -D / 2, W / 10, 0.05, 0.05, SLATE, FLAT);
    for (let k = 1; k < 5; k++) b.box(S, x + (k * W) / 50, 0.88, -D / 2, 0.03, 1.25, 0.03, SLATE, FLAT);
  }
}

/** What the plot stands on: a deck of beams on rows of steel piles, capped and cross braced, the way the avenue is held up but heavier. */
function platform(b: Build, S: Frame, W: number, D: number) {
  b.box(S, 0, -0.44, 0, W, 0.4, D, EARTH, COBBLE);
  for (const s of [-1, 1]) {
    /* A curb round the top, and under it a deep edge beam with a gold line and stiffeners. */
    b.box(S, 0, -0.24, s * (D / 2), W + 0.5, 0.34, 0.5, STONEWORK);
    b.box(S, s * (W / 2), -0.24, 0, 0.5, 0.34, D - 0.5, STONEWORK);
    b.box(S, 0, -0.86, s * (D / 2 - 0.12), W - 0.1, 0.8, 0.2, NAVY);
    b.box(S, s * (W / 2 - 0.12), -0.86, 0, 0.2, 0.8, D - 0.5, NAVY);
    b.box(S, 0, -1.28, s * (D / 2 - 0.12), W + 0.1, 0.08, 0.44, GOLD, FLAT);
    b.box(S, s * (W / 2 - 0.12), -1.28, 0, 0.44, 0.08, D - 0.7, GOLD, FLAT);
    for (let k = 0; k < 8; k++) b.box(S, -W / 2 + ((k + 0.5) * W) / 8, -0.84, s * D / 2, 0.1, 0.78, 0.18, SLATE, FLAT);
    for (let k = 0; k < 12; k++) b.box(S, s * W / 2, -0.84, -D / 2 + ((k + 0.5) * D) / 12, 0.18, 0.78, 0.1, SLATE, FLAT);
  }
  const xs = [-7.8, -3.9, 0, 3.9, 7.8];
  const zs = [-12.2, -7.32, -2.44, 2.44, 7.32, 12.2];
  /* Long beams under the deck, from row to row. */
  for (const x of xs) b.box(S, x, -0.88, 0, 0.3, 0.48, D - 0.8, SLATE);
  for (const z of zs) {
    b.box(S, 0, -1.55, z, W - 0.5, 0.44, 0.7, SLATE);
    for (const x of xs) {
      b.pile(S, x, z, 0.5, 0.5, -1.7, SLATE);
      b.box(S, x, -1.98, z, 0.74, 0.42, 0.74, NAVY);
      b.pile(S, x, z, 1.1, 1.1, -7.5, STONEWORK, STONE);
    }
    b.box(S, 0, -4.7, z, W - 1.4, 0.24, 0.24, NAVY);
    /* Crossed braces between the piles of each row, which show from the front and the back. */
    if (Math.abs(z) > 12 || Math.abs(z) < 3) for (let k = 0; k < 4; k++) {
      rod(b, point(S, xs[k]!, -2.2, z - 0.14), point(S, xs[k + 1]!, -7.3, z - 0.14), 0.16, NAVY);
      rod(b, point(S, xs[k]!, -7.3, z + 0.14), point(S, xs[k + 1]!, -2.2, z + 0.14), 0.16, NAVY);
    }
  }
  /* The same along the two long sides. */
  for (const x of [xs[0]!, xs[4]!]) {
    b.box(S, x, -4.7, 0, 0.24, 0.24, D - 2, NAVY);
    for (let k = 0; k < 5; k++) {
      rod(b, point(S, x - 0.14, -2.2, zs[k]!), point(S, x - 0.14, -7.3, zs[k + 1]!), 0.16, NAVY);
      rod(b, point(S, x + 0.14, -7.3, zs[k]!), point(S, x + 0.14, -2.2, zs[k + 1]!), 0.16, NAVY);
    }
  }
}

/** The building: glass going in at the bottom, bare slabs above that, then planks, and only steel at the top. */
function tower(b: Build, B: Frame) {
  const [w, d, fh, nx, nz] = [11.4, 11.4, 2.5, 3, 3];
  const bx = w / nx;
  const bz = d / nz;
  const X = (i: number) => -w / 2 + i * bx;
  const Z = (i: number) => -d / 2 + i * bz;
  const top = 4;
  const side = sub(B, 0, 0, 0, HALF);
  b.box(B, 0, 0.1, 0, w + 0.8, 0.24, d + 0.8, STONEWORK);

  /* Columns: two flanges and a web, on a base plate, spliced halfway up. The last bay is still waiting for its top lengths. */
  const tall = (i: number, j: number) => (i === nx && j < 2 ? 3 * fh + 0.7 : i === 0 && j === 0 ? top * fh + 1.1 : (i + j) % 3 === 0 ? top * fh + 0.9 : top * fh + 0.25);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const h = tall(i, j);
    for (const e of [-1, 1]) b.box(B, X(i), h / 2, Z(j) + e * 0.15, 0.36, h, 0.07, GOLD);
    b.box(B, X(i), h / 2, Z(j), 0.08, h, 0.26, BRONZE, FLAT);
    b.box(B, X(i), 0.26, Z(j), 0.7, 0.08, 0.7, SLATE);
    for (const e of [-1, 1]) b.box(B, X(i), 2 * fh + 0.75, Z(j) + e * 0.2, 0.28, 0.6, 0.04, BRONZE, FLAT);
  }
  /* Beams on every line at every floor, less the ones the crane has yet to bring. */
  for (let r = 1; r <= top; r++) {
    const y = r * fh - 0.26;
    for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) {
      const missing = r === top && ((i === nx - 1 && j < 2) || (i === 1 && j < 3));
      if (!missing) ibeam(b, B, X(i) + bx / 2, y, Z(j), bx - 0.36, GOLD);
    }
    for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) {
      const missing = r === top && i === nx && j < 2;
      if (!missing) ibeam(b, side, -(Z(j) + bz / 2), y, X(i), bz - 0.36, GOLD);
    }
    /* The lighter beams between, which the floor will lie on. */
    if (r >= 3) for (let i = 0; i < (r === top ? 1 : nx); i++) for (const k of [1, 2]) {
      /* They stop short of the stair tower in the last bay. */
      const long = i === 2 ? 2 * bz - 0.3 : d - 0.3;
      b.box(B, X(i) + (k * bx) / 3, y + 0.05, -d / 2 + 0.15 + long / 2, 0.12, 0.24, long, BRONZE, FLAT);
    }
  }
  /* The floors. Two are poured, and the third is half covered in planks. */
  for (let r = 1; r <= 2; r++) {
    b.box(B, 0, r * fh + 0.06, 0, w + 0.5, 0.2, d + 0.5, PALE);
    b.box(B, 0, r * fh - 0.08, 0, w - 0.1, 0.06, d - 0.1, SHADE, FLAT);
  }
  b.box(B, -bx / 2, 3 * fh + 0.02, 1.2, bx * 2 - 0.4, 0.1, d - 2.8, TIMBER, PLANK);
  for (let k = 0; k < 4; k++) b.box(B, X(2) + 0.7 + k * 0.8, 3 * fh + 0.02, -1.8, 0.5, 0.08, 6.4, TIMBER, FLAT);

  /* The two outside walls a rider sees. Glass goes in from the ground up and from the near corner out. */
  const walls: [Frame, number][] = [[sub(B, 0, 0, -d / 2 - 0.24), 3], [sub(B, -w / 2 - 0.24, 0, 0, HALF), 3]];
  walls.forEach(([F, bays], which) => {
    for (let r = 0; r < 2; r++) for (let i = 0; i < bays; i++) {
      /* x runs along each wall, and the near corner is at the left of the front and the right of the side. */
      const from = which ? bays - 1 - i : i;
      if (r === 1 && from > 1) continue;
      const P = sub(F, -w / 2 + bx * (i + 0.5), r * fh + 0.22, 0);
      const [pw, ph] = [bx - 0.1, fh - 0.3];
      if (r === 0) {
        /* The ground floor has a stone foot. */
        b.box(P, 0, 0.24, -0.04, pw, 0.44, 0.2, STONEWORK, STONE);
      }
      const y0 = r === 0 ? 0.46 : 0.02;
      const gh = ph - y0 - 0.06;
      for (let k = 0; k < 3; k++) {
        const x = -pw / 2 + ((k + 0.5) * pw) / 3;
        /* A few rooms already have a work light on behind the glass. */
        const lit = (k * 5 + i * 3 + r * 7 + which) % 9 === 0;
        b.box(P, x, y0 + gh / 2, 0, pw / 3 - 0.04, gh, 0.06, lit ? WARM : NIGHT, GLASS, 40 + r * 31 + i * 13 + k * 57);
        b.box(P, x, y0 + gh * 0.72, -0.05, pw / 3, 0.05, 0.08, GOLD, FLAT);
      }
      for (let k = 0; k <= 3; k++) b.box(P, -pw / 2 + (k * pw) / 3, y0 + gh / 2, -0.07, 0.08, gh, 0.14, SLATE);
      for (const y of [y0, y0 + gh]) b.box(P, 0, y, -0.07, pw + 0.08, 0.09, 0.16, SLATE);
    }
  });

  /* Props hold up the floor that was poured last. */
  for (let i = 0; i < 6; i++) for (const e of [1.1, 4.6]) {
    const r = 1;
    const x = X(0) + 1 + i * 1.88;
    b.box(B, x, r * fh + (fh - 0.2) / 2 + 0.12, Z(0) + e, 0.09, fh - 0.36, 0.09, CREAM, FLAT);
    b.box(B, x, r * fh + 0.2, Z(0) + e, 0.26, 0.06, 0.26, CREAM, FLAT);
  }
  /* A rail round the open edges of the second and third floors. */
  for (const r of [2, 3]) {
    const y = r * fh + 0.16;
    for (const [F, len] of [[sub(B, 0, 0, -d / 2 - 0.1), w], [side, d]] as const) {
      const z = F === side ? -w / 2 - 0.1 : 0;
      for (const e of [0.5, 1]) b.box(F, 0, y + e, z, len, 0.05, 0.05, BRIGHT, FLAT);
      for (let k = 0; k <= 9; k++) b.box(F, -len / 2 + (k * len) / 9, y + 0.5, z, 0.06, 1.05, 0.06, BRIGHT, FLAT);
    }
  }
  /* Crossed braces in one bay at the back, and the concrete stair tower, which always goes up ahead of the steel. */
  for (let r = 0; r < top; r++) {
    rod(b, point(B, X(0), r * fh + 0.3, Z(3)), point(B, X(1), (r + 1) * fh - 0.4, Z(3)), 0.14, BRONZE);
    rod(b, point(B, X(1), r * fh + 0.3, Z(3)), point(B, X(0), (r + 1) * fh - 0.4, Z(3)), 0.14, BRONZE);
  }
  const C = sub(B, X(2) + bx / 2, 0, Z(2) + bz / 2);
  const ch = top * fh + 1.2;
  const cw = 2.7;
  b.box(C, 0, ch / 2, 0, cw, ch, cw, STONEWORK);
  for (let y = 1.6; y < ch - 1; y += 1.6) b.box(C, 0, y, 0, cw + 0.04, 0.05, cw + 0.04, SHADE, FLAT);
  /* The form for the next pour is clamped round its top, and the steel for the one after sticks out. */
  for (const e of [-1, 1]) {
    b.box(C, 0, ch - 0.1, e * (cw / 2 + 0.1), cw + 0.36, 1.1, 0.16, TIMBER, PLANK);
    b.box(C, e * (cw / 2 + 0.1), ch - 0.1, 0, 0.16, 1.1, cw + 0.04, TIMBER, PLANK);
    for (const y of [ch - 0.4, ch + 0.25]) {
      b.box(C, 0, y, e * (cw / 2 + 0.23), cw + 0.66, 0.12, 0.1, NAVY);
      b.box(C, e * (cw / 2 + 0.23), y, 0, 0.1, 0.12, cw + 0.36, NAVY);
    }
    for (let k = 0; k < 7; k++) b.box(C, -1.2 + k * 0.4, ch + 0.4, e * 1.2, 0.05, 1.1, 0.05, BRONZE, FLAT);
  }
  /* Loads set down on the open floors: planks, a pallet, and a drum of cable. */
  for (let k = 0; k < 4; k++) b.box(B, X(0) + 2, 2 * fh + 0.24 + k * 0.1, Z(1) + 0.4, 2.8, 0.08, 0.9 - k * 0.1, k % 2 ? TIMBER : BRONZE, FLAT);
  b.box(B, X(1) + 2.4, 2 * fh + 0.62, Z(0) + 1.4, 1.2, 0.8, 1, PALE, STONE);

  /* The one on the side toward the avenue leaves the near bay clear, so the glass shows. */
  scaffold(b, sub(B, -w / 2 - 0.52, 0.22, 1.2, HALF), 6.6, 3, fh);
  scaffold(b, sub(B, X(2) + bx / 2 + 0.1, 0.22, -d / 2 - 0.5), 3.6, 3, fh);
}

/** A tower crane: a lattice mast on a block of concrete, a cab, a long jib one way and the counterweight the other, and a gold beam on the hook. */
function crane(b: Build, M: Frame) {
  const H = 12.6;
  b.box(M, 0, 0.3, 0, 2.7, 0.7, 2.5, STONEWORK);
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(M, a * 0.6, 0.78, e * 0.6, 0.42, 0.3, 0.42, SLATE);
  laced(b, M, 1.2, 1.2, 0.7, H, 10, 0.18, GOLD, GOLD);
  /* A ladder runs up the inside. */
  for (const e of [-0.16, 0.16]) b.box(M, e, H / 2, 0.35, 0.04, H - 1.4, 0.04, CREAM, FLAT);
  for (let y = 1.2; y < H; y += 0.45) b.box(M, 0, y, 0.35, 0.32, 0.03, 0.03, CREAM, FLAT);
  drum(b, M, H + 0.16, 0.95, 0.32, SLATE);

  /* From here up it turns. The jib runs along this patch's z, out over the building. */
  const T = sub(M, 0, H + 0.32, 0, 2.41);
  b.box(T, 0, 0.16, 0, 1.6, 0.32, 1.8, GOLD);
  const L = 18.2;
  const n = 13;
  const y0 = 0.62;
  for (const e of [-1, 1]) b.box(T, e * 0.5, y0, L / 2 + 0.6, 0.13, 0.13, L, GOLD, FLAT);
  b.box(T, 0, y0 + 0.95, L / 2 + 0.3, 0.14, 0.14, L - 0.6, GOLD, FLAT);
  for (let k = 0; k < n; k++) {
    const z = 0.6 + (k * L) / n;
    const m = z + L / n / 2;
    b.box(T, 0, y0, z, 1, 0.07, 0.07, GOLD, FLAT);
    for (const e of [-1, 1]) {
      rod(b, point(T, e * 0.5, y0, z), point(T, 0, y0 + 0.95, m), 0.07, GOLD);
      rod(b, point(T, 0, y0 + 0.95, m), point(T, e * 0.5, y0, z + L / n), 0.07, GOLD);
    }
  }
  b.box(T, 0, y0 + 0.2, L + 0.6, 1.2, 0.5, 0.12, BRIGHT);
  /* The other arm, with a walkway, its winch and three slabs of concrete. */
  b.box(T, 0, 0.5, -3.5, 1.3, 0.12, 5.8, SLATE);
  for (const e of [-1, 1]) {
    b.box(T, e * 0.62, 0.42, -3.5, 0.14, 0.3, 5.8, GOLD);
    for (const y of [1, 1.45]) b.box(T, e * 0.62, y, -2.65, 0.04, 0.04, 4.1, GOLD, FLAT);
    for (let k = 0; k < 5; k++) b.box(T, e * 0.62, 1, -0.7 - k, 0.05, 0.9, 0.05, GOLD, FLAT);
  }
  b.box(T, 0, 0.9, -3.6, 0.8, 0.6, 1, NAVY);
  drum(b, sub(T, 0, 0, -2.6), 0.85, 0.32, 0.5, BRONZE);
  for (let k = 0; k < 3; k++) b.box(T, 0, 0.2, -4.95 - k * 0.5, 1.7, 2, 0.44, k % 2 ? STONEWORK : PALE);
  /* The peak, and the long ties that hold up both arms. */
  for (const e of [-1, 1]) {
    rod(b, point(T, e * 0.5, 0.3, 0.6), point(T, 0, 3.7, 0), 0.13, GOLD);
    rod(b, point(T, e * 0.5, 0.3, -0.6), point(T, 0, 3.7, 0), 0.13, GOLD);
    rod(b, point(T, e * 0.1, 3.6, 0), point(T, e * 0.55, 0.6, -6), 0.06, SLATE);
  }
  for (const y of [1.4, 2.4]) b.box(T, 0, y, 0, 0.9 - y * 0.2, 0.08, 0.9 - y * 0.2, GOLD, FLAT);
  b.box(T, 0, 3.8, 0, 0.3, 0.3, 0.3, BRIGHT);
  for (const z of [7, 13.3]) rod(b, point(T, 0, 3.65, 0), point(T, 0, y0 + 1, z), 0.06, SLATE);
  /* The cab hangs beside the peak, glass on the front and sides. */
  const A = sub(T, -1.25, 0.2, 0.7);
  b.box(A, 0, 0, 0, 1, 0.12, 1.4, SLATE);
  b.box(A, 0, 1.4, 0, 1.1, 0.12, 1.5, GOLD);
  b.box(A, 0, 0.72, -0.35, 0.96, 1.28, 0.7, GOLD);
  b.box(A, 0, 0.8, 0.35, 0.86, 1.1, 0.68, NIGHT, GLASS, 90);
  for (const x of [-0.46, 0.46]) b.box(A, x, 0.72, 0.66, 0.07, 1.3, 0.07, GOLD, FLAT);
  b.box(A, 0, 0.3, 0.7, 0.96, 0.08, 0.06, GOLD, FLAT);

  /* The trolley, four falls of cable, the hook, and the beam on its slings. */
  /* It hangs over the open middle of the frame, clear of the stair tower and above the top steel, coming down into the bay with no beams yet. */
  const reach = 10.2;
  b.box(T, 0, y0 - 0.16, reach, 1.3, 0.16, 1, NAVY);
  for (const e of [-1, 1]) for (const k of [-1, 1]) drum(b, sub(T, e * 0.6, 0, reach + k * 0.35), y0 - 0.02, 0.1, 0.1, SLATE);
  const drop = 0.7;
  for (const e of [-1, 1]) rod(b, point(T, e * 0.22, y0 - 0.2, reach), point(T, e * 0.12, y0 - drop, reach), 0.045, CREAM);
  b.box(T, 0, y0 - drop - 0.2, reach, 0.42, 0.5, 0.26, NAVY);
  b.box(T, 0, y0 - drop - 0.2, reach, 0.46, 0.12, 0.3, GOLD, FLAT);
  b.box(T, 0, y0 - drop - 0.58, reach, 0.08, 0.3, 0.08, CREAM, FLAT);
  const Q = sub(T, 0, y0 - drop - 1.4, reach, HALF - 0.25);
  for (const e of [-1, 1]) {
    rod(b, point(Q, 0, 0.75, 0), point(Q, e * 1.3, 0.24, 0), 0.045, CREAM);
    b.box(Q, e * 1.3, 0, 0, 0.08, 0.52, 0.36, CREAM, FLAT);
  }
  ibeam(b, Q, 0, 0, 0, 4.2, BRIGHT, 0.5);
}

/** The yard in front of the building: a hut, stacks of steel and glass, a drum of cable, and a mast of work lights. */
function yard(b: Build, Y: Frame) {
  const roll = dice(61);
  /* The site hut, up on blocks, with a door, a window, steps and a little machine on the roof. */
  const h = sub(Y, 5.2, 0, -1.2);
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(h, a * 1.7, 0.14, e * 0.9, 0.4, 0.3, 0.4, STONEWORK);
  b.box(h, 0, 1.42, 0, 4.4, 2.3, 2.3, NAVY);
  for (let x = -2; x <= 2; x += 0.4) b.box(h, x, 1.42, -1.16, 0.12, 2.1, 0.05, SLATE, FLAT);
  for (const y of [0.32, 2.56]) b.box(h, 0, y, 0, 4.52, 0.14, 2.42, GOLD);
  b.box(h, 0, 2.72, 0, 4.7, 0.18, 2.6, SLATE);
  b.box(h, -1.3, 1.35, -1.2, 0.86, 1.9, 0.08, PALE);
  b.box(h, -1.02, 1.3, -1.26, 0.06, 0.18, 0.06, GOLD, FLAT);
  b.box(h, 0.85, 1.6, -1.2, 1.7, 0.95, 0.06, WARM, FLAT);
  for (const k of [-1, 0, 1]) b.box(h, 0.85 + k * 0.86, 1.6, -1.25, 0.07, 1.05, 0.08, GOLD, FLAT);
  for (const e of [-1, 1]) b.box(h, 0.85, 1.6 + e * 0.5, -1.25, 1.8, 0.08, 0.1, GOLD, FLAT);
  for (let k = 0; k < 2; k++) b.box(h, -1.3, 0.1 + k * 0.17, -1.8 + k * 0.32, 1.1, 0.18 + k * 0.02, 0.34, TIMBER);
  b.box(h, 1.1, 3.02, 0.2, 1, 0.44, 0.8, PALE);
  b.box(h, -1, 3.1, 0.3, 0.14, 0.6, 0.14, SLATE);

  /* Steel in stacks, laid on timbers so a sling can go under. */
  for (const [x, z, n, len] of [[-3.6, -0.6, 4, 5.2], [-3.4, 2.7, 3, 4.6]] as const) {
    const P = sub(Y, x, 0, z, 0.06);
    for (const e of [-1, 1]) b.box(P, e * len * 0.32, 0.08, 0, 0.2, 0.18, 1.9, TIMBER);
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < 4 - Math.floor(r / 2); k++) ibeam(b, P, (roll() - 0.5) * 0.4, 0.37 + r * 0.46, -0.65 + k * 0.42 + Math.floor(r / 2) * 0.2, len, (k + r) % 3 ? GOLD : BRONZE, 0.4);
    }
  }
  /* Panes of glass standing in a frame, waiting for the floor above. */
  const g = sub(Y, 1.1, 0, 2.5, -0.1);
  b.box(g, 0, 0.12, 0, 2.6, 0.22, 1.3, TIMBER);
  for (let k = 0; k < 5; k++) b.box(g, 0, 1.12, -0.36 + k * 0.17, 2.3, 1.7, 0.07, mix(NIGHT, CREAM, 0.05), GLASS, 20 + k * 40);
  for (const e of [-1, 1]) for (const z of [-0.52, 0.56]) b.box(g, e * 1.2, 1.08, z, 0.12, 1.9, 0.12, GOLD);
  for (const z of [-0.52, 0.56]) b.box(g, 0, 1.9, z, 2.5, 0.12, 0.08, GOLD, FLAT);
  /* Two pallets of stone, strapped. */
  for (const [x, z, n] of [[0.6, -1.6, 3], [2, -2.6, 2]] as const) {
    const P = sub(Y, x, 0, z, 0.2);
    for (const e of [-0.5, 0, 0.5]) b.box(P, e, 0.08, 0, 0.12, 0.16, 1.1, TIMBER, FLAT);
    b.box(P, 0, 0.19, 0, 1.3, 0.07, 1.1, TIMBER, PLANK);
    for (let r = 0; r < n; r++) for (const e of [-1, 1]) for (const k of [-1, 1]) b.box(P, e * 0.31, 0.39 + r * 0.33, k * 0.25, 0.59, 0.3, 0.47, (r + (e + k) / 2) % 2 ? PALE : STONEWORK);
    for (const e of [-0.3, 0.3]) b.box(P, e, 0.22 + n * 0.165, 0, 0.05, n * 0.33 + 0.05, 1.02, INK, FLAT);
  }
  /* A drum of cable on its side. */
  const c = sub(Y, -1, 0, -3.1);
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) b.box(tilt(c, 0, 0.72, e * 0.42, (k * Math.PI) / 4), 0, 0, 0, 1.4, 0.58, 0.1, TIMBER, FLAT);
  for (let k = 0; k < 4; k++) b.box(tilt(c, 0, 0.72, 0, (k * Math.PI) / 4), 0, 0, 0, 1, 0.42, 0.74, NAVY, FLAT);
  /* The work lights, on a mast with three legs. */
  const l = sub(Y, -6.4, 0, 4.1);
  b.box(l, 0, 2.2, 0, 0.12, 4.4, 0.12, SLATE);
  for (let k = 0; k < 3; k++) rod(b, point(l, 0, 1.3, 0), point(sub(l, 0, 0, 0, k * 2.1), 0, 0, 0.9), 0.07, SLATE);
  b.box(l, 0, 4.4, 0, 1.6, 0.1, 0.1, SLATE);
  for (const x of [-0.55, 0, 0.55]) {
    b.box(l, x, 4.66, 0, 0.46, 0.4, 0.2, NAVY);
    b.box(l, x, 4.66, -0.12, 0.38, 0.32, 0.04, WARM, FLAT);
  }
  /* Planks thrown down where the ground is soft. */
  for (let k = 0; k < 9; k++) b.box(sub(Y, -6.9 + k * 0.62, 0, -1.9, 0.03 * ((k % 3) - 1)), 0, 0.05, 0, 0.5, 0.08, 3, k % 2 ? TIMBER : BRONZE, FLAT);
}

/** On the left, a quiet terrace a few steps down, with clipped trees round a pool and seats that face the city. */
function terrace(b: Build) {
  const T = at(38, -13.6, G - 0.62);
  const [W, D] = [14, 25];
  arcade(b, T, W, D);
  /* The paving: a dark field with pale bands across it and a border. */
  b.box(T, 0, 0, 0, W - 1.6, 0.05, D - 1.6, SHADE, STONE);
  for (let z = -10; z <= 10; z += 4) b.box(T, 0, 0.035, z, W - 1.6, 0.03, 0.3, PALE, FLAT);
  for (const s of [-1, 1]) {
    b.box(T, s * (W / 2 - 0.86), 0.035, 0, 0.14, 0.04, D - 1.6, GOLD, FLAT);
    b.box(T, 0, 0.035, s * (D / 2 - 0.86), W - 1.9, 0.04, 0.14, GOLD, FLAT);
  }
  /* Steps down from the avenue, between two posts. */
  const st = sub(T, W / 2 + 0.4, 0, 0);
  for (let k = 0; k < 4; k++) b.box(st, 0.62 - k * 0.42, 0.3 - k * 0.08, 0, 0.44, 0.62 - k * 0.16, 3.8, k % 2 ? STONEWORK : PALE);
  for (const s of [-1, 1]) newel(b, sub(T, W / 2 - 0.25, 0, s * 2.3));

  /* The railing round it. */
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) balustrade(b, sub(T, -W / 3 + (k * W) / 3, 0, s * (D / 2 - 0.25), HALF), W / 3 - 0.45);
    for (let k = 0; k <= 3; k++) newel(b, sub(T, -W / 2 + 0.25 + (k * (W - 0.5)) / 3, 0, s * (D / 2 - 0.25)));
    balustrade(b, sub(T, W / 2 - 0.25, 0, s * 7.2), 9.2);
  }
  for (let k = 0; k < 5; k++) balustrade(b, sub(T, -W / 2 + 0.25, 0, -D / 2 + 0.25 + ((k + 0.5) * (D - 0.5)) / 5), D / 5 - 0.55);
  for (let k = 1; k < 5; k++) newel(b, sub(T, -W / 2 + 0.25, 0, -D / 2 + 0.25 + (k * (D - 0.5)) / 5));

  /* A long pool down the middle, with three low jets. */
  for (const s of [-1, 1]) {
    b.box(T, s * 1.55, 0.2, 0, 0.36, 0.42, 11.4, PALE);
    b.box(T, 0, 0.2, s * 5.53, 2.8, 0.42, 0.36, PALE);
  }
  b.box(T, 0, 0.17, 0, 2.76, 0.2, 10.7, NAVY, GLASS, 30);
  for (const z of [-3.6, 0, 3.6]) {
    const J = sub(T, 0, 0, z);
    drum(b, J, 0.32, 0.22, 0.16, GOLD);
    /* Each one goes up in the middle and falls outward in eight thin arcs, onto a pale ring of broken water. */
    b.box(J, 0, 0.9, 0, 0.07, 1.1, 0.07, SPRAY, FLAT);
    for (let k = 0; k < 8; k++) {
      const A = sub(J, 0, 0, 0, (k * Math.PI) / 4 + 0.2);
      const arc = [[0, 1.4], [0.24, 1.56], [0.5, 1.32], [0.68, 0.84], [0.78, 0.28]] as const;
      for (let q = 0; q < 4; q++) rod(b, point(A, arc[q]![0], arc[q]![1], 0), point(A, arc[q + 1]![0], arc[q + 1]![1], 0), 0.05 - q * 0.007, SPRAY);
      b.box(A, 0.78, 0.285, 0, 0.12, 0.02, 0.34, SPRAY, FLAT);
    }
  }

  /* Clipped trees in square planters, a bench between each pair, and a lamp at the end of each bench. */
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const P = sub(T, s * 3.7, 0, -8.7 + k * 5.8);
    b.box(P, 0, 0.4, 0, 1.2, 0.76, 1.2, NAVY);
    b.box(P, 0, 0.8, 0, 1.34, 0.1, 1.34, GOLD);
    b.box(P, 0, 0.06, 0, 1.3, 0.1, 1.3, STONEWORK);
    for (const e of [-1, 1]) b.box(P, 0, 0.4, e * 0.61, 0.76, 0.42, 0.03, SLATE, FLAT);
    b.box(P, 0, 0.84, 0, 1.06, 0.06, 1.06, EARTH, FLAT);
    b.box(P, 0, 1.1, 0, 0.14, 0.6, 0.14, BRONZE);
    /* The tree is cut to a cone, in rounds that turn a little so the edge is leafy. */
    for (let r = 0; r < 15; r++) {
      const R = 0.64 - r * 0.04;
      const L = sub(P, 0, 0, 0, r * 0.5 + k);
      const tone = r % 2 ? LEAF : LEAFLIT;
      b.box(L, 0, 1.4 + r * 0.15, 0, R * 1.8, 0.16, R * 1.3, tone, FLAT);
      b.box(L, 0, 1.4 + r * 0.15, 0, R * 1.3, 0.15, R * 1.8, tone, FLAT);
    }
    b.box(P, 0, 3.62, 0, 0.09, 0.2, 0.09, GOLD, FLAT);
    if (k === 3) continue;
    const N = sub(T, s * 3.7, 0, -5.8 + k * 5.8);
    for (let q = 0; q < 4; q++) b.box(N, -0.21 + q * 0.14, 0.5, 0, 0.11, 0.06, 2.1, TIMBER, FLAT);
    /* The backs are to the avenue, so whoever sits looks out at the city. */
    for (let q = 0; q < 3; q++) b.box(N, 0.31 + q * 0.03, 0.68 + q * 0.16, 0, 0.05, 0.12, 2.1, TIMBER, FLAT);
    for (const e of [-0.85, 0.85]) {
      b.box(N, 0, 0.25, e, 0.56, 0.44, 0.09, SLATE);
      b.box(N, 0.33, 0.75, e, 0.07, 0.6, 0.09, SLATE, FLAT);
      b.box(N, -0.05, 0.76, e, 0.6, 0.06, 0.09, GOLD, FLAT);
      b.box(N, -0.3, 0.62, e, 0.06, 0.28, 0.09, SLATE, FLAT);
    }
    lampost(b, sub(N, 0, 0, 1.7));
  }
  /* Two brass telescopes on the far railing. */
  for (const z of [-3.6, 3.6]) {
    const V = sub(T, -W / 2 + 1.1, 0, z);
    b.box(V, 0, 0.06, 0, 0.6, 0.12, 0.6, STONEWORK);
    b.box(V, 0, 0.65, 0, 0.13, 1.1, 0.13, SLATE);
    const E = tilt(V, 0, 1.35, 0, -0.1);
    b.box(E, 0, 0, 0, 0.7, 0.3, 0.32, GOLD);
    for (const e of [-0.09, 0.09]) b.box(E, -0.4, 0, e, 0.14, 0.16, 0.14, INK, FLAT);
    b.box(E, 0, -0.2, 0, 0.2, 0.12, 0.4, SLATE, PLAIN);
  }
}

/** What the terrace stands on: a stone arcade in the water, five arches along each side and three across each end, with dark vaults behind. */
function arcade(b: Build, T: Frame, W: number, D: number) {
  const deep = 1.3;
  /* The floor slab, a string course that steps out, and the dark middle set back behind the arches. */
  b.box(T, 0, -0.52, 0, W, 1, D, STONEWORK, STONE);
  b.box(T, 0, -0.42, 0, W + 0.4, 0.2, D + 0.4, PALE);
  b.box(T, 0, -0.95, 0, W + 0.16, 0.1, D + 0.16, GOLD, FLAT);
  b.pile(T, 0, 0, W - 2 * deep, D - 2 * deep, -1, NIGHT, STONE);
  const foot = -7.3;
  const sides: [Frame, number, number][] = [
    [sub(T, -W / 2, 0, 0, HALF), D, 5],
    [sub(T, W / 2, 0, 0, -HALF), D, 5],
    [sub(T, 0, 0, -D / 2), W, 3],
    [sub(T, 0, 0, D / 2, Math.PI), W, 3],
  ];
  sides.forEach(([F, len, n], which) => {
    /* z points into the wall. The arches on the avenue's side are only seen from the water, so they go without their ring of stones. */
    const bay = len / n;
    const R = 1.62;
    const spring = -3.3;
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + i * bay;
      const end = i === 0 || i === n;
      if (!end || which < 2) {
        const w = end ? deep : bay - 2 * R;
        const px = end ? x + (i ? -deep / 2 : deep / 2) : x;
        b.pile(F, px, deep / 2, w, deep, -1, STONEWORK, STONE);
        /* A buttress on the face of each pier, with a cap and a broad foot in the water. */
        const bw = end ? 1 : 0.9;
        const bx = end ? x + (i ? -0.5 : 0.5) : x;
        b.pile(F, bx, -0.13, bw, 0.3, -1.5, PALE, STONE);
        b.box(F, bx, -1.42, -0.17, bw + 0.2, 0.18, 0.42, PALE);
        b.pile(F, bx, -0.2, bw + 0.5, 0.62, foot, SHADE, STONE);
      }
    }
    for (let i = 0; i < n; i++) {
      const c = -len / 2 + (i + 0.5) * bay;
      /* The end bays are wider than the arch by the corner pier, which fills only part of the gap. */
      for (const e of [-1, 1]) {
        const corner = (i === 0 && e < 0) || (i === n - 1 && e > 0);
        const gap = bay / 2 - R - deep;
        if (corner && gap > 0.01) b.pile(F, c + e * (R + gap / 2), deep / 2, gap, deep, -1, STONEWORK, STONE);
      }
      /* The wall above the opening comes in by steps to the curve. */
      const steps = 6;
      for (let k = 0; k < steps; k++) {
        const y0 = (k / steps) * R;
        const half = Math.sqrt(R * R - y0 * y0);
        if (R - half > 0.03) for (const e of [-1, 1]) b.box(F, c + (e * (half + R)) / 2, spring + y0 + R / steps / 2, deep / 2, R - half, R / steps, deep, STONEWORK, STONE);
      }
      b.box(F, c, (spring + R - 1) / 2, deep / 2, R * 2, -1 - spring - R, deep, STONEWORK, STONE);
      if (which === 1) continue;
      /* The ring of stones, resting on a block at each side. */
      for (const e of [-1, 1]) b.box(F, c + e * (R + 0.17), spring - 0.13, 0.06, 0.5, 0.26, 0.42, PALE);
      for (let k = 0; k < 9; k++) {
        const phi = ((k + 0.5) / 9) * Math.PI;
        const key = k === 4;
        const V = tilt(F, c + (R + 0.17) * Math.cos(phi), spring + (R + 0.17) * Math.sin(phi), 0.1, phi - HALF);
        b.box(V, 0, key ? 0.06 : 0, 0, key ? 0.44 : 0.62, key ? 0.62 : 0.42, key ? 0.46 : 0.32, key ? GOLD : k % 2 ? PALE : SHADE, STONE);
      }
    }
  });
}

/** A lamp for the terrace: a thin post and one round light. */
function lampost(b: Build, F: Frame) {
  b.box(F, 0, 0.2, 0, 0.34, 0.4, 0.34, STONEWORK);
  b.box(F, 0, 0.46, 0, 0.24, 0.12, 0.24, GOLD);
  b.box(F, 0, 1.6, 0, 0.1, 2.3, 0.1, NAVY);
  b.box(F, 0, 2.72, 0, 0.2, 0.08, 0.2, GOLD);
  globe(b, F, 0, 3.02, 0, 1.25);
}
