import type * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { Build, COBBLE, dice, FLAT, frame, GLASS, mix, PLAIN, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { CREAM, drum, G, HALF, INK, plane, rod, WARM, type Plane } from "../parts";

/** Where the gold gate stands: far enough past the stop that the whole of it, crown and all, is in the picture where the marble rests. */
export const GATE = along(6, 22);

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
const LEAFLIT = mix(K.top, K.horizon, 0.62);
/* The soil in the troughs, and the darker blades of the grass. */
const SOIL = mix(K.top, K.horizon, 0.24);
const STRAW = mix(K.top, K.horizon, 0.32);
/* The seed heads of the grass, which catch the light. */
const PLUME = mix(K.horizon, CREAM, 0.42);
/* Falling water. */
const SPRAY = mix(K.top, CREAM, 0.72);

const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(6, d), out, lift, turn);

/** Four posts tied together by bars and slanting braces on every side, the way a steel mast is made. */
function laced(b: Build, F: Frame, w: number, d: number, y0: number, y1: number, n: number, post: number, color: string, brace: string, crossed = false) {
  const h = (y1 - y0) / n;
  /* Crossed braces are thinner, as they are on a real mast: each one only ever pulls. */
  const bar = post * (crossed ? 0.24 : 0.42);
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(F, (a * w) / 2, (y0 + y1) / 2, (e * d) / 2, post, y1 - y0, post, color);
  for (let k = 0; k < n; k++) {
    const y = y0 + k * h;
    const lean = k % 2 ? 1 : -1;
    for (const e of [-1, 1]) {
      b.box(F, 0, y, (e * d) / 2, w - post, bar * 1.3, bar, brace, FLAT);
      b.box(F, (e * w) / 2, y, 0, bar, bar * 1.3, d - post, brace, FLAT);
      rod(b, point(F, (-lean * w) / 2, y, (e * d) / 2), point(F, (lean * w) / 2, y + h, (e * d) / 2), bar, brace);
      rod(b, point(F, (e * w) / 2, y, (-lean * d) / 2), point(F, (e * w) / 2, y + h, (lean * d) / 2), bar, brace);
      if (!crossed) continue;
      rod(b, point(F, (lean * w) / 2, y, (e * d) / 2), point(F, (-lean * w) / 2, y + h, (e * d) / 2), bar, brace);
      rod(b, point(F, (e * w) / 2, y, (lean * d) / 2), point(F, (e * w) / 2, y + h, (-lean * d) / 2), bar, brace);
    }
  }
}

