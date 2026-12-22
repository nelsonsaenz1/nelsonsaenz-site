import * as THREE from "three";
import { along, center, ringAt, RINGS, stops, WATER } from "@/lib/ride";
import { Build, dice, frame, mix, point, sub, type Frame } from "./kit";

/**
 * The places the rail goes through, one per stop. Each stands for something true:
 * the screens are where Cinch was written, the 28 lamps are MetaOrtho's 28
 * biomarkers, the street is Dumbo, where the agent work happens, and so on.
 * Each place uses its own level's four colors plus cream and ink. Brick, steel
 * and ice are tints of those, never a new hue.
 * Distances are in units along the rail from the stop's resting point.
 */

export const CREAM = "#e9dcc0";
export const INK = "#0b0a1c";
/** A lit window or lamp. */
export const WARM = "#ffe7ae";
/** How far below the middle of the marble the ground lies, just under the rail's ties. */
export const G = -0.85;

/** Where a sign lies in the world: its middle, which way is right and up, its size, and the stretch of rail it shows on. */
export type Plane = { at: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; w: number; h: number; from: number; to: number };
const plane = (f: Frame, w: number, h: number, from = -1, to = 2): Plane => ({ at: f.o.clone(), x: f.x.clone(), y: f.y.clone(), w, h, from, to });

type Side = "front" | "left" | "right";
type Windows = { rows: number; cols: number; deep?: number; faces: Side[]; dark: string; rate: number; seed: number; trim?: string };

/** A building: one block with a grid of windows, some of them lit. Front faces back down the rail. */
function block(solid: Build, glow: Build, f: Frame, w: number, h: number, d: number, wall: string, o: Windows) {
  solid.box(f, 0, h / 2 - 0.3, 0, w, h + 0.6, d, wall);
  if (o.trim) solid.box(f, 0, h + 0.14, 0, w + 0.4, 0.28, d + 0.4, o.trim);
  const roll = dice(o.seed);
  for (const face of o.faces) {
    const span = face === "front" ? w : d;
    const cols = face === "front" ? o.cols : (o.deep ?? o.cols);
    const cw = span / cols;
    const ch = (h - 1.4) / o.rows;
    for (let r = 0; r < o.rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = -span / 2 + cw * (c + 0.5);
        const y = 1 + ch * (r + 0.5);
        const on = roll() < o.rate;
        const b = on ? glow : solid;
        const color = on ? WARM : o.dark;
        if (face === "front") b.box(f, a, y, -d / 2 - 0.03, cw * 0.5, ch * 0.56, 0.08, color);
        else b.box(f, (face === "left" ? -1 : 1) * (w / 2 + 0.03), y, a, 0.08, ch * 0.56, cw * 0.5, color);
      }
    }
  }
}

/** A room the rail runs through: two side walls, a roof, and a front and back wall with an opening each. */
function hall(solid: Build, f: Frame, w: number, h: number, d: number, t: number, door: [number, number], exit: [number, number], wall: string, roof: string) {
  for (const s of [-1, 1]) solid.box(f, s * (w / 2 - t / 2), h / 2, 0, t, h, d, wall);
  solid.box(f, 0, h + 0.2, 0, w + 0.6, 0.4, d + 0.6, roof);
  for (const [z, [half, top]] of [[-d / 2 + t / 2, door], [d / 2 - t / 2, exit]] as const) {
    for (const s of [-1, 1]) solid.box(f, s * (w / 4 + half / 2), h / 2, z, w / 2 - half, h, t, wall);
    solid.box(f, 0, (top + h) / 2, z, half * 2, h - top, t, wall);
  }
}

