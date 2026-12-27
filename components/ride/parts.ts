import * as THREE from "three";
import { along, UP } from "@/lib/ride";
import { BRICK, Build, dice, FLAT, frame, GLASS, mix, PLANK, point, ramp, type Sheets, STONE, sub, tilt, type Frame } from "./kit";

/**
 * The parts every place is built from: bars, drums, lanterns, crates, strings of
 * bulbs, windows, doors, cornices, fire escapes, whole fronts and roofs, arches,
 * sign boards and decks. Reuse these before writing a new one.
 * Everything is built the way the real thing is: a window has a sill, a lintel,
 * a frame and bars, a cornice has its row of small blocks, an arch has its stones.
 */

export const CREAM = "#e9dcc0";
export const INK = "#0b0a1c";
/** A lit window or lamp. */
export const WARM = "#ffe7ae";
/** How far below the middle of the marble the ground lies, just under the rail's ties. */
export const G = -0.85;
export const HALF = Math.PI / 2;

/** Where a sign lies in the world: its middle, which way is right and up, its size, and the stretch of rail it shows on. */
export type Plane = { at: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; w: number; h: number; from: number; to: number };
export const plane = (f: Frame, w: number, h: number, from = -1, to = 2): Plane => ({ at: f.o.clone(), x: f.x.clone(), y: f.y.clone(), w, h, from, to });

/** A lamp that is switched on by the ride: where it is, and where on the rail the marble is when it comes on. */
export type Lamp = { at: THREE.Vector3; u: number };

/**
 * Something that moves on its own: a boat, a blimp, a train. It is built once
 * round the middle of `HOME`, nose toward -z, and `where` says where that middle
 * is at a time in seconds. It turns to face the way it is going.
 */
export type Mover = { solid: Build; glow: Build; where: (t: number, to: THREE.Vector3) => void };

/** The patch a mover is built on: the middle of its own little world, x to its right, y up, nose toward -z. */
export const HOME: Frame = { o: new THREE.Vector3(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, -1) };

/**
 * What a place is handed to build with. `solid` takes light and shadow, `glow`
 * is always lit. `planes` is where signs lie, `lamps` is the lamps the ride
 * switches on, and `mover` adds something that moves.
 */
export type Site = {
  solid: Build;
  glow: Build;
  screens: Sheets;
  planes: Record<string, Plane>;
  lamps: Lamp[];
  mover: (build: (solid: Build, glow: Build) => void, where: Mover["where"]) => void;
};

/** The colors one building is made from. */
export type Look = { wall: string; pier: string; stone: string; dark: string; metal: string };

/** A straight bar between two points: a wire, a brace, a rail. */
export function rod(b: Build, p: THREE.Vector3, q: THREE.Vector3, t: number, color: string, kind = FLAT) {
  const x = q.clone().sub(p);
  const len = x.length();
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, UP);
  if (z.lengthSq() < 1e-6) z.set(0, 0, 1);
  z.normalize();
  b.box({ o: p.clone().add(q).multiplyScalar(0.5), x, y: new THREE.Vector3().crossVectors(z, x), z }, 0, 0, 0, len, t, t, color, kind);
}

/** An eight-sided drum, made of four slabs through one middle. */
export function drum(b: Build, f: Frame, y: number, r: number, h: number, color: string, kind = FLAT) {
  for (let k = 0; k < 4; k++) b.box(sub(f, 0, 0, 0, (k * Math.PI) / 4), 0, y, 0, r * 2, h, r * 0.83, color, kind);
}

/** A lantern: a light in a small cage with a cap. */
export function lantern(solid: Build, glow: Build, f: Frame, y: number, s = 1) {
  glow.box(f, 0, y, 0, 0.2 * s, 0.26 * s, 0.2 * s, WARM, FLAT);
  solid.box(f, 0, y + 0.19 * s, 0, 0.36 * s, 0.07 * s, 0.36 * s, INK);
  solid.box(f, 0, y + 0.27 * s, 0, 0.16 * s, 0.1 * s, 0.16 * s, INK);
  solid.box(f, 0, y - 0.17 * s, 0, 0.28 * s, 0.05 * s, 0.28 * s, INK);
  for (const a of [-1, 1]) for (const c of [-1, 1]) solid.box(f, a * 0.12 * s, y, c * 0.12 * s, 0.025 * s, 0.3 * s, 0.025 * s, INK, FLAT);
}

