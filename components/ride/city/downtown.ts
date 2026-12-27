import * as THREE from "three";
import { SUN } from "../state";
import { dice, point, ramp, sub, tilt, type Frame } from "../kit";
import { at, END, KEPT, open, street, Towers, type District } from "./kit";

/**
 * Downtown: an island past the end of the rail, cut in two by the avenue the sun
 * sets along. A low quay carries it. Wide, low buildings stand at the water, slim
 * towers behind them in clusters, and the grandest line both banks of the avenue.
 * Every shape here is our own. None is a copy of a real building.
 */

/** How high the top of the quay is in a patch from `at`. The water is at 1. The odd fraction keeps it off any plinth another piece lays here. */
const QUAY = 4.07;
/** The front, back and sides of the island on the map. */
const FRONT = -603;
const BACK = -1082;
const SIDE = 474;
/** The right shore swings across the front of the island at its far end. From this x on, the island's front turns to run beside it, with a canal 9 wide between the two. */
const CORNER = 112;
const TURN = 0.1067;
/** The z of the front of the island at any x. */
const front = (x: number) => (x < CORNER ? FRONT : -609.6 - x * Math.tan(TURN));

/* The avenue runs from the end of the rail toward the sun. A spot by it is `s` along and `t` across, and `YAW` squares a building to it. */
const YAW = Math.atan2(-SUN.x, -SUN.z);
const COS = Math.cos(YAW);
const SIN = Math.sin(YAW);
const bank = (s: number, t: number, turn = 0) => at(END.x - SIN * s + COS * t, END.z - COS * s - SIN * t, YAW + turn);
/** Which way across, up and along are, on the avenue. */
const AXES = bank(0, 0);
/** The middle of the avenue at a depth on the map. */
const middle = (z: number) => END.x + (z - END.z) * (SIN / COS);

/** What a tower looks like, apart from its shape. */
type Skin = { tone: number; lit: number; style: number; seed: number };
const skin = ({ roll }: District): Skin => {
  const k = roll();
  /* Most walls are dark, some are middling, and one in eight is pale stone. */
  return { tone: k < 0.5 ? roll() * 0.4 : k < 0.87 ? 0.4 + roll() * 0.6 : 1.1 + roll() * 0.5, lit: 0.05 + roll() * roll() * 0.42, style: 1 + Math.floor(roll() * 3), seed: roll() };
};

/**
 * The shader draws a bay 2.4 wide and a floor 3.2 tall. A patch squeezed along its
 * sides makes them smaller, so glass can have the thin bars it really has. This is a
 * box on such a patch: `u` and `v` say how much smaller its bays and floors are.
 */
const pane = (b: Towers, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, u: number, v: number, tone: number, lit: number, style: number, seed: number) =>
  b.box({ o: point(f, x, y, z), x: f.x.clone().multiplyScalar(u), y: f.y.clone().multiplyScalar(v), z: f.z.clone().multiplyScalar(u) }, 0, 0, 0, w / u, h / v, d / u, tone, lit, style, seed);
/** A lamp's glass: one lit pane on each side, between dark corner bars. */
const lamp = (b: Towers, f: Frame, x: number, y: number, z: number, w: number, h: number) => pane(b, f, x, y, z, w, h, w, w / 2.4, h / 3.2, 0.3, 1, 2, 0.4);
/** A street lamp: a thin post, a small glass head, a cap no wider than it needs and a point on top. `h` is how high the middle of the glass is, `w` how wide it is. */
const post = (b: Towers, f: Frame, y: number, h: number, w: number) => {
  b.box(f, 0, y + (h - w * 0.65) / 2, 0, w * 0.24, h - w * 0.65, w * 0.24, 0.2, 0, 0, 0);
  lamp(b, f, 0, y + h, 0, w, w * 1.3);
  b.box(f, 0, y + h + w * 0.72, 0, w * 1.14, w * 0.14, w * 1.14, 0.9, 0, 0, 0);
  b.box(f, 0, y + h + w * 0.98, 0, w * 0.2, w * 0.4, w * 0.2, 0.9, 0, 0, 0);
};
/** An unbroken line of light along a patch's x, `tall` high. It leans out on the `s` side, so it shows from the water and from the air. */
const strip = (b: Towers, f: Frame, y: number, z: number, long: number, tall: number, s: number) => {
  const out = f.z.clone().multiplyScalar(0.835 * s).addScaledVector(f.y, 0.55);
  const rise = f.y.clone().multiplyScalar(0.835).addScaledVector(f.z, -0.55 * s);
  /* The box stops short of the top of its floor, so there is more glass in it than wall. */
  b.box({ o: point(f, 0, y, z), x: f.x.clone().multiplyScalar(0.8), y: rise.multiplyScalar(tall / 2.5), z: out }, 0, 0, 0, long / 0.8, 2.5, 0.08, 1.6, 1, 3, 0.4);
};
/** The shader puts no lights on a face that looks up. Glass that lies flat says it leans this way instead. Such a sheet has a little thickness, or its two faces would flicker through each other from far off. */
const LEAN = new THREE.Vector3(0, 0.55, 0.835);
/** A flat sheet of lit glass on a patch, `w` across and `d` along, with bays of `u` by `v`. */
const sheet = (b: Towers, f: Frame, x: number, y: number, z: number, w: number, d: number, u: number, v: number, lit: number, style: number, seed: number) =>
  b.box({ o: point(f, x, y, z), x: f.x.clone().multiplyScalar(u / 2.4), y: f.z.clone().multiplyScalar(v / 3.2), z: LEAN }, 0, 0, 0, (w * 2.4) / u, (d * 3.2) / v, 0.1, 0.9, lit, style, seed);

/** A block of floors from one height to another. No two towers have quite the same size of window. */
const block = ({ b }: District, f: Frame, x: number, z: number, y0: number, y1: number, w: number, d: number, s: Skin) => {
  const k = 0.66 + 0.26 * ((s.seed * 7.3) % 1);
  /* Ribbon glass is lit three bays at a time, so its bays are narrower. */
  pane(b, f, x, (y0 + y1) / 2, z, w, y1 - y0, d, s.style === 3 ? k * 0.75 : k, k, s.tone, s.lit, s.style, s.seed);
};
/** A ledge that stands out a little from the wall under it. */
const lip = ({ b }: District, f: Frame, x: number, z: number, y: number, w: number, d: number, tone: number, t = 0.9) => b.box(f, x, y + t / 2, z, w + 1.2, t, d + 1.2, tone + 0.25, 0, 0, 0);
/** What stands on a roof: a pale rim round darker felt, and then a tank on legs, a plant room, a mast, or a rooflight with a plant room beside it. No roof is left bare. */
const roof = ({ b, roll }: District, f: Frame, y: number, w: number, d: number, tone: number) => {
  b.box(f, 0, y + 0.5, 0, w, 1, d, tone + 0.35, 0, 0, 0);
  b.box(f, 0, y + 0.55, 0, w - 0.9, 1.1, d - 0.9, tone - 0.15, 0, 0, 0);
  const k = roll();
  if (k < 0.3) {
    const [x, z] = [(roll() - 0.5) * w * 0.4, (roll() - 0.5) * d * 0.4];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.box(f, x + i * 1.1, y + 1.9, z + j * 1.1, 0.24, 1.8, 0.24, tone - 0.2, 0, 0, 0);
    b.box(f, x, y + 4.4, z, 3.2, 3.4, 3.2, tone + 0.3, 0, 0, 0);
    b.box(f, x, y + 6.4, z, 2.2, 0.7, 2.2, tone + 0.05, 0, 0, 0);
  } else if (k < 0.62) {
    b.box(f, (roll() - 0.5) * w * 0.3, y + 1.9, (roll() - 0.5) * d * 0.3, w * 0.4, 3.2, d * 0.36, tone + 0.2, 0, 0, 0);
    b.box(f, w * 0.28, y + 1.2, -d * 0.26, 1.6, 1.8, 1.6, tone + 0.45, 0, 0, 0);
  } else if (k < 0.8) {
    b.box(f, 0, y + 1.5, 0, w * 0.3, 2.4, d * 0.3, tone + 0.25, 0, 0, 0);
    b.box(f, 0, y + 2.4 + w * 0.5, 0, 0.5, w, 0.5, tone - 0.2, 0, 0, 0);
  } else {
    sheet(b, f, -w * 0.14, y + 1.2, 0, w * 0.44, d * 0.6, 1.4, 2, 0.7, 1, (k * 37) % 1);
    b.box(f, w * 0.27, y + 2, d * 0.1, w * 0.22, 3, d * 0.4, tone + 0.3, 0, 0, 0);
  }
};
/** One floor with every light on. */
const glowing = ({ b }: District, f: Frame, x: number, z: number, y: number, w: number, d: number, tall = 3.2) => pane(b, f, x, y + tall / 2, z, w, tall, d, 0.6, tall / 3.2, 0.8, 0.94, 2, 0.37);
/** A mast in two thicknesses. */
const needle = ({ b }: District, f: Frame, x: number, z: number, y: number, h: number, t = 1.3) => {
  b.box(f, x, y + h * 0.28, z, t * 0.8, h * 0.56, t * 0.8, 0.3, 0, 0, 0);
  b.box(f, x, y + h * 0.76, z, t * 0.36, h * 0.48, t * 0.36, 0.1, 0, 0, 0);
};