/** A lamp: a light behind four thin bars, on a gold foot, under a cap that steps up to a point. x, y, z is the middle of the light. */
function lamp(b: Build, glow: Build, F: Frame, x: number, y: number, z: number, s = 1) {
  glow.box(F, x, y, z, 0.24 * s, 0.4 * s, 0.24 * s, WARM, FLAT);
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(F, x + a * 0.13 * s, y, z + e * 0.13 * s, 0.03 * s, 0.42 * s, 0.03 * s, GOLD, FLAT);
  b.box(F, x, y - 0.23 * s, z, 0.32 * s, 0.05 * s, 0.32 * s, GOLD, FLAT);
  b.box(F, x, y + 0.23 * s, z, 0.38 * s, 0.05 * s, 0.38 * s, GOLD, FLAT);
  b.box(F, x, y + 0.29 * s, z, 0.24 * s, 0.07 * s, 0.24 * s, NAVY, FLAT);
  b.box(F, x, y + 0.38 * s, z, 0.06 * s, 0.12 * s, 0.06 * s, GOLD, FLAT);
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

/** A stone railing along a patch's z: a foot, a coping, and a row of balusters. A plain one, for where another railing stands in front of it, has straight balusters. */
function balustrade(b: Build, F: Frame, len: number, plain = false) {
  b.box(F, 0, 0.08, 0, 0.3, 0.16, len, STONEWORK);
  b.box(F, 0, 0.84, 0, 0.34, 0.12, len, PALE);
  const n = Math.max(1, Math.round(len / 0.6));
  for (let k = 0; k < n; k++) {
    const z = -len / 2 + ((k + 0.5) * len) / n;
    b.box(F, 0, 0.47, z, 0.1, 0.62, 0.1, STONEWORK, FLAT);
    if (!plain) b.box(F, 0, 0.36, z, 0.18, 0.22, 0.18, STONEWORK, FLAT);
  }
}

/** A stone post with a small gold point on it, where a railing ends or turns. */
function newel(b: Build, F: Frame) {
  b.box(F, 0, 0.5, 0, 0.42, 1, 0.42, STONEWORK);
  b.box(F, 0, 1.05, 0, 0.54, 0.1, 0.54, PALE);
  b.box(F, 0, 1.13, 0, 0.32, 0.06, 0.32, GOLD, FLAT);
  b.box(F, 0, 1.19, 0, 0.2, 0.06, 0.2, GOLD, FLAT);
  b.box(F, 0, 1.28, 0, 0.09, 0.12, 0.09, GOLD, FLAT);
}

/** King & Company: an avenue over the water, a gold and navy gate to arrive through, and past it the next building, still going up. It is not finished because the job has not started yet. */
export function kingCompany(solid: Build, planes: Record<string, Plane>, glow: Build = solid) {
  causeway(solid, glow);
  gate(solid, glow, planes);
  site(solid, glow);
  terrace(solid, glow);
}

/** The avenue the rail runs down: paving on girders on braced piles, a railing on each side, and pairs of gold-capped pylons all the way in. */
function causeway(b: Build, glow: Build) {
  /* There is a slot in the paving at the gate, because the gold ring goes down through it. */
  const cuts = [-4, 0, 4, 8, 12, 16, 21.2, 22.8, 28, 32, 36, 40, 44, 48, 52, 54];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const d0 = cuts[i]!;
    const len = cuts[i + 1]! - d0;
    const mid = d0 + len / 2;
    const f = at(mid, 0, G);
    const slot = d0 === 21.2;
    const long = len + 0.03;
    for (const s of [-1, 1]) {
      const inner = slot ? 3.75 : 2.35;
      b.box(f, (s * (inner + 5.8)) / 2, -0.09, 0, 5.8 - inner, 0.3, long, STONEWORK, STONE);
      if (!slot) {
        /* A stone curb with a thin gold line let into its top. */
        b.box(f, s * 2.28, -0.05, 0, 0.17, 0.28, long, STONEWORK, FLAT);
        b.box(f, s * 2.28, -0.05, 0, 0.055, 0.32, long, GOLD, FLAT);
      }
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
    for (let z = -len / 2 + 1; z < len / 2; z += 3) b.box(f, 0, -0.68, z, 11, 0.36, 0.22, SLATE);
    /* A band of pale stone across each walk. */
    for (const s of [-1, 1]) b.box(f, s * 4.05, 0.065, -len / 2 + 0.2, 3.3, 0.02, 0.24, PALE, FLAT);
  }
  /* The two ends of the slot, edged in gold. */
  for (const d of [21.2, 22.8]) b.box(at(d, 0, G), 0, -0.22, 0, 4.76, 0.42, 0.12, GOLD);
  /* Where the avenue begins there is a stone face to the water, and a post on each corner. */
  const head = at(-4, 0, G);
  b.box(head, 0, -0.62, -0.1, 11.9, 0.86, 0.2, STONEWORK, STONE);
  b.box(head, 0, -0.27, -0.16, 12, 0.1, 0.3, GOLD, FLAT);
  for (const s of [-1, 1]) {
    newel(b, sub(head, s * 5.6, 0.06, 0.1));
    lamp(b, glow, head, s * 5.6, 1.62, 0.1);
  }

  /* Its far end is finished the same way, short of the pier. */
  const tail = at(53.7, 0, G);
  b.box(tail, 0, -0.62, 0.1, 11.9, 0.86, 0.2, STONEWORK, STONE);
  b.box(tail, 0, -0.27, 0.16, 12, 0.1, 0.3, GOLD, FLAT);
  for (const s of [-1, 1]) newel(b, sub(tail, s * 5.6, 0.06, -0.1));

  /* The piles: four to a row, capped by a beam and braced across, with a wider foot at the waterline. */
  for (const d of [-3, 4, 11, 17.4, 28, 36, 44, 52]) {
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
  /* One pair stands before the gate, far enough out to frame it and not cover it. */
  const rhythm = [4.2, 28, 34, 40, 46, 52];
  for (const s of [-1, 1]) {
    let last: THREE.Vector3 | null = null;
    for (const d of rhythm) {
      const P = at(d, s * 4.85, G + 0.06);
      b.box(P, 0, 0.12, 0, 0.96, 0.24, 0.96, STONEWORK);
      b.box(P, 0, 0.5, 0, 0.72, 0.54, 0.72, PALE, STONE);
      b.box(P, 0, 0.8, 0, 0.82, 0.07, 0.82, GOLD);
      b.box(P, 0, 0.88, 0, 0.56, 0.1, 0.56, NAVY);
      b.box(P, 0, 1.75, 0, 0.36, 1.66, 0.36, NAVY);
      /* A thin gold line down each corner, and a sunk panel on the front and back. */
      for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(P, a * 0.175, 1.76, e * 0.175, 0.045, 1.62, 0.045, GOLD, FLAT);
      for (const e of [-1, 1]) {
        b.box(P, 0, 1.75, e * 0.185, 0.12, 1.24, 0.02, BRONZE, FLAT);
        rod(b, point(P, e * 0.16, 2.3, 0), point(P, e * 0.56, 2.78, 0), 0.04, GOLD);
        b.box(P, e * 0.38, 2.8, 0, 0.56, 0.045, 0.045, GOLD, FLAT);
        lamp(b, glow, P, e * 0.6, 3.09, 0);
      }
      b.box(P, 0, 2.6, 0, 0.46, 0.07, 0.46, GOLD);
      b.box(P, 0, 3.4, 0, 0.24, 1.54, 0.24, NAVY);
      b.box(P, 0, 4.18, 0, 0.38, 0.06, 0.38, GOLD);
      for (let k = 0; k < 3; k++) b.box(P, 0, 4.25 + k * 0.08, 0, 0.27 - k * 0.075, 0.08, 0.27 - k * 0.075, k === 2 ? BRIGHT : GOLD, FLAT);
      b.box(P, 0, 4.61, 0, 0.045, 0.34, 0.045, BRIGHT, FLAT);
      const top = point(P, 0, 4.2, 0);
      if (last && d !== 28) pennants(b, sub(P, 0, 0, 0, HALF), last, top, 0.34, 8);
      last = top;
    }
    /* Tall grass in a long trough stands against the railing between each pair of pylons. The two ways off the avenue, at 38, are left open. */
    for (const d of [7.6, 12, 16.4, 31, 43, 49]) {
      const P = at(d, s * 5.05, G + 0.06);
      const len = 2.6;
      b.box(P, 0, 0.23, 0, 0.62, 0.4, len, NAVY);
      b.box(P, 0, 0.44, 0, 0.7, 0.06, len + 0.08, GOLD);
      for (const e of [-1, 1]) b.box(P, 0, 0.04, e * (len / 2 - 0.3), 0.5, 0.08, 0.2, GOLD, FLAT);
      grass(b, sub(P, 0, 0.44, 0), len - 0.16, Math.round(d * 10) + (s > 0 ? 500 : 900));
    }
  }
}

/** Planting for a trough: clumps of tall grass gone gold. Each blade is two thin pieces, so it goes up straight and then bends over, and a few feathery seed heads stand above them. */
function grass(b: Build, F: Frame, len: number, seed: number) {
  const roll = dice(seed);
  b.box(F, 0, 0.06, 0, 0.52, 0.1, len, SOIL, FLAT);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const P = sub(F, (roll() - 0.5) * 0.2, 0.1, -len / 2 + ((i + 0.35 + roll() * 0.3) * len) / n);
    const tall = 0.55 + roll() * 0.45;
    for (let k = 0; k < 10; k++) {
      /* The blades fan out from one root. The outer ones are shorter and bend further over. */
      const a = k * 2.4 + roll();
      const far = k / 10;
      const y = tall * (1.05 - far * 0.5) * (0.75 + roll() * 0.5);
      const lean = 0.05 + far * 0.12;
      const over = lean + 0.08 + far * 0.22 + roll() * 0.08;
      const knee = point(P, lean * Math.cos(a), y * 0.62, lean * 1.3 * Math.sin(a));
      const color = [LEAF, LEAFLIT, STRAW, TIMBER, BRONZE][(k + i) % 5]!;
      rod(b, point(P, 0.03 * Math.cos(a), 0, 0.05 * Math.sin(a)), knee, 0.02, color);
      rod(b, knee, point(P, over * Math.cos(a), y * (1 - far * 0.16), over * 1.3 * Math.sin(a)), 0.012, color);
    }
    if (i % 4 === 2) continue;
    /* A seed head: a bent stem, and short hairs that sweep up along its tip. */
    const lean = (roll() - 0.5) * 0.3;
    const drift = (roll() - 0.5) * 0.4;
    const neck = point(P, lean * 0.6, tall * 1.15, drift * 0.6);
    const tip = point(P, lean * 1.25, tall * 1.15 + 0.3, drift * 1.25);
    rod(b, point(P, 0, 0, 0), neck, 0.014, LEAFLIT);
    rod(b, neck, tip, 0.02, PLUME);
    for (let k = 0; k < 5; k++) {
      const from = neck.clone().lerp(tip, k / 7);
      const a = k * 2.4 + i;
      const out = 0.07 - k * 0.006;
      rod(b, from, from.clone().add(point(P, out * Math.cos(a), 0.13, out * Math.sin(a)).sub(P.o)), 0.012, k % 2 ? PLUME : GOLD);
    }
  }
}

/** The finish gate: two laced steel towers on stone feet in the water, carrying a deep beam with the name on it. */
function gate(b: Build, glow: Build, planes: Record<string, Plane>) {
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
    laced(b, F, 1.8, 2, 0.93, 5.88, 6, 0.28, NAVY, GOLD, true);
    for (const x of [-0.9, 0.9]) for (const z of [-1, 1]) {
      b.box(F, x, 1.06, z, 0.5, 0.26, 0.5, GOLD);
      b.box(F, x, 5.74, z, 0.48, 0.22, 0.48, GOLD);
      b.box(F, x, 3.4, z, 0.4, 0.12, 0.4, GOLD);
    }
    /* A solid mast stands inside the lacing, so the tower does not look empty. */
    b.box(F, 0, 3.38, 0, 0.4, 4.96, 0.4, SLATE);
    /* A lamp on a bracket at the front and the back. */
    for (const e of [-1, 1]) {
      b.box(F, 0, 2.75, e * 1.3, 0.09, 0.09, 1, GOLD, FLAT);
      rod(b, point(F, 0, 2.2, e * 0.95), point(F, 0, 2.72, e * 1.6), 0.06, GOLD);
      lamp(b, glow, F, 0, 3.15, e * 1.66, 1.5);
    }
    /* What each tower ends in: a stepped cap, a gold urn, and a spike. */
    b.box(F, 0, 6.6, 0, 2.2, 0.2, 2.4, NAVY);
    b.box(F, 0, 6.73, 0, 1.8, 0.08, 2, GOLD);
    b.box(F, 0, 6.88, 0, 1.2, 0.24, 1.3, NAVY);
    b.box(F, 0, 7.03, 0, 1.36, 0.07, 1.46, GOLD);
    drum(b, F, 7.12, 0.22, 0.14, GOLD);
    drum(b, F, 7.31, 0.38, 0.26, GOLD);
    drum(b, F, 7.5, 0.28, 0.14, BRIGHT);
    drum(b, F, 7.62, 0.14, 0.12, GOLD);
    b.box(F, 0, 7.9, 0, 0.07, 0.5, 0.07, BRIGHT, FLAT);
  }

  /* The beam between the towers. The name goes on the cream panel. */
  b.box(f, 0, 4.86, 0, 8.3, 1.9, 0.4, NAVY);
  b.box(f, 0, 4.86, -0.22, 7.6, 1.56, 0.06, CREAM, FLAT);
  for (const s of [-1, 1]) {
    b.box(f, 0, 4.86 + s * 0.84, -0.24, 7.76, 0.09, 0.12, GOLD, FLAT);
    b.box(f, s * 3.85, 4.86, -0.24, 0.09, 1.76, 0.12, GOLD, FLAT);
  }
  /* Small bulbs along the top and bottom of the frame. */
  for (const e of [-1, 1]) for (let k = 0; k <= 18; k++) glow.box(f, -3.78 + k * 0.42, 4.86 + e * 0.84, -0.32, 0.075, 0.075, 0.05, WARM, FLAT);
  planes.kc = plane(sub(f, 0, 4.86, -0.26), 7, 1.3, along(6, -45));
  /* The back of the beam, seen from the building site: five sunk panels. */
  for (let k = -2; k <= 2; k++) {
    b.box(f, k * 1.55, 4.86, 0.21, 1.3, 1.3, 0.04, GOLD, FLAT);
    b.box(f, k * 1.55, 4.86, 0.24, 1.14, 1.14, 0.04, SLATE, FLAT);
  }
  /* Under it, a gold lip and the black and gold checks of a finish line. */
  b.box(f, 0, 3.96, 0, 8.1, 0.12, 0.64, GOLD);
  for (let i = 0; i < 16; i++) for (const r of [0, 1]) b.box(f, -3.75 + i * 0.5, 3.83 - r * 0.15, 0, 0.5, 0.15, 0.4, (i + r) % 2 ? GOLD : INK, FLAT);
  /* Curved brackets from the towers in under the beam. */
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * (HALF / 4);
    b.box(tilt(f, s * (3.35 + 0.56 * Math.sin(a) - 0.1), 2.91 + 0.95 * Math.cos(a), 0, s * (-0.35 - a * 0.7)), 0, 0, 0, 0.42, 0.12, 0.3, GOLD, FLAT);
  }

  /* The band over everything, from tower to tower: a frieze with gold blocks, a row of dentils, and a cornice that steps out. */
  b.box(f, 0, 6.1, 0, 12.9, 0.4, 2.4, NAVY);
  b.box(f, 0, 5.87, 0, 13.1, 0.1, 2.6, GOLD);
  for (const e of [-1, 1]) {
    for (let x = -6; x <= 6.01; x += 0.75) {
      /* Three bars to a block on the front, one broad one on the back. */
      for (const k of e < 0 ? [-1, 0, 1] : [0]) b.box(f, x + k * 0.1, 6.1, e * 1.22, e < 0 ? 0.06 : 0.24, 0.32, 0.06, GOLD, FLAT);
      if (x < 5.9) b.box(tilt(f, x + 0.375, 6.1, e * 1.21, Math.PI / 4), 0, 0, 0, 0.15, 0.15, 0.05, CREAM, FLAT);
    }
    for (let x = -6.4; x < 6.45; x += 0.32) b.box(f, x, 6.33, e * 1.27, 0.17, 0.1, 0.2, GOLD, FLAT);
  }
  b.box(f, 0, 6.42, 0, 13.4, 0.08, 2.9, GOLD);
  b.box(f, 0, 6.48, 0, 13.7, 0.06, 3.2, CREAM);
  /* A row of small gold points stands along the front and back edges of the cornice. */
  for (const e of [-1, 1]) for (let k = 0; k < 18; k++) b.box(f, -6.63 + k * 0.78, 6.57, e * 1.52, 0.13, 0.13, 0.05, k % 2 ? BRIGHT : GOLD, FLAT);
  /* A low stepped crown over the middle, with a gold sunburst of its own rays. */
  for (let k = 0; k < 3; k++) {
    b.box(f, 0, 6.6 + k * 0.2, 0, 6.4 - k * 1.6, 0.2, 1.3 - k * 0.14, k % 2 ? SLATE : NAVY);
    b.box(f, 0, 6.69 + k * 0.2, 0, 6.54 - k * 1.6, 0.05, 1.4 - k * 0.14, GOLD);
  }
  for (let k = -4; k <= 4; k++) {
    const R = tilt(f, 0, 7.2, 0, -k * 0.36);
    b.box(R, 0, 0.46 + (k % 2 ? 0 : 0.1), 0, 0.075, k % 2 ? 0.56 : 0.76, 0.1, k % 2 ? GOLD : BRIGHT, FLAT);
  }
  b.box(f, 0, 7.24, 0, 0.56, 0.2, 0.5, GOLD);

  /* A line of pennants from each tower down to a mast in the water. */
  for (const s of [-1, 1]) {
    const post = sub(f, s * 9.6, 0, -4);
    b.pile(post, 0, 0, 0.9, 0.9, -7.6, STONEWORK, STONE);
    b.pile(post, 0, 0, 0.2, 0.2, 1.6, NAVY);
    drum(b, post, 1.7, 0.2, 0.24, GOLD);
    pennants(b, f, point(f, s * 6.5, 6.4, -1.4), point(post, 0, 1.5, 0), 0.75, 11);
  }
}

