import { SUN } from "../state";
import { dice, ramp, sub, tilt, type Frame } from "../kit";
import { at, END, open, roof, street, Towers, type District } from "./kit";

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
/** The middle of the avenue at a depth on the map. */
const middle = (z: number) => END.x + (z - END.z) * (SIN / COS);

/** What a tower looks like, apart from its shape. */
type Skin = { tone: number; lit: number; style: number; seed: number };
const skin = ({ roll }: District): Skin => {
  const k = roll();
  /* Most walls are dark, some are middling, and one in eight is pale stone. */
  return { tone: k < 0.5 ? roll() * 0.4 : k < 0.87 ? 0.4 + roll() * 0.6 : 1.1 + roll() * 0.5, lit: 0.05 + roll() * roll() * 0.42, style: 1 + Math.floor(roll() * 3), seed: roll() };
};

/** A block of floors from one height to another. */
const block = ({ b }: District, f: Frame, x: number, z: number, y0: number, y1: number, w: number, d: number, s: Skin) => b.box(f, x, (y0 + y1) / 2, z, w, y1 - y0, d, s.tone, s.lit, s.style, s.seed);
/** A ledge that stands out a little from the wall under it. */
const lip = ({ b }: District, f: Frame, x: number, z: number, y: number, w: number, d: number, tone: number, t = 0.9) => b.box(f, x, y + t / 2, z, w + 1.2, t, d + 1.2, tone + 0.25, 0, 0, 0);
/** One floor with every light on. */
const glowing = ({ b }: District, f: Frame, x: number, z: number, y: number, w: number, d: number, tall = 3.2) => b.box(f, x, y + tall / 2, z, w, tall, d, 0.8, 0.94, tall > 4 ? 2 : 3, 0.37);
/** A mast in two thicknesses. */
const needle = ({ b }: District, f: Frame, x: number, z: number, y: number, h: number, t = 1.3) => {
  b.box(f, x, y + h * 0.28, z, t, h * 0.56, t, 0.3, 0, 0, 0);
  b.box(f, x, y + h * 0.76, z, Math.max(0.6, t * 0.5), h * 0.48, Math.max(0.6, t * 0.5), 0.1, 0, 0, 0);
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
  c.b.box(f, -side * w * 0.28, base + 2, d * 0.12, w * 0.2, 3, d * 0.3, 0.1, 0, 0, 0);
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
  const n = Math.max(4, Math.min(8, Math.round(h / 9)));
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
    lip(c, f, 0, 0, y - 0.4, w * (k + 0.1), d * (k + 0.1), s.tone, 0.8);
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
  for (const [y, k] of [[h * 0.3, 1.05], [h * 0.74, 1.05], [h * 0.92, 0.86], [h, 0.66]] as const) for (const p of [f, g]) c.b.box(p, 0, y, p === f ? 0 : 0.02, r * k, p === f ? 1.4 : 1.1, r * k, s.tone + 0.35, 0, 0, 0);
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
    b.box(f, -w * 0.14, h + 9, 0, w * 0.34, 1.4, 2, 0.6, 1, 2, s.seed);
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
  /* Lighter strips where the cross streets run, with a lamp every so often. */
  for (const z of STREETS) for (const s of [-1, 1]) {
    for (let x = middle(z) + s * 112; Math.abs(x) < SIDE - 12; x += s * 41) {
      if (!open(x, z, 8) || PARKS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 4)) continue;
      const f = at(x, z - 2.4);
      b.box(f, 0, QUAY + 3.4, 0, 0.7, 6.2, 0.7, 0.2, 0, 0, 0);
      b.box(f, 0, QUAY + 7, 0, 2, 1.4, 2, 0.8, 1, 2, 0.4);
    }
    const inner = middle(z) + s * 64;
    b.box(at((s * SIDE + inner) / 2, z), 0, QUAY + 0.1, 0, Math.abs(s * SIDE - inner) - 8, 0.6, 7, 0.9, 0, 0, 0);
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
    /* Tall lamps in pairs down both banks, so the avenue is drawn by its lights. */
    for (let d = start + 6; d < to; d += 26) {
      const f = bank(d, s * 48);
      b.box(f, 0, QUAY + 1.4, 0, 3.4, 2, 3.4, 0.9, 0, 0, 0);
      b.box(f, 0, QUAY + 5.9, 0, 0.9, 7, 0.9, 0.3, 0, 0, 0);
      b.box(f, 0, QUAY + 11, 0, 2.4, 3.2, 2.4, 0.6, 1, 2, 0.5);
      b.box(f, 0, QUAY + 13, 0, 3.2, 0.8, 3.2, 1.1, 0, 0, 0);
    }
    /* Landing stages. */
    for (let d = start + 18; d < to; d += 48) {
      const f = bank(d, s * 38.4);
      b.box(f, 0, 1.6, 0, 6, 0.8, 11, 0.9, 0, 0, 0);
      for (const j of [-1, 1]) b.box(f, -s * 2.4, 2, j * 5, 0.9, 4, 0.9, 0.2, 0, 0, 0);
    }
  }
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
  /* Lamps along the front walk, with a tree between each two. */
  for (let x = -460; x < 470; x += 23) {
    if (Math.abs(x - middle(FRONT)) < 56) continue;
    const f = at(x, front(x) - 3.4);
    b.box(f, 0, QUAY + 2.6, 0, 0.7, 5.2, 0.7, 0.3, 0, 0, 0);
    b.box(f, 0, QUAY + 6.3, 0, 1.9, 2.2, 1.9, 0.8, 1, 3, 0.4);
    const next = x + 11.5;
    if (Math.abs(next - middle(FRONT)) > 62 && Math.abs(next - CORNER) > 5) tree(b, at(next, front(next) - 4.2, own()), QUAY, 3.4 + own() * 0.7, own());
  }
  /** A boat tied up along x: a hull with a raised bow, a lit cabin and its roof. */
  const boat = (f: Frame, x: number, z: number) => {
    b.box(f, x, 1.3, z, 8, 1.5, 2.6, 0.9, 0, 0, 0);
    b.box(f, x + 3.3, 2.3, z, 1.8, 0.9, 2, 1.1, 0, 0, 0);
    b.box(f, x - 0.9, 2.9, z, 3.4, 1.7, 1.7, 0.6, 0.9, 3, 0.2);
    b.box(f, x - 0.9, 4, z, 4, 0.6, 2.1, 1.2, 0, 0, 0);
  };
  /* Piers along the left of the front. The old slabs stand in the water here every 31 units, so each pier goes out between two of them. Every other one has a shed with its lights on. */
  for (let k = 0; k < 10; k++) {
    const deck = 8 + own() * 5;
    const f = at(-163.5 - k * 31, FRONT + deck / 2);
    b.box(f, 0, 2.7, 0, 5, 0.9, deck, 0.8, 0, 0, 0);
    for (const i of [-1, 1]) for (const j of [0, 1]) b.box(f, i * 2.2, 2, deck * (0.5 - j * 0.42) - 0.8, 0.8, 4.4, 0.8, 0.2, 0, 0, 0);
    if (k % 2) continue;
    b.box(f, 0, 4.7, -0.6, 3.6, 3.2, deck - 3, 0.6, 0.9, 3, 0.2);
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
  for (let x = 393; x < SIDE - 8; x += 9.5) tree(b, at(x, STREETS[0]! + 7.5, own() * 1.5), QUAY, 4 + own(), own());
}

