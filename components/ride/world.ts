import * as THREE from "three";
import { along, center, ringAt, RINGS, stops, UP, WATER } from "@/lib/ride";
import { BANNER } from "./signs";
import { BRICK, Build, COBBLE, dice, FLAT, frame, GLASS, ICE, mix, PLANK, point, ramp, Sheets, STONE, sub, tilt, type Frame } from "./kit";

/**
 * The places the rail goes through, one per stop. Each stands for something true:
 * the desk and the 29 slabs of code are Cinch, the 28 lamps are MetaOrtho's 28
 * biomarkers, the street is Dumbo, where the agent work happens, and so on.
 * Each place uses its own level's four colors plus cream and ink. Brick, steel
 * and ice are tints of those, never a new hue.
 * Everything is built the way the real thing is: a window has a sill, a lintel,
 * a frame and bars, a cornice has its row of small blocks, an arch has its stones.
 * Distances are in units along the rail from the stop's resting point.
 */

export const CREAM = "#e9dcc0";
export const INK = "#0b0a1c";
/** A lit window or lamp. */
export const WARM = "#ffe7ae";
/** How far below the middle of the marble the ground lies, just under the rail's ties. */
export const G = -0.85;
const HALF = Math.PI / 2;

/** Where a sign lies in the world: its middle, which way is right and up, its size, and the stretch of rail it shows on. */
export type Plane = { at: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; w: number; h: number; from: number; to: number };
const plane = (f: Frame, w: number, h: number, from = -1, to = 2): Plane => ({ at: f.o.clone(), x: f.x.clone(), y: f.y.clone(), w, h, from, to });

/** The colors one building is made from. */
type Look = { wall: string; pier: string; stone: string; dark: string; metal: string };

/** A straight bar between two points: a wire, a brace, a rail. */
function rod(b: Build, p: THREE.Vector3, q: THREE.Vector3, t: number, color: string, kind = FLAT) {
  const x = q.clone().sub(p);
  const len = x.length();
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, UP);
  if (z.lengthSq() < 1e-6) z.set(0, 0, 1);
  z.normalize();
  b.box({ o: p.clone().add(q).multiplyScalar(0.5), x, y: new THREE.Vector3().crossVectors(z, x), z }, 0, 0, 0, len, t, t, color, kind);
}

/** An eight-sided drum, made of four slabs through one middle. */
function drum(b: Build, f: Frame, y: number, r: number, h: number, color: string, kind = FLAT) {
  for (let k = 0; k < 4; k++) b.box(sub(f, 0, 0, 0, (k * Math.PI) / 4), 0, y, 0, r * 2, h, r * 0.83, color, kind);
}

/** A lantern: a light in a small cage with a cap. */
function lantern(solid: Build, glow: Build, f: Frame, y: number, s = 1) {
  glow.box(f, 0, y, 0, 0.2 * s, 0.26 * s, 0.2 * s, WARM, FLAT);
  solid.box(f, 0, y + 0.19 * s, 0, 0.36 * s, 0.07 * s, 0.36 * s, INK);
  solid.box(f, 0, y + 0.27 * s, 0, 0.16 * s, 0.1 * s, 0.16 * s, INK);
  solid.box(f, 0, y - 0.17 * s, 0, 0.28 * s, 0.05 * s, 0.28 * s, INK);
  for (const a of [-1, 1]) for (const c of [-1, 1]) solid.box(f, a * 0.12 * s, y, c * 0.12 * s, 0.025 * s, 0.3 * s, 0.025 * s, INK, FLAT);
}

/** A street lamp. Its arm reaches toward the patch's left. */
function streetlamp(solid: Build, glow: Build, f: Frame, post: string) {
  solid.box(f, 0, 0.25, 0, 0.34, 0.5, 0.34, post);
  solid.box(f, 0, 0.56, 0, 0.24, 0.12, 0.24, post);
  solid.box(f, 0, 2.3, 0, 0.11, 3.4, 0.11, post);
  solid.box(f, 0, 4.02, 0, 0.2, 0.1, 0.2, post);
  solid.box(f, -0.35, 4.15, 0, 0.8, 0.07, 0.07, post);
  rod(solid, point(f, 0, 3.6, 0), point(f, -0.5, 4.12, 0), 0.05, post);
  lantern(solid, glow, sub(f, -0.7, 0, 0), 3.86);
}

/** A wooden crate with a band round the top and bottom. */
function crate(b: Build, f: Frame, x: number, y: number, z: number, s: number, color: string, band: string) {
  b.box(f, x, y + s / 2, z, s, s, s, color, PLANK);
  for (const e of [-1, 1]) b.box(f, x, y + s / 2 + e * (s / 2 - 0.06), z, s + 0.05, 0.1, s + 0.05, band);
}