/** A steel beam along x: two flanges and the web between them. */
function ibeam(b: Build, F: Frame, x: number, y: number, z: number, len: number, color: string, h = 0.4) {
  b.box(F, x, y + h / 2 - 0.03, z, len, 0.06, 0.26, color, FLAT);
  b.box(F, x, y - h / 2 + 0.03, z, len, 0.06, 0.26, color, FLAT);
  b.box(F, x, y, z, len, h - 0.12, 0.07, color, FLAT);
}

/** The next chapter: a steel frame going up on its own plot, with the crane that is building it. */
function site(b: Build, glow: Build) {
  /* The plot lies close along the avenue, and the building at its far end. A rider coming through the gate sees the whole of it, with the cranes over it, long before drawing level. */
  const S = at(48.7, 12.7, G);
  const [W, D] = [12.6, 25.2];
  platform(b, S, W, D);
  /* A timber ramp in from the avenue. */
  b.box(S, -W / 2 - 0.55, -0.02, -10.5, 3, 0.12, 3.2, TIMBER, PLANK);

  /* The building stands toward the avenue, so that even a phone's narrow view takes in its side. */
  const B = sub(S, -0.9, -0.24, 4.2);
  tower(b, glow, B);
  crane(b, glow, sub(S, -4.8, -0.24, 10.8));
  luffer(b, glow, sub(S, 4.75, -0.24, 10.9));
  yard(b, glow, sub(S, 0, -0.24, -7.2));
  stores(b, sub(S, 5.05, -0.24, 0));

  /* The fence round the yard, with a way in at the ramp. Along the building there is none, so nothing stands in front of the glass. */
  const post = (x: number, z: number) => {
    b.box(S, x, 0.75, z, 0.08, 1.7, 0.08, SLATE, FLAT);
    b.box(S, x, 1.63, z, 0.13, 0.08, 0.13, GOLD, FLAT);
  };
  for (let z = -8.8; z < -2; z += 1.6) {
    post(-W / 2, z);
    if (z > -3) break;
    for (const y of [0.25, 0.9, 1.5]) b.box(S, -W / 2, y, z + 0.8, 0.05, 0.05, 1.6, SLATE, FLAT);
    for (let k = 1; k < 5; k++) b.box(S, -W / 2, 0.88, z + k * 0.32, 0.03, 1.25, 0.03, SLATE, FLAT);
  }
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 10) {
    post(x, -D / 2);
    if (x > W / 2 - 1) break;
    for (const y of [0.25, 0.9, 1.5]) b.box(S, x + W / 20, y, -D / 2, W / 10, 0.05, 0.05, SLATE, FLAT);
    for (let k = 1; k < 5; k++) b.box(S, x + (k * W) / 50, 0.88, -D / 2, 0.03, 1.25, 0.03, SLATE, FLAT);
  }
  /* A plain railing along the two far edges, over the water. */
  for (let k = 1; k <= 11; k++) b.box(S, W / 2, 0.5, -D / 2 + (k * D) / 11, 0.08, 1.2, 0.08, SLATE, FLAT);
  for (let k = 0; k < 7; k++) b.box(S, -W / 2 + (k * W) / 7, 0.5, D / 2, 0.08, 1.2, 0.08, SLATE, FLAT);
  for (const y of [0.35, 0.72, 1.12]) {
    b.box(S, W / 2, y, 0, 0.05, 0.05, D, y > 1 ? GOLD : SLATE, FLAT);
    b.box(S, 0, y, D / 2, W, 0.05, 0.05, y > 1 ? GOLD : SLATE, FLAT);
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
    for (let k = 0; k < 6; k++) b.box(S, -W / 2 + ((k + 0.5) * W) / 6, -0.84, s * D / 2, 0.1, 0.78, 0.18, SLATE, FLAT);
    for (let k = 0; k < 10; k++) b.box(S, s * W / 2, -0.84, -D / 2 + ((k + 0.5) * D) / 10, 0.18, 0.78, 0.1, SLATE, FLAT);
  }
  const xs = [-1, -1 / 3, 1 / 3, 1].map((k) => k * (W / 2 - 0.9));
  const zs = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => k * (D / 2 - 1));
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
    if (Math.abs(z) > 11 || Math.abs(z) < 3) for (let k = 0; k < 3; k++) {
      rod(b, point(S, xs[k]!, -2.2, z - 0.14), point(S, xs[k + 1]!, -7.3, z - 0.14), 0.16, NAVY);
      rod(b, point(S, xs[k]!, -7.3, z + 0.14), point(S, xs[k + 1]!, -2.2, z + 0.14), 0.16, NAVY);
    }
  }
  /* The same along the two long sides. */
  for (const x of [xs[0]!, xs[3]!]) {
    b.box(S, x, -4.7, 0, 0.24, 0.24, D - 2, NAVY);
    for (let k = 0; k < 5; k++) {
      rod(b, point(S, x - 0.14, -2.2, zs[k]!), point(S, x - 0.14, -7.3, zs[k + 1]!), 0.16, NAVY);
      rod(b, point(S, x + 0.14, -7.3, zs[k]!), point(S, x + 0.14, -2.2, zs[k + 1]!), 0.16, NAVY);
    }
  }
}