/** A spot on the wall of the canal, turned to run along it. The water is on its +z side. */
const canal = (x: number) => at(x, front(x), TURN);

/** A tree: a bare trunk, and a crown in three layers, each smaller than the one under it and turned from it. */
function tree(b: Towers, f: Frame, y: number, s: number, k: number) {
  const tone = 0.2 + k * 0.35;
  const g = sub(f, 0, 0, 0, Math.PI / 4);
  b.box(f, 0, y + s * 0.35, 0, 0.7, s * 0.7, 0.7, 0, 0, 0, 0);
  b.box(f, 0, y + s * 0.8, 0, s * 0.86, s * 0.42, s * 0.86, tone, 0, 0, 0);
  b.box(g, 0, y + s * 1.12, 0, s * 0.72, s * 0.46, s * 0.72, tone + 0.14, 0, 0, 0);
  b.box(f, 0, y + s * 1.46, 0, s * 0.42, s * 0.42, s * 0.42, tone + 0.28, 0, 0, 0);
}

/** A park: four lawns with pale paths between them, a round of paving in the middle with a tall stone on it, trees set out over the lawns, and lamps down both paths. */
function park(b: Towers, x: number, z: number, r: number) {
  const own = dice(Math.round(Math.abs(x * 7 + z)));
  const f = at(x, z);
  const half = r * 0.75;
  b.box(f, 0, QUAY + 0.35, 0, half * 2, 0.7, half * 2, 1.15, 0, 0, 0);
  const path = 2.4;
  const q = half - path - 1.8;
  const n = Math.max(2, Math.round(q / 8));
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    b.box(f, i * (path + q / 2), QUAY + 0.6, j * (path + q / 2), q, 1.2, q, 0.32, 0, 0, 0);
    /* A clipped hedge along the two outer sides. */
    b.box(f, i * (path + q - 0.6), QUAY + 1.8, j * (path + q / 2), 1.2, 1.4, q - 0.4, 0.12, 0, 0, 0);
    b.box(f, i * (path + q / 2 - 0.7), QUAY + 1.7, j * (path + q - 0.6), q - 1.8, 1.4, 1.2, 0.12, 0, 0, 0);
    for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) {
      const gap = (q - 1.6) / n;
      const [tx, tz] = [i * (path + (u + 0.5) * gap + own() - 0.5), j * (path + (v + 0.5) * gap + own() - 0.5)];
      const [s, turn, tone] = [4 + own() * 1.4, own() * 1.5, own()];
      if (Math.hypot(tx, tz) < 10.5 || own() < 0.12) continue;
      tree(b, sub(f, tx, 0, tz, turn), QUAY + 1.2, s, tone);
    }
  }
  for (const [a, y] of [[0, 1.7], [Math.PI / 4, 1.66]] as const) b.box(sub(f, 0, 0, 0, a), 0, QUAY + y / 2, 0, 11, y, 11, 1.25, 0, 0, 0);
  for (let d = 9; d < half; d += 8.5) for (const s of [-1, 1]) for (const g of [f, sub(f, 0, 0, 0, Math.PI / 2)]) {
    b.box(g, s * (path - 0.2), QUAY + 3, s * d, 0.6, 5, 0.6, 0.1, 0, 0, 0);
    b.box(g, s * (path - 0.2), QUAY + 6, s * d, 1.5, 1.4, 1.5, 0.8, 1, 2, 0.4);
  }
  /* A line of street trees round the outside, so the ground about the park is not bare. None stands in a cross street. */
  const ring = half + 3.4;
  const steps = Math.round((ring * 2) / 11);
  for (let k = 0; k < steps; k++) for (let e = 0; e < 4; e++) {
    const g = sub(f, 0, 0, 0, (e * Math.PI) / 2);
    const u = -ring + ((k + 0.5) * ring * 2) / steps;
    const o = sub(g, u, 0, ring, own());
    if (STREETS.some((s) => Math.abs(o.o.z - s) < 6) || !open(o.o.x, o.o.z, 3) || own() < 0.1) continue;
    tree(b, o, QUAY, 3.6 + own(), own());
  }
  b.box(f, 0, QUAY + 2.7, 0, 5.4, 2.2, 5.4, 0.8, 0, 0, 0);
  b.box(f, 0, QUAY + 12, 0, 2.6, 18, 2.6, 1.3, 0, 0, 0);
  b.box(sub(f, 0, 0, 0, Math.PI / 4), 0, QUAY + 21.8, 0, 1.8, 1.8, 1.8, 1.5, 0, 0, 0);
}