type Shape = (c: District, f: Frame, w: number, d: number, h: number, s: Skin) => void;

/** One shaft, belted by its plant floors, with a cap set in from the edge. */
const shaft: Shape = (c, f, w, d, h, s) => {
  block(c, f, 0, 0, 0, h, w, d, s);
  for (let y = 38; y < h - 20; y += 42) c.b.box(f, 0, y, 0, w + 0.7, 2.6, d + 0.7, s.tone + 0.3, 0, 0, 0);
  const k = c.roll();
  if (k < 0.45) {
    /* A lower wing on one end, so it is not a plain post. */
    const side = c.roll() < 0.5 ? -1 : 1;
    const wing = h * (0.45 + c.roll() * 0.3);
    block(c, f, side * w * 0.5, 0, 0, wing, 5, d * 0.62, { ...s, tone: s.tone + 0.12 });
    lip(c, f, side * w * 0.5, 0, wing, 5, d * 0.62, s.tone);
  } else if (k < 0.75) {
    /* Pale ribs up the two broad sides. */
    for (const i of [-1, 0, 1]) for (const j of [-1, 1]) c.b.box(f, i * w * 0.32, (h + 2) / 2, (j * (d + 0.6)) / 2, 1.3, h + 2, 0.8, s.tone + 0.35, 0, 0, 0);
  }
  roof(c, f, h, w, d, s.tone);
};

/** Four corner piers that run past the roof, with the glass set back between them. */
const piers: Shape = (c, f, w, d, h, s) => {
  block(c, f, 0, 0, 0, h, w - 1.6, d - 1.6, s);
  for (const i of [-1, 1]) for (const j of [-1, 1]) c.b.box(f, (i * (w - 2.8)) / 2, (h + 5) / 2, (j * (d - 2.8)) / 2, 2.8, h + 5, 2.8, s.tone + 0.35, 0, 0, 0);
  glowing(c, f, 0, 0, h, w - 5, d - 5);
  lip(c, f, 0, 0, h + 3.2, w - 5, d - 5, s.tone);
  c.b.box(f, 0, h + 5.2, -d * 0.1, w * 0.34, 2.4, d * 0.3, s.tone + 0.45, 0, 0, 0);
};

/** A thin slab on a wide podium with a garden roof. */
const podium: Shape = (c, f, w, d, h, s) => {
  const base = QUAY + 9 + c.roll() * 7;
  const side = c.roll() < 0.5 ? -1 : 1;
  block(c, f, 0, 0, 0, base, w, d, { ...s, tone: s.tone + 0.2, lit: 0.45, style: 3 });
  lip(c, f, 0, 0, base, w, d, s.tone);
  const [tw, x] = [w * 0.52, side * w * 0.2];
  block(c, f, x, 0, base, h, tw, d * 0.8, s);
  /* A blank spine up the end of the slab holds the lifts. */
  c.b.box(f, x - side * tw * 0.5, (base + h + 5) / 2, 0, 3.2, h + 5 - base, d * 0.36, s.tone + 0.35, 0, 0, 0);
  lip(c, f, x, 0, h, tw, d * 0.8, s.tone);
  /* A sheet of glass over the hall in the low part. */
  sheet(c.b, f, -side * w * 0.28, base + 1.02, 0, w * 0.26, d * 0.7, 1.5, 2.2, 0.8, 1, s.seed);
};

/** Two towers on one base, joined by a bridge of lit floors. */
const twins: Shape = (c, f, w, d, h, s) => {
  const t = w * 0.37;
  const base = QUAY + 8;
  block(c, f, 0, 0, 0, base, w, d, { ...s, lit: 0.6, style: 3 });
  lip(c, f, 0, 0, base, w, d, s.tone);
  for (const i of [-1, 1]) {
    const top = i < 0 ? h : h * 0.9;
    const x = (i * (w - t)) / 2;
    block(c, f, x, 0, base, top, t, d * 0.82, { ...s, seed: s.seed + i * 0.2 });
    block(c, f, x, 0, top, top + 7, t * 0.7, d * 0.6, { ...s, tone: s.tone + 0.2 });
    glowing(c, f, x, 0, top + 7, t * 0.45, d * 0.4);
    needle(c, f, x, 0, top + 10, h * 0.13);
  }
  for (const y of h > 110 ? [h * 0.36, h * 0.7] : [h * 0.62]) {
    glowing(c, f, 0, 0, y, w * 0.3, d * 0.42);
    c.b.box(f, 0, y - 0.6, 0, w * 0.3, 1.2, d * 0.5, s.tone + 0.4, 0, 0, 0);
    c.b.box(f, 0, y + 3.8, 0, w * 0.3, 1.2, d * 0.5, s.tone + 0.4, 0, 0, 0);
  }
};

/** Terraces, each one smaller than the last, with a lit room at the top. */
const ziggurat: Shape = (c, f, w, d, h, s) => {
  const n = Math.max(4, Math.min(5, Math.round(h / 9)));
  for (let i = 0; i < n; i++) {
    const k = 1 - (i / n) * 0.76;
    block(c, f, 0, 0, i === 0 ? 0 : (h * i) / n, (h * (i + 1)) / n, w * k, d * k, s);
    lip(c, f, 0, 0, (h * (i + 1)) / n - 0.6, w * k, d * k, s.tone, 1.1);
  }
  glowing(c, f, 0, 0, h + 0.5, w * 0.17, d * 0.17, 4);
  c.b.box(f, 0, h + 5, 0, w * 0.24, 1, d * 0.24, s.tone + 0.3, 0, 0, 0);
};

/** A square shaft that draws in to a point through a run of setbacks, with light at each of the last few. */
const crown: Shape = (c, f, w, d, h, s) => {
  const body = h * 0.66;
  block(c, f, 0, 0, 0, body * 0.42, w, d, s);
  lip(c, f, 0, 0, body * 0.42, w, d, s.tone);
  block(c, f, 0, 0, body * 0.42, body, w * 0.86, d * 0.86, s);
  let y = body;
  for (let i = 0; i < 5; i++) {
    const k = 0.74 - i * 0.135;
    const th = (h - body) * (0.3 - i * 0.05);
    if (i % 2 === 0) lip(c, f, 0, 0, y - 0.4, w * (k + 0.1), d * (k + 0.1), s.tone, 0.8);
    block(c, f, 0, 0, y, y + th, w * k, d * k, { ...s, tone: s.tone + 0.1 * i, lit: i > 2 ? 0.95 : s.lit, style: 2 });
    y += th;
  }
  c.b.box(f, 0, y + 0.6, 0, w * 0.26, 1.2, d * 0.26, s.tone + 0.5, 0, 0, 0);
  needle(c, f, 0, 0, y + 1, h * 0.2);
};

/** Two square shafts turned an eighth of a turn from each other, so it reads as round. */
const round: Shape = (c, f, w, d, h, s) => {
  const g = sub(f, 0, 0, 0, Math.PI / 4);
  const r = Math.min(w, d) * 0.88;
  const drum = (y0: number, y1: number, k: number, over: Partial<Skin> = {}) => {
    for (const p of [f, g]) block(c, p, 0, 0, y0, y1, r * k, r * k, { ...s, style: 3, ...over });
  };
  drum(0, h * 0.74, 1);
  drum(h * 0.74, h * 0.92, 0.8);
  drum(h * 0.92, h, 0.58, { lit: 0.95, style: 2 });
  for (const [y, k] of [[h * 0.74, 1.05], [h * 0.92, 0.86], [h, 0.66]] as const) for (const p of [f, g]) c.b.box(p, 0, y, p === f ? 0 : 0.02, r * k, p === f ? 1.4 : 1.1, r * k, s.tone + 0.35, 0, 0, 0);
  needle(c, f, 0, 0, h + 0.6, h * 0.16);
};

/** Three slices side by side, each a different height, with the seams set back. */
const slices: Shape = (c, f, w, d, h, s) => {
  const tall = [0.74, 1, 0.56];
  if (c.roll() < 0.5) tall.reverse();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * w * 0.34;
    const top = h * tall[i]!;
    block(c, f, x, 0, 0, top, w * 0.3, d * (i === 1 ? 1 : 0.86), { ...s, seed: s.seed + i * 0.13 });
    glowing(c, f, x, 0, top, w * 0.24, d * 0.7);
    lip(c, f, x, 0, top + 3.2, w * 0.24, d * 0.7, s.tone);
  }
  c.b.box(f, 0, h * 0.27, 0, w * 0.96, h * 0.54, d * 0.7, s.tone - 0.1, 0, 0, 0);
};