/** The building: glass going in at the bottom, bare slabs above that, then planks, and only steel at the top. */
function tower(b: Build, glow: Build, B: Frame) {
  const [w, d, fh, nx, nz] = [9.4, 9.4, 2.15, 3, 3];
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
      if (missing) continue;
      /* Inside, under the poured floors, a beam is one plain bar: nobody can see its flanges. */
      if (r < 3 && j > 0 && j < nz) b.box(B, X(i) + bx / 2, y, Z(j), bx - 0.36, 0.4, 0.2, GOLD, FLAT);
      else ibeam(b, B, X(i) + bx / 2, y, Z(j), bx - 0.36, GOLD);
    }
    for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) {
      const missing = r === top && i === nx && j < 2;
      if (missing) continue;
      if (r < 3 && i > 0 && i < nx) b.box(side, -(Z(j) + bz / 2), y, X(i), bz - 0.36, 0.4, 0.2, GOLD, FLAT);
      else ibeam(b, side, -(Z(j) + bz / 2), y, X(i), bz - 0.36, GOLD);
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
  for (let k = 0; k < 4; k++) b.box(B, X(2) + 0.55 + k * 0.7, 3 * fh + 0.02, -1.5, 0.5, 0.08, 5.8, TIMBER, FLAT);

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
        /* Many rooms already have a light on behind the glass. */
        const lit = (k * 5 + i * 3 + r * 7 + which * 2) % 9 < 6;
        (lit ? glow : b).box(P, x, y0 + gh / 2, 0, pw / 3 - 0.04, gh, 0.06, lit ? WARM : NIGHT, GLASS, 40 + r * 31 + i * 13 + k * 57);
        b.box(P, x, y0 + gh * 0.72, -0.05, pw / 3, 0.05, 0.08, GOLD, FLAT);
      }
      for (let k = 0; k <= 3; k++) b.box(P, -pw / 2 + (k * pw) / 3, y0 + gh / 2, -0.07, 0.08, gh, 0.14, SLATE);
      for (const y of [y0, y0 + gh]) b.box(P, 0, y, -0.07, pw + 0.08, 0.09, 0.16, SLATE);
    }
  });

  /* Work lights hang in rows under each floor, in the bays that are still open. */
  for (let r = 1; r <= 3; r++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (i === 2 && j === 2) continue;
    const P = sub(B, X(i) + bx / 2, r * fh - 0.62, Z(j) + bz / 2);
    glow.box(P, 0, 0, 0, 1.5, 0.07, 0.1, WARM, FLAT);
    b.box(P, 0, 0.07, 0, 1.6, 0.06, 0.2, SLATE, FLAT);
    for (const e of [-0.6, 0.6]) b.box(P, e, 0.28, 0, 0.025, 0.4, 0.025, SLATE, FLAT);
  }

  /* Props hold up the floor that was poured last. */
  for (let i = 0; i < 6; i++) for (const e of [1.1]) {
    const r = 1;
    const x = X(0) + 1 + i * 1.48;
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
  /* The same on the two sides away from the avenue, which are open from the first floor up, and in the two bays still without glass. */
  const guard = (F: Frame, x: number, y: number, len: number) => {
    const n = Math.round(len / 1.9);
    for (const e of [0.5, 1]) b.box(F, x, y + e, 0, len, 0.05, 0.05, BRIGHT, FLAT);
    for (let k = 0; k <= n; k++) b.box(F, x - len / 2 + (k * len) / n, y + 0.5, 0, 0.06, 1.05, 0.06, BRIGHT, FLAT);
  };
  for (let r = 1; r <= 3; r++) {
    const y = r * fh + 0.16;
    if (r < 3) guard(sub(B, w / 2 + 0.2, 0, 0, HALF), 0, y, d);
    guard(sub(B, 0, 0, d / 2 + 0.2), 0, y, w);
  }
  guard(sub(B, -w / 2 - 0.2, 0, Z(2) + bz / 2, HALF), 0, fh + 0.16, bz - 0.2);
  guard(sub(B, X(2) + bx / 2, 0, -d / 2 - 0.2), 0, fh + 0.16, bx - 0.2);
  /* Crossed braces in one bay at the back, and the concrete stair tower, which always goes up ahead of the steel. */
  for (let r = 0; r < top; r++) {
    rod(b, point(B, X(0), r * fh + 0.3, Z(3)), point(B, X(1), (r + 1) * fh - 0.4, Z(3)), 0.14, BRONZE);
    rod(b, point(B, X(1), r * fh + 0.3, Z(3)), point(B, X(0), (r + 1) * fh - 0.4, Z(3)), 0.14, BRONZE);
  }
  const C = sub(B, X(2) + bx / 2, 0, Z(2) + bz / 2);
  const ch = top * fh + 1.2;
  const cw = 2.2;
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
    for (let k = 0; k < 7; k++) b.box(C, -0.93 + k * 0.31, ch + 0.4, e * 0.93, 0.05, 1.1, 0.05, BRONZE, FLAT);
  }
  /* Loads set down on the open floors: planks, a pallet, and a drum of cable. */
  for (let k = 0; k < 4; k++) b.box(B, X(0) + 2, 2 * fh + 0.24 + k * 0.1, Z(1) + 0.4, 2.8, 0.08, 0.9 - k * 0.1, k % 2 ? TIMBER : BRONZE, FLAT);
  b.box(B, X(1) + 2.1, 2 * fh + 0.62, Z(0) + 1.4, 1.2, 0.8, 1, PALE, STONE);
}