/** A sign board: a cream face in a dark edge, on two legs that stand in the water. The patch is the middle of the face. */
function board(b: Build, f: Frame, w: number, h: number, edge: string, legs: string | null) {
  b.box(f, 0, 0, 0.2, w, h, 0.3, CREAM);
  for (const s of [-1, 1]) {
    b.box(f, 0, s * (h / 2 + 0.11), 0.15, w + 0.44, 0.22, 0.5, edge);
    b.box(f, s * (w / 2 + 0.11), 0, 0.15, 0.22, h, 0.5, edge);
    if (legs) b.pile(f, s * (w / 2 - 0.7), 0.6, 0.34, 0.34, -h / 2 - 0.2, legs);
  }
}

/** Cinch: two giant screens of scrolling code, then a phone, all standing in the water like gates. */
/** How wide and tall the opening is that the rail and the camera pass through, measured from the rail. */
const DOOR = [-2.6, 2.0] as const;

function cinch(solid: Build, glow: Build, screens: Build, planes: Record<string, Plane>) {
  const c = stops[1]!;
  const shell = mix(c.deep, c.horizon, 0.14);
  const leg = mix(c.deep, c.horizon, 0.3);
  const glass = mix(c.deep, "#000000", 0.3);
  const [d0, d1] = DOOR;

  /* Two monitors with code on them. The rail runs through a doorway in each, so the ride goes through the screen. */
  [25, 35].forEach((d, i) => {
    const f = frame(along(1, d));
    const [x0, x1, y0, y1, top] = [-5.5, 4.9, -0.4, 6.4, 3.6];
    const panes = [[x0, d0, y0, y1], [d1, x1, y0, y1], [d0, d1, top, y1]] as const;
    panes.forEach(([a, b, lo, hi], n) => {
      solid.box(f, (a + b) / 2, (lo + hi) / 2, 0.1, b - a, hi - lo, 0.4, glass);
      screens.sheet(f, (a + b) / 2, (lo + hi) / 2, -0.11, b - a, hi - lo, i + 1 + n * 0.3);
    });
    solid.box(f, (x0 + x1) / 2, y1 + 0.25, 0, x1 - x0 + 1, 0.5, 0.7, shell);
    for (const x of [x0 - 0.25, x1 + 0.25]) solid.box(f, x, (y0 + y1) / 2 - 0.25, 0, 0.5, y1 - y0 + 0.5, 0.7, shell);
    solid.box(f, (x0 + d0) / 2, y0 - 0.25, 0, d0 - x0, 0.5, 0.7, shell);
    solid.box(f, (d1 + x1) / 2, y0 - 0.25, 0, x1 - d1, 0.5, 0.7, shell);
    /* The doorway's own frame. */
    for (const x of [d0 - 0.1, d1 + 0.1]) solid.box(f, x, (y0 + top) / 2 - 0.15, 0, 0.2, top - y0 + 0.5, 0.7, shell);
    solid.box(f, (d0 + d1) / 2, top + 0.1, 0, d1 - d0 + 0.4, 0.2, 0.7, shell);
    glow.box(f, x1 - 0.5, y0 - 0.25, -0.36, 0.3, 0.14, 0.06, c.accent);
    for (const x of [(x0 + d0) / 2, (d1 + x1) / 2]) solid.pile(f, x, 0.1, 1, 0.7, y0 - 0.5, leg);
  });

  /* The phone is a plain slab with a grid of app tiles. It shows no maker's details, on purpose. The rail goes in through the bottom of it. */
  const f = frame(along(1, 46));
  const [x0, x1, y0, y1, top] = [-4.5, 3.9, -0.4, 15, 3.3];
  const panes = [[x0, d0, y0, y1], [d1, x1, y0, y1], [d0, d1, top, y1]] as const;
  for (const [a, b, lo, hi] of panes) glow.box(f, (a + b) / 2, (lo + hi) / 2, 0.1, b - a, hi - lo, 0.4, glass);
  solid.box(f, (x0 + x1) / 2, y1 + 0.3, 0, x1 - x0 + 1.2, 0.6, 0.8, shell);
  for (const x of [x0 - 0.3, x1 + 0.3]) solid.box(f, x, (y0 + y1) / 2 - 0.3, 0, 0.6, y1 - y0 + 0.6, 0.8, shell);
  solid.box(f, (x0 + d0) / 2, y0 - 0.3, 0, d0 - x0, 0.6, 0.8, shell);
  solid.box(f, (d1 + x1) / 2, y0 - 0.3, 0, x1 - d1, 0.6, 0.8, shell);
  for (const x of [d0 - 0.1, d1 + 0.1]) solid.box(f, x, (y0 + top) / 2 - 0.2, 0, 0.2, top - y0 + 0.6, 0.8, shell);
  solid.box(f, (d0 + d1) / 2, top + 0.1, 0, d1 - d0 + 0.4, 0.2, 0.8, shell);
  for (const x of [(x0 + d0) / 2, (d1 + x1) / 2]) solid.pile(f, x, 0.1, 1, 0.8, y0 - 0.6, leg);
  const tiles = [mix(c.top, c.horizon, 0.25), mix(c.top, c.horizon, 0.55), mix(c.deep, c.horizon, 0.45), mix(c.top, c.accent, 0.4), mix(c.deep, c.horizon, 0.7)];
  const roll = dice(11);
  const mid = (d0 + d1) / 2;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 4; col++) {
      /* The doorway takes the place of the four tiles at the bottom middle. */
      if (r >= 5 && (col === 1 || col === 2)) continue;
      const x = mid + (col - 1.5) * 1.9;
      const y = 13.3 - r * 1.9;
      const own = r === 1 && col === 2;
      glow.box(f, x, y, -0.14, 1.5, 1.5, 0.1, own ? CREAM : tiles[Math.floor(roll() * tiles.length)]!);
      if (own) planes["cinch-tile"] = plane(sub(f, x, y, -0.2), 1.5, 1.5, center(1) - 0.05, along(1, 60));
    }
  }
}