/** A stack of blocks, each turned a little more than the one under it. */
const twist: Shape = (c, f, w, d, h, s) => {
  const n = Math.round(h / 13);
  const r = Math.min(w, d) * 0.84;
  for (let i = 0; i < n; i++) {
    const g = sub(f, 0, 0, 0, i * 0.085);
    const k = 1 - (i / n) * 0.3;
    block(c, g, 0, 0, i === 0 ? 0 : (h * i) / n + 1.2, (h * (i + 1)) / n, r * k, r * k, s);
    c.b.box(g, 0, (h * (i + 1)) / n + 0.6, 0, r * k * 0.86, 1.4, r * k * 0.86, s.tone - 0.2, 0, 0, 0);
  }
  const g = sub(f, 0, 0, 0, n * 0.085);
  glowing(c, g, 0, 0, h + 1.2, r * 0.6, r * 0.6);
  c.b.box(g, 0, h + 5, 0, r * 0.68, 1.2, r * 0.68, s.tone + 0.3, 0, 0, 0);
};

/** Two legs and a deep lintel: a tower with a tall door through it. */
const portal: Shape = (c, f, w, d, h, s) => {
  const leg = w * 0.32;
  for (const i of [-1, 1]) block(c, f, (i * (w - leg)) / 2, 0, 0, h * 0.78, leg, d, { ...s, seed: s.seed + i * 0.1 });
  block(c, f, 0, 0, 0, h * 0.3, w * 0.5, d * 0.7, { ...s, tone: s.tone + 0.15 });
  glowing(c, f, 0, 0, h * 0.78, w - 1.4, d - 1.4);
  block(c, f, 0, 0, h * 0.78 + 3.2, h, w, d, s);
  lip(c, f, 0, 0, h, w, d, s.tone, 1.2);
  c.b.box(f, 0, h + 3, 0, w * 0.5, 3.8, d * 0.5, s.tone + 0.1, 0, 0, 0);
  sheet(c.b, f, 0, h + 5.05, 0, w * 0.4, d * 0.36, 1.4, 2, 0.85, 1, s.seed);
};

/** A shaft cut off at a slant, with the slope kept as a pale sheet. */
const slant: Shape = (c, f, w, d, h, s) => {
  const rise = d * 0.62;
  const n = 7;
  block(c, f, 0, 0, 0, h - rise, w, d, s);
  /* The wedge is a flight of steps, and one tipped sheet lies along their noses. */
  for (let i = 1; i < n; i++) {
    const deep = d * (1 - i / n);
    block(c, f, 0, -d / 2 + deep / 2, h - rise + (rise * (i - 1)) / n, h - rise + (rise * i) / n, w, deep, s);
  }
  const g = ramp(f, 0, h - rise / 2 + 0.2, 0, Math.atan2(rise, d));
  c.b.box(g, 0, 0, 0, w + 0.8, 1, Math.hypot(rise, d) + 0.6, s.tone + 0.5, 0, 0, 0);
  /* Glass down most of the slope, with some of it lit. */
  const o = point(g, 0, 0.54, 0);
  c.b.box({ o, x: g.x.clone().multiplyScalar(0.8), y: g.z.clone().multiplyScalar(0.8), z: LEAN }, 0, 0, 0, (w - 2.4) / 0.8, (Math.hypot(rise, d) - 3) / 0.8, 0.04, s.tone + 0.3, 0.3, 1, s.seed);
  needle(c, f, 0, -d / 2 + 1.6, h - rise / n - 0.5, h * 0.14, 1.1);
};

/** Half built: finished floors, then bare columns and decks, and a crane beside it. */
const rising: Shape = (c, f, w, d, h, s) => {
  const { b, roll } = c;
  const done = h * 0.62;
  block(c, f, 0, 0, 0, done, w, d, { ...s, lit: 0.04 });
  const decks = Math.max(3, Math.round((h - done) / 6));
  const step = (h - done) / decks;
  for (let i = 1; i <= decks; i++) b.box(f, 0, done + i * step - 0.4, 0, w * (i === decks ? 0.7 : 1), 0.8, d, s.tone + 0.3, 0, 0, 0);
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) b.box(f, i * (w / 2 - 1), (done + h) / 2 - (i > 0 ? step : 0), j * (d / 2 - 1), 1, h - done - (i > 0 ? step * 2 : 0), 1, s.tone + 0.1, 0, 0, 0);
  b.box(f, 0, (done + h + 5) / 2, 0, w * 0.32, h + 5 - done, d * 0.32, s.tone - 0.1, 0, 0, 0);
  /* The crane: a mast up the side, a cab, a long arm, a short one with its weight, and the two stays. */
  const top = h + 17;
  const x = w / 2 + 2;
  b.box(f, x, top / 2, 0, 1.8, top, 1.8, 0.9, 0, 0, 0);
  const g = sub(f, x, top, 0, roll() * 6);
  b.box(g, 9, 0, 0, 34, 1.3, 1.3, 1, 0, 0, 0);
  b.box(g, -9, -1.8, 0, 4, 3.4, 2.2, 0.3, 0, 0, 0);
  b.box(g, 0, 4, 0, 1.2, 8, 1.2, 0.9, 0, 0, 0);
  b.box(tilt(g, 0, 8, 0, -0.38), 10, 0, 0, 20, 0.6, 0.6, 0.7, 0, 0, 0);
  b.box(tilt(g, 0, 8, 0, 0.72), -5.5, 0, 0, 11, 0.6, 0.6, 0.7, 0, 0, 0);
};

/** The kind that lines the avenue: a lit arcade on the quay, terraces that step back as it climbs, a lamp floor at each, piers up its corners and a tall lit crown. */
const grand: Shape = (c, f, w, d, h, s) => {
  const { b } = c;
  glowing(c, f, 0, 0, QUAY, w, d, 6);
  b.box(f, 0, QUAY + 6.8, 0, w + 1.6, 1.6, d + 1.6, s.tone + 0.5, 0, 0, 0);
  let y = QUAY + 7.6;
  let k = 1;
  for (const to of [0.24, 0.46, 0.68, 0.84]) {
    const [tw, td, top] = [w * k, d * k, h * to];
    block(c, f, 0, 0, y, top, tw - 1.4, td - 1.4, s);
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(f, i * (tw / 2 - 1.3), (y + top + 3) / 2, j * (td / 2 - 1.3), 2.6, top + 3 - y, 2.6, s.tone + 0.4, 0, 0, 0);
    glowing(c, f, 0, 0, top, tw - 4, td - 4);
    lip(c, f, 0, 0, top + 3.2, tw - 4, td - 4, s.tone);
    y = top + 4.1;
    k -= 0.15;
  }
  /* Three tops, so no two neighbors end the same way. */
  const [tw, td] = [w * k, d * k];
  const top = c.roll();
  if (top < 0.34) {
    /* A lantern: one tall lit room under a flat stone, and a mast. */
    glowing(c, f, 0, 0, y, tw, td, h * 0.1);
    y += h * 0.1;
    b.box(f, 0, y + 0.8, 0, tw + 1.6, 1.6, td + 1.6, s.tone + 0.5, 0, 0, 0);
    b.box(f, 0, y + 3.4, 0, w * 0.24, 4, d * 0.24, s.tone + 0.2, 0, 0, 0);
    needle(c, f, 0, 0, y + 5, h * 0.2, 1.8);
  } else if (top < 0.67) {
    /* A stepped point, dark, with a thin line of light at each step. */
    for (let i = 0; i < 6; i++) {
      const q = 1 - i * 0.16;
      block(c, f, 0, 0, y, y + h * 0.026, tw * q, td * q, { ...s, style: 0 });
      b.box(f, 0, y + h * 0.026 + 0.7, 0, tw * q - 1.2, 1.4, td * q - 1.2, 0.8, 1, 2, 0.4);
      y += h * 0.026 + 1.4;
    }
    needle(c, f, 0, 0, y, h * 0.13);
  } else {
    /* An open crown: tall fins on all four sides round a dark core. */
    b.box(f, 0, y + h * 0.05, 0, tw * 0.6, h * 0.1, td * 0.6, 0.8, 0.94, 2, 0.6);
    for (const i of [-1, -0.33, 0.33, 1]) for (const j of [-1, 1]) {
      const tall = h * (Math.abs(i) === 1 ? 0.17 : 0.13);
      b.box(f, (i * (tw - 2)) / 2, y + tall / 2, (j * (td - 1.4)) / 2, 1.8, tall, 1.4, s.tone + 0.45, 0, 0, 0);
      if (Math.abs(i) < 1) b.box(f, (j * (tw - 1.4)) / 2, y + tall / 2, (i * (td - 2)) / 2, 1.4, tall, 1.8, s.tone + 0.45, 0, 0, 0);
    }
  }
};