/** A tower crane: a lattice mast on a block of concrete, a cab, a long jib one way and the counterweight the other, and a gold beam on the hook. */
function crane(b: Build, glow: Build, M: Frame) {
  /* It is kept low, so a rider has the mast, the jib, the hook and the load all in one look. */
  const H = 8.6;
  b.box(M, 0, 0.3, 0, 2.7, 0.7, 2.5, STONEWORK);
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(M, a * 0.6, 0.78, e * 0.6, 0.42, 0.3, 0.42, SLATE);
  laced(b, M, 1.2, 1.2, 0.7, H, 7, 0.18, GOLD, GOLD);
  /* A ladder runs up the inside. */
  for (const e of [-0.16, 0.16]) b.box(M, e, H / 2, 0.35, 0.04, H - 1.4, 0.04, CREAM, FLAT);
  for (let y = 1.2; y < H; y += 0.45) b.box(M, 0, y, 0.35, 0.32, 0.03, 0.03, CREAM, FLAT);
  drum(b, M, H + 0.16, 0.95, 0.32, SLATE);

  /* From here up it turns. The jib runs along this patch's z, straight across the avenue, so a rider sees it side on and even a phone takes in the whole crane. */
  const swing = -1.75;
  const T = sub(M, 0, H + 0.32, 0, swing);
  b.box(T, 0, 0.16, 0, 1.6, 0.32, 1.8, GOLD);
  const L = 12.6;
  const n = 9;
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
  /* A light under every panel of the jib, and one at the very top. */
  for (let k = 1; k <= n; k++) glow.box(T, 0, y0 - 0.09, 0.6 + (k * L) / n, 0.12, 0.1, 0.12, WARM, FLAT);
  glow.box(T, 0, 2.92, 0, 0.16, 0.22, 0.16, WARM, FLAT);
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
    rod(b, point(T, e * 0.5, 0.3, 0.6), point(T, 0, 2.55, 0), 0.13, GOLD);
    rod(b, point(T, e * 0.5, 0.3, -0.6), point(T, 0, 2.55, 0), 0.13, GOLD);
    rod(b, point(T, e * 0.1, 2.5, 0), point(T, e * 0.55, 0.6, -6), 0.06, SLATE);
  }
  for (const y of [1.1, 1.8]) b.box(T, 0, y, 0, 0.92 - y * 0.32, 0.08, 0.92 - y * 0.32, GOLD, FLAT);
  b.box(T, 0, 2.66, 0, 0.3, 0.3, 0.3, BRIGHT);
  for (const z of [5, 9.8]) rod(b, point(T, 0, 2.55, 0), point(T, 0, y0 + 1, z), 0.06, SLATE);
  /* The cab hangs beside the peak, glass on the front and sides. */
  const A = sub(T, -1.25, 0.2, 0.7);
  b.box(A, 0, 0, 0, 1, 0.12, 1.4, SLATE);
  b.box(A, 0, 1.4, 0, 1.1, 0.12, 1.5, GOLD);
  b.box(A, 0, 0.72, -0.35, 0.96, 1.28, 0.7, GOLD);
  b.box(A, 0, 0.8, 0.35, 0.86, 1.1, 0.68, NIGHT, GLASS, 90);
  for (const x of [-0.46, 0.46]) b.box(A, x, 0.72, 0.66, 0.07, 1.3, 0.07, GOLD, FLAT);
  b.box(A, 0, 0.3, 0.7, 0.96, 0.08, 0.06, GOLD, FLAT);
  glow.box(A, 0, 1.28, 0.71, 0.5, 0.08, 0.04, WARM, FLAT);

  /* The trolley, four falls of cable, the hook, and the beam on its slings. */
  /* It hangs over the right walk of the avenue, above the lamps, on its way in to the building. */
  const reach = 4.1;
  b.box(T, 0, y0 - 0.16, reach, 1.3, 0.16, 1, NAVY);
  for (const e of [-1, 1]) for (const k of [-1, 1]) drum(b, sub(T, e * 0.6, 0, reach + k * 0.35), y0 - 0.02, 0.1, 0.1, SLATE);
  /* The hook is wound nearly all the way up, so the load stays by the jib it hangs from. */
  const drop = 0.52;
  for (const e of [-1, 1]) rod(b, point(T, e * 0.22, y0 - 0.2, reach), point(T, e * 0.12, y0 - drop, reach), 0.075, CREAM);
  b.box(T, 0, y0 - drop - 0.2, reach, 0.42, 0.5, 0.26, NAVY);
  b.box(T, 0, y0 - drop - 0.2, reach, 0.46, 0.12, 0.3, GOLD, FLAT);
  b.box(T, 0, y0 - drop - 0.58, reach, 0.08, 0.3, 0.08, CREAM, FLAT);
  const Q = sub(T, 0, y0 - drop - 1.16, reach, 0.18 - swing);
  for (const e of [-1, 1]) {
    rod(b, point(Q, 0, 0.5, 0), point(Q, e * 1.3, 0.2, 0), 0.07, CREAM);
    b.box(Q, e * 1.3, 0, 0, 0.08, 0.52, 0.36, CREAM, FLAT);
  }
  ibeam(b, Q, 0, 0, 0, 4.2, GOLD, 0.5);
}