function metaortho(solid: Build, lamps: { at: THREE.Vector3; u: number }[]) {
  const c = stops[2]!;
  const plank = mix(c.top, c.horizon, 0.26);
  const dark = mix(c.deep, c.horizon, 0.16);
  const post = mix(c.top, c.horizon, 0.5);
  for (let d = -6; d < 50; d += 4) {
    const f = frame(along(2, d + 2), 0, G);
    solid.box(f, 0, -0.15, 0, 5.2, 0.3, 4.02, plank);
    for (const s of [-1, 1]) {
      solid.box(f, s * 2.5, 0.05, 0, 0.2, 0.22, 4.02, dark);
      if ((d + 6) % 8 === 0) solid.pile(f, s * 2.3, 0, 0.36, 0.36, -0.3, dark);
    }
  }
  for (let i = 0; i < 28; i++) {
    const u = along(2, 4 + i * 1.5);
    const f = frame(u, (i % 2 ? 1 : -1) * 2.25, G);
    solid.box(f, 0, 0.95, 0, 0.12, 1.9, 0.12, post);
    lamps.push({ at: point(f, 0, 2.06, 0), u });
  }
}

/** Dumbo, Brooklyn: a cobbled street between warehouses, the office at the end of it, and the Manhattan Bridge behind. */
function dumbo(solid: Build, glow: Build, planes: Record<string, Plane>) {
  const c = stops[3]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(3, d), out, lift, turn);
  const stone = mix(c.deep, c.horizon, 0.2);
  const cobble = mix(c.deep, c.horizon, 0.1);
  const shade = mix(c.deep, c.top, 0.5);
  const walls = [mix(c.top, c.horizon, 0.2), mix(c.deep, c.accent, 0.28), mix(c.top, c.accent, 0.16)];
  const trim = mix(c.top, c.accent, 0.45);

  /* The ground steps down with the rail, and each step stands in the water as a sea wall. */
  for (let d = -8; d < 46; d += 4) {
    const f = at(d + 2);
    const inside = d >= 26 && d < 40;
    solid.pile(f, 0, 0, 42, 4.02, G - (inside ? 0.6 : 0.25), stone);
    if (!inside) solid.box(f, 0, G - 0.12, 0, 10.4, 0.25, 4.02, cobble);
  }
  /* The wall facing the river has a row of arches, like the old stores on the waterfront. */
  const face = at(-8);
  solid.box(face, 0, G - 1.5, -0.06, 42.4, 0.4, 0.3, trim);
  for (let i = -2; i <= 2; i++) {
    solid.box(face, i * 8, G - 6, -0.05, 4, 5, 0.3, shade);
    solid.box(face, i * 8, G - 3.1, -0.05, 2.6, 0.8, 0.3, shade);
  }

  const row: [number, number, number, number, number][] = [
    [-3, -10.2, 12, 10, 0],
    [8, -10.2, 15, 11, 1],
    [19.5, -10.2, 10.5, 12, 2],
    [-2.5, 10.2, 10, 11, 1],
    [8.5, 10.2, 13, 11, 2],
    [20, 10.2, 9, 12, 0],
  ];
  row.forEach(([d, out, h, deep, tint], i) => {
    const street: Side = out < 0 ? "right" : "left";
    block(solid, glow, at(d, out, G), 10, h, deep, walls[tint]!, { rows: Math.round(h / 2.6), cols: 4, deep: 4, faces: ["front", street], dark: shade, rate: 0.36, seed: 31 + i * 7, trim });
  });
  /* A water tower on one roof, as on any block in New York. */
  const tank = at(8.5, 10.6, G + 13.3);
  for (const s of [-1, 1]) for (const t of [-1, 1]) solid.box(tank, s * 0.6, 0.8, t * 0.6, 0.14, 1.6, 0.14, shade);
  solid.box(tank, 0, 2.5, 0, 1.8, 1.9, 1.8, mix(c.deep, c.accent, 0.42));
  solid.box(tank, 0, 3.55, 0, 2.1, 0.22, 2.1, shade);

  /* The office. The rail goes in by the loading door, past four desks, and out the far side over the water. */
  const f = at(33, 0, G - 0.1);
  const wall = mix(c.top, c.accent, 0.4);
  hall(solid, f, 18, 7.6, 14, 0.6, [2.9, 4.6], [2.9, 4.4], wall, shade);
  solid.box(f, 0, 0.03, 0, 16.8, 0.06, 12.8, mix(c.deep, c.horizon, 0.3));
  /* Windows down both sides, bright with the evening outside. */
  for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) glow.box(f, s * 8.66, 4.1, z, 0.08, 2.6, 2.2, mix(c.horizon, CREAM, 0.45));
  for (const s of [-1, 1]) {
    solid.box(f, s * 3.05, 2.3, -7.08, 0.3, 4.6, 0.3, CREAM);
    glow.box(f, s * 6.1, 2.5, -7.03, 2.6, 2.2, 0.08, WARM);
    glow.box(f, s * 6.1, 6, -7.03, 2.6, 1, 0.08, WARM);
    glow.box(f, s * 3.2, 7.45, 0, 0.5, 0.12, 9, WARM);
    for (const z of [-3.2, 3.2]) {
      solid.box(f, s * 5.9, 1.05, z, 2, 0.14, 3, trim);
      for (const e of [-1, 1]) solid.box(f, s * 5.9, 0.5, z + e * 1.35, 1.8, 1, 0.14, shade);
      solid.box(f, s * 6.4, 1.3, z, 0.12, 0.4, 0.12, shade);
      glow.box(f, s * 6.4, 1.85, z, 0.1, 0.8, 1.3, c.accent);
      solid.box(f, s * 4.2, 0.55, z, 0.8, 1.1, 0.8, shade);
    }
  }
  solid.box(f, 0, 4.75, -7.08, 6.4, 0.3, 0.3, CREAM);
  solid.box(f, 0, 6.05, -7.06, 6, 1.75, 0.12, CREAM);
  planes.officehours = plane(sub(f, 0, 6.05, -7.13), 5.6, 1.45, along(3, -45), along(3, 27));

  /* The Manhattan Bridge crosses behind the office at an angle, and the rail goes between the legs of its tower. */
  const bf = at(52, 0, 2.5, -0.963);
  const steel = mix(c.horizon, c.accent, 0.3);
  const girder = mix(c.top, c.horizon, 0.45);
  solid.box(bf, 0, 11.2, 27.5, 11, 0.5, 195, girder);
  for (const s of [-1, 1]) {
    solid.box(bf, s * 5.3, 13.2, 27.5, 0.4, 0.4, 195, steel);
    for (let z = -70; z <= 125; z += 5) solid.box(bf, s * 5.3, 12.2, z, 0.3, 1.6, 0.3, steel);
  }
  const hang = (z: number) => (z < 0 ? 33.6 + (z / 56) * 20.2 : z > 80 ? 33.6 - ((z - 80) / 45) * 20.2 : 14.2 + 19.4 * ((z - 40) / 40) ** 2);
  for (const z0 of [0, 80]) {
    /* Each leg of a tower is two steel posts tied together every few yards, so it reads as open steelwork and not a wall. */
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) solid.pile(bf, s * 11, z0 + e * 1.1, 1, 1, 34, steel);
      for (let y = -14; y < 32; y += 5) solid.box(bf, s * 11, y, z0, 1.3, 0.5, 3.2, girder);
      solid.box(bf, s * 11, 35.1, z0, 1.2, 2.2, 1.2, steel);
      solid.box(bf, s * 11, 36.6, z0, 0.7, 0.8, 0.7, CREAM);
    }
    solid.box(bf, 0, 8.6, z0, 22, 1.3, 1.4, steel);
    solid.box(bf, 0, 21, z0, 22, 1.2, 1.4, steel);
    solid.box(bf, 0, 30.4, z0, 19.8, 1.4, 1.4, girder);
    solid.box(bf, 0, 32.6, z0, 24.6, 2.2, 3.4, steel);
  }
  for (const s of [-1, 1]) {
    for (let z = -56; z < 125; z += 2) {
      const a = hang(z);
      const b = hang(z + 2);
      solid.box(bf, s * 5.3, (a + b) / 2, z + 1, 0.3, 0.32 + Math.abs(a - b), 2.02, steel);
      if (z % 4 === 0 && a > 14.6) solid.box(bf, s * 5.3, (a + 13.4) / 2, z, 0.12, a - 13.4, 0.12, steel);
    }
  }
  /* The stone block the cables are tied into. The train runs into it and is gone. */
  solid.pile(bf, 0, -69, 14, 24, 13.6, stone);
  solid.pile(bf, 0, -40, 9, 2.6, 11, stone);

  /* A train to cross it, built facing along the bridge so it only has to slide. */
  const flat: Frame = { o: new THREE.Vector3(), x: bf.x, y: bf.y, z: bf.z };
  const cars = new Build();
  const lit = new Build();
  for (let i = 0; i < 4; i++) {
    cars.box(flat, 0, 0.72, i * 6.8, 1.9, 1.4, 6.4, mix(c.accent, c.horizon, 0.25));
    for (const s of [-1, 1]) lit.box(flat, s * 0.96, 0.95, i * 6.8, 0.06, 0.42, 5.4, WARM);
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
  [18, 23, 25, 24, 22, 16].forEach((w, i) => solid.pile(at(7.5 + i * 5, i % 2 ? 0.8 : -0.6, G), 0, 0, w, 5.02, 0, ice));
  solid.pile(at(13, -13, G, 0.35), 0, 0, 9, 11, -2.2, blue);
  solid.pile(at(25, 14, G, -0.4), 0, 0, 10, 13, -3.4, blue);
  solid.pile(at(8, 9, G, 0.6), 0, 0, 6, 6, -5, blue);
  solid.pile(at(31, -10.5, G, 0.5), 0, 0, 7, 8, 5.5, c.accent);
  solid.pile(at(33, 10, G, -0.25), 0, 0, 6, 7, 3.2, c.accent);

  const f = at(20, 0, G);
  const wall = mix(c.top, c.horizon, 0.42);
  hall(solid, f, 10, 8, 9, 0.5, [2.3, 3.6], [2.3, 3.6], wall, dark);
  solid.box(f, 0, 0.04, 0, 9, 0.08, 8, mix(c.top, c.accent, 0.3));
  glow.box(f, 0, 7.9, 0, 0.5, 0.12, 6, WARM);
  for (const s of [-1, 1]) {
    solid.box(f, s * 2.45, 1.8, -4.56, 0.3, 3.6, 0.3, CREAM);
    /* Shelves of parcels inside. */
    solid.box(f, s * 4.1, 1.5, 0, 0.7, 3, 7, dark);
    for (let i = 0; i < 6; i++) solid.box(f, s * 3.7, 0.9 + (i % 3) * 1, -2.6 + Math.floor(i / 3) * 2.6 + (i % 2) * 0.7, 0.5, 0.5, 0.7, i % 2 ? CREAM : blue);
  }
  solid.box(f, 0, 4.5, -4.56, 5.2, 1.3, 0.12, CREAM);
  planes.glacwell = plane(sub(f, 0, 4.5, -4.63), 4.6, 0.95, along(4, -40), along(4, 16));
  /* Three windows upstairs. One is lit: the one human in charge. */
  [-3, 0, 3].forEach((x) => (x > 0 ? glow : solid).box(f, x, 6.5, -4.53, 1.5, 1.3, 0.08, x > 0 ? WARM : dark));
  /* A ladder to the sign, and a stack of crates. */
  for (const s of [-1, 1]) solid.box(f, -3.75 + s * 0.3, 2.1, -4.85, 0.08, 4.2, 0.08, dark);
  for (let i = 0; i < 6; i++) solid.box(f, -3.75, 0.5 + i * 0.66, -4.85, 0.6, 0.07, 0.07, dark);
  [[7.4, 0.5, -6], [8.5, 0.5, -5.7], [7.9, 1.5, -5.9]].forEach(([x, y, z], i) => solid.box(f, x!, y!, z!, 1, 1, 1, i === 2 ? CREAM : mix(c.top, c.horizon, 0.6)));

  /* The robots, built facing back down the rail so they only have to move. */
  const flat: Frame = { o: new THREE.Vector3(), x: f.x, y: f.y, z: f.z };
  const robot = (extra: (b: Build) => void) => {
    const b = new Build();
    b.box(flat, 0, 0.14, 0, 0.74, 0.28, 0.86, dark);
    b.box(flat, 0, 0.62, 0, 0.6, 0.68, 0.52, CREAM);
    b.box(flat, 0, 1.2, 0, 0.5, 0.4, 0.44, CREAM);
    b.box(flat, 0, 1.22, -0.23, 0.36, 0.14, 0.04, c.horizon);
    b.box(flat, 0.16, 1.54, 0, 0.05, 0.28, 0.05, dark);
    for (const s of [-1, 1]) b.box(flat, s * 0.38, 0.72, -0.12, 0.14, 0.14, 0.5, dark);
    extra(b);
    return b.geometry();
  };
  return {
    front: f.z.clone().negate(),
    side: f.x.clone(),
    /* One looks out from the roof. One is up the ladder at the sign. One carries crates. */
    scout: { geometry: robot((b) => b.box(flat, 0.1, 1.24, -0.52, 0.14, 0.14, 0.6, dark)), at: point(f, -2.4, 8.4, -3.3) },
    climber: { geometry: robot((b) => b.box(flat, 0, 0.95, -0.42, 0.5, 0.36, 0.08, CREAM)), at: point(f, -3.75, 1.5, -5.4) },
    carrier: { geometry: robot((b) => b.box(flat, 0, 0.8, -0.56, 0.6, 0.5, 0.5, mix(c.top, c.horizon, 0.6))), from: point(f, 3.1, 0.08, -5.7), to: point(f, 6.3, 0.08, -6.1) },
  };
}