/** A street lamp. Its arm reaches toward the patch's left. */
export function streetlamp(solid: Build, glow: Build, f: Frame, post: string) {
  solid.box(f, 0, 0.25, 0, 0.34, 0.5, 0.34, post);
  solid.box(f, 0, 0.56, 0, 0.24, 0.12, 0.24, post);
  solid.box(f, 0, 2.3, 0, 0.11, 3.4, 0.11, post);
  solid.box(f, 0, 4.02, 0, 0.2, 0.1, 0.2, post);
  solid.box(f, -0.35, 4.15, 0, 0.8, 0.07, 0.07, post);
  rod(solid, point(f, 0, 3.6, 0), point(f, -0.5, 4.12, 0), 0.05, post);
  lantern(solid, glow, sub(f, -0.7, 0, 0), 3.86);
}

/** A wooden crate with a band round the top and bottom. */
export function crate(b: Build, f: Frame, x: number, y: number, z: number, s: number, color: string, band: string) {
  b.box(f, x, y + s / 2, z, s, s, s, color, PLANK);
  for (const e of [-1, 1]) b.box(f, x, y + s / 2 + e * (s / 2 - 0.06), z, s + 0.05, 0.1, s + 0.05, band);
}

/** A string of bulbs hung between two points. */
export function bulbs(solid: Build, glow: Build, a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number, wire: string) {
  const at = (k: number) => {
    const t = k / n;
    const p = a.clone().lerp(b, t);
    p.y -= sag * 4 * t * (1 - t);
    return p;
  };
  for (let k = 0; k < n; k++) {
    rod(solid, at(k), at(k + 1), 0.03, wire);
    if (!k) continue;
    const o = at(k);
    glow.box({ o, x: new THREE.Vector3(1, 0, 0), y: UP, z: new THREE.Vector3(0, 0, 1) }, 0, -0.1, 0, 0.13, 0.17, 0.13, WARM, FLAT);
  }
}

/** One window, from the sill up: the glass, a stone sill and lintel, a frame, and the bars of a sash. P is on the wall's face, with z pointing into the building. */
export function pane(solid: Build, glow: Build, P: Frame, ww: number, wh: number, on: boolean, seed: number, L: Look, arched: boolean) {
  (on ? glow : solid).box(P, 0, wh / 2, -0.02, ww, wh, 0.04, on ? WARM : L.dark, GLASS, seed);
  solid.box(P, 0, -0.05, -0.12, ww + 0.26, 0.1, 0.24, L.stone);
  solid.box(P, 0, -0.16, -0.06, ww + 0.1, 0.12, 0.12, L.pier);
  for (const s of [-1, 1]) solid.box(P, s * (ww / 2 + 0.035), wh / 2, -0.07, 0.07, wh, 0.14, L.metal);
  solid.box(P, 0, wh - 0.03, -0.07, ww, 0.06, 0.14, L.metal);
  solid.box(P, 0, wh / 2, -0.06, ww, 0.05, 0.05, L.metal);
  solid.box(P, 0, wh * 0.75, -0.055, 0.04, wh / 2, 0.04, L.metal);
  if (!arched) {
    solid.box(P, 0, wh + 0.1, -0.09, ww + 0.24, 0.2, 0.18, L.stone);
    return;
  }
  /* A shallow arch of five stones, the middle one a little proud. */
  for (let k = -2; k <= 2; k++) {
    const S = tilt(P, (k * (ww + 0.24)) / 5, wh + 0.13 + (4 - k * k) * 0.03, -0.09 - (k ? 0 : 0.03), -k * 0.15);
    solid.box(S, 0, 0, 0, (ww + 0.3) / 5, k ? 0.24 : 0.3, 0.18, k ? L.pier : L.stone);
  }
}

export type Door = "shop" | "gate" | "door" | "wall";