/** The second crane, behind the building: a smaller one whose boom tips up and down in place of a trolley, so it can work in a tight spot. */
function luffer(b: Build, glow: Build, M: Frame) {
  const H = 9.6;
  b.box(M, 0, 0.3, 0, 2.2, 0.7, 2.2, STONEWORK);
  laced(b, M, 0.95, 0.95, 0.65, H, 7, 0.15, GOLD, GOLD);
  drum(b, M, H + 0.12, 0.72, 0.24, SLATE);
  /* The boom leans out away from the avenue, clear of the other crane. */
  const T = sub(M, 0, H + 0.24, 0, 1.75);
  b.box(T, 0, 0.12, -0.7, 1.3, 0.24, 3, GOLD);
  b.box(T, 0, 0.62, -0.9, 0.7, 0.7, 0.8, NAVY);
  for (const k of [0, 1]) b.box(T, 0, 0.6, -1.65 - k * 0.42, 1.4, 1.3, 0.36, k ? STONEWORK : PALE);
  /* The cab. */
  b.box(T, 0.95, 0.75, 0.3, 0.74, 1.05, 0.94, GOLD);
  b.box(T, 0.95, 0.8, 0.8, 0.62, 0.8, 0.08, NIGHT, GLASS, 33);
  b.box(T, 0.95, 1.32, 0.35, 0.86, 0.1, 1.15, NAVY);
  const B = ramp(T, 0, 0.35, 0.7, -1.08);
  const [L, n] = [6.8, 7];
  for (const e of [-1, 1]) b.box(B, e * 0.3, 0, L / 2, 0.1, 0.1, L, GOLD, FLAT);
  b.box(B, 0, 0.55, L / 2, 0.1, 0.1, L - 0.6, GOLD, FLAT);
  for (let k = 0; k < n; k++) {
    const z = (k * L) / n;
    for (const e of [-1, 1]) {
      rod(b, point(B, e * 0.3, 0, z), point(B, 0, 0.55, z + L / n / 2), 0.05, GOLD);
      rod(b, point(B, 0, 0.55, z + L / n / 2), point(B, e * 0.3, 0, z + L / n), 0.05, GOLD);
    }
  }
  b.box(B, 0, 0.2, L, 0.8, 0.5, 0.12, BRIGHT);
  glow.box(B, 0, 0.3, L + 0.16, 0.14, 0.14, 0.14, WARM, FLAT);
  /* The frame at the back, and the ropes from it that hold the boom up. */
  const head = point(T, 0, 2.9, -1.1);
  for (const e of [-1, 1]) {
    rod(b, point(T, e * 0.5, 0.2, 0.5), head, 0.1, GOLD);
    rod(b, point(T, e * 0.5, 0.2, -1.4), head, 0.1, GOLD);
    rod(b, head, point(B, e * 0.25, 0.3, L - 0.2), 0.045, SLATE);
  }
  /* The hook, wound up close to the tip. */
  const tip = point(B, 0, 0, L);
  const low = tip.clone();
  low.y -= 2.1;
  rod(b, tip, low, 0.06, CREAM);
  b.box({ ...T, o: low }, 0, -0.18, 0, 0.3, 0.4, 0.22, NAVY);
  b.box({ ...T, o: low }, 0, -0.18, 0, 0.34, 0.1, 0.26, GOLD, FLAT);
}