/** A string of bulbs hung between two points. */
function bulbs(solid: Build, glow: Build, a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number, wire: string) {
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
function pane(solid: Build, glow: Build, P: Frame, ww: number, wh: number, on: boolean, seed: number, L: Look, arched: boolean) {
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

type Door = "shop" | "gate" | "door" | "wall";

/** What stands in one bay of the ground floor: a shop window under an awning, a roll-up door with two posts to guard it, or a front door with a step and a lamp. */
function opening(solid: Build, glow: Build, P: Frame, bw: number, g: number, kind: Door, L: Look, seed: number, on: boolean, accent: string) {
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
function cornice(solid: Build, F: Frame, w: number, top: number, L: Look) {
  solid.box(F, 0, top + 0.1, -0.11, w + 0.16, 0.2, 0.22, L.stone);
  solid.box(F, 0, top + 0.31, -0.19, w + 0.34, 0.22, 0.38, L.pier);
  solid.box(F, 0, top + 0.5, -0.27, w + 0.5, 0.16, 0.54, L.stone);
  for (let x = -w / 2 + 0.12; x < w / 2; x += 0.4) solid.box(F, x, top + 0.13, -0.27, 0.2, 0.14, 0.1, L.stone);
}

/** A fire escape: a landing at every floor with a railing of thin bars, and a stair from each landing to the next. */
function escape(solid: Build, F: Frame, x: number, bw: number, g: number, fh: number, floors: number, L: Look) {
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

type Facade = { bays: number; floors: number; ground?: number; fh?: number; rate: number; seed: number; escape?: number; doors?: Door[]; arched?: boolean; accent: string };

/** The whole front of a building. F is on the wall's face at ground level, with x along the wall and z pointing into the building. */
function facade(solid: Build, glow: Build, F: Frame, w: number, o: Facade, L: Look) {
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
function tank(solid: Build, T: Frame, L: Look, wood: string) {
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
function rooftop(solid: Build, glow: Build, f: Frame, w: number, d: number, L: Look, seed: number, wood: string) {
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
function building(solid: Build, glow: Build, f: Frame, w: number, d: number, L: Look, o: Facade & { side: "left" | "right"; sideBays: number; sideEscape?: number; wood: string }) {
  const h = (o.ground ?? 3.4) + o.floors * (o.fh ?? 2.7);
  solid.box(f, 0, h / 2 - 0.4, 0, w, h + 0.8, d, L.wall, BRICK);
  facade(solid, glow, sub(f, 0, 0, -d / 2), w, o, L);
  const s = o.side === "left" ? -1 : 1;
  facade(solid, glow, sub(f, (s * w) / 2, 0, 0, -s * HALF), d, { ...o, bays: o.sideBays, seed: o.seed + 5, escape: o.sideEscape, doors: undefined }, L);
  rooftop(solid, glow, sub(f, 0, h, 0), w, d, L, o.seed + 9, o.wood);
}

/** A taller building further back: brick, rows of windows with sills, a cornice and a tank. It is there to give the street something behind it. */
function slab(solid: Build, glow: Build, f: Frame, w: number, h: number, d: number, L: Look, seed: number, rate: number, wood: string) {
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
function archwall(solid: Build, f: Frame, z: number, w: number, h: number, t: number, R: number, spring: number, wall: string, kind: number) {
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
function archring(solid: Build, F: Frame, zc: number, R: number, spring: number, depth: number, L: Look, n: number, kind = STONE) {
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
function marquee(solid: Build, glow: Build, f: Frame, w: number, h: number, edge: string, face = CREAM) {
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
function board(b: Build, f: Frame, w: number, h: number, edge: string, legs: string | null) {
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
function deck(solid: Build, f: Frame, w: number, len: number, plank: string, dark: string, piles: boolean) {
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
/** Cinch: the desk it was written at, 29 slabs of code for its 290,000 lines, and the store it ships to, with a phone for a sign. Nothing here stands in the camera's way but one wide gate. */
function cinch(solid: Build, glow: Build, screens: Sheets, planes: Record<string, Plane>) {
  const c = stops[1]!;
  const floor = mix(c.deep, c.horizon, 0.36);
  const dark = mix(c.deep, c.horizon, 0.14);
  const steel = mix(c.deep, c.horizon, 0.26);
  const lip = mix(c.deep, c.horizon, 0.42);
  const stone = mix(c.horizon, CREAM, 0.3);
  const wine = mix(c.top, c.horizon, 0.16);
  const wood = mix(c.top, c.horizon, 0.5);
  const glass = mix(c.deep, "#000000", 0.3);
  const green = mix(c.deep, c.horizon, 0.5);

  /* The floor: stone on steel beams, on braced piles down to the water. */
  for (let d = 6; d < 58; d += 4) {
    const f = frame(along(1, d + 2), 0, G);
    const odd = (d / 2) % 4 === 3 ? 0.006 : 0;
    solid.box(f, 0, -0.14 - odd, 0, 14, 0.28, 4.12, floor, STONE);
    for (const e of [-1, 1]) solid.box(f, e * 6.9, 0.06, 0, 0.3, 0.42, 4.12, dark);
    for (const x of [-5.6, 0, 5.6]) solid.box(f, x, -0.52, 0, 0.3, 0.48, 4.12, steel);
    if ((d - 6) % 8 !== 0) continue;
    for (const e of [-1, 1]) solid.pile(f, e * 5.6, 0, 0.5, 0.5, -0.76, steel);
    solid.box(f, 0, -0.9, 0, 11.6, 0.3, 0.36, steel);
    rod(solid, point(f, -5.6, -1.2, 0), point(f, 5.6, -6, 0), 0.16, steel);
    rod(solid, point(f, 5.6, -1.2, 0), point(f, -5.6, -6, 0), 0.16, steel);
  }

  /* The desk. One desk and one chair, because one person wrote all of it. */
  const s = frame(along(1, 12), 4.3, G, 0.4);
  solid.box(s, 0, 0.03, -0.3, 4.8, 0.05, 4, wine, FLAT);
  solid.box(s, 0, 0.035, -0.3, 4.2, 0.05, 3.4, mix(wine, c.horizon, 0.25), FLAT);
  solid.box(s, 0, 1.02, 0.5, 3.7, 0.12, 1.5, wood, PLANK);
  for (const [x, z] of [[-1.7, -0.1], [1.7, -0.1], [-1.7, 1.1], [1.7, 1.1]] as const) solid.box(s, x, 0.5, z, 0.12, 0.96, 0.12, dark);
  solid.box(s, 1.25, 0.56, 0.5, 0.86, 0.8, 1.3, steel);
  for (const y of [0.34, 0.6, 0.86]) solid.box(s, 1.25, y, -0.16, 0.5, 0.04, 0.04, lip);
  /* Two screens, the second one turned on its end, the way people who read a lot of code keep one. */
  solid.box(s, -0.35, 2.12, 0.86, 2.6, 1.56, 0.12, glass, FLAT);
  screens.sheet(s, -0.35, 2.12, 0.79, 2.42, 1.38, 5.3);
  solid.box(s, -0.35, 1.26, 0.92, 0.16, 0.36, 0.12, dark);
  solid.box(s, -0.35, 1.1, 0.86, 0.9, 0.05, 0.5, dark);
  solid.box(s, 1.36, 2.08, 0.78, 1.04, 1.76, 0.1, glass, FLAT);
  screens.sheet(s, 1.36, 2.08, 0.72, 0.9, 1.62, 6.1);
  solid.box(s, 1.36, 1.16, 0.84, 0.14, 0.2, 0.1, dark);
  solid.box(s, 1.36, 1.1, 0.8, 0.6, 0.05, 0.4, dark);
  /* A keyboard, a mouse, a mug, a phone face down, and a lamp. */
  solid.box(s, -0.35, 1.1, 0.12, 1.3, 0.05, 0.42, dark, FLAT);
  for (let k = 0; k < 4; k++) solid.box(s, -0.35, 1.13, -0.03 + k * 0.1, 1.18, 0.02, 0.07, lip, FLAT);
  solid.box(s, 0.62, 1.1, 0.12, 0.2, 0.06, 0.3, lip, FLAT);
  solid.box(s, -1.5, 1.22, 0.1, 0.22, 0.28, 0.22, CREAM, FLAT);
  solid.box(s, -1.34, 1.22, 0.1, 0.1, 0.16, 0.05, CREAM, FLAT);
  solid.box(s, 1.2, 1.1, 0.05, 0.3, 0.04, 0.56, dark, FLAT);
  solid.box(s, -1.55, 1.1, 0.95, 0.4, 0.05, 0.4, dark);
  rod(solid, point(s, -1.55, 1.1, 0.95), point(s, -1.55, 2.3, 0.95), 0.07, dark);
  rod(solid, point(s, -1.55, 2.3, 0.95), point(s, -1.0, 2.62, 0.6), 0.07, dark);
  solid.box(s, -0.95, 2.6, 0.56, 0.56, 0.1, 0.34, dark);
  glow.box(s, -0.95, 2.53, 0.56, 0.46, 0.04, 0.26, WARM, FLAT);
  /* The chair, pushed back a little, on five feet. */
  solid.box(s, -0.35, 0.64, -0.85, 1, 0.14, 1, wine);
  solid.box(s, -0.35, 1.3, -1.32, 1, 1.1, 0.14, wine);
  solid.box(s, -0.35, 0.36, -0.85, 0.12, 0.44, 0.12, dark);
  for (let k = 0; k < 5; k++) rod(solid, point(s, -0.35, 0.14, -0.85), point(s, -0.35 + Math.sin(k * 1.257) * 0.55, 0.06, -0.85 + Math.cos(k * 1.257) * 0.55), 0.08, dark);
  for (const e of [-1, 1]) solid.box(s, -0.35 + e * 0.56, 0.92, -0.9, 0.08, 0.06, 0.6, dark);
  /* A plant, and the boxes the first phones came in. */
  solid.box(s, -2.1, 0.3, 1.2, 0.56, 0.6, 0.56, stone);
  for (const [x, y, z, w] of [[0, 0.9, 0, 0.5], [-0.2, 1.2, 0.1, 0.36], [0.2, 1.15, -0.12, 0.34], [0, 1.5, 0, 0.26]] as const) solid.box(s, -2.1 + x, y, 1.2 + z, w, 0.44, w, green);
  crate(solid, s, 2.1, 0, 1.4, 0.8, lip, dark);
  crate(solid, s, 2.05, 0.8, 1.45, 0.55, stone, dark);

  /* The code. 29 slabs, 10,000 lines on each, turned like blinds so they face whoever rides in. */
  for (let i = 0; i < 29; i++) {
    const left = i % 2 === 0;
    const f = frame(along(1, 18 + Math.floor(i / 2) * 1.62), left ? -4.9 : 4.9, G, left ? -0.55 : 0.55);
    solid.box(f, 0, 0.17, 0, 1.6, 0.34, 0.76, steel);
    solid.box(f, 0, 2.94, 0, 1.3, 5.2, 0.24, glass, FLAT);
    screens.sheet(f, 0, 2.94, -0.13, 1.12, 4.9, 7 + i * 0.37);
    for (const e of [-1, 1]) solid.box(f, e * 0.69, 2.94, 0, 0.08, 5.2, 0.32, lip);
    solid.box(f, 0, 5.6, 0, 1.46, 0.12, 0.36, lip);
    glow.box(f, 0, 5.7, 0, 0.6, 0.07, 0.12, c.accent, FLAT);
    /* The cable from each one runs along the floor to the next. */
    solid.box(f, left ? 0.9 : -0.9, 0.04, 0.3, 0.1, 0.06, 1.7, dark, FLAT);
  }

  /* The store: two stone piers and a deep lintel. The rail goes in under it and the app is out. */
  const f = frame(along(1, 48), 0, G);
  for (const e of [-1, 1]) {
    solid.box(f, e * 4.5, 0.22, 0, 2.5, 0.44, 4.1, dark);
    solid.box(f, e * 4.5, 3.2, 0, 2, 5.6, 3.6, stone, STONE);
    solid.box(f, e * 4.5, 6.1, 0, 2.4, 0.26, 4, stone);
    /* A shop window in each pier, lit, with something on a shelf. */
    solid.box(f, e * 4.5, 2.9, -1.82, 1.3, 2.6, 0.1, dark);
    glow.box(f, e * 4.5, 2.9, -1.86, 1.1, 2.4, 0.06, WARM, GLASS, 3 + e);
    lantern(solid, glow, sub(f, e * 3.2, 0, -1.95), 4.4, 0.9);
    solid.box(f, e * 3.2, 5.3, -1.9, 0.08, 0.08, 0.3, dark);
  }
  solid.box(f, 0, 6.85, 0, 11.4, 1.24, 3.8, dark);
  solid.box(f, 0, 7.58, 0, 11.9, 0.22, 4.2, stone);
  for (let k = 0; k < 19; k++) solid.box(f, -5.4 + k * 0.6, 7.38, -2, 0.3, 0.18, 0.2, stone);
  glow.box(f, 0, 6.2, 0, 6, 0.06, 2.6, WARM, FLAT);
  marquee(solid, glow, sub(f, 0, 6.85, -1.96), 5.6, 1.0, lip);
  planes.appstore = plane(sub(f, 0, 6.85, -2.04), 5.2, 0.8, along(1, -30), along(1, 47.5));

  /* The phone stands on the store like the sign over a cinema. It is a plain slab with a grid of app tiles and shows no maker's details, on purpose. */
  const [x0, x1, y0, y1] = [-3.9, 3.9, 8.1, 21.6];
  const shell = mix(c.deep, c.horizon, 0.2);
  glow.box(f, 0, (y0 + y1) / 2, 0.1, x1 - x0, y1 - y0, 0.4, glass, FLAT);
  for (const y of [y0 - 0.3, y1 + 0.3]) solid.box(f, 0, y, 0, x1 - x0 + 1.2, 0.6, 0.8, shell);
  for (const x of [x0 - 0.3, x1 + 0.3]) solid.box(f, x, (y0 + y1) / 2, 0, 0.6, y1 - y0, 0.8, shell);
  for (const y of [17.6, 16.1]) solid.box(f, x1 + 0.66, y, 0, 0.14, 1.1, 0.34, lip);
  solid.box(f, x0 - 0.66, 17, 0, 0.14, 1.7, 0.34, lip);
  solid.box(f, 0, y1 - 0.5, -0.12, 1.6, 0.16, 0.06, INK, FLAT);
  for (const e of [-1, 1]) {
    solid.box(f, e * 2.6, 7.75, 0.2, 0.7, 0.12, 1.4, steel);
    rod(solid, point(f, e * 2.6, 7.7, 1.7), point(f, e * 2.6, 14, 0.5), 0.2, steel);
  }
  const tiles = [mix(c.top, c.horizon, 0.25), mix(c.top, c.horizon, 0.55), mix(c.deep, c.horizon, 0.45), mix(c.top, c.accent, 0.4), mix(c.deep, c.horizon, 0.7)];
  const roll = dice(11);
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 4; col++) {
      const x = (col - 1.5) * 1.8;
      const y = y1 - 1.75 - r * 1.8;
      const own = r === 1 && col === 2;
      const tint = tiles[Math.floor(roll() * tiles.length)]!;
      glow.box(f, x, y, -0.14, 1.45, 1.45, 0.1, own ? CREAM : tint, FLAT);
      if (own) planes["cinch-tile"] = plane(sub(f, x, y, -0.2), 1.45, 1.45, center(1) - 0.05, along(1, 47.5));
      else {
        /* Each tile has some plain shape on it, the way an app icon does. */
        const k = Math.floor(roll() * 3);
        const light = mix(tint, CREAM, 0.5);
        if (k === 0) glow.box(f, x, y, -0.2, 0.7, 0.7, 0.03, light, FLAT);
        else if (k === 1) for (const e of [-1, 0, 1]) glow.box(f, x, y + e * 0.34, -0.2, 0.9 - Math.abs(e) * 0.25, 0.14, 0.03, light, FLAT);
        else for (const e of [-1, 1]) glow.box(f, x + e * 0.26, y - e * 0.1, -0.2, 0.34, 0.7, 0.03, light, FLAT);
      }
    }
  }
}

function metaortho(solid: Build, lamps: { at: THREE.Vector3; u: number }[]) {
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

/** Dumbo, Brooklyn: a cobbled street between brick warehouses, the office at the end of it, and the Manhattan Bridge behind. */
function dumbo(solid: Build, glow: Build, planes: Record<string, Plane>) {
  const c = stops[3]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(3, d), out, lift, turn);
  const stone = mix(c.deep, c.horizon, 0.2);
  const cobble = mix(c.deep, c.horizon, 0.16);
  const shade = mix(c.deep, c.top, 0.5);
  const pale = mix(c.horizon, CREAM, 0.42);
  const metal = mix(c.deep, INK, 0.45);
  const wood = mix(c.deep, c.accent, 0.45);
  const looks: Look[] = [
    { wall: mix(c.top, c.horizon, 0.2), pier: mix(c.top, c.horizon, 0.3), stone: pale, dark: shade, metal },
    { wall: mix(c.deep, c.accent, 0.3), pier: mix(c.deep, c.accent, 0.4), stone: mix(c.accent, CREAM, 0.3), dark: shade, metal },
    { wall: mix(c.top, c.accent, 0.18), pier: mix(c.top, c.accent, 0.28), stone: pale, dark: shade, metal },
  ];

  /* The ground steps down with the rail, and each step stands in the water as a sea wall. A cobbled road runs down the middle, between two stone sidewalks. */
  for (let d = -8; d < 46; d += 4) {
    const f = at(d + 2);
    const inside = d >= 26 && d < 40;
    solid.pile(f, 0, 0, 60, 4.02, G - (inside ? 0.6 : 0.3), stone, STONE);
    if (inside) continue;
    solid.box(f, 0, G - 0.15, 0, 7.4, 0.3, 4.02, cobble, COBBLE);
    for (const s of [-1, 1]) {
      solid.box(f, s * 4.6, G - 0.07, 0, 1.8, 0.46, 4.02, mix(stone, CREAM, 0.14), STONE);
      solid.box(f, s * 3.66, G - 0.06, 0, 0.16, 0.5, 4.02, pale, FLAT);
    }
  }
  /* The wall facing the river has a row of arches, like the old stores on the waterfront. */
  const face = at(-8);
  solid.box(face, 0, G - 1.5, -0.06, 60.4, 0.4, 0.3, pale);
  for (let i = -3; i <= 3; i++) {
    solid.box(face, i * 8, G - 6, -0.05, 4, 5, 0.3, shade, FLAT);
    solid.box(face, i * 8, G - 3.1, -0.05, 2.6, 0.8, 0.3, shade, FLAT);
    solid.box(face, i * 8, G - 2.55, -0.1, 0.7, 0.5, 0.3, pale);
  }
  /* A crossing painted on the cobbles where the street begins. */
  for (let k = 0; k < 7; k++) solid.box(at(-6), -3 + k, G + 0.006, 0, 0.5, 0.012, 2.2, CREAM, FLAT);

  const row: [number, number, number, number, number][] = [
    [-3, -10.3, 3, 10, 0],
    [8, -10.3, 4, 11, 1],
    [19.5, -10.3, 3, 12, 2],
    [-2.5, 10.3, 3, 11, 1],
    [8.5, 10.3, 4, 11, 2],
    [20, 10.3, 2, 12, 0],
  ];
  row.forEach(([d, out, floors, deep, look], i) =>
    building(solid, glow, at(d, out, G), 9.6, deep, looks[look]!, {
      bays: 4,
      sideBays: 4,
      floors,
      rate: 0.34,
      seed: 31 + i * 7,
      side: out < 0 ? "right" : "left",
      escape: i === 0 || i === 3 ? 1 : undefined,
      sideEscape: i === 1 || i === 4 ? 1 : undefined,
      arched: i % 2 === 0,
      accent: c.accent,
      wood,
    }),
  );
  /* Taller buildings a block back on both sides. */
  const back: [number, number, number, number][] = [[-1, -22.5, 13, 19], [12.5, -23, 14, 25.5], [2, 22.5, 13, 22], [15.5, 23, 14, 17.5], [27, -22.5, 12, 21], [28, 22.5, 12, 24.5]];
  back.forEach(([d, out, w, h], i) => slab(solid, glow, at(d, out, G), w, h, 11, looks[i % 3]!, 60 + i, 0.3, wood));

  /* The street itself: lamps, a hydrant, crates by the loading doors, bins, and strings of bulbs from one side to the other. */
  for (const [d, s] of [[1, 1], [11, -1], [21, 1], [-6, -1]] as const) streetlamp(solid, glow, at(d, s * 4.25, G + 0.16, s > 0 ? 0 : Math.PI), metal);
  const hyd = at(5, -4.1, G + 0.16);
  solid.box(hyd, 0, 0.3, 0, 0.22, 0.6, 0.22, c.accent);
  solid.box(hyd, 0, 0.64, 0, 0.28, 0.08, 0.28, c.accent);
  solid.box(hyd, 0, 0.74, 0, 0.14, 0.12, 0.14, c.accent);
  for (const s of [-1, 1]) solid.box(hyd, s * 0.16, 0.42, 0, 0.1, 0.12, 0.12, pale);
  const yard = at(15, 4.6, G + 0.16);
  crate(solid, yard, 0.2, 0, 0, 0.8, wood, metal);
  crate(solid, yard, 0.3, 0.8, 0.1, 0.6, mix(wood, CREAM, 0.2), metal);
  crate(solid, yard, 0.1, 0, 1, 0.7, wood, metal);
  for (const [d, s] of [[-1, 1], [9, -1], [18, -1]] as const) {
    const bin = at(d, s * 4.7, G + 0.16);
    drum(solid, bin, 0.45, 0.3, 0.9, metal);
    drum(solid, bin, 0.92, 0.33, 0.06, shade);
  }
  /* A bench, and two planters with something growing in them. */
  const bench = at(13, -4.9, G + 0.16);
  solid.box(bench, 0, 0.45, 0, 0.5, 0.07, 1.8, wood, PLANK);
  solid.box(bench, -0.24, 0.8, 0, 0.06, 0.5, 1.8, wood, PLANK);
  for (const z of [-0.8, 0.8]) solid.box(bench, 0, 0.22, z, 0.44, 0.44, 0.07, metal);
  for (const [d, s] of [[3, 1], [23, -1]] as const) {
    const pot = at(d, s * 4.9, G + 0.16);
    solid.box(pot, 0, 0.3, 0, 0.8, 0.6, 0.8, pale, STONE);
    const leaf = dice(d + 40);
    for (let k = 0; k < 9; k++) solid.box(sub(pot, 0, 0, 0, leaf() * 3), (leaf() - 0.5) * 0.5, 0.75 + leaf() * 0.7, (leaf() - 0.5) * 0.5, 0.36, 0.3, 0.36, mix(c.accent, c.horizon, leaf() * 0.6), FLAT);
  }
  for (const [d, y] of [[3, 7.2], [10, 8.2], [17, 7.6]] as const) bulbs(solid, glow, point(at(d, -5.5, G), 0, y, 0), point(at(d, 5.5, G), 0, y, 0), 1.2, 15, metal);

  /* The office. The rail goes in under a stone arch, past four desks, and out by another arch over the water. */
  const f = at(33, 0, G - 0.1);
  const [W, H, D, T, R, SP] = [18, 8.4, 14, 0.6, 2.9, 2.6];
  const wall = mix(c.top, c.accent, 0.36);
  const OL: Look = { wall, pier: mix(wall, CREAM, 0.12), stone: pale, dark: shade, metal };
  for (const s of [-1, 1]) {
    solid.box(f, s * (W / 2 - T / 2), H / 2, 0, T, H, D, wall, BRICK);
    solid.box(f, s * 15.5, -0.35, 0, 13, 0.7, D, stone, STONE);
  }
  solid.box(f, 0, H + 0.2, 0, W + 0.4, 0.4, D + 0.4, shade);
  archwall(solid, f, -D / 2 + T / 2, W, H, T, R, SP, wall, BRICK);
  archwall(solid, f, D / 2 - T / 2, W, H, T, R, SP, wall, BRICK);
  const front = sub(f, 0, 0, -D / 2);
  const rear = sub(f, 0, 0, D / 2, Math.PI);
  archring(solid, front, T / 2, R, SP, T + 0.5, OL, 17);
  archring(solid, rear, T / 2, R, SP, T + 0.5, OL, 17);
  for (const F of [front, rear]) {
    cornice(solid, F, W, H - 0.1, OL);
    /* Big stones up both corners, and two tall windows of small panes under brick arches. */
    for (const s of [-1, 1]) {
      for (let k = 0; k < 14; k++) solid.box(F, s * (W / 2 - (k % 2 ? 0.3 : 0.42)), 0.3 + k * 0.58, -0.06, k % 2 ? 0.6 : 0.84, 0.5, 0.14, k % 2 ? pale : mix(pale, shade, 0.2), STONE);
      const P = sub(F, s * 6.2, 1.2, 0);
      glow.box(P, 0, 1.5, -0.02, 2.3, 3, 0.04, WARM, FLAT);
      for (const k of [-1, 0, 1]) solid.box(P, k * 0.58, 1.5, -0.06, 0.05, 3, 0.06, metal, FLAT);
      for (let k = 1; k < 5; k++) solid.box(P, 0, k * 0.6, -0.06, 2.3, 0.05, 0.06, metal, FLAT);
      solid.box(P, 0, -0.06, -0.14, 2.7, 0.12, 0.28, pale);
      for (const e of [-1, 1]) solid.box(P, e * 1.2, 1.5, -0.08, 0.1, 3, 0.16, metal);
      for (let k = -3; k <= 3; k++) solid.box(tilt(P, k * 0.37, 3.16 + (9 - k * k) * 0.02, -0.1, -k * 0.07), 0, 0, 0, 0.38, 0.3, 0.2, k ? OL.pier : pale, k ? BRICK : STONE);
    }
  }
  /* Over the arch: the sign, in a frame of bulbs, with a lantern on a bracket to each side. */
  const sign = sub(front, 0, 6.85, -0.36);
  marquee(solid, glow, sign, 8.2, 1.9, shade, INK);
  planes.officehours = plane(sub(sign, 0, 0, -0.08), 8.2, 1.9, along(3, -45), along(3, 27));
  for (const s of [-1, 1]) {
    solid.box(front, s * 4.6, 4.4, -0.3, 0.1, 0.1, 0.6, metal);
    rod(solid, point(front, s * 4.6, 3.9, -0.05), point(front, s * 4.6, 4.4, -0.5), 0.05, metal);
    lantern(solid, glow, sub(front, s * 4.6, 0, -0.55), 4.05, 1.5);
  }
  /* A flag on the roof. */
  solid.box(f, 6.5, H + 2.6, -D / 2 + 0.6, 0.08, 4.4, 0.08, metal);
  solid.box(f, 7.2, H + 4.3, -D / 2 + 0.6, 1.3, 0.8, 0.04, c.accent, FLAT);

  /* Inside: a board floor, iron columns under timber beams, tall windows down both sides, and the desks. */
  const floor = mix(c.deep, c.horizon, 0.34);
  const timber = mix(c.deep, c.accent, 0.4);
  const iron = mix(metal, c.horizon, 0.3);
  solid.box(f, 0, 0.03, 0, W - 2 * T, 0.06, D - 2 * T, floor, PLANK);
  for (let x = -7.7; x < 8; x += 1.4) solid.box(f, x, H - 0.16, 0, 0.14, 0.32, D - 2 * T, timber);
  for (const z of [-3.6, 0, 3.6]) {
    solid.box(f, 0, H - 0.55, z, W - 2 * T, 0.46, 0.36, timber, PLANK);
    for (const s of [-1, 1]) {
      solid.box(f, s * 3.9, 0.2, z, 0.5, 0.4, 0.5, iron);
      solid.box(f, s * 3.9, 0.5, z, 0.36, 0.2, 0.36, iron);
      solid.box(f, s * 3.9, H / 2 - 0.15, z, 0.22, H - 1.5, 0.22, iron);
      solid.box(f, s * 3.9, H - 0.98, z, 0.36, 0.14, 0.36, iron);
      solid.box(f, s * 3.9, H - 0.84, z, 0.56, 0.14, 0.56, iron);
      /* The window in the side wall, bright with the evening outside. */
      const x = s * (W / 2 - T);
      glow.box(f, x - s * 0.02, 4.3, z, 0.06, 3.2, 2.3, mix(c.horizon, CREAM, 0.5), FLAT);
      for (const k of [-1, 0, 1]) solid.box(f, x - s * 0.07, 4.3, z + k * 0.58, 0.05, 3.2, 0.06, metal, FLAT);
      for (const k of [-1, 0, 1]) solid.box(f, x - s * 0.07, 4.3 + k * 0.8, z, 0.05, 0.06, 2.3, metal, FLAT);
      solid.box(f, x - s * 0.13, 2.62, z, 0.26, 0.12, 2.6, pale);
      /* A lamp hung low over where the desks are. */
      solid.box(f, s * 6, 6.3, z, 0.03, 2.8, 0.03, metal, FLAT);
      solid.box(f, s * 6, 4.82, z, 0.8, 0.1, 0.8, metal);
      solid.box(f, s * 6, 4.93, z, 0.4, 0.14, 0.4, metal);
      glow.box(f, s * 6, 4.7, z, 0.3, 0.14, 0.3, WARM, FLAT);
    }
  }
  /* A duct along the ceiling on each side. */
  for (const s of [-1, 1]) {
    solid.box(f, s * 7.4, 7.2, 0, 0.6, 0.5, D - 2 * T - 0.4, mix(metal, pale, 0.25));
    for (let z = -5.5; z < 6; z += 1.6) solid.box(f, s * 7.4, 7.2, z, 0.66, 0.56, 0.08, metal);
  }
  const screen = dice(5);
  for (const s of [-1, 1]) {
    for (const z of [-3.2, 3.2]) {
      /* A desk against the wall: two screens with a few lines on each, a keyboard, a cup, and a chair pushed back from it. */
      const P = sub(f, s * 6, 0.06, z, s > 0 ? 0 : Math.PI);
      solid.box(P, 0, 1.02, 0, 1.9, 0.1, 3, timber, PLANK);
      for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(P, a * 0.85, 0.5, b * 1.4, 0.08, 1, 0.08, metal);
      solid.box(P, 0, 0.3, 0, 0.06, 0.06, 2.8, metal);
      for (const m of [-0.7, 0.7]) {
        solid.box(P, 0.5, 1.09, m, 0.3, 0.04, 0.4, metal);
        solid.box(P, 0.56, 1.32, m, 0.06, 0.45, 0.08, metal);
        solid.box(P, 0.52, 1.75, m, 0.08, 0.74, 1.22, INK);
        glow.box(P, 0.47, 1.75, m, 0.02, 0.64, 1.12, c.accent, FLAT);
        for (let k = 0; k < 6; k++) {
          const len = 0.2 + screen() * 0.6;
          glow.box(P, 0.455, 1.98 - k * 0.09, m - 0.48 + len / 2 + (k % 3) * 0.06, 0.01, 0.035, len, k % 4 ? CREAM : WARM, FLAT);
        }
      }
      solid.box(P, -0.1, 1.09, 0, 0.3, 0.03, 0.9, INK);
      solid.box(P, -0.1, 1.09, 0.7, 0.12, 0.04, 0.08, INK);
      solid.box(P, 0.1, 1.14, -1.2, 0.13, 0.15, 0.13, CREAM);
      solid.box(P, -0.5, 1.09, 1.1, 0.4, 0.04, 0.3, pale);
      solid.box(P, -1.3, 0.62, 0, 0.62, 0.1, 0.62, shade);
      solid.box(P, -1.6, 1.08, 0, 0.08, 0.78, 0.56, shade);
      solid.box(P, -1.3, 0.34, 0, 0.08, 0.5, 0.08, metal);
      for (const a of [0, HALF]) solid.box(sub(P, -1.3, 0, 0, a), 0, 0.08, 0, 0.7, 0.06, 0.08, metal);
    }
    /* Shelves of books either side of the way out. */
    const S = sub(f, s * 6.3, 0.06, D / 2 - T - 0.28);
    solid.box(S, 0, 2.1, 0.2, 3, 4.2, 0.06, shade);
    for (const e of [-1, 1]) solid.box(S, e * 1.5, 2.1, 0, 0.08, 4.2, 0.46, timber);
    const book = dice(s + 70);
    for (let r = 0; r < 5; r++) {
      solid.box(S, 0, 0.1 + r * 0.82, 0, 3, 0.07, 0.46, timber);
      for (let x = -1.4; x < 1.3; ) {
        const bw = 0.07 + book() * 0.1;
        const bh = 0.42 + book() * 0.3;
        if (book() < 0.88) solid.box(S, x + bw / 2, 0.14 + r * 0.82 + bh / 2, -0.04, bw, bh, 0.3, [c.accent, pale, c.horizon, CREAM, wall, shade][Math.floor(book() * 6)]!, FLAT);
        x += bw + 0.012;
      }
    }
    solid.box(S, 0, 4.24, 0, 3.1, 0.08, 0.5, timber);
  }
  /* By the door: a sofa and a low table on one side, a rack of machines with their lights on the other. */
  const sofa = sub(f, -7.2, 0.06, -4.6);
  solid.box(sofa, 0, 0.35, 0, 1.2, 0.4, 3, c.accent);
  solid.box(sofa, -0.5, 0.85, 0, 0.26, 0.8, 3, c.accent);
  for (const e of [-1, 1]) solid.box(sofa, 0, 0.6, e * 1.5, 1.2, 0.5, 0.24, c.accent);
  for (const e of [-0.7, 0.7]) solid.box(sofa, 0.1, 0.62, e, 0.9, 0.16, 1.3, mix(c.accent, CREAM, 0.25));
  solid.box(sofa, 1.6, 0.42, 0, 0.8, 0.07, 1.5, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(sofa, 1.6 + a * 0.33, 0.2, b * 0.65, 0.06, 0.4, 0.06, metal);
  const rack = sub(f, 7.5, 0.06, -5.2);
  solid.box(rack, 0, 1.2, 0, 1, 2.4, 1.6, INK);
  const led = dice(9);
  for (let r = 0; r < 9; r++) {
    solid.box(rack, -0.51, 0.3 + r * 0.24, 0, 0.02, 0.18, 1.4, metal);
    for (let k = 0; k < 6; k++) if (led() < 0.7) glow.box(rack, -0.53, 0.3 + r * 0.24, -0.6 + k * 0.12, 0.02, 0.05, 0.05, led() < 0.3 ? WARM : c.accent, FLAT);
  }
  for (const [x, z] of [[-7.4, -1.2], [7.4, 0]] as const) {
    const pot = sub(f, x, 0.06, z);
    solid.box(pot, 0, 0.3, 0, 0.6, 0.6, 0.6, pale);
    const leaf = dice(x + 90);
    for (let k = 0; k < 12; k++) solid.box(sub(pot, 0, 0, 0, leaf() * 3), (leaf() - 0.5) * 0.6, 0.8 + leaf() * 1.3, (leaf() - 0.5) * 0.6, 0.34, 0.26, 0.34, mix(c.accent, c.horizon, leaf() * 0.6), FLAT);
  }

  /* The Manhattan Bridge crosses behind the office at an angle, and the rail goes between the legs of its tower. */
  const bf = at(52, 0, 5, -0.963);
  const steel = mix(c.horizon, c.accent, 0.3);
  const girder = mix(c.top, c.horizon, 0.45);
  solid.box(bf, 0, 11.2, 27.5, 11, 0.5, 195, girder);
  for (const s of [-1, 1]) {
    solid.box(bf, s * 5.3, 13.2, 27.5, 0.4, 0.4, 195, steel);
    solid.box(bf, s * 5.3, 10.6, 27.5, 0.5, 0.8, 195, steel);
    for (let z = -70; z <= 125; z += 5) {
      solid.box(bf, s * 5.3, 12.2, z, 0.3, 1.6, 0.3, steel);
      /* The railing is a truss: a brace leans one way, then the other. */
      if (z < 125) rod(solid, point(bf, s * 5.3, (z / 5) % 2 ? 11.5 : 13.1, z), point(bf, s * 5.3, (z / 5) % 2 ? 13.1 : 11.5, z + 5), 0.2, steel);
    }
  }
  for (let z = -70; z <= 125; z += 5) solid.box(bf, 0, 10.75, z, 10.6, 0.4, 0.3, steel);
  const hang = (z: number) => (z < 0 ? 33.6 + (z / 56) * 20.2 : z > 80 ? 33.6 - ((z - 80) / 45) * 20.2 : 14.2 + 19.4 * ((z - 40) / 40) ** 2);
  for (const z0 of [0, 80]) {
    /* Each leg of a tower is two steel posts tied together every few yards, so it reads as open steelwork and not a wall. */
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) solid.pile(bf, s * 11, z0 + e * 1.1, 1, 1, 34, steel);
      for (let y = -14; y < 32; y += 5) {
        solid.box(bf, s * 11, y, z0, 1.3, 0.5, 3.2, girder);
        rod(solid, point(bf, s * 11, y + 0.3, z0 - 1.1), point(bf, s * 11, y + 4.7, z0 + 1.1), 0.3, girder);
      }
      solid.box(bf, s * 11, 35.1, z0, 1.2, 2.2, 1.2, steel);
      solid.box(bf, s * 11, 36.6, z0, 0.7, 0.8, 0.7, CREAM);
      solid.box(bf, s * 11, 37.5, z0, 0.2, 1.2, 0.2, steel);
    }
    solid.box(bf, 0, 8.6, z0, 22, 1.3, 1.4, steel);
    solid.box(bf, 0, 21, z0, 22, 1.2, 1.4, steel);
    solid.box(bf, 0, 30.4, z0, 19.8, 1.4, 1.4, girder);
    solid.box(bf, 0, 32.6, z0, 24.6, 2.2, 3.4, steel);
    /* The crossed braces between the legs, which is how you know this bridge from the others. */
    for (const [lo, hi] of [[9.4, 20.3], [21.7, 29.6]] as const) {
      rod(solid, point(bf, -10.4, lo, z0), point(bf, 10.4, hi, z0), 0.55, steel);
      rod(solid, point(bf, 10.4, lo, z0), point(bf, -10.4, hi, z0), 0.55, steel);
    }
  }
  for (const s of [-1, 1]) {
    for (let z = -56; z < 125; z += 2) {
      const a = hang(z);
      const b = hang(z + 2);
      rod(solid, point(bf, s * 5.3, a, z), point(bf, s * 5.3, b, z + 2), 0.34, steel);
      if (z % 4 === 0 && a > 14.6) solid.box(bf, s * 5.3, (a + 13.4) / 2, z, 0.1, a - 13.4, 0.1, steel, FLAT);
    }
  }
  /* The stone block the cables are tied into. The train runs into it and is gone. */
  solid.pile(bf, 0, -69, 14, 24, 13.6, stone, STONE);
  solid.pile(bf, 0, -40, 9, 2.6, 11, stone, STONE);
  solid.box(bf, 0, 13.9, -69, 14.6, 0.5, 24.6, pale);

  /* A train to cross it, built facing along the bridge so it only has to slide. */
  const flat: Frame = { o: new THREE.Vector3(), x: bf.x, y: bf.y, z: bf.z };
  const cars = new Build();
  const lit = new Build();
  const body = mix(c.accent, c.horizon, 0.25);
  for (let i = 0; i < 4; i++) {
    const z = i * 6.8;
    cars.box(flat, 0, 0.72, z, 1.9, 1.4, 6.4, body);
    cars.box(flat, 0, 1.47, z, 1.6, 0.12, 6.2, mix(body, INK, 0.3));
    cars.box(flat, 0, 0.22, z, 1.96, 0.1, 6.44, CREAM, FLAT);
    for (const e of [-2.2, 2.2]) cars.box(flat, 0, -0.06, z + e, 1.5, 0.3, 1.3, INK);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) lit.box(flat, s * 0.96, 0.95, z - 2.6 + k * 0.75, 0.06, 0.44, 0.5, WARM, FLAT);
      for (const e of [-1.5, 1.5]) cars.box(flat, s * 0.965, 0.72, z + e, 0.04, 1.2, 0.08, mix(body, INK, 0.4), FLAT);
    }
  }
  return { cars: cars.geometry(), lit: lit.geometry(), from: point(bf, -2.9, 11.45, 125), to: point(bf, -2.9, 11.45, -78) };
}

/** Glacwell: a small shop on an ice floe, run by three robots, with one lit window for the person in charge. */
function glacwell(solid: Build, glow: Build, planes: Record<string, Plane>) {
  const c = stops[4]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(4, d), out, lift, turn);
  const ice = mix(c.horizon, c.accent, 0.78);
  const blue = mix(c.horizon, c.accent, 0.35);
  const dark = mix(c.deep, c.top, 0.5);
  const pale = mix(c.accent, CREAM, 0.45);
  const snow = mix(c.accent, "#ffffff", 0.6);
  const metal = mix(c.deep, INK, 0.4);
  const timber = mix(c.top, c.horizon, 0.3);
  [18, 23, 25, 24, 22, 16].forEach((w, i) => solid.pile(at(7.5 + i * 5, i % 2 ? 0.8 : -0.6, G), 0, 0, w, 5.02, 0, ice, ICE));
  solid.pile(at(13, -13, G, 0.35), 0, 0, 9, 11, -2.2, blue, ICE);
  solid.pile(at(25, 14, G, -0.4), 0, 0, 10, 13, -3.4, blue, ICE);
  solid.pile(at(8, 9, G, 0.6), 0, 0, 6, 6, -5, blue, ICE);
  /* Icebergs: slabs of ice stacked a little askew, each smaller than the one under it. */
  const berg = (d: number, out: number, w: number, top: number, tone: string, seed: number) => {
    const roll = dice(seed);
    const base = top * 0.3;
    solid.pile(at(d, out, G, roll()), 0, 0, w, w * 1.2, base, tone, ICE);
    let y = base;
    let s = w;
    for (let k = 0; k < 5; k++) {
      s *= 0.74;
      const h = ((top - base) / 5) * (1.3 - k * 0.15);
      solid.box(at(d, out, G, roll() * 2), (roll() - 0.5) * w * 0.18, y + h / 2, (roll() - 0.5) * w * 0.18, s, h, s * 1.15, mix(tone, "#ffffff", 0.07 * (k + 1)), ICE);
      y += h;
    }
  };
  berg(31, -10.5, 7, 5.5, c.accent, 3);
  berg(33, 10, 6, 3.6, c.accent, 5);
  berg(42, -20, 11, 9, blue, 7);
  berg(4, -21, 9, 6.5, blue, 9);
  berg(40, 21, 10, 7.5, mix(blue, c.accent, 0.5), 11);
  berg(16, 24, 7, 4.2, c.accent, 13);

  const f = at(20, 0, G);
  const [W, H, D, T, R, SP] = [10, 8, 9, 0.5, 2.3, 2];
  const wall = mix(c.top, c.horizon, 0.42);
  const L: Look = { wall, pier: mix(wall, CREAM, 0.15), stone: pale, dark, metal };
  for (const s of [-1, 1]) {
    solid.box(f, s * (W / 2 - T / 2), H / 2, 0, T, H, D, wall, PLANK);
    /* Posts at the corners and a beam at each floor, the way a timber building is framed. */
    for (const e of [-1, 1]) solid.box(f, s * (W / 2 - 0.02), H / 2, e * (D / 2 - 0.16), 0.34, H, 0.34, timber);
    for (const y of [0.2, 4.6, H - 0.15]) solid.box(f, s * (W / 2 + 0.03), y, 0, 0.12, 0.3, D, timber);
  }
  archwall(solid, f, -D / 2 + T / 2, W, H, T, R, SP, wall, PLANK);
  archwall(solid, f, D / 2 - T / 2, W, H, T, R, SP, wall, PLANK);
  const front = sub(f, 0, 0, -D / 2);
  const rear = sub(f, 0, 0, D / 2, Math.PI);
  /* The arch is cut blocks of ice. */
  archring(solid, front, T / 2, R, SP, T + 0.5, { ...L, stone: snow, dark: blue }, 13);
  archring(solid, rear, T / 2, R, SP, T + 0.5, { ...L, stone: snow, dark: blue }, 13);
  solid.box(f, 0, 0.04, 0, W - 2 * T, 0.08, D - 2 * T, mix(c.top, c.accent, 0.3), PLANK);
  /* A pitched roof under snow, with icicles along both eaves. */
  const rise = 2.3;
  const ang = Math.atan2(rise, W / 2);
  const len = Math.hypot(rise, W / 2) + 0.7;
  for (const s of [-1, 1]) {
    const S = tilt(f, s * (W / 4 + 0.15), H + rise / 2 - 0.08, 0, -s * ang);
    solid.box(S, 0, 0, 0, len, 0.22, D + 1.2, dark, PLANK);
    solid.box(S, s * -0.2, 0.17, 0, len * 0.86, 0.14, D + 0.9, snow, FLAT);
    const drip = dice(s + 20);
    for (let z = -D / 2 - 0.5; z < D / 2 + 0.5; z += 0.27) {
      const l = 0.15 + drip() * 0.7;
      solid.box(f, s * (W / 2 + 0.52), H - 0.34 - l / 2, z, 0.07, l, 0.07, snow, FLAT);
    }
  }
  solid.box(f, 0, H + rise + 0.12, 0, 0.5, 0.2, D + 1.3, snow, FLAT);
  for (const z of [-D / 2 + T / 2, D / 2 - T / 2]) for (let k = 0; k < 7; k++) solid.box(f, 0, H + ((k + 0.5) * rise) / 7, z, W * (1 - (k + 0.5) / 7), rise / 7 + 0.01, T, wall, PLANK);
  /* A chimney, and a small deck up top for the one who keeps watch. */
  solid.box(f, 2.6, H + 2, 1.5, 0.9, 2.6, 0.9, pale, BRICK);
  solid.box(f, 2.6, H + 3.36, 1.5, 1.1, 0.14, 1.1, snow, FLAT);
  solid.box(f, -2.4, 9.52, -3.3, 1.7, 0.1, 1.7, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    solid.box(f, -2.4 + a * 0.78, 9.1, -3.3 + b * 0.78, 0.08, 1.8, 0.08, timber);
  }
  for (const b of [-1, 1]) solid.box(f, -2.4, 10.1, -3.3 + b * 0.78, 1.64, 0.06, 0.06, timber);
  for (const a of [-1, 1]) solid.box(f, -2.4 + a * 0.78, 10.1, -3.3, 0.06, 0.06, 1.64, timber);

  /* The sign over the door, in a dark frame with icicles under it and a lantern at each end. */
  solid.box(front, 0, 6.05, -0.14, 5.9, 1.6, 0.26, dark);
  solid.box(front, 0, 6.05, -0.29, 5.5, 1.25, 0.06, CREAM, FLAT);
  for (const s of [-1, 1]) solid.box(front, 0, 6.05 + s * 0.84, -0.2, 6.1, 0.1, 0.42, timber);
  planes.glacwell = plane(sub(front, 0, 6.05, -0.34), 5.2, 1.07, along(4, -40), along(4, 16));
  const drip = dice(41);
  for (let x = -2.9; x < 2.95; x += 0.26) {
    const l = 0.12 + drip() * 0.5;
    solid.box(front, x, 5.16 - l / 2, -0.3, 0.06, l, 0.06, snow, FLAT);
  }
  for (const s of [-1, 1]) {
    solid.box(front, s * 3.5, 6.5, -0.4, 0.08, 0.08, 0.7, metal);
    lantern(solid, glow, sub(front, s * 3.5, 0, -0.7), 6.05, 1.3);
  }
  /* A window in the gable, dark, and one beside the sign with the light on: the one human in charge. */
  pane(solid, glow, sub(front, 0, 8.3, 0), 1.2, 1.3, false, 3, L, true);
  pane(solid, glow, sub(front, 4.05, 5.5, 0), 1.2, 1.5, true, 90, L, false);
  for (const s of [-1, 1]) solid.box(front, 4.05 + s * 0.86, 6.25, -0.06, 0.46, 1.5, 0.06, timber, PLANK);

  /* Inside: shelves of parcels down both walls, a counter, and two lamps. */
  const parcel = dice(17);
  for (const s of [-1, 1]) {
    for (const z of [-3.9, -1.3, 1.3, 3.9]) solid.box(f, s * 4.1, 2.2, z, 0.7, 4.4, 0.1, timber);
    for (let r = 0; r < 5; r++) {
      solid.box(f, s * 4.1, 0.4 + r * 0.95, 0, 0.74, 0.08, 7.9, timber, PLANK);
      for (let z = -3.7; z < 3.6; ) {
        const pw = 0.4 + parcel() * 0.5;
        const ph = 0.3 + parcel() * 0.45;
        if (parcel() < 0.85) solid.box(f, s * 4.05, 0.44 + r * 0.95 + ph / 2, z + pw / 2, 0.56, ph, pw, [CREAM, blue, pale, mix(c.top, c.horizon, 0.6)][Math.floor(parcel() * 4)]!);
        z += pw + 0.08;
      }
    }
    solid.box(f, s * 2.3, 6.9, 0, 0.03, 1.6, 0.03, metal, FLAT);
    solid.box(f, s * 2.3, 6.05, 0, 0.7, 0.1, 0.7, metal);
    glow.box(f, s * 2.3, 5.93, 0, 0.28, 0.14, 0.28, WARM, FLAT);
  }
  /* Out front: a ladder to the sign, crates on a pallet, a sled, two lamp posts and a string of bulbs between them. */
  for (const s of [-1, 1]) solid.box(f, -3.75 + s * 0.3, 2.6, -4.95, 0.08, 5.2, 0.08, dark);
  for (let i = 0; i < 8; i++) solid.box(f, -3.75, 0.5 + i * 0.62, -4.95, 0.6, 0.07, 0.07, dark);
  const stack = sub(f, 7.9, 0, -5.9);
  for (let k = 0; k < 5; k++) solid.box(stack, 0, 0.07, -0.9 + k * 0.45, 2.4, 0.08, 0.3, timber, PLANK);
  crate(solid, stack, -0.55, 0.12, 0, 1, mix(c.top, c.horizon, 0.6), dark);
  crate(solid, stack, 0.55, 0.12, 0.2, 1, mix(c.top, c.horizon, 0.5), dark);
  crate(solid, stack, 0, 1.12, 0.1, 0.9, CREAM, dark);
  const sled = sub(f, -6.6, 0, -6.4, 0.5);
  for (const s of [-1, 1]) solid.box(sled, s * 0.4, 0.06, 0, 0.08, 0.1, 2.4, dark);
  for (let k = 0; k < 5; k++) solid.box(sled, 0, 0.3, -0.9 + k * 0.45, 1, 0.06, 0.34, timber, PLANK);
  for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) solid.box(sled, s * 0.4, 0.2, z, 0.06, 0.24, 0.06, dark);
  crate(solid, sled, 0, 0.33, 0, 0.7, pale, dark);
  const poles = [-1, 1].map((s) => {
    const p = at(9.5, s * 4.6, G);
    solid.box(p, 0, 0.2, 0, 0.3, 0.4, 0.3, dark);
    solid.box(p, 0, 2.2, 0, 0.12, 4.4, 0.12, timber);
    solid.box(p, 0, 4.5, 0, 0.5, 0.14, 0.5, snow, FLAT);
    lantern(solid, glow, sub(p, 0, 0, -0.3), 3.6, 1.2);
    solid.box(p, 0, 3.95, -0.15, 0.06, 0.06, 0.4, dark);
    return point(p, 0, 4.3, 0);
  });
  bulbs(solid, glow, poles[0]!, poles[1]!, 0.9, 13, dark);
  for (const s of [-1, 1]) bulbs(solid, glow, poles[s < 0 ? 0 : 1]!, point(front, s * 4.9, 7.6, -0.3), 0.7, 11, dark);
  /* Stakes and a rope along the edge of the ice. */
  for (const s of [-1, 1]) {
    let last: THREE.Vector3 | null = null;
    for (let d = 8; d <= 34; d += 3.25) {
      if (d > 14 && d < 27) {
        last = null;
        continue;
      }
      const p = at(d, s * 7.4, G);
      solid.box(p, 0, 0.45, 0, 0.14, 0.9, 0.14, c.accent);
      solid.box(p, 0, 0.93, 0, 0.2, 0.08, 0.2, snow, FLAT);
      const here = point(p, 0, 0.75, 0);
      if (last) rod(solid, last, here, 0.04, dark);
      last = here;
    }
  }

  /* The robots, built facing back down the rail so they only have to move. */
  const flat: Frame = { o: new THREE.Vector3(), x: f.x, y: f.y, z: f.z };
  const robot = (extra: (b: Build) => void) => {
    const b = new Build();
    b.box(flat, 0, 0.14, 0, 0.74, 0.28, 0.86, dark);
    for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) b.box(flat, s * 0.4, 0.12, z, 0.1, 0.24, 0.24, INK);
    b.box(flat, 0, 0.62, 0, 0.6, 0.68, 0.52, CREAM);
    b.box(flat, 0, 0.66, -0.27, 0.34, 0.26, 0.03, pale);
    for (let k = 0; k < 3; k++) b.box(flat, -0.1 + k * 0.1, 0.52, -0.275, 0.05, 0.05, 0.03, k ? dark : c.accent, FLAT);
    b.box(flat, 0, 1, 0, 0.2, 0.1, 0.2, dark);
    b.box(flat, 0, 1.22, 0, 0.5, 0.4, 0.44, CREAM);
    b.box(flat, 0, 1.24, -0.23, 0.38, 0.16, 0.04, INK, FLAT);
    for (const s of [-1, 1]) b.box(flat, s * 0.09, 1.24, -0.255, 0.07, 0.07, 0.02, c.horizon, FLAT);
    b.box(flat, 0.16, 1.54, 0, 0.04, 0.28, 0.04, dark);
    b.box(flat, 0.16, 1.7, 0, 0.09, 0.09, 0.09, c.accent, FLAT);
    for (const s of [-1, 1]) {
      b.box(flat, s * 0.34, 0.8, 0, 0.1, 0.16, 0.16, dark);
      b.box(flat, s * 0.38, 0.72, -0.12, 0.12, 0.12, 0.5, dark);
      b.box(flat, s * 0.38, 0.72, -0.4, 0.16, 0.16, 0.1, INK);
    }
    extra(b);
    return b.geometry();
  };
  return {
    front: f.z.clone().negate(),
    side: f.x.clone(),
    /* One looks out from the roof. One is up the ladder at the sign. One carries crates. */
    scout: { geometry: robot((b) => b.box(flat, 0.1, 1.24, -0.52, 0.14, 0.14, 0.6, dark)), at: point(f, -2.4, 9.58, -3.3) },
    climber: { geometry: robot((b) => b.box(flat, 0, 0.95, -0.42, 0.5, 0.36, 0.08, CREAM)), at: point(f, -3.75, 1.5, -5.5) },
    carrier: { geometry: robot((b) => crate(b, flat, 0, 0.55, -0.6, 0.5, mix(c.top, c.horizon, 0.6), dark)), from: point(f, 3.1, 0.08, -5.7), to: point(f, 6.1, 0.08, -6.1) },
  };
}

/** King & Company: a finish gate, the kind that ends a level, with the name and the start date on its banner. */
function kingCompany(solid: Build, planes: Record<string, Plane>) {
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

/** The end of the line: a pier, a buffer stop and one lamp. */
function pier(solid: Build, glow: Build) {
  const c = stops[7]!;
  const timber = mix(c.top, c.horizon, 0.2);
  const dark = mix(c.deep, c.horizon, 0.1);
  for (let d = -12; d < 12; d += 4) deck(solid, frame(along(7, d + 2), 0, G), 7.4, 4, timber, dark, (d + 12) % 8 === 0);
  /* The buffer stop: two posts braced from behind, a striped beam across them, and a red lamp on each. */
  const stop = frame(along(7, 1.7));
  for (const s of [-1, 1]) {
    solid.box(stop, s * 1.05, -0.2, 0, 0.3, 1.5, 0.3, dark);
    rod(solid, point(stop, s * 1.05, 0.4, 0.1), point(stop, s * 1.05, -0.8, 1.5), 0.2, dark);
    glow.box(stop, s * 1.05, 0.66, 0, 0.2, 0.2, 0.2, c.accent, FLAT);
  }
  for (let i = 0; i < 6; i++) solid.box(stop, -1.25 + i * 0.5, 0.15, 0, 0.5, 0.5, 0.34, i % 2 ? INK : c.accent, FLAT);
  const lamp = frame(along(7, -1.5), -3.1, G, Math.PI);
  streetlamp(solid, glow, lamp, dark);
  /* Posts and a rope round the end, a bench to sit and look at the city from, and what was left on the dock. */
  let last: THREE.Vector3 | null = null;
  for (const [d, x] of [[-10, -3.4], [-6, -3.4], [3, -3.4], [7, -3.4], [11.6, -3.4], [11.6, 0], [11.6, 3.4], [7, 3.4], [3, 3.4], [-6, 3.4], [-10, 3.4]] as const) {
    const p = frame(along(7, d), x, G);
    solid.box(p, 0, 0.5, 0, 0.2, 1, 0.2, dark);
    solid.box(p, 0, 1.03, 0, 0.3, 0.08, 0.3, timber);
    const here = point(p, 0, 0.8, 0);
    if (last && d !== 3 - 0) rod(solid, last, here, 0.05, dark);
    last = here;
  }
  const bench = frame(along(7, 8.5), -2.2, G, -0.3);
  solid.box(bench, 0, 0.45, 0, 1.9, 0.07, 0.5, timber, PLANK);
  solid.box(bench, 0, 0.8, 0.24, 1.9, 0.5, 0.06, timber, PLANK);
  for (const x of [-0.8, 0.8]) solid.box(bench, x, 0.22, 0, 0.07, 0.44, 0.44, dark);
  const dock = frame(along(7, -7), 2.6, G);
  crate(solid, dock, 0, 0, 0, 0.9, timber, dark);
  crate(solid, dock, 0.1, 0.9, 0, 0.6, mix(timber, CREAM, 0.2), dark);
  drum(solid, sub(dock, -0.2, 0, 1.2), 0.42, 0.32, 0.84, timber, PLANK);
}

function build() {
  const screens = new Sheets();
  const planes: Record<string, Plane> = {};
  const lamps: { at: THREE.Vector3; u: number }[] = [];
  /* Each place is its own pair of meshes, so the ones out of sight are not drawn. */
  const parts: { solid: THREE.BufferGeometry; glow: THREE.BufferGeometry }[] = [];
  const blocks: Build["blocks"] = [];
  let boxes = 0;
  const place = <T>(make: (solid: Build, glow: Build) => T): T => {
    const solid = new Build();
    const glow = new Build();
    const out = make(solid, glow);
    const part = { solid: solid.geometry(), glow: glow.geometry() };
    part.solid.computeBoundingSphere();
    part.glow.computeBoundingSphere();
    parts.push(part);
    blocks.push(...solid.blocks, ...glow.blocks);
    boxes += solid.count + glow.count;
    return out;
  };
  place((solid, glow) => cinch(solid, glow, screens, planes));
  place((solid) => metaortho(solid, lamps));
  const train = place((solid, glow) => dumbo(solid, glow, planes));
  const robots = place((solid, glow) => glacwell(solid, glow, planes));
  place((solid) => kingCompany(solid, planes));
  place((solid, glow) => pier(solid, glow));
  return { parts, screens: screens.geometry(), blocks, planes, lamps, train, robots, boxes };
}

let made: ReturnType<typeof build> | null = null;
/** Everything that stands still, built once. */
export const world = () => (made ??= build());

/**
 * The sign boards beside the rail, and where every sign lies. A phone sees a
 * narrow slice of the world, so on a tall screen the boards stand closer to the
 * rail and a little smaller.
 */
function stand(tall: boolean) {
  const solid = new Build();
  const planes: Record<string, Plane> = { ...world().planes };
  const lamps: { at: THREE.Vector3; u: number }[] = [];
  const cables: { from: THREE.Vector3; to: THREE.Vector3 }[] = [];
  const k = tall ? 0.62 : 1;

  /* Cinch: a roadside billboard with three lamps over it. */
  const a = stops[1]!;
  const cf = tall ? frame(along(1, 20), 3, 6.3, 0.25) : frame(along(1, 15.5), 7.4, 4, 0.5);
  const kc = tall ? 0.56 : 0.7;
  board(solid, cf, 5 * kc, 5 * kc, INK, mix(a.deep, a.horizon, 0.4));
  planes.cinch = plane(sub(cf, 0, 0, 0.04), 4.4 * kc, 4.4 * kc);
  for (const x of [-1.5, 0, 1.5]) {
    solid.box(cf, x * kc, 2.5 * kc + 0.45, -0.35, 0.1, 0.1, 1.3, INK);
    solid.box(cf, x * kc, 2.5 * kc + 0.5, -1, 0.5, 0.08, 0.5, INK);
    lamps.push({ at: point(cf, x * kc, 2.5 * kc + 0.32, -1), u: 0 });
  }

  /* MetaOrtho: the board at the head of the pier. */
  const m = stops[2]!;
  const mf = tall ? frame(along(2, 24), 3.4, 4.2, 0.25) : frame(along(2, 19), 7.6, 3.2, 0.42);
  board(solid, mf, 7.2 * k, 4.1 * k, INK, mix(m.deep, m.horizon, 0.3));
  planes.metaortho = plane(sub(mf, 0, 0, 0.04), 6.6 * k, 3.5 * k);

  /* Between the pier and the street: a wide billboard for a picture of my own. It is built only when there is a picture to put on it. */
  if (BANNER) {
    const d = stops[3]!;
    const bf = tall ? frame(along(3, -14), -4.6, 5.2, 0.3) : frame(along(3, -15), -12.5, 3.4, 0.5);
    board(solid, bf, 12.6 * k, 3.6 * k, INK, mix(d.deep, d.horizon, 0.3));
    planes.banner = plane(sub(bf, 0, 0, 0.04), 12 * k, 3 * k, along(3, -80));
  }

  /* Integrations: a post beside each hoop with the service's sign on it, and a cable from the post to the hoop. */
  const w = stops[5]!;
  const post = mix(w.deep, w.horizon, 0.45);
  for (let i = 0; i < RINGS; i++) {
    const s = i % 2 ? -1 : 1;
    /* Every second post on a side stands taller, so the signs fan out and do not hide each other. */
    const f = frame(ringAt(i), s * (tall ? 1.75 : 2.35), (tall ? 1.4 : 0.6) + ((i >> 1) % 2) * 1.25, s * 0.22);
    solid.box(f, 0, 0, 0.16, 1.46, 1.46, 0.1, post);
    solid.box(f, 0, 0, 0.1, 1.3, 1.3, 0.1, CREAM, FLAT);
    for (const e of [-1, 1]) solid.box(f, 0, e * 0.76, 0.14, 1.56, 0.06, 0.16, post);
    solid.pile(f, 0, 0.28, 0.14, 0.14, -0.7, post);
    /* The socket the cable leaves from, and the collar where it meets the hoop. */
    solid.box(f, 0, -0.9, 0.28, 0.3, 0.2, 0.2, INK);
    solid.box(frame(ringAt(i)), s * 1.25, 0, 0, 0.22, 0.3, 0.22, post);
    planes[`ring-${i}`] = plane(sub(f, 0, 0, 0.04), 1.1, 1.1, center(5) - 0.09);
    cables.push({ from: point(f, 0, -0.95, 0.28), to: point(frame(ringAt(i)), s * 1.22, 0, 0) });
  }

  /* The last sign stands on the pier past the buffer stop. */
  const e = stops[7]!;
  const gf = tall ? frame(along(7, 7), 0, 3.3) : frame(along(7, 6.5), 3.1, 2.8, 0.3);
  board(solid, gf, 2.4, 2.4, INK, mix(e.deep, e.horizon, 0.1));
  planes.github = plane(sub(gf, 0, 0, 0.04), 1.9, 1.9, center(7) - 0.1);

  return { solid: solid.geometry(), planes, lamps, cables };
}

const stands: Partial<Record<"tall" | "wide", ReturnType<typeof stand>>> = {};
export const boards = (tall: boolean) => (stands[tall ? "tall" : "wide"] ??= stand(tall));