/** The ground floor of a tower on the avenue: stone piers every few bays, a plinth, a transom across the glass, and in the middle of the front a dark doorway under a canopy with a line of light on its edge. `a` is which way along x the avenue lies. */
function arcade(b: Towers, f: Frame, w: number, d: number, tone: number, a: number) {
  const stone = tone + 0.75;
  b.box(f, 0, QUAY + 0.45, 0, w + 0.5, 0.9, d + 0.5, stone, 0, 0, 0);
  b.box(f, 0, QUAY + 4.35, 0, w + 0.36, 0.42, d + 0.36, stone - 0.2, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const wide = i % 5 ? 1.5 : 2.4;
    b.box(f, a * (w / 2 + 0.6 - wide / 2), QUAY + 3, (i / 5 - 0.5) * (d + 1.2 - 2.4), wide, 5.98, wide, stone, 0, 0, 0);
  }
  /* The two ends turn the corner with the same piers. */
  for (const j of [-1, 1]) for (const x of [0.17, -0.17, -0.47]) b.box(f, a * x * w, QUAY + 3, j * (d / 2 + 0.1), 1.5, 5.97, 1, stone, 0, 0, 0);
  const face = a * (w / 2);
  b.box(f, face, QUAY + 2.5, 0, 0.8, 4.9, d / 5 - 1.3, 0, 0, 0, 0);
  pane(b, f, face + a * 0.42, QUAY + 2.1, 0, 0.12, 3.2, 2.8, 0.29, 1, 1.4, 0.3, 2, 0.6);
  b.box(f, face + a * 1.7, QUAY + 4.75, 0, 3.2, 0.3, d / 5 - 0.6, stone + 0.6, 0, 0, 0);
  /* The line of light runs along z here, so it is laid on a patch turned to it. */
  strip(b, sub(f, face + a * 3.48, 0, 0, Math.PI / 2), QUAY + 4.75, 0, d / 5 - 0.6, 0.42, a);
}

/** The street front of a waterfront block: piers, and a dark door under a canopy. The water is on its +z side. */
function shopfront(b: Towers, f: Frame, w: number, d: number, tone: number) {
  const z = d / 2;
  for (const x of [-0.5, -0.25, 0.25, 0.5]) b.box(f, x * (w - 1.8), QUAY + 1.62, z - 0.4, 1.6, 3.2, 1.1, tone + 0.6, 0, 0, 0);
  b.box(f, 0, QUAY + 1.4, z - 0.5, 3.6, 2.8, 0.8, 0, 0, 0, 0);
  b.box(f, 0, QUAY + 3, z + 0.9, 5.4, 0.3, 2.6, tone + 1.1, 0, 0, 0);
}

/** Low and wide, for the waterfront: a long block with a sawtooth or terraced roof and a lit ground floor. */
const wharf: Shape = (c, f, w, d, h, s) => {
  const { b, roll } = c;
  glowing(c, f, 0, 0, QUAY, w - 1.6, d - 1.6);
  block(c, f, 0, 0, QUAY + 3.2, h, w, d, s);
  /* Its roof is what shows from the air, so it is pale whatever the walls are. */
  const pale = 0.75 + s.seed * 0.4;
  b.box(f, 0, h + 0.4, 0, w + 1.2, 0.8, d + 1.2, pale, 0, 0, 0);
  if (roll() < 0.5) {
    const n = Math.max(2, Math.round(w / 8));
    for (let i = 0; i < n; i++) b.box(tilt(f, (i - (n - 1) / 2) * ((w - 2) / n), h + 1.4, 0, 0.42), 0, 0, 0, (w - 2) / n, 2, d - 2, pale - 0.2, 0, 0, 0);
    /* Two flues stand up through the sawtooth. */
    for (const i of [-1, 1]) b.box(f, i * w * 0.3, h + 3.4, -d * 0.26, 1.4, 6, 1.4, 0.2, 0, 0, 0);
  } else {
    block(c, f, -w * 0.14, 0, h + 0.8, h + 7.6, w * 0.56, d * 0.66, s);
    b.box(f, -w * 0.14, h + 8, 0, w * 0.56 + 1.2, 0.8, d * 0.66 + 1.2, pale, 0, 0, 0);
    b.box(f, w * 0.32, h + 2, d * 0.22, 3.4, 2.6, 3.4, s.tone + 0.2, 0, 0, 0);
    /* A rooflight along the top, a tank, and a duct across the low roof. */
    sheet(b, f, -w * 0.14, h + 8.55, 0, w * 0.4, d * 0.36, 1.4, 2, 0.85, 1, s.seed);
    b.box(f, w * 0.32, h + 2.4, -d * 0.24, 2.2, 3.4, 2.2, pale + 0.2, 0, 0, 0);
    b.box(f, w * 0.32, h + 1.4, 0, 1.2, 1.2, d * 0.5, 0.2, 0, 0, 0);
  }
};

/** Where the skyline gathers: [x, z, how wide, how tall]. The tallest group stands well back, so its tops stay in the picture from the start of the ride. */
const PEAKS: [number, number, number, number][] = [
  [84, -985, 92, 138],
  [100, -810, 58, 92],
  [-214, -965, 84, 136],
  [-148, -740, 50, 64],
  [214, -775, 54, 92],
  [326, -955, 70, 128],
  [-345, -790, 58, 92],
  [402, -770, 40, 58],
  [-410, -960, 40, 48],
];
const height = (x: number, z: number) => {
  let h = 30;
  for (const [px, pz, r, tall] of PEAKS) h += tall * Math.exp(-(((x - px) ** 2 + (z - pz) ** 2) / (r * r)));
  return h;
};

/** Parks and squares, left empty of buildings: [x, z, radius]. */
const PARKS: [number, number, number][] = [
  [92, -712, 27],
  [-312, -905, 38],
  [320, -705, 32],
  [205, -935, 28],
  [-255, -690, 24],
];

/** How far out from the middle of a park the road round it runs. */
const ringAt = (r: number) => r * 0.75 + 4.9;

/** Which building goes on a lot of a given height. */
const pick = (h: number, k: number): Shape => {
  if (h < 34) return k < 0.3 ? ziggurat : k < 0.72 ? shaft : wharf;
  if (h < 72) return [shaft, shaft, podium, piers, slices, ziggurat, slant, rising, round][Math.floor(k * 9)]!;
  return [crown, piers, round, twins, slices, twist, portal, slant, podium, shaft, crown][Math.floor(k * 11)]!;
};