/** What is kept in the strip beside the building, along the water: bundles of bar for the next floor, a skip half full of offcuts, and barriers. */
function stores(b: Build, R: Frame) {
  for (const z of [1, 3.4]) {
    for (const e of [-0.8, 0.8]) b.box(R, 0, 0.07, z + e, 1.5, 0.14, 0.14, TIMBER, FLAT);
    for (const x of [-0.42, 0.05, 0.5]) {
      for (let k = 0; k < 5; k++) b.box(R, x + (k % 3) * 0.1 - 0.1, 0.19 + (k > 2 ? 0.08 : 0), z + ((k * 3) % 5) * 0.05, 0.07, 0.07, 2.2, k % 2 ? BRONZE : TIMBER, FLAT);
      b.box(R, x, 0.22, z + 0.4, 0.36, 0.22, 0.05, CREAM, FLAT);
    }
  }
  const s = sub(R, 0, 0, 6.6);
  b.box(s, 0, 0.12, 0, 1.3, 0.16, 2.2, NAVY);
  for (const e of [-1, 1]) {
    b.box(s, e * 0.75, 0.62, 0, 0.08, 0.9, 2.6, NAVY);
    b.box(ramp(s, 0, 0.6, e * 1.32, e * 0.3), 0, 0, 0, 1.5, 1, 0.08, NAVY);
    b.box(s, e * 0.79, 1.06, 0, 0.12, 0.08, 2.9, GOLD, FLAT);
    for (const z of [-0.8, 0, 0.8]) b.box(s, e * 0.81, 0.6, z, 0.06, 0.84, 0.1, SLATE, FLAT);
  }
  for (let k = 0; k < 8; k++) b.box(tilt(sub(s, 0, 0, -0.9 + k * 0.25, k * 0.9), 0, 0.8 + (k % 3) * 0.09, 0, (k % 5) * 0.14 - 0.28), 0, 0, 0, 1.1, 0.09, 0.14, [TIMBER, PALE, BRONZE][k % 3]!, FLAT);
  /* Barriers, striped, across the way to the water. */
  for (const z of [-1.4, -3.1]) {
    const k0 = sub(R, 0.1, 0, z, 0.12);
    for (const e of [-0.7, 0.7]) {
      b.box(k0, e, 0.45, 0, 0.07, 0.9, 0.07, SLATE, FLAT);
      b.box(k0, e, 0.05, 0, 0.12, 0.08, 0.6, SLATE, FLAT);
    }
    for (const y of [0.48, 0.8]) for (let k = 0; k < 6; k++) b.box(k0, -0.75 + k * 0.3, y, -0.05, 0.3, 0.17, 0.05, (k + (y > 0.6 ? 1 : 0)) % 2 ? GOLD : CREAM, FLAT);
  }
}

/** The yard in front of the building: a hut, stacks of steel and glass, a drum of cable, and a mast of work lights. */
function yard(b: Build, glow: Build, Y: Frame) {
  const roll = dice(61);
  /* The site hut, up on blocks, with a door, a window, steps and a little machine on the roof. */
  const h = sub(Y, 3.75, 0, -1.2);
  for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(h, a * 1.7, 0.14, e * 0.9, 0.4, 0.3, 0.4, STONEWORK);
  b.box(h, 0, 1.42, 0, 4.4, 2.3, 2.3, NAVY);
  for (let x = -2; x <= 2; x += 0.4) b.box(h, x, 1.42, -1.16, 0.12, 2.1, 0.05, SLATE, FLAT);
  for (const y of [0.32, 2.56]) b.box(h, 0, y, 0, 4.52, 0.14, 2.42, GOLD);
  b.box(h, 0, 2.72, 0, 4.7, 0.18, 2.6, SLATE);
  b.box(h, -1.3, 1.35, -1.2, 0.86, 1.9, 0.08, PALE);
  b.box(h, -1.02, 1.3, -1.26, 0.06, 0.18, 0.06, GOLD, FLAT);
  glow.box(h, 0.85, 1.6, -1.2, 1.7, 0.95, 0.06, WARM, GLASS, 77);
  for (const k of [-1, 0, 1]) b.box(h, 0.85 + k * 0.86, 1.6, -1.25, 0.07, 1.05, 0.08, GOLD, FLAT);
  for (const e of [-1, 1]) b.box(h, 0.85, 1.6 + e * 0.5, -1.25, 1.8, 0.08, 0.1, GOLD, FLAT);
  for (let k = 0; k < 2; k++) b.box(h, -1.3, 0.1 + k * 0.17, -1.8 + k * 0.32, 1.1, 0.18 + k * 0.02, 0.34, TIMBER);
  for (let z = -0.9; z <= 0.95; z += 0.45) for (const e of [-1, 1]) b.box(h, e * 2.21, 1.42, z, 0.05, 2.1, 0.12, SLATE, FLAT);
  b.box(h, 1.1, 3.02, 0.2, 1, 0.38, 0.8, PALE);
  for (let k = 0; k < 4; k++) b.box(h, 1.1, 2.9 + k * 0.08, -0.21, 0.8, 0.03, 0.04, SLATE, FLAT);
  b.box(h, -1, 3.1, 0.3, 0.14, 0.6, 0.14, SLATE);

  /* Steel in stacks, laid on timbers so a sling can go under. */
  for (const [x, z, n, len] of [[-3.3, -0.2, 4, 5], [-3.4, 2.5, 3, 4.6]] as const) {
    const P = sub(Y, x, 0, z, 0.06);
    for (const e of [-1, 1]) b.box(P, e * len * 0.32, 0.08, 0, 0.2, 0.18, 1.9, TIMBER);
    for (let r = 0; r < n; r++) {
      const across = 4 - Math.floor(r / 2);
      for (let k = 0; k < across; k++) {
        const [x0, y, z0] = [(roll() - 0.5) * 0.4, 0.37 + r * 0.46, -0.65 + k * 0.42 + Math.floor(r / 2) * 0.2];
        const color = (k + r) % 3 ? GOLD : BRONZE;
        /* A beam in the heart of the stack is one bar, as only its end shows. */
        if (r < n - 1 && k > 0 && k < across - 1) b.box(P, x0, y, z0, len, 0.4, 0.2, color, FLAT);
        else ibeam(b, P, x0, y, z0, len, color, 0.4);
      }
    }
  }
  /* Panes of glass standing in a frame, waiting for the floor above. */
  const g = sub(Y, 1.1, 0, 2.5, -0.1);
  b.box(g, 0, 0.12, 0, 2.6, 0.22, 1.3, TIMBER);
  for (let k = 0; k < 5; k++) b.box(g, 0, 1.12, -0.36 + k * 0.17, 2.3, 1.7, 0.07, mix(NIGHT, CREAM, 0.05), GLASS, 20 + k * 40);
  for (const e of [-1, 1]) for (const z of [-0.52, 0.56]) b.box(g, e * 1.2, 1.08, z, 0.12, 1.9, 0.12, GOLD);
  for (const z of [-0.52, 0.56]) b.box(g, 0, 1.9, z, 2.5, 0.12, 0.08, GOLD, FLAT);
  /* Two pallets of stone, strapped. */
  for (const [x, z, n] of [[0.45, -1.5, 3], [0.45, 0.6, 2]] as const) {
    const P = sub(Y, x, 0, z, 0.2);
    for (const e of [-0.5, 0, 0.5]) b.box(P, e, 0.08, 0, 0.12, 0.16, 1.1, TIMBER, FLAT);
    b.box(P, 0, 0.19, 0, 1.3, 0.07, 1.1, TIMBER, PLANK);
    for (let r = 0; r < n; r++) for (const e of [-1, 1]) for (const k of [-1, 1]) b.box(P, e * 0.31, 0.39 + r * 0.33, k * 0.25, 0.59, 0.3, 0.47, (r + (e + k) / 2) % 2 ? PALE : STONEWORK);
    for (const e of [-0.3, 0.3]) b.box(P, e, 0.22 + n * 0.165, 0, 0.05, n * 0.33 + 0.05, 1.02, INK, FLAT);
  }
  /* A drum of cable on its side. */
  const c = sub(Y, -0.9, 0, -3.6);
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) b.box(tilt(c, 0, 0.72, e * 0.42, (k * Math.PI) / 4), 0, 0, 0, 1.4, 0.58, 0.1, TIMBER, FLAT);
  for (let k = 0; k < 4; k++) b.box(tilt(c, 0, 0.72, 0, (k * Math.PI) / 4), 0, 0, 0, 1, 0.42, 0.74, NAVY, FLAT);
  /* The work lights, on a mast with three legs. */
  const l = sub(Y, -1.4, 0, 4.4);
  b.box(l, 0, 2.2, 0, 0.12, 4.4, 0.12, SLATE);
  for (let k = 0; k < 3; k++) rod(b, point(l, 0, 1.3, 0), point(sub(l, 0, 0, 0, k * 2.1), 0, 0, 0.9), 0.07, SLATE);
  b.box(l, 0, 4.4, 0, 1.6, 0.1, 0.1, SLATE);
  for (const x of [-0.55, 0, 0.55]) {
    b.box(l, x, 4.66, 0, 0.46, 0.4, 0.2, NAVY);
    glow.box(l, x, 4.66, -0.12, 0.38, 0.32, 0.04, WARM, FLAT);
  }
  /* Planks thrown down where the ground is soft. */
  for (let k = 0; k < 7; k++) b.box(sub(Y, -5.9 + k * 0.62, 0, -3.3, 0.03 * ((k % 3) - 1)), 0, 0.05, 0, 0.5, 0.08, 3, k % 2 ? TIMBER : BRONZE, FLAT);
}