/** A lot with no building on it: paving with a pale kerb, a few trees, a lamp and a bench, so no ground between buildings is bare. */
function court(b: Towers, x: number, z: number, w: number, d: number, clear: number) {
  const own = dice(Math.round(Math.abs(x * 13 + z * 5)));
  /* Beside the canal the ground is already spoken for. */
  if (x + w / 2 > SIDE - 6 || x - w / 2 < 6 - SIDE || z > FRONT - 30 || (x + w / 2 > CORNER && z > STREETS[0]! + 12)) return;
  if (!open(x, z, clear) || street(x, z) < 92 + clear) return;
  if (PARKS.some(([px, pz, r]) => Math.abs(x - px) < r * 0.75 + w / 2 + 1.5 && Math.abs(z - pz) < r * 0.75 + d / 2 + 1.5)) return;
  const f = at(x, z);
  b.box(f, 0, QUAY + 0.25, 0, w, 0.5, d - 2, 1, 0, 0, 0);
  b.box(f, 0, QUAY + 0.45, 0, w - 2, 0.9, d - 4, 0.3, 0, 0, 0);
  for (const i of [-1, 0, 1]) tree(b, sub(f, i * (w / 2 - 3.6), 0, (own() - 0.5) * (d - 9), own() * 1.5), QUAY + 0.9, 3.4 + own() * 1.6, own());
  b.box(f, w * 0.2, QUAY + 3.4, d * 0.3, 0.6, 5.2, 0.6, 0.1, 0, 0, 0);
  b.box(f, w * 0.2, QUAY + 6.5, d * 0.3, 1.5, 1.4, 1.5, 0.8, 1, 2, 0.4);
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
  for (const [x, z, r] of PARKS) park(b, x, z, r);
  /* The skyline was chosen by eye from here on in the stream of numbers. The ground and the parks have numbers of their own, so a change to them does not move a tower. */
  for (let i = 0; i < BURN; i++) roll();

  for (const [side, lots] of [[-1, LEFT], [1, RIGHT]] as const) {
    lots.forEach(([s, w, d, h, make], i) => {
      /* Twins, doors and slices are seen along the bank, so they are set out along it. */
      const along = make === twins || make === portal || make === slices;
      const wide = along ? d : make === round ? w * 1.2 : w;
      const f = bank(s, side * (53 + wide / 2));
      const s0 = skin(c);
      make(c, along ? sub(f, 0, 0, 0, Math.PI / 2) : f, w, d, h, { ...s0, lit: 0.18 + s0.lit * 0.6 });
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
      shape(onto, f, w, deep, h, skin(c));
    }
  }
}