/** King & Company: a finish gate, the kind that ends a level, with the name and the start date on its banner. */
function kingCompany(solid: Build, planes: Record<string, Plane>) {
  const c = stops[6]!;
  const f = frame(GATE);
  const navy = mix(c.top, c.horizon, 0.16);
  for (const s of [-1, 1]) {
    solid.pile(f, s * 3.95, 0, 0.5, 0.5, 6.1, navy);
    solid.box(f, s * 3.95, 6.45, 0, 0.8, 0.5, 0.8, c.horizon);
  }
  solid.box(f, 0, 5.3, 0, 8.4, 1.9, 0.4, navy);
  solid.box(f, 0, 5.3, -0.22, 7.6, 1.56, 0.06, CREAM);
  planes.kc = plane(sub(f, 0, 5.3, -0.26), 7, 1.3, along(6, -45));
  for (let i = 0; i < 16; i++) solid.box(f, -3.75 + i * 0.5, 4.2, 0, 0.5, 0.3, 0.44, i % 2 ? c.horizon : INK);
}
/** Where the gold gate stands. */
export const GATE = along(6, 16);

/** The end of the line: a pier, a buffer stop and one lamp. */
function pier(solid: Build, glow: Build) {
  const c = stops[7]!;
  const timber = mix(c.top, c.horizon, 0.2);
  const dark = mix(c.deep, c.horizon, 0.1);
  for (let d = -12; d < 12; d += 4) {
    const f = frame(along(7, d + 2), 0, G);
    solid.box(f, 0, -0.15, 0, 7.4, 0.3, 4.02, timber);
    for (const s of [-1, 1]) {
      solid.box(f, s * 3.6, 0.05, 0, 0.2, 0.22, 4.02, dark);
      if ((d + 12) % 8 === 0) solid.pile(f, s * 3.4, 0, 0.4, 0.4, -0.3, dark);
    }
  }
  const stop = frame(along(7, 1.7));
  for (const s of [-1, 1]) solid.box(stop, s * 1.05, -0.2, 0, 0.3, 1.5, 0.3, dark);
  for (let i = 0; i < 6; i++) solid.box(stop, -1.25 + i * 0.5, 0.15, 0, 0.5, 0.5, 0.34, i % 2 ? INK : c.accent);
  const lamp = frame(along(7, -1.5), -3.1, G);
  solid.box(lamp, 0, 2, 0, 0.14, 4, 0.14, dark);
  solid.box(lamp, 0.45, 3.95, 0, 1, 0.12, 0.12, dark);
  glow.box(lamp, 0.85, 3.72, 0, 0.36, 0.32, 0.36, WARM);
}