/** On the left, a quiet terrace a few steps down, with clipped trees round a pool and seats that face the city. */
function terrace(b: Build, glow: Build) {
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
    balustrade(b, sub(T, W / 2 - 0.25, 0, s * 7.2), 9.2, true);
  }
  for (let k = 0; k < 5; k++) balustrade(b, sub(T, -W / 2 + 0.25, 0, -D / 2 + 0.25 + ((k + 0.5) * (D - 0.5)) / 5), D / 5 - 0.55);
  for (let k = 1; k < 5; k++) newel(b, sub(T, -W / 2 + 0.25, 0, -D / 2 + 0.25 + (k * (D - 0.5)) / 5));

  /* A long pool down the middle, with three low jets. */
  for (const s of [-1, 1]) {
    b.box(T, s * 1.55, 0.2, 0, 0.36, 0.42, 11.4, PALE);
    b.box(T, 0, 0.2, s * 5.53, 2.8, 0.42, 0.36, PALE);
  }
  b.box(T, 0, 0.17, 0, 2.76, 0.2, 10.7, NAVY, GLASS, 30);
  /* A line of light under the lip on each long side, just over the water. */
  for (const s of [-1, 1]) glow.box(T, s * 1.36, 0.33, 0, 0.03, 0.05, 10.6, WARM, FLAT);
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
    /* A bare trunk, then leaves. Short sprigs stand out all round it and turn up at the ends, longer low down, so the tree is a soft cone with a ragged edge. */
    b.box(P, 0, 1.6, 0, 0.11, 1.5, 0.11, BRONZE, FLAT);
    const leaf = dice(300 + k * 7 + (s > 0 ? 50 : 0));
    for (let r = 0; r < 4; r++) b.box(sub(P, 0, 0, 0, r * 0.7), 0, 1.72 + r * 0.42, 0, 0.6 - r * 0.13, 0.46, 0.6 - r * 0.13, STRAW, FLAT);
    const n = 67;
    for (let r = 0; r < n; r++) {
      const up = r / n;
      const R = (0.62 - up * 0.54) * (0.8 + leaf() * 0.4);
      const L = tilt(sub(P, 0, 0, 0, r * 2.4 + leaf() * 0.5), R * 0.72, 1.42 + up * 2.05 + leaf() * 0.08, 0, 0.35 + leaf() * 0.75);
      b.box(L, 0, 0, 0, 0.2 + R * 0.34, 0.035 + leaf() * 0.03, 0.08 + R * 0.16, [LEAF, LEAFLIT, STRAW, LEAF, TIMBER][Math.floor(leaf() * 5)]!, FLAT);
    }
    b.box(P, 0, 3.52, 0, 0.05, 0.3, 0.05, LEAFLIT, FLAT);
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
    lampost(b, glow, sub(N, 0, 0, 1.7));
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
        if (which === 1) continue;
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
      const steps = which === 1 ? 2 : 6;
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

/** A lamp for the terrace: a thin post and one light. */
function lampost(b: Build, glow: Build, F: Frame) {
  b.box(F, 0, 0.2, 0, 0.34, 0.4, 0.34, STONEWORK);
  b.box(F, 0, 0.46, 0, 0.24, 0.12, 0.24, GOLD);
  b.box(F, 0, 1.6, 0, 0.1, 2.3, 0.1, NAVY);
  b.box(F, 0, 2.72, 0, 0.2, 0.08, 0.2, GOLD);
  lamp(b, glow, F, 0, 3.08, 0, 1.25);
}