/** What stands in one bay of the ground floor: a shop window under an awning, a roll-up door with two posts to guard it, or a front door with a step and a lamp. */
export function opening(solid: Build, glow: Build, P: Frame, bw: number, g: number, kind: Door, L: Look, seed: number, on: boolean, accent: string) {
  if (kind === "shop") {
    const w = bw * 0.74;
    const y0 = 0.75;
    const h = g - 1.45;
    solid.box(P, 0, y0 / 2, -0.03, w + 0.16, y0, 0.1, L.dark);
    solid.box(P, 0, y0 / 2, -0.09, w * 0.8, y0 * 0.5, 0.04, L.pier);
    (on ? glow : solid).box(P, 0, y0 + h / 2, -0.02, w, h, 0.04, on ? WARM : L.dark, GLASS, seed);
    for (const s of [-1, 1]) solid.box(P, s * (w / 2 + 0.04), (y0 + h) / 2 + 0.05, -0.06, 0.08, y0 + h + 0.1, 0.12, L.metal);
    solid.box(P, 0, y0 + h + 0.04, -0.06, w + 0.16, 0.08, 0.12, L.metal);
    solid.box(P, 0, y0 + h * 0.74, -0.05, w, 0.05, 0.06, L.metal);
    for (const s of [-1, 1]) solid.box(P, (s * w) / 6, y0 + h * 0.37, -0.05, 0.04, h * 0.74, 0.06, L.metal);
    if (seed % 3) {
      /* A striped awning, with a flap along its front edge. */
      const A = ramp(P, 0, g - 0.75, -0.62, -0.42);
      const n = 7;
      for (let k = 0; k < n; k++) solid.box(A, -(w + 0.5) / 2 + ((k + 0.5) * (w + 0.5)) / n, 0, 0, (w + 0.5) / n, 0.05, 1.3, k % 2 ? CREAM : accent, FLAT);
      solid.box(P, 0, g - 1.12, -1.21, w + 0.5, 0.2, 0.04, accent, FLAT);
      for (const s of [-1, 1]) rod(solid, point(P, s * (w / 2 + 0.2), g - 1.05, -1.18), point(P, s * (w / 2 + 0.2), g - 1.5, -0.05), 0.03, L.metal);
    }
  } else if (kind === "gate") {
    const w = bw * 0.72;
    const h = g - 0.75;
    const n = 11;
    for (let k = 0; k < n; k++) solid.box(P, 0, ((k + 0.5) * h) / n, -0.03 - (k % 2) * 0.015, w, h / n - 0.015, 0.06, k % 2 ? L.dark : mix(L.dark, L.pier, 0.35), FLAT);
    for (const s of [-1, 1]) solid.box(P, s * (w / 2 + 0.07), h / 2 + 0.06, -0.07, 0.14, h + 0.12, 0.16, L.stone);
    solid.box(P, 0, h + 0.14, -0.08, w + 0.32, 0.28, 0.18, L.stone);
    solid.box(P, 0, 0.06, -0.3, w + 0.2, 0.12, 0.5, L.stone);
    for (const s of [-1, 1]) {
      solid.box(P, s * (w / 2 + 0.3), 0.45, -0.75, 0.16, 0.9, 0.16, accent);
      solid.box(P, s * (w / 2 + 0.3), 0.93, -0.75, 0.2, 0.06, 0.2, L.metal);
    }
  } else if (kind === "door") {
    const w = 1;
    const h = 2.2;
    solid.box(P, 0, h / 2 + 0.1, -0.03, w, h, 0.06, L.dark);
    for (const y of [0.65, 1.6]) solid.box(P, 0, y + 0.1, -0.07, w * 0.66, 0.64, 0.03, mix(L.dark, L.pier, 0.3));
    solid.box(P, w * 0.34, 1.15, -0.09, 0.06, 0.14, 0.05, CREAM);
    (on ? glow : solid).box(P, 0, h + 0.42, -0.03, w, 0.5, 0.05, on ? WARM : L.dark, GLASS, seed);
    for (const s of [-1, 1]) solid.box(P, s * (w / 2 + 0.09), (h + 0.8) / 2, -0.08, 0.18, h + 0.8, 0.18, L.stone);
    solid.box(P, 0, h + 0.82, -0.1, w + 0.56, 0.2, 0.24, L.stone);
    solid.box(P, 0, h + 0.98, -0.14, w + 0.76, 0.12, 0.32, L.pier);
    solid.box(P, 0, 0.05, -0.32, w + 0.5, 0.1, 0.6, L.stone);
    glow.box(P, w / 2 + 0.42, 2.25, -0.12, 0.14, 0.22, 0.14, WARM, FLAT);
    solid.box(P, w / 2 + 0.42, 2.4, -0.1, 0.2, 0.06, 0.2, L.metal);
  }
}