/** The quay the whole island stands on, its sea walls, and everything that pokes out into the water from it. */
function ground({ b }: District) {
  const own = dice(977);
  /* The slab, in strips across the map. Each strip ends under the embankment of the avenue. */
  const rows = 10;
  const deep = (FRONT - BACK) / rows;
  for (let i = 0; i < rows; i++) {
    const z = FRONT - (i + 0.5) * deep;
    const cut = 53 / COS;
    for (const s of [-1, 1]) {
      const inner = middle(z) + s * cut;
      /* The front right corner is cut off at a slant, and is laid below. */
      if (s > 0 && i < 2) continue;
      b.box(at((s * SIDE + inner) / 2, z), 0, QUAY / 2, 0, Math.abs(s * SIDE - inner), QUAY, deep, 0.35, 0, 0, 0);
    }
  }
  /* The front right corner: a block by the avenue, a slab that runs beside the canal, and the ground behind them. */
  const seam = -662;
  const rear = FRONT - 2 * deep;
  const inner = middle(FRONT) + 50 / COS;
  b.box(at((inner + CORNER) / 2, (FRONT + seam) / 2), 0, QUAY / 2, 0, CORNER - inner, QUAY, FRONT - seam, 0.35, 0, 0, 0);
  const back = middle(rear) + 53 / COS;
  b.box(at((back + SIDE) / 2, (seam + rear) / 2), 0, QUAY / 2, 0, SIDE - back, QUAY, seam - rear, 0.35, 0, 0, 0);
  const long = (SIDE - CORNER) / Math.cos(TURN);
  b.box(canal((CORNER + SIDE) / 2), 0, (QUAY - 0.06) / 2, -22, long, QUAY - 0.06, 44, 0.35, 0, 0, 0);
  /* Lamps on the kerb of the near two cross streets. Nobody sees the far two from low down. */
  for (const z of STREETS.slice(0, 2)) for (const s of [-1, 1]) {
    for (let x = middle(z) + s * 112; Math.abs(x) < SIDE - 12; x += s * 62) {
      if (!open(x, z, 8) || PARKS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 4)) continue;
      const f = at(x, z - 4.1);
      b.box(f, 0, QUAY + 3, 0, 0.26, 6, 0.26, 0.2, 0, 0, 0);
      lamp(b, f, 0, QUAY + 6.6, 0, 1, 1.3);
    }
  }
  /* The embankment down each side of the avenue: a high walk, and a landing one step down by the water. */
  const [from, to] = [(END.z - FRONT) / COS, (END.z - BACK) / COS];
  for (const s of [-1, 1]) {
    /* The front of the island is square to the map and not to the avenue, so each bank starts where its own corner meets the front. */
    const start = from - s * 52 * (SIN / COS) + 6;
    const long = to - start;
    b.box(bank(start + long / 2, s * 54), 0, (QUAY + 0.6) / 2, 0, 20, QUAY + 0.6, long, 0.7, 0, 0, 0);
    b.box(bank(start + long / 2, s * 42.6), 0, 1.25, 0, 5, 2.5, long - 6, 0.4, 0, 0, 0);
    b.box(bank(start + long / 2, s * 45), 0, QUAY + 1.2, 0, 1, 1.4, long, 1.1, 0, 0, 0);
    /* One line of light under the rail, the whole way down. From far off it is what draws the bank. */
    strip(b, sub(bank(start + long / 2, s * 44.34), 0, 0, 0, Math.PI / 2), QUAY + 1.45, 0, long, 0.42, -s);
    /* Boat vaults in the face of the wall, some with a light on. Their light lies on the water. */
    b.box({ o: point(bank(start + long / 2, s * 44), 0, 3.56, 0), x: AXES.x, y: AXES.y.clone().multiplyScalar(1.9 / 3.2), z: AXES.z.clone().multiplyScalar(2) }, 0, 0, 0, 0.3, 3.2, (long - 8) / 2, 0.75, 0.6, 2, 0.23);
    /* Traffic on the walk. */
    lane(b, bank(start + long / 2, s * 50.6), 0, QUAY + 0.75, 0, 1, long - 4, 0.66, 0.3);
    /* Tall lamps in pairs down both banks, so the avenue is drawn by its lights. */
    for (let d = start + 6; d < to; d += 26) {
      const f = bank(d, s * 48);
      post(b, f, QUAY + 0.6, 8.6, 0.95);
    }
    /* Landing stages, each with a lamp at the water. A water bus lies at every other one. */
    for (let d = start + 18, k = 0; d < to; d += 48, k++) {
      if (BRIDGES.some((at) => Math.abs(at - d) < 9.5)) continue;
      const f = bank(d, s * 38.4);
      b.box(f, 0, 1.6, 0, 6, 0.5, 11, 0.9, 0, 0, 0);
      b.box(f, -s * 2.4, 2, -5, 0.4, 3.8, 0.4, 0.2, 0, 0, 0);
      lamp(b, f, -s * 2.4, 4.4, -5, 0.9, 1.2);
      if (k % 2 === (s > 0 ? 0 : 1)) waterbus(b, bank(d, s * 33.6, s > 0 ? 0 : Math.PI));
    }
    /* Channel marks: a float, a post and a lamp. Two lines of them lead to the sun. */
    for (let d = 166; d < to; d += 43) {
      if (BRIDGES.some((at) => Math.abs(at - d) < 7)) continue;
      const f = bank(d, s * 15);
      /* They grow with distance, so the far ones still show from the end of the rail. */
      const k = Math.min(1.9, 0.9 + (d - 166) / 260);
      b.box(f, 0, 1.2, 0, 1.7 * k, 0.9, 1.7 * k, 0.9, 0, 0, 0);
      b.box(f, 0, 1.6 + 1.3 * k, 0, 0.3 * k, 2.6 * k, 0.3 * k, 0.5, 0, 0, 0);
      lamp(b, f, 0, 1.6 + 3.1 * k, 0, 0.9 * k, 1.4 * k);
    }
  }
  for (const d of BRIDGES) bridge(b, d);
  lights(b);
  /* The sea wall round the outside. */
  const wall = (f: Frame, w: number, d: number, up = 1.4) => b.box(f, 0, (QUAY + up) / 2, 0, w, QUAY + up, d, 1, 0, 0, 0);
  const edge = middle(FRONT) - 46 / COS;
  wall(at((edge - SIDE) / 2, FRONT), edge + SIDE, 1.6);
  const near = middle(FRONT) + 46 / COS;
  wall(at((near + CORNER) / 2, FRONT), CORNER - near, 1.6);
  wall(at(CORNER, (FRONT + front(CORNER)) / 2), 1.6, FRONT - front(CORNER), 1.35);
  wall(canal((CORNER + SIDE) / 2), long, 1.6);
  wall(at(-SIDE, (FRONT + BACK) / 2), 1.6, FRONT - BACK, 1.3);
  wall(at(SIDE, (front(SIDE) + BACK) / 2), 1.6, front(SIDE) - BACK, 1.3);
  /* Lamps along the front walk, with a tree now and then. */
  for (let x = -460; x < 470; x += 23) {
    if (Math.abs(x - middle(FRONT)) < 56) continue;
    const f = at(x, front(x) - 3.4);
    b.box(f, 0, QUAY + 2.6, 0, 0.36, 5.2, 0.36, 0.3, 0, 0, 0);
    lamp(b, f, 0, QUAY + 6, 0, 1.4, 1.9);
    const next = x + 11.5;
    if (Math.round((x + 460) / 23) % 4 === 1 && Math.abs(next - middle(FRONT)) > 62 && Math.abs(next - CORNER) > 5) tree(b, at(next, front(next) - 4.2, own()), QUAY, 4.6 + own() * 0.7, own(), true);
  }
  /** A boat tied up along x: a hull with a raised bow, a lit cabin and its roof. */
  const boat = (f: Frame, x: number, z: number) => {
    b.box(f, x, 1.3, z, 8, 1.5, 2.6, 0.9, 0, 0, 0);
    b.box(f, x + 3.3, 2.3, z, 1.8, 0.9, 2, 1.1, 0, 0, 0);
    pane(b, f, x - 0.9, 2.9, z, 3.4, 1.7, 1.7, 0.35, 0.5, 0.6, 0.9, 2, 0.2);
    b.box(f, x - 0.9, 4, z, 4, 0.6, 2.1, 1.2, 0, 0, 0);
  };
  /* Piers along the left of the front. The old slabs stand in the water here every 31 units, so each pier goes out between two of them. Every other one has a shed with its lights on. */
  for (let k = 0; k < 10; k++) {
    const deck = 8 + own() * 5;
    const f = at(-163.5 - k * 31, FRONT + deck / 2);
    b.box(f, 0, 2.7, 0, 5, 0.9, deck, 0.8, 0, 0, 0);
    for (const i of [-1, 1]) for (const j of [0, 1]) b.box(f, i * 2.2, 2, deck * (0.5 - j * 0.42) - 0.8, 0.8, 4.4, 0.8, 0.2, 0, 0, 0);
    if (k % 2) continue;
    pane(b, f, 0, 4.7, -0.6, 3.6, 3.2, deck - 3, 0.5, 1, 0.6, 0.9, 2, 0.2);
    b.box(f, 0, 6.7, -0.6, 4.6, 0.8, deck - 2, 1.1, 0, 0, 0);
  }
  /* The canal is too narrow for piers, so there are landing stages along its wall, and boats tied up at some of them. */
  for (let x = 138, k = 0; x < SIDE - 12; x += 30 + own() * 9, k++) {
    const f = canal(x);
    b.box(f, 0, 1.6, 2.1, 11, 0.8, 2.6, 0.9, 0, 0, 0);
    for (const i of [-1, 1]) b.box(f, i * 4.6, 2, 2.9, 0.8, 4, 0.8, 0.2, 0, 0, 0);
    if (k % 3 < 2) boat(f, own() * 3 - 1.5, 5);
  }
  /* Behind the far end of the canal there is no depth for another row of buildings. A line of trees by the street fills it. */
  for (let x = 393; x < SIDE - 8; x += 9.5) tree(b, at(x, STREETS[0]! + 8.5, own() * 1.5), QUAY, 4 + own(), own());
}

/** A spot on the wall of the canal, turned to run along it. The water is on its +z side. */
const canal = (x: number) => at(x, front(x), TURN);

/** A tree: a thin trunk and a wide flat crown. The crown is two slabs laid across each other, which cuts its corners off, so it is round from any side. `full` ones have a third, turned an eighth of a turn, that fills the notches and makes a paler top. */
function tree(b: Towers, f: Frame, y: number, s: number, k: number, full = false) {
  const tone = 0.6 + k * 0.5;
  b.box(f, 0, y + s * 0.4, 0, s * 0.08, s * 0.8, s * 0.08, 0, 0, 0, 0);
  b.box(f, 0, y + s * 0.82, 0, s * 1.04, s * 0.42, s * 0.62, tone, 0, 0, 0);
  b.box(f, 0, y + s * 0.84, 0, s * 0.62, s * 0.54, s * 1.04, tone + 0.12, 0, 0, 0);
  if (full) b.box(sub(f, 0, 0, 0, Math.PI / 4), 0, y + s * 0.98, 0, s * 0.72, s * 0.4, s * 0.72, tone + 0.4, 0, 0, 0);
}

/** The bridges over the avenue, by how far along they stand. Each lands between two lamps. */
const BRIDGES = [190, 320, 450, 580];