/** Manhattan, far past the end of the rail: an outline that grows the whole ride. Two rows of plain blocks and four towers people know. */
function skyline() {
  const near = new Build();
  const far = new Build();
  const lights = new Build();
  const f = frame(along(7, 230));
  f.o.y = WATER;
  const roll = dice(7);
  /* The island is tallest in the middle and falls away to both ends. */
  const fall = (x: number) => 1 - 0.85 * Math.min(1, Math.abs(x) / 300) ** 2;
  for (let x = -290; x < 290; ) {
    const w = 8 + roll() * 10;
    const h = (12 + roll() * 22) * fall(x);
    far.box(f, x + w / 2, h / 2, 44, w, h, 10, CREAM);
    x += w + roll() * 2;
  }
  for (let x = -270; x < 270; ) {
    const w = 6 + roll() * 8;
    const h = (7 + roll() * 16) * fall(x);
    near.box(f, x + w / 2, h / 2, 0, w, h, 10, CREAM);
    for (let k = 0; k < h / 4; k++) if (roll() < 0.45) lights.box(f, x + w * (0.2 + 0.6 * roll()), 2 + roll() * Math.max(1, h - 4), -5.1, 1.3, 1.7, 0.1, WARM);
    x += w + roll() * 1.5;
  }
  const stack = (x: number, parts: [number, number][]) => {
    let y = 0;
    for (const [w, h] of parts) {
      near.box(f, x, y + h / 2, 0, w, h, Math.min(w, 10), CREAM);
      y += h;
    }
  };
  stack(-150, [[9, 31], [7.5, 8], [5, 6], [0.8, 11]]);
  stack(-18, [[11, 25], [8.5, 7], [6, 5], [3, 3.5], [0.8, 9]]);
  stack(52, [[7.5, 26], [6, 4.5], [4.2, 4], [2.6, 3.5], [1.2, 3.5], [0.6, 7]]);
  stack(118, [[4.6, 45]]);
  return { near: near.geometry(), far: far.geometry(), lights: lights.geometry(), at: f.o };
}