/** The top of a wall: three bands stepping out, with a row of small blocks under the top one. */
export function cornice(solid: Build, F: Frame, w: number, top: number, L: Look) {
  solid.box(F, 0, top + 0.1, -0.11, w + 0.16, 0.2, 0.22, L.stone);
  solid.box(F, 0, top + 0.31, -0.19, w + 0.34, 0.22, 0.38, L.pier);
  solid.box(F, 0, top + 0.5, -0.27, w + 0.5, 0.16, 0.54, L.stone);
  for (let x = -w / 2 + 0.12; x < w / 2; x += 0.4) solid.box(F, x, top + 0.13, -0.27, 0.2, 0.14, 0.1, L.stone);
}

/** A fire escape: a landing at every floor with a railing of thin bars, and a stair from each landing to the next. */
export function escape(solid: Build, F: Frame, x: number, bw: number, g: number, fh: number, floors: number, L: Look) {
  const wd = bw * 1.5;
  const dp = 0.95;
  for (let r = 0; r < floors; r++) {
    const P = sub(F, x, g + r * fh + fh * 0.16, -dp / 2 - 0.1);
    for (let k = 0; k < 6; k++) solid.box(P, 0, 0, -dp / 2 + ((k + 0.5) * dp) / 6, wd, 0.04, dp / 6 - 0.04, L.metal, FLAT);
    for (const y of [0.5, 0.95]) {
      solid.box(P, 0, y, -dp / 2, wd, 0.045, 0.045, L.metal, FLAT);
      for (const s of [-1, 1]) solid.box(P, (s * wd) / 2, y, 0, 0.045, 0.045, dp, L.metal, FLAT);
    }
    const n = Math.round(wd / 0.24);
    for (let k = 0; k <= n; k++) solid.box(P, -wd / 2 + (k * wd) / n, 0.48, -dp / 2, 0.03, 0.95, 0.03, L.metal, FLAT);
    for (const s of [-1, 1]) rod(solid, point(P, s * (wd / 2 - 0.1), 0, -dp / 2 + 0.05), point(P, s * (wd / 2 - 0.1), -0.6, dp / 2), 0.04, L.metal);
    if (r === floors - 1) break;
    const run = wd * 0.6;
    const dir = r % 2 ? -1 : 1;
    for (const z of [-0.16, 0.24]) rod(solid, point(P, (-dir * run) / 2, 0, z), point(P, (dir * run) / 2, fh, z), 0.05, L.metal);
    for (let k = 1; k < 10; k++) solid.box(P, dir * (-run / 2 + (k / 10) * run), (k / 10) * fh, 0.04, 0.2, 0.03, 0.4, L.metal, FLAT);
  }
  /* The ladder that drops to the street. */
  const P = sub(F, x - wd / 2 + 0.3, g + fh * 0.16, -dp - 0.05);
  for (const s of [-1, 1]) solid.box(P, s * 0.18, -1.2, 0, 0.035, 2.4, 0.035, L.metal, FLAT);
  for (let k = 0; k < 8; k++) solid.box(P, 0, -0.15 - k * 0.3, 0, 0.36, 0.03, 0.03, L.metal, FLAT);
}

export type Facade = { bays: number; floors: number; ground?: number; fh?: number; rate: number; seed: number; escape?: number; doors?: Door[]; arched?: boolean; accent: string };