/** One footbridge: two thin steel arches from bank to bank, posts standing on them, a humped deck with railings, steps down to each walk, and a lamp at each second joint. */
function bridge(b: Towers, d: number) {
  const f = bank(d, 0);
  const HALF = 46.4;
  const deck = (x: number) => 7 + 5.6 * (1 - (x / HALF) ** 2);
  const arch = (x: number) => 1.8 + 9.5 * (1 - (x / 43) ** 2);
  /** A straight piece of a curve, seen from the side. */
  const piece = (y: (x: number) => number, x0: number, x1: number) => ({ g: tilt(f, (x0 + x1) / 2, (y(x0) + y(x1)) / 2, 0, Math.atan2(y(x1) - y(x0), x1 - x0)), long: Math.hypot(x1 - x0, y(x1) - y(x0)) });
  const n = 10;
  for (let i = 0; i < n; i++) {
    const x0 = -HALF + (2 * HALF * i) / n;
    const x1 = x0 + (2 * HALF) / n;
    const { g, long } = piece(deck, x0, x1);
    b.box(g, 0, -0.3, 0, long + 0.1, 0.6, 5.4, 2.3, 0, 0, 0);
    /* A line of light along each edge of the deck, wider on the far bridges so it still shows. The near two have a thin rail over it, on posts. */
    for (const s of [-1, 1]) {
      const tall = 0.5 + Math.max(0, d - 190) / 330;
      strip(b, g, -0.2, s * (2.76 + tall * 0.3), long + 0.06, tall, s);
      if (d < 400) b.box(g, 0, 1.15, s * 2.55, long + 0.04, 0.16, 0.2, 1.4, 0, 0, 0);
      if (d < 400 && i) b.box(f, x0, deck(x0) + 0.55, s * 2.55, 0.14, 1.2, 0.14, 1.2, 0, 0, 0);
    }
  }
  const m = d < 400 ? 10 : 7;
  for (let i = 0; i < m; i++) {
    const { g, long } = piece(arch, -43 + (86 * i) / m, -43 + (86 * (i + 1)) / m);
    for (const s of [-1, 1]) b.box(g, 0, 0, s * 2.05, long + 0.2, 0.7, 0.5, 1.9, 0, 0, 0);
  }
  for (const s of [-1, 1]) {
    for (const x of [21, 28.5, 36]) {
      const [lo, hi] = [arch(x), deck(x) - 0.4];
      if (d < 400) for (const e of [-1, 1]) b.box(f, s * x, (lo + hi) / 2, e * 2.05, 0.36, hi - lo, 0.36, 1, 0, 0, 0);
      else b.box(f, s * x, (lo + hi) / 2, 0, 0.36, hi - lo, 4.4, 1, 0, 0, 0);
    }
    /* The foot of the arch stands on the landing. */
    b.box(f, s * 43, 1.9, 0, 2.6, 3.8, 6.4, 1, 0, 0, 0);
    /* Steps down to the walk. */
    const steps = d < 400 ? 7 : 4;
    const drop = (7 - QUAY - 0.6) / (steps + 1);
    const go = 3.6 / steps;
    for (let k = 0; k < steps; k++) {
      const top = 7 - drop * (k + 1);
      b.box(f, s * (HALF + go * (k + 0.5)), top / 2, 0, go, top, 4.8, k % 2 ? 1.5 : 2.1, 0, 0, 0);
    }
    /* A low wall down each side of them. */
    if (d < 400) for (const e of [-1, 1]) b.box(tilt(f, s * (HALF + 1.8), 6.15, 0, -s * Math.atan2(7 - QUAY - 0.6, 3.6)), 0, 0, e * 2.55, 4.5, 0.9, 0.3, 1.9, 0, 0, 0);
    /* The far two have lamps on one side. From here the two rows would run together. */
    for (const x of [9.3, 27.8, 41]) for (const e of d < 400 ? [-1, 1] : [1]) {
      const k = d < 400 ? 0.8 : 1.5;
      b.box(f, s * x, deck(x) + 1.7, e * 2.6, 0.22 * k, 3.6, 0.22 * k, 0.5, 0, 0, 0);
      lamp(b, f, s * x, deck(x) + 3.5 + k * 0.65, e * 2.6, k, k * 1.3);
    }
  }
}

/** A water bus, bow toward -z: a low hull with a raised bow, a long lit cabin, a roof on it, and a lamp on a short mast. */
function waterbus(b: Towers, f: Frame) {
  b.box(f, 0, 1.4, 0, 3.4, 1.6, 13, 0.3, 0, 0, 0);
  b.box(sub(f, 0, 0, -6.5, Math.PI / 4), 0, 1.4, 0, 2.4, 1.58, 2.4, 0.3, 0, 0, 0);
  b.box(f, 0, 2.3, 0.2, 3.7, 0.22, 13.4, 1.3, 0, 0, 0);
  pane(b, f, 0, 3.3, 1, 2.7, 1.8, 8.6, 0.42, 0.56, 0.9, 0.95, 2, 0.2);
  b.box(f, 0, 4.35, 0.8, 3.2, 0.24, 9.8, 1.35, 0, 0, 0);
  pane(b, f, 0, 5, -2, 1.7, 1.1, 1.9, 0.3, 0.34, 0.9, 0.9, 2, 0.3);
  b.box(f, 0, 5.65, -2, 2, 0.18, 2.3, 1.35, 0, 0, 0);
  b.box(f, 0, 5.9, 3.6, 0.2, 3, 0.2, 0.6, 0, 0, 0);
}

/** A street of lights lying on the ground, `long` along the patch's z (or its x, if `across`). It is dark road with a broken line of headlights on it, and it is what draws the plan of the city from the air. */
function lane(b: Towers, f: Frame, x: number, y: number, z: number, wide: number, long: number, lit: number, seed: number, across = false) {
  const [w, l] = across ? [f.z, f.x] : [f.x, f.z];
  b.box({ o: point(f, x, y, z), x: w.clone().multiplyScalar(wide / 1.9), y: l.clone().multiplyScalar(0.55), z: LEAN }, 0, 0, 0, 1.9, long / 0.55, 0.16, 0.9, lit, 2, seed);
}

/** Whether a street can run over a spot: off kept ground and off the parks. */
const paved = (x: number, z: number) => open(x, z, 2) && !PARKS.some(([px, pz, r]) => Math.max(Math.abs(x - px), Math.abs(z - pz)) < ringAt(r));

/** A street: a pale kerb down each side, dark road between, and two lines of headlights. It lies on the quay along the patch's x, and `up` is how high its road is. */
function road(b: Towers, f: Frame, long: number, wide: number, up: number, lit: number, seed: number) {
  b.box(f, 0, QUAY + up / 2 - 0.1, 0, long, up - 0.2, wide, 2, 0, 0, 0);
  b.box(f, 0, QUAY + up / 2, 0, long, up, wide - 1.8, -0.1, 0, 0, 0);
  if (wide < 7) return lane(b, f, 0, QUAY + up + 0.14, 0, 1.1, long, lit, seed, true);
  for (const e of [-1, 1]) lane(b, f, 0, QUAY + up + 0.14, e * 1.6, 1, long, lit, seed + e * 0.05, true);
}