function build() {
  const solid = new Build();
  const glow = new Build();
  const screens = new Build();
  const planes: Record<string, Plane> = {};
  const lamps: { at: THREE.Vector3; u: number }[] = [];
  cinch(solid, glow, screens, planes);
  metaortho(solid, lamps);
  const train = dumbo(solid, glow, planes);
  const robots = glacwell(solid, glow, planes);
  kingCompany(solid, planes);
  pier(solid, glow);
  return { solid: solid.geometry(), glow: glow.geometry(), screens: screens.geometry(), blocks: [...solid.blocks, ...glow.blocks], planes, lamps, train, robots, sky: skyline() };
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
  const cf = tall ? frame(along(1, 20), 3.2, 4.3, 0.25) : frame(along(1, 17), 7.2, 3.3, 0.4);
  board(solid, cf, 5 * k, 5 * k, INK, mix(a.deep, a.horizon, 0.4));
  planes.cinch = plane(sub(cf, 0, 0, 0.04), 4.4 * k, 4.4 * k);
  for (const x of [-1.5, 0, 1.5]) {
    solid.box(cf, x * k, 2.5 * k + 0.45, -0.35, 0.1, 0.1, 1.3, INK);
    lamps.push({ at: point(cf, x * k, 2.5 * k + 0.32, -1), u: 0 });
  }

  /* MetaOrtho: the board at the head of the pier. */
  const m = stops[2]!;
  const mf = tall ? frame(along(2, 24), 3.4, 4.2, 0.25) : frame(along(2, 19), 7.6, 3.2, 0.42);
  board(solid, mf, 7.2 * k, 4.1 * k, INK, mix(m.deep, m.horizon, 0.3));
  planes.metaortho = plane(sub(mf, 0, 0, 0.04), 6.6 * k, 3.5 * k);

  /* Integrations: a post beside each hoop with the service's sign on it, and a cable from the post to the hoop. */
  const w = stops[5]!;
  const post = mix(w.deep, w.horizon, 0.45);
  for (let i = 0; i < RINGS; i++) {
    const s = i % 2 ? -1 : 1;
    /* Every second post on a side stands taller, so the signs fan out and do not hide each other. */
    const f = frame(ringAt(i), s * (tall ? 1.75 : 2.35), (tall ? 1.4 : 0.6) + ((i >> 1) % 2) * 1.25, s * 0.22);
    solid.box(f, 0, 0, 0.16, 1.46, 1.46, 0.1, post);
    solid.box(f, 0, 0, 0.1, 1.3, 1.3, 0.1, CREAM);
    solid.pile(f, 0, 0.28, 0.14, 0.14, -0.7, post);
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