/** The whole front of a building. F is on the wall's face at ground level, with x along the wall and z pointing into the building. */
export function facade(solid: Build, glow: Build, F: Frame, w: number, o: Facade, L: Look) {
  const g = o.ground ?? 3.4;
  const fh = o.fh ?? 2.7;
  const roll = dice(o.seed);
  const bw = w / o.bays;
  const top = g + o.floors * fh;
  /* The ground floor is faced in stone and stands on a darker plinth. */
  solid.box(F, 0, g / 2, -0.06, w, g, 0.12, L.stone, STONE);
  solid.box(F, 0, -0.1, -0.13, w + 0.1, 1, 0.26, L.dark, STONE);
  solid.box(F, 0, g - 0.07, -0.13, w + 0.1, 0.12, 0.26, L.pier);
  solid.box(F, 0, g + 0.1, -0.19, w + 0.24, 0.22, 0.38, L.stone);
  for (let i = 0; i < o.bays; i++) {
    const r = roll();
    opening(solid, glow, sub(F, -w / 2 + bw * (i + 0.5), 0, -0.12), bw, g, o.doors?.[i] ?? (r < 0.45 ? "shop" : r < 0.75 ? "gate" : "door"), L, Math.floor(roll() * 255), roll() < 0.6, o.accent);
  }
  /* Brick piers between the bays, each on a stone foot and under a stone bracket. */
  for (let i = 0; i <= o.bays; i++) {
    const x = -w / 2 + bw * i;
    solid.box(F, x, (g + 0.2 + top) / 2, -0.07, 0.38, top - g - 0.2, 0.14, L.pier, BRICK);
    solid.box(F, x, g + 0.36, -0.1, 0.46, 0.3, 0.2, L.stone);
    solid.box(F, x, top - 0.2, -0.17, 0.34, 0.62, 0.3, L.stone);
    solid.box(F, x, top - 0.58, -0.12, 0.26, 0.14, 0.2, L.stone);
  }
  const ww = bw * 0.5;
  const wh = fh * 0.62;
  for (let r = 0; r < o.floors; r++) {
    const y0 = g + r * fh;
    if (r) solid.box(F, 0, y0 + 0.1, -0.055, w, 0.1, 0.11, L.stone);
    for (let i = 0; i < o.bays; i++) {
      const x = -w / 2 + bw * (i + 0.5);
      const on = roll() < o.rate;
      pane(solid, glow, sub(F, x, y0 + fh * 0.24, 0), ww, wh, on, Math.floor(roll() * 255), L, !!o.arched && r === o.floors - 1);
      if (!on && roll() < 0.08) {
        /* An air conditioner in the window. */
        solid.box(F, x, y0 + fh * 0.24 + 0.2, -0.28, ww * 0.62, 0.36, 0.4, L.stone);
        solid.box(F, x, y0 + fh * 0.24 + 0.2, -0.49, ww * 0.5, 0.24, 0.02, L.metal, FLAT);
      }
    }
  }
  cornice(solid, F, w, top, L);
  if (o.escape !== undefined) escape(solid, F, -w / 2 + bw * (o.escape + 0.5), bw, g, fh, o.floors, L);
}

/** A wooden water tank on steel legs, as on any roof in New York. */
export function tank(solid: Build, T: Frame, L: Look, wood: string) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(T, a * 0.62, 0.9, b * 0.62, 0.1, 1.8, 0.1, L.metal);
  for (const s of [-1, 1]) {
    rod(solid, point(T, -0.62, 0.1, s * 0.62), point(T, 0.62, 1.7, s * 0.62), 0.05, L.metal);
    rod(solid, point(T, 0.62, 0.1, s * 0.62), point(T, -0.62, 1.7, s * 0.62), 0.05, L.metal);
    rod(solid, point(T, s * 0.62, 0.1, -0.62), point(T, s * 0.62, 1.7, 0.62), 0.05, L.metal);
  }
  solid.box(T, 0, 1.85, 0, 1.7, 0.1, 1.7, L.metal);
  drum(solid, T, 2.95, 0.95, 2.1, wood, PLANK);
  for (const y of [2.2, 2.95, 3.7]) drum(solid, T, y, 0.99, 0.07, L.metal);
  drum(solid, T, 4.1, 1.05, 0.14, L.dark);
  drum(solid, T, 4.3, 0.75, 0.26, L.dark);
  drum(solid, T, 4.55, 0.42, 0.26, L.dark);
  solid.box(T, 0, 4.85, 0, 0.1, 0.4, 0.1, L.metal);
  for (const s of [-1, 1]) solid.box(T, 1.02, 2, s * 0.14, 0.03, 4, 0.03, L.metal, FLAT);
  for (let k = 0; k < 12; k++) solid.box(T, 1.02, 0.3 + k * 0.32, 0, 0.03, 0.03, 0.28, L.metal, FLAT);
}