/** The streets. Every line of light ends on another: the cross streets and the lanes between the rows run from the back street behind each bank to the street down each side of the island, and where a park or a landmark is in the way they stop at the road round it. */
function lights(b: Towers) {
  /** Lays a line in unbroken runs, from one place to another in steps of 1. */
  const run = (from: number, to: number, ok: (v: number) => boolean, lay: (mid: number, long: number) => void) => {
    let start: number | null = null;
    for (let v = from; ; v += 1) {
      const good = v <= to && ok(v);
      if (good && start === null) start = v;
      if (!good && start !== null) {
        if (v - 1 - start > 9) lay((start + v - 1) / 2, v - 1 - start);
        start = null;
      }
      if (v > to) return;
    }
  };
  const side = (z: number, s: number, from: number, to: number, lay: (x: number, long: number) => void) => {
    const inner = middle(z) + (s * 90.4) / COS;
    const [lo, hi] = s > 0 ? [Math.max(inner, from), to] : [from, Math.min(inner, to)];
    run(lo, hi, (x) => paved(x, z), lay);
  };
  const EDGE = SIDE - 3.6;
  STREETS.forEach((z, i) => {
    for (const s of [-1, 1]) side(z, s, -EDGE, EDGE, (x, long) => road(b, at(x, z), long, 9, 0.54, 0.7, 0.1 + i * 0.2));
  });
  for (const z of [-633, -660.5, -728.5, -755.5, -818.5, -845.5, -908.5, -935.5, -998.5, -1025.5, -1052.5, -1079.4]) for (const s of [-1, 1]) {
    /* The canal has its own rows on the right of the front. */
    side(z, s, -EDGE, z > -690 ? CORNER - 4 : EDGE, (x, long) => lane(b, at(x, z), 0, QUAY + 0.2, 0, 0.8, long, 0.6, (z * -0.137) % 1, true));
  }
  /* The front walk, on both sides of the mouth of the avenue, and on beside the canal. */
  for (const s of [-1, 1]) {
    const [lo, hi] = s < 0 ? [-EDGE, middle(FRONT) - 65 / COS] : [middle(FRONT) + 65 / COS, CORNER - 4];
    lane(b, at((lo + hi) / 2, FRONT - 6.4), 0, QUAY + 0.2, 0, 1.2, hi - lo, 0.7, 0.6, true);
    /* The street down the side of the island. */
    const top = s < 0 ? FRONT - 6.4 : front(SIDE) - 7;
    lane(b, at(s * EDGE, (top + BACK + 2.6) / 2), 0, QUAY + 0.24, 0, 1.1, top - BACK - 2.6, 0.7, 0.3);
  }
  lane(b, canal((CORNER + SIDE) / 2), 0, QUAY + 0.2, -6.3, 1.1, (SIDE - CORNER) / Math.cos(TURN) - 7, 0.7, 0.7, true);
  /* The back street behind each bank, from the front walk to the far end. */
  for (const s of [-1, 1]) run(110, 610, (d) => {
    const { x, z } = bank(d, s * 90.4).o;
    return z < FRONT - 6 && z > BACK + 2 && paved(x, z);
  }, (d, long) => road(b, sub(bank(d, s * 90.4), 0, 0, 0, Math.PI / 2), long, 5, 0.46, 0.7, 0.5 + s * 0.2));
  /* A lane through each gap between two towers on the banks, from the back street to the embankment. */
  for (const [s, lots] of [[-1, LEFT], [1, RIGHT]] as const) lots.forEach(([d, w, deep, , make], i) => {
    const next = lots[i + 1];
    if (!next || next[0] - d > 60) return;
    const reach = (l: Lot) => (l[4] === twins || l[4] === portal || l[4] === slices || l[4] === round ? l[1] : l[2]) / 2;
    const mid = (d + reach([d, w, deep, 0, make]) + next[0] - reach(next)) / 2;
    const f = bank(mid, s * 69.4);
    b.box(f, 0, (QUAY + 0.7) / 2, 0, 36.6, QUAY + 0.7, 3.4, 1.7, 0, 0, 0);
    lane(b, f, 0, QUAY + 0.84, 0, 1.2, 36.6, 0.7, (d * 0.137) % 1, true);
  });
  /* A road round each landmark, in eight straight pieces. Where the avenue is in the way it stops. */
  for (const [x, z, r] of KEPT) {
    if (z > FRONT || Math.abs(x) > SIDE) continue;
    const far = r + 2.4;
    for (let k = 0; k < 8; k++) {
      const f = sub(at(x, z), 0, 0, 0, (k * Math.PI) / 4);
      const g = sub(f, 0, 0, far);
      const half = far * Math.tan(Math.PI / 8);
      if ([-1, 0, 1].some((u) => street(point(g, u * half, 0, 0).x, point(g, u * half, 0, 0).z) < 66)) continue;
      lane(b, g, 0, QUAY + 0.28 + (k % 2) * 0.05, 0, 1, half * 2, 0.8, k * 0.11, true);
    }
  }
}

/** A park: a road round it with its lights on, a pale walk, four dark lawns with pale paths between them, a round of paving in the middle with a tall stone on it, rows of trees along the walk with a clump in each corner, and lamps down both paths. */
function park(b: Towers, x: number, z: number, r: number, house = false) {
  const own = dice(Math.round(Math.abs(x * 7 + z)));
  const f = at(x, z);
  const half = r * 0.75;
  /* The road: a pale kerb, dark paving, and a line of headlights on each side that meets the next at the corner. */
  const ring = ringAt(r);
  b.box(f, 0, QUAY + 0.13, 0, ring * 2 + 4.6, 0.26, ring * 2 + 4.6, 2, 0, 0, 0);
  b.box(f, 0, QUAY + 0.24, 0, ring * 2 + 3.2, 0.48, ring * 2 + 3.2, -0.1, 0, 0, 0);
  for (let e = 0; e < 4; e++) lane(b, sub(sub(f, 0, 0, 0, (e * Math.PI) / 2), 0, 0, ring), 0, QUAY + 0.62 + (e % 2) * 0.05, 0, 1, ring * 2 + 1, 0.8, 0.2 + e * 0.13, true);
  b.box(f, 0, QUAY + 0.45, 0, half * 2 + 5, 0.9, half * 2 + 5, 2.1, 0, 0, 0);
  /* The glasshouse stands on the crossing of the paths, so there they are wider. */
  const path = house ? 6.6 : 2.4;
  const q = half - path;
  /* Few people see the back of the island, so its parks have only the clumps. */
  const n = z < -850 ? 0 : Math.min(2, Math.floor((q - 5) / 5));
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    b.box(f, i * (path + q / 2), QUAY + 0.65, j * (path + q / 2), q, 1.3, q, -0.35, 0, 0, 0);
    const plant = (u: number, v: number, s: number) => tree(b, sub(f, i * u, 0, j * v, own() * 1.5), QUAY + 1.3, s, own(), z > -850);
    for (let u = 0; u < n; u++) plant(path + 2.6 + u * 5, half - 2.6, 4.6 + own() * 0.6);
    for (const [u, v] of ([[4.2, 1.2], [1, 4.4], [0, 0]] as const).slice(0, z > -850 ? 3 : 2)) plant(half - 2.8 - u, half - 2.8 - v, 4.6 + own() * 1.8);
  }
  if (!house) for (const [a, y] of [[0, 1.7], [Math.PI / 4, 1.66]] as const) b.box(sub(f, 0, 0, 0, a), 0, QUAY + y / 2, 0, 11, y, 11, 2.3, 0, 0, 0);
  for (let d = 9; d < half; d += 8.5) for (const s of [-1, 1]) for (const g of [f, sub(f, 0, 0, 0, Math.PI / 2)]) {
    b.box(g, s * (path - 0.4), QUAY + 2.8, s * d, 0.24, 4.8, 0.24, 0.1, 0, 0, 0);
    lamp(b, g, s * (path - 0.4), QUAY + 5.8, s * d, 0.9, 1.2);
  }
  if (house) return glasshouse(b, f, QUAY + 0.9, half * 2 - 7);
  /* The stone: two steps, a block, and a shaft that thins as it goes up, with a lit band at its foot. */
  b.box(f, 0, QUAY + 2.2, 0, 5.4, 1.2, 5.4, 0.8, 0, 0, 0);
  lamp(b, f, 0, QUAY + 3.6, 0, 3, 1.6);
  b.box(f, 0, QUAY + 4.7, 0, 3.6, 0.6, 3.6, 1.4, 0, 0, 0);
  b.box(f, 0, QUAY + 10.5, 0, 2, 11, 2, 1.3, 0, 0, 0);
  b.box(f, 0, QUAY + 19, 0, 1.4, 6, 1.4, 1.4, 0, 0, 0);
}

/** A winter garden: two glass halls that cross, with steep glass roofs, and a glass tower in three drums over the crossing. All of it is lit from inside. `y` is the ground and `long` the length of each hall. */
function glasshouse(b: Towers, f: Frame, y: number, long: number) {
  const g = sub(f, 0, 0, 0, Math.PI / 2);
  /** How steep the roofs are. The shader lights glass that is steeper than 53 degrees. */
  const A = 0.99;
  const [wide, wall] = [9.4, 5.2];
  const slope = wide / 2 / Math.cos(A);
  const rise = (wide / 2) * Math.tan(A);
  const eaves = y + 1 + wall;
  for (const p of [f, g]) {
    const odd = p === f ? 0 : 0.03;
    b.box(p, 0, y + 0.5 + odd, 0, long + 1, 1, wide + 1, 1.35, 0, 0, 0);
    pane(b, p, 0, y + 1 + wall / 2, 0, long, wall, wide, 0.42, wall / 3.2, 1.5, 1, 2, 0.4);
    b.box(p, 0, eaves + odd, 0, long + 0.5, 0.34, wide + 0.5, 1.5, 0, 0, 0);
    for (const s of [-1, 1]) {
      const r = ramp(p, 0, eaves + rise / 2, (s * wide) / 4, s * A);
      b.box({ o: r.o, x: r.x.clone().multiplyScalar(0.5), y: r.y, z: r.z.clone().multiplyScalar(0.8) }, 0, 0, 0, long / 0.5, 0.16, slope / 0.8, 1.5, 1, 1, 0.4);
      /* The end wall under the roof, in steps, and a porch with a door in it. */
      for (let k = 0; k < 4; k++) pane(b, p, s * (long / 2 - 0.5), eaves + (rise * (k + 0.45)) / 4.4, 0, 0.7, rise / 4.4, wide * (1 - (k + 1.15) / 4.7), 0.42, rise / 4.4 / 3.2, 1.5, 1, 2, 0.4);
      b.box(p, s * (long / 2 + 0.9), y + 1.9, 0, 1.8, 3.8, 3.4, 1.3, 0, 0, 0);
      pane(b, p, s * (long / 2 + 1.82), y + 1.6, 0, 0.1, 2.8, 2.2, 0.46, 1, 0.3, 1, 2, 0.4);
      /* A bar up each edge of the roof, and a point where they meet. */
      for (const e of [-1, 1]) b.box(ramp(p, s * (long / 2 + 0.1), eaves + rise / 2, (e * wide) / 4, e * A), 0, 0.1, 0, 0.36, 0.4, slope + 0.3, 1.6, 0, 0, 0);
      b.box(p, s * (long / 2 + 0.1), eaves + rise + 1, 0, 0.3, 2, 0.3, 1.6, 0, 0, 0);
    }
    b.box(p, 0, eaves + rise + 0.05 + odd, 0, long, 0.4, 0.5, 1.6, 0, 0, 0);
  }
  /* The tower: eight sides, in three drums, each with a pale ring on it. */
  let base = eaves + 2;
  for (const [w, h] of [[8.4, 9], [6, 3.6], [3.4, 2.4]] as const) {
    for (const p of [f, sub(f, 0, 0, 0, Math.PI / 4)]) {
      pane(b, p, 0, base + h / 2, 0, w, h, w, 0.42, h / 3.2, 1.5, 1, 2, 0.4);
      b.box(p, 0, base + h + (p === f ? 0 : 0.04), 0, w + 0.7, 0.4, w + 0.7, 1.5, 0, 0, 0);
    }
    base += h;
  }
  needle({ b, roll: () => 0 }, f, 0, 0, base, 8, 0.7);
}