/** What is on a roof: a low wall round the edge, the stair's little house, vents, and often a water tank. */
export function rooftop(solid: Build, glow: Build, f: Frame, w: number, d: number, L: Look, seed: number, wood: string) {
  const roll = dice(seed);
  for (const s of [-1, 1]) {
    solid.box(f, 0, 0.3, s * (d / 2 - 0.12), w, 0.6, 0.24, L.wall, BRICK);
    solid.box(f, s * (w / 2 - 0.12), 0.3, 0, 0.24, 0.6, d, L.wall, BRICK);
    solid.box(f, 0, 0.64, s * (d / 2 - 0.12), w + 0.08, 0.08, 0.34, L.stone);
    solid.box(f, s * (w / 2 - 0.12), 0.64, 0, 0.34, 0.08, d + 0.08, L.stone);
  }
  const spot = (): [number, number] => [(roll() - 0.5) * (w - 4), (roll() - 0.5) * (d - 4)];
  if (roll() < 0.7) {
    const [x, z] = spot();
    tank(solid, sub(f, x, 0, z, roll()), L, wood);
  }
  const [bx, bz] = spot();
  solid.box(f, bx, 1.1, bz, 2.2, 2.2, 2.6, L.pier, BRICK);
  solid.box(f, bx, 2.26, bz, 2.5, 0.12, 2.9, L.stone);
  solid.box(f, bx - 0.3, 0.95, bz - 1.32, 0.8, 1.8, 0.05, L.dark);
  glow.box(f, bx + 0.6, 1.7, bz - 1.33, 0.16, 0.16, 0.06, WARM, FLAT);
  for (let k = 0; k < 5; k++) {
    const x = (roll() - 0.5) * (w - 2);
    const z = (roll() - 0.5) * (d - 2);
    if (k % 2) {
      solid.box(f, x, 0.45, z, 1.1, 0.7, 0.8, L.stone);
      solid.box(f, x, 0.82, z, 0.7, 0.06, 0.5, L.metal);
      for (const s of [-1, 1]) solid.box(f, x + s * 0.4, 0.05, z, 0.1, 0.1, 0.8, L.metal);
    } else {
      solid.box(f, x, 0.7, z, 0.3, 1.4, 0.3, L.metal);
      solid.box(f, x, 1.45, z, 0.46, 0.1, 0.46, L.metal);
    }
  }
  const [ax, az] = spot();
  solid.box(f, ax, 2, az, 0.05, 4, 0.05, L.metal, FLAT);
  for (const y of [2.6, 3.2, 3.7]) solid.box(f, ax, y, az, 0.7 - (y - 2.6) * 0.3, 0.03, 0.03, L.metal, FLAT);
}

/** A building with two faces worth looking at: its front, which looks back down the rail, and the side that faces the street. */
export function building(solid: Build, glow: Build, f: Frame, w: number, d: number, L: Look, o: Facade & { side: "left" | "right"; sideBays: number; sideEscape?: number; wood: string }) {
  const h = (o.ground ?? 3.4) + o.floors * (o.fh ?? 2.7);
  solid.box(f, 0, h / 2 - 0.4, 0, w, h + 0.8, d, L.wall, BRICK);
  facade(solid, glow, sub(f, 0, 0, -d / 2), w, o, L);
  const s = o.side === "left" ? -1 : 1;
  facade(solid, glow, sub(f, (s * w) / 2, 0, 0, -s * HALF), d, { ...o, bays: o.sideBays, seed: o.seed + 5, escape: o.sideEscape, doors: undefined }, L);
  rooftop(solid, glow, sub(f, 0, h, 0), w, d, L, o.seed + 9, o.wood);
}

/** A taller building further back: brick, rows of windows with sills, a cornice and a tank. It is there to give the street something behind it. */
export function slab(solid: Build, glow: Build, f: Frame, w: number, h: number, d: number, L: Look, seed: number, rate: number, wood: string) {
  solid.box(f, 0, h / 2 - 0.4, 0, w, h + 0.8, d, L.wall, BRICK);
  const roll = dice(seed);
  const faces: [Frame, number][] = [[sub(f, 0, 0, -d / 2), w], [sub(f, -w / 2, 0, 0, HALF), d], [sub(f, w / 2, 0, 0, -HALF), d]];
  for (const [F, span] of faces) {
    const cols = Math.round(span / 2.2);
    const rows = Math.round((h - 2) / 2.7);
    for (let r = 0; r < rows; r++) {
      solid.box(F, 0, 1.6 + r * 2.7, -0.05, span, 0.1, 0.1, L.stone);
      for (let c = 0; c < cols; c++) {
        const on = roll() < rate;
        const x = -span / 2 + (span * (c + 0.5)) / cols;
        (on ? glow : solid).box(F, x, 2.7 + r * 2.7, -0.03, 1.05, 1.55, 0.06, on ? WARM : L.dark, GLASS, Math.floor(roll() * 255));
        solid.box(F, x, 1.88 + r * 2.7, -0.1, 1.3, 0.1, 0.2, L.stone);
        solid.box(F, x, 2.7 + r * 2.7, -0.07, 0.05, 1.55, 0.05, L.metal, FLAT);
      }
    }
    cornice(solid, F, span, h, L);
  }
  if (roll() < 0.8) tank(solid, sub(f, (roll() - 0.5) * (w - 4), h, (roll() - 0.5) * (d - 4), roll()), L, wood);
}