/** A lot with no building on it: a small square of pale paving, with a dark lawn on one side of it, two trees close together on the lawn, and a lamp on the paving. */
function court(b: Towers, x: number, z: number, w: number, d: number, clear: number) {
  const own = dice(Math.round(Math.abs(x * 13 + z * 5)));
  /* Beside the canal the ground is already spoken for. */
  if (x + w / 2 > SIDE - 6 || x - w / 2 < 6 - SIDE || z > FRONT - 30 || (x + w / 2 > CORNER && z > STREETS[0]! + 12)) return;
  if (!open(x, z, clear) || street(x, z) < 92 + clear) return;
  if (PARKS.some(([px, pz, r]) => Math.abs(x - px) < ringAt(r) + w / 2 + 2.6 && Math.abs(z - pz) < ringAt(r) + d / 2 + 2.6)) return;
  const f = at(x, z);
  const s = own() < 0.5 ? -1 : 1;
  b.box(f, 0, QUAY + 0.25, 0, w - 1, 0.5, d - 3, 1.9, 0, 0, 0);
  b.box(f, s * w * 0.14, QUAY + 0.45, 0, w * 0.6, 0.9, d - 6, -0.3, 0, 0, 0);
  for (const i of [-1, 1]) tree(b, sub(f, s * w * 0.14 + i * 2.3, 0, i * 1.4, own() * 1.5), QUAY + 0.9, 4.4 + own() * 1.4, own(), true);
  b.box(f, -s * w * 0.32, QUAY + 3, 0, 0.24, 5, 0.24, 0.1, 0, 0, 0);
  lamp(b, f, -s * w * 0.32, QUAY + 6.1, 0, 0.9, 1.2);
}

/** The cross streets. No building stands on these. */
const STREETS = [-700, -790, -880, -970];

/** The banks of the avenue, set out by hand: [how far along, how wide, how deep, how tall, what]. The near ones frame the view from the last stop. On the left they climb toward the sun one step at a time, and stay under the top of the picture from there, so their crowns show. */
/** How many numbers were drawn before the towers when the skyline was chosen. */
const BURN = 668;

type Lot = [number, number, number, number, Shape];
const LEFT: Lot[] = [
  [163, 30, 32, 52, grand],
  [199, 26, 30, 50, piers],
  [238, 28, 34, 56, twins],
  [280, 32, 32, 68, grand],
  [320, 26, 26, 82, round],
  [357, 30, 30, 90, crown],
  [396, 28, 30, 98, portal],
  [437, 34, 34, 172, grand],
  [478, 26, 26, 116, twist],
  [516, 28, 32, 138, twins],
  [556, 32, 32, 134, crown],
  [594, 28, 28, 108, round],
];
const RIGHT: Lot[] = [
  [148, 28, 28, 88, crown],
  [186, 32, 32, 126, grand],
  [226, 28, 32, 82, slices],
  [265, 28, 28, 122, round],
  [304, 32, 32, 146, grand],
  [343, 28, 34, 106, twins],
  [474, 34, 34, 164, grand],
  [512, 28, 28, 128, twist],
  [549, 28, 30, 118, portal],
  [588, 32, 32, 176, grand],
];

export function downtown(c: District) {
  const { b, roll } = c;
  ground(c);
  PARKS.forEach(([x, z, r], i) => park(b, x, z, r, i === 0));
  /* The skyline was chosen by eye from here on in the stream of numbers. The ground and the parks have numbers of their own, so a change to them does not move a tower. */
  for (let i = 0; i < BURN; i++) roll();

  for (const [side, lots] of [[-1, LEFT], [1, RIGHT]] as const) {
    lots.forEach(([s, w, d, h, make], i) => {
      /* Twins, doors and slices are seen along the bank, so they are set out along it. */
      const along = make === twins || make === portal || make === slices;
      const wide = along ? d : make === round ? w * 1.2 : w;
      const f = bank(s, side * (53 + wide / 2));
      const s0 = skin(c);
      /* The nearest towers stand over the last stop, where long ribbons of light would look coarse. */
      const style = s < 270 && s0.style === 3 && make !== round ? 1 : s0.style;
      make(c, along ? sub(f, 0, 0, 0, Math.PI / 2) : f, w, d, h, { ...s0, style, lit: 0.18 + s0.lit * 0.6 });
      if (make === grand) arcade(b, f, w, d, s0.tone, -side);
      /* A covered walk, high over the quay, from each tower to the next. The long gap on the right bank is a landmark's ground. */
      const next = lots[i + 1];
      if (!next || next[0] - s > 60) return;
      const g = bank((s + next[0]) / 2, side * 66);
      const y = 24 + ((i * 7) % 3) * 9;
      const long = next[0] - s - 10;
      glowing(c, g, 0, 0, y, 5, long);
      b.box(g, 0, y - 0.5, 0, 6, 1, long, 0.9, 0, 0, 0);
      b.box(g, 0, y + 3.7, 0, 6, 1, long, 1, 0, 0, 0);
    });
  }

  /* Everything else stands in rows of lots, square to the map. A lot the canal has taken is still built, onto nothing, so the ones after it come out the same. */
  const nowhere: District = { b: new Towers(), roll };
  for (let z = FRONT - 17; z > BACK + 12; z -= 27) {
    const first = z > FRONT - 40;
    if (STREETS.some((s) => Math.abs(z - s) < 11)) z = STREETS.find((s) => Math.abs(z - s) < 11)! - 15;
    let x = -SIDE + 6 + roll() * 8;
    while (x < SIDE - 14) {
      const hill = height(x, z);
      const h = first ? 15 + roll() * 22 : hill * (0.62 + 0.5 * roll()) * (roll() < 0.06 ? 1.25 : 1);
      const w = first ? 22 + roll() * 22 : h < 34 ? 16 + roll() * 14 : h < 72 ? 15 + roll() * 7 : 17 + roll() * 7;
      const d = first ? 18 : 15 + roll() * 6;
      const mid = x + w / 2;
      x += w + 4 + roll() * 4 + (roll() < 0.12 ? 9 : 0);
      const clear = Math.hypot(w, d) / 2;
      const free = mid + w / 2 < SIDE - 3 && open(mid, z, clear) && street(mid, z) > 92 + clear && !PARKS.some(([px, pz, r]) => Math.hypot(mid - px, z - pz) < r + clear * 0.8);
      if (!free || (!first && roll() < 0.05)) {
        court(b, mid, z, w, d, clear);
        continue;
      }
      const shape = first ? (roll() < 0.24 ? ziggurat : wharf) : pick(h, roll());
      let f = at(mid, z + (roll() - 0.5) * 2, (roll() - 0.5) * 0.05);
      let [onto, deep] = [c, d];
      if (mid + w / 2 > CORNER && z > STREETS[0]! + 12) {
        /* Beside the canal the first row follows the wall. One row fits between it and the street, and takes what depth there is. */
        const near = front(Math.max(mid, CORNER));
        const room = near - 29 - (STREETS[0]! + 5);
        const back = first ? near - 17 : near - 29 - room / 2;
        if (!first) deep = Math.min(room - 3, 26);
        f = at(mid, back, first ? TURN : 0);
        const fits = first || (z < FRONT - 60 && deep > 10);
        if (!fits || !open(mid, back, Math.hypot(w, deep) / 2 - 3) || PARKS.some(([px, pz, r]) => Math.abs(mid - px) < r * 0.75 + w / 2 + 1 && Math.abs(back - pz) < r * 0.75 + deep / 2 + 1)) onto = nowhere;
      }
      const s = skin(c);
      shape(onto, f, w, deep, h, s);
      if (first && shape === wharf) shopfront(onto.b, f, w, deep, s.tone);
    }
  }
}