/** A wall with an arched opening in it, R wide at its widest and springing from `spring` above the ground. */
export function archwall(solid: Build, f: Frame, z: number, w: number, h: number, t: number, R: number, spring: number, wall: string, kind: number) {
  for (const s of [-1, 1]) solid.box(f, s * (w / 4 + R / 2), h / 2, z, w / 2 - R, h, t, wall, kind);
  const n = 14;
  for (let k = 1; k < n; k++) {
    const y0 = (k / n) * R;
    const half = Math.sqrt(R * R - y0 * y0);
    for (const s of [-1, 1]) solid.box(f, (s * (half + R)) / 2, spring + y0 + R / n / 2, z, R - half, R / n, t, wall, kind);
  }
  solid.box(f, 0, (spring + R + h) / 2, z, R * 2, h - spring - R, t, wall, kind);
}

/** The stones of an arch: a ring of them over the opening with a proud keystone, and a pier of big blocks to each side for it to spring from. F is on the wall's face with z pointing into the wall. */
export function archring(solid: Build, F: Frame, zc: number, R: number, spring: number, depth: number, L: Look, n: number, kind = STONE) {
  const t = 0.75;
  const rm = R + t / 2 - 0.02;
  const alt = mix(L.stone, L.dark, 0.2);
  for (let i = 0; i < n; i++) {
    const phi = ((i + 0.5) / n) * Math.PI;
    const key = i === (n - 1) / 2;
    const proud = key ? 0.34 : i % 2 ? 0.1 : 0;
    const S = tilt(F, rm * Math.cos(phi), spring + rm * Math.sin(phi), zc - proud / 2, phi - HALF);
    solid.box(S, 0, key ? 0.2 : 0, 0, (Math.PI * (rm + 0.25)) / n, key ? t + 0.4 : t, depth + proud, key ? CREAM : i % 2 ? L.stone : alt, kind);
  }
  const rows = Math.max(3, Math.round(spring / 0.55));
  for (const s of [-1, 1]) {
    for (let k = 0; k < rows; k++) {
      const wide = k % 2 ? 0.95 : 0.78;
      solid.box(F, s * (R + wide / 2 - 0.02), ((k + 0.5) * spring) / rows, zc - (k % 2 ? 0.05 : 0), wide, spring / rows - 0.03, depth + (k % 2 ? 0.1 : 0), k % 2 ? L.stone : alt, kind);
    }
    solid.box(F, s * (R + 0.42), spring, zc - 0.06, 1.1, 0.22, depth + 0.24, CREAM);
    solid.box(F, s * (R + 0.42), 0.2, zc - 0.08, 1.12, 0.4, depth + 0.3, L.dark, kind);
  }
}

/** A sign board in a frame with a row of bulbs round it. The patch is the middle of its face, looking back down the rail. */
export function marquee(solid: Build, glow: Build, f: Frame, w: number, h: number, edge: string, face = CREAM) {
  solid.box(f, 0, 0, 0.14, w + 0.5, h + 0.5, 0.3, edge);
  solid.box(f, 0, 0, -0.02, w, h, 0.06, face, FLAT);
  for (const s of [-1, 1]) {
    solid.box(f, 0, s * (h / 2 + 0.31), 0.1, w + 0.74, 0.12, 0.42, INK);
    solid.box(f, s * (w / 2 + 0.31), 0, 0.1, 0.12, h + 0.74, 0.42, INK);
  }
  const nx = Math.round((w + 0.25) / 0.38);
  const ny = Math.round((h + 0.25) / 0.38);
  for (let k = 0; k <= nx; k++) for (const s of [-1, 1]) glow.box(f, -(w + 0.25) / 2 + (k * (w + 0.25)) / nx, s * (h / 2 + 0.125), -0.04, 0.1, 0.1, 0.08, WARM, FLAT);
  for (let k = 1; k < ny; k++) for (const s of [-1, 1]) glow.box(f, s * (w / 2 + 0.125), -(h + 0.25) / 2 + (k * (h + 0.25)) / ny, -0.04, 0.1, 0.1, 0.08, WARM, FLAT);
}

/** A sign board beside the rail: a cream face in a molded frame, on two braced legs that stand in the water, with a walkway under it. The patch is the middle of the face. */
export function board(b: Build, f: Frame, w: number, h: number, edge: string, legs: string | null) {
  b.box(f, 0, 0, 0.2, w, h, 0.3, CREAM, FLAT);
  for (const s of [-1, 1]) {
    b.box(f, 0, s * (h / 2 + 0.11), 0.15, w + 0.44, 0.22, 0.5, edge);
    b.box(f, s * (w / 2 + 0.11), 0, 0.15, 0.22, h, 0.5, edge);
    b.box(f, 0, s * (h / 2 + 0.26), 0.12, w + 0.6, 0.08, 0.6, edge);
    if (!legs) continue;
    b.pile(f, s * (w / 2 - 0.7), 0.6, 0.34, 0.34, -h / 2 - 0.2, legs);
    b.box(f, s * (w / 2 - 0.7), 0, 0.5, 0.2, h * 0.9, 0.2, legs);
  }
  if (!legs) return;
  /* Bracing behind, and the walkway a painter would stand on. */
  for (let k = 0; k < 3; k++) b.box(f, 0, -h / 2 + (h * (k + 0.5)) / 3, 0.44, w - 1, 0.12, 0.12, legs);
  rod(b, point(f, -(w / 2 - 0.7), -h / 2 - 0.4, 0.6), point(f, w / 2 - 0.7, -h / 2 - 2.6, 0.6), 0.1, legs);
  rod(b, point(f, w / 2 - 0.7, -h / 2 - 0.4, 0.6), point(f, -(w / 2 - 0.7), -h / 2 - 2.6, 0.6), 0.1, legs);
  b.box(f, 0, -h / 2 - 0.42, -0.3, w + 0.3, 0.07, 0.6, legs, FLAT);
  b.box(f, 0, -h / 2 + 0.2, -0.58, w + 0.3, 0.04, 0.04, legs, FLAT);
  const n = Math.round(w / 0.7);
  for (let k = 0; k <= n; k++) b.box(f, -(w + 0.3) / 2 + (k * (w + 0.3)) / n, -h / 2 - 0.1, -0.58, 0.04, 0.64, 0.04, legs, FLAT);
}

/** A stretch of wooden pier: planks on beams, on piles braced against each other, with a curb along both edges. */
export function deck(solid: Build, f: Frame, w: number, len: number, plank: string, dark: string, piles: boolean) {
  solid.box(f, 0, -0.08, 0, w, 0.16, len + 0.02, plank, PLANK);
  for (const x of [-w / 2 + 0.3, 0, w / 2 - 0.3]) solid.box(f, x, -0.32, 0, 0.26, 0.32, len + 0.02, dark);
  for (const s of [-1, 1]) solid.box(f, s * (w / 2 - 0.1), 0.08, 0, 0.2, 0.18, len + 0.02, dark);
  if (!piles) return;
  for (const s of [-1, 1]) {
    solid.pile(f, s * (w / 2 - 0.3), 0, 0.34, 0.34, -0.3, dark);
    solid.box(f, s * (w / 2 - 0.3), 0.3, 0, 0.42, 0.1, 0.42, dark);
  }
  solid.box(f, 0, -0.62, 0, w - 0.3, 0.26, 0.3, dark);
  rod(solid, point(f, -(w / 2 - 0.3), -0.8, 0), point(f, w / 2 - 0.3, -3.6, 0), 0.14, dark);
  rod(solid, point(f, w / 2 - 0.3, -0.8, 0), point(f, -(w / 2 - 0.3), -3.6, 0), 0.14, dark);
}

/** How wide and tall the opening is that the rail and the camera pass through, measured from the rail. */
