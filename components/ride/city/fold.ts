import * as THREE from "three";
import { point, ramp, sub, type Frame } from "../kit";
import { SUN } from "../state";
import { at, END, street, type District, type Towers } from "./kit";

/**
 * The far side of the city. Past downtown the ground does not end. It bends
 * upward along an arc, like a page being lifted, and the streets and towers go up
 * with it until they hang out sideways over the rest. The sun's avenue is left
 * open, so this is two wings with the sun setting in the gap between them.
 *
 * The right wing is the one a visitor can fly into. A boulevard runs straight up
 * the middle of it with a railway on it, and the trains climb the wall. A cable
 * car goes the short way, in a straight line through the air from the foot of the
 * bend to near its top. The far edge is still being built: steel frames, cranes,
 * and a railway that stops in the open. Where the page is cut you can see the
 * lit tunnel that runs under its streets.
 *
 * A row is one step up the bend, and a column is one step across the map. A lot is
 * where the two meet. A column always starts at the foot of the bend and never
 * has a gap in it, so no piece of the ground hangs in the sky on its own.
 */

const START = -1090;
/** The size of a lot, along the ground and across it. */
const LOT = 40;
/** The top of the ground on a patch from `at`. It meets the quay downtown stands on. */
const GROUND = 4.07;
/** How near the middle of the avenue a lot's middle may be. Its edge then stays 190 away. */
const CLEAR = 211;
/** The first stops look along a line left of the avenue, so there the sun stands further left too. This is how far left of the avenue's middle its edge reaches at a depth on the map, with half a lot to spare. */
const sunEdge = (z: number) => 127 + 0.102 * -z;
/** The middle of the avenue at a depth on the map. */
const middle = (z: number) => END.x + ((z - END.z) * SUN.x) / SUN.z;
/** The camera sees 2,000 units. Nothing may stand further than this from where the ride begins. */
const REACH = 1640;

/** One row of a wing: how far its ground has turned, where it is, and how tall a tower may be before its head meets the next row's. */
type Row = { a: number; y: number; z: number; tall: number };
/** Walks up a bend and notes each row. The bend has one radius up to an angle and another past it. */
function climb(rows: number, r1: number, until: number, r2: number): Row[] {
  const out: Row[] = [];
  let [a, y, z] = [0, 0, START];
  for (let s = 0; s < rows * LOT; s++) {
    if (s % LOT === LOT / 2) out.push({ a, y, z, tall: Math.min(145, 0.36 * (a < until ? r1 : r2)) });
    a += 1 / (a < until ? r1 : r2);
    y += Math.sin(a);
    z -= Math.cos(a);
  }
  return out;
}

/** A wing: its first column, how many columns, its rows, and which side of it the sun is on. */
type Wing = { from: number; cols: number; rows: Row[]; sun: 1 | -1 };
const WINGS: Wing[] = [
  /* The avenue slants to the left, so the left wing stands further out. It bends tighter, or its top would be past what the camera can see. */
  { from: -920, cols: 12, rows: climb(16, 270, 1.25, 900), sun: 1 },
  { from: 80, cols: 13, rows: climb(17, 385, 9, 385), sun: -1 },
];

/** The shader lights a face that looks up evenly, and stops once the face has tipped past this angle. */
const TIPPED = Math.acos(0.6);
/** The tone for a face that points out of the ground, so roofs and streets keep one shade the whole way up the bend. */
const flat = (a: number, tone: number) => (a < TIPPED ? tone : (0.126 + 0.216 * tone) / 0.1008 - 0.14 / 0.24);
/** The shader puts no lights on a face that looks up. A street low on the bend says it leans this way instead. */
const LEAN = new THREE.Vector3(0, 0.55, 0.835);

/** The wing with the boulevard bends evenly, so any spot on it can be worked out. */
const RADIUS = 385;
/** The boulevard's column in the right wing, and the middle of it on the map. */
const MAIN = 6;
const MAIN_X = 80 + MAIN * LOT;
/** Where the finished ground of the boulevard ends, counted along the bend from its foot. The railway runs on past it to `TIP`. */
const EDGE = 680;
const TIP = 764;
/** A patch on the boulevard, `s` along the bend from its foot. */
const up = (s: number): Frame => ramp(at(MAIN_X, START - RADIUS * Math.sin(s / RADIUS)), 0, GROUND + RADIUS * (1 - Math.cos(s / RADIUS)), 0, s / RADIUS);

/**
 * The shader draws a bay 2.4 wide and a floor 3.2 tall. A patch squeezed along its
 * sides makes them smaller, so glass has the thin bars it really has: `u` and `v`
 * say how much smaller its bays and floors are.
 */
const pane = (b: Towers, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, u: number, v: number, tone: number, lit: number, style: number, seed: number) =>
  b.box({ o: point(f, x, y, z), x: f.x.clone().multiplyScalar(u), y: f.y.clone().multiplyScalar(v), z: f.z.clone().multiplyScalar(u) }, 0, 0, 0, w / u, h / v, d / u, tone, lit, style, seed);
/** A long piece that runs along a patch's z. A box has no bottom, so it is laid with that open end at the joint with the next piece, where nobody can see in. */
const beam = (b: Towers, f: Frame, x: number, y: number, z: number, w: number, h: number, long: number, tone: number) => b.box({ o: point(f, x, y, z), x: f.x, y: f.z, z: f.y }, 0, 0, 0, w, long, h, tone, 0, 0, 0);
/** A thin straight line from one point to another: a cable or a stay. */
const line = (b: Towers, p: THREE.Vector3, q: THREE.Vector3, thick: number, tone: number) => {
  const y = q.clone().sub(p);
  const long = y.length();
  y.divideScalar(long);
  const x = Math.abs(y.x) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const z = x.clone().cross(y).normalize();
  b.box({ o: p.clone().add(q).multiplyScalar(0.5), x: y.clone().cross(z), y, z }, 0, 0, 0, thick, long, thick, tone, 0, 0, 0);
};

/** What a tower looks like, apart from its shape. */
type Skin = { tone: number; lit: number; style: number; seed: number };

/** Walls with windows from one height to another. High on the bend one side of a tower faces the sky, and the shader leaves such a face blank. A sheet of the same windows is hung on it that says it leans. */
const walls = (b: Towers, f: Frame, x: number, z: number, y0: number, y1: number, w: number, d: number, s: Skin, far = false) => {
  const v = 0.62 + 0.26 * ((s.seed * 7.3) % 1);
  const u = s.style === 3 ? v * 0.75 : v;
  const [y, h] = [(y0 + y1) / 2, y1 - y0];
  pane(b, f, x, y, z, w, h, d, u, v, s.tone, s.lit, s.style, s.seed);
  if (far || Math.abs(f.z.y) < 0.6) return;
  const side = Math.sign(f.z.y);
  const lean = new THREE.Vector3(0, 0.55, -0.835);
  if (lean.dot(f.z) * side < 0.2) lean.z = 0.835;
  b.box({ o: point(f, x, y, z + side * (d / 2 + 0.16)), x: f.x.clone().multiplyScalar(u), y: f.y.clone().multiplyScalar(v), z: lean }, 0, 0, 0, (w - 0.5) / u, (h - 0.3) / v, 0.12, s.tone, s.lit, s.style, s.seed + 0.1);
};
/** One tall floor with the lights on, in panes with thin bars between them. */
const glowing = (b: Towers, f: Frame, x: number, z: number, y: number, w: number, d: number, tall: number) => pane(b, f, x, y + tall / 2, z, w, tall, d, 0.6, tall / 3.2, 0.9, 0.95, 2, 0.37);

/** One small lamp: a box whose every side is a single lit pane. */
const lamp = (b: Towers, f: Frame, x: number, y: number, z: number, size: number) => pane(b, f, x, y, z, size, size, size, size / 2.4, size / 3.2, 0.9, 1, 2, 0.4);

export function fold(c: District) {
  const { b, roll } = c;
  const pick = (lo: number, hi: number) => lo + (hi - lo) * roll();

  /**
   * A street lying on the ground, `long` along one direction and `wide` across it.
   * It is very dark, so a gap in the traffic does not show as a dark window, with `files` lines of cars side by side. The patch is squeezed
   * across its width so that a line is one window wide, and stretched along it so a
   * lit window is as long as a car. `lit` is how much of the road has a car on it.
   */
  const lane = (f: Frame, a: number, x: number, z: number, wide: number, long: number, lit: number, files: number, across = false, seed = roll()) => {
    const [w, l] = across ? [f.z, f.x] : [f.x, f.z];
    const cars = Math.round(long / 4.4);
    const g: Frame = { o: point(f, x, across ? 0.5 : 0.7, z), x: w.clone().multiplyScalar(wide / (2.4 * files)), y: l.clone().multiplyScalar(long / (3.2 * cars)), z: a < TIPPED ? LEAN : f.y };
    b.box(g, 0, 0, 0, 2.4 * files, 3.2 * cars, 0.4, -0.45, lit, 1, seed);
  };

  /** The working side of a flat roof: a darker deck let into the rim, and off to one side a cooling unit, a stair house and a vent. `y` is the top of the rim. */
  const clutter = (f: Frame, a: number, x: number, z: number, y: number, w: number, d: number, s: Skin, parts = 3) => {
    const [i, j] = [s.seed < 0.5 ? -1 : 1, (s.seed * 10) % 1 < 0.5 ? -1 : 1];
    b.box(f, x, y + 0.1, z, w - 1.6, 0.3, d - 1.6, flat(a, s.tone - 0.2), 0, 0, 0);
    b.box(f, x + i * w * 0.2, y + 1.5, z + j * d * 0.12, w * 0.26, 2.8, d * 0.44, flat(a, s.tone + 0.35), 0, 0, 0);
    if (parts > 1) b.box(f, x - i * w * 0.22, y + 2, z - j * d * 0.24, w * 0.2, 3.8, d * 0.2, flat(a, s.tone + 0.6), 0, 0, 0);
    if (parts > 2) b.box(f, x - i * w * 0.16, y + 0.9, z + j * d * 0.24, w * 0.34, 1.5, d * 0.1, flat(a, s.tone + 0.2), 0, 0, 0);
  };

  /** What stands on a roof: a pale rim round a darker deck, and on the deck a plant room, a tank, a mast, a rooflight, or a smaller lit storey. No roof is left bare. */
  const roof = (f: Frame, a: number, x: number, z: number, y: number, w: number, d: number, s: Skin, simple: boolean) => {
    const tone = s.tone;
    b.box(f, x, y + 0.6, z, w + 0.6, 1.2, d + 0.6, flat(a, tone + 0.4), 0, 0, 0);
    if (simple) return void b.box(f, x + w * 0.15, y + 3, z - d * 0.1, w * 0.4, 4, d * 0.4, flat(a, tone + 0.15), 0, 0, 0);
    b.box(f, x, y + 0.75, z, w - 0.8, 1.2, d - 0.8, flat(a, tone - 0.15), 0, 0, 0);
    const k = roll();
    const [i, j] = [roll() < 0.5 ? -1 : 1, roll() < 0.5 ? -1 : 1];
    if (k < 0.26) {
      /* A plant room with a long cooling unit beside it. */
      b.box(f, x + i * w * 0.18, y + 3, z, w * 0.4, 3.6, d * 0.6, flat(a, tone + 0.2), 0, 0, 0);
      b.box(f, x - i * w * 0.26, y + 2, z, w * 0.2, 1.8, d * 0.62, flat(a, tone + 0.5), 0, 0, 0);
      b.box(f, x + i * w * 0.22, y + 5.6, z + j * d * 0.12, w * 0.16, 1.8, d * 0.2, flat(a, tone + 0.5), 0, 0, 0);
    } else if (k < 0.46) {
      /* A water tank on its stand, and a stair house. */
      b.box(f, x + i * w * 0.22, y + 2.6, z + j * d * 0.2, 1.8, 3, 1.8, tone - 0.1, 0, 0, 0);
      b.box(f, x + i * w * 0.22, y + 5.8, z + j * d * 0.2, 4.2, 4, 4.2, flat(a, tone + 0.45), 0, 0, 0);
      b.box(f, x + i * w * 0.22, y + 8.2, z + j * d * 0.2, 2.6, 0.8, 2.6, flat(a, tone + 0.2), 0, 0, 0);
      b.box(f, x - i * w * 0.24, y + 2.6, z - j * d * 0.22, w * 0.24, 2.8, d * 0.2, flat(a, tone + 0.45), 0, 0, 0);
      b.box(f, x - i * w * 0.2, y + 1.9, z + j * d * 0.16, w * 0.36, 1.4, d * 0.26, flat(a, tone + 0.2), 0, 0, 0);
    } else if (k < 0.66) {
      /* Two smaller storeys and a mast. */
      glowing(b, f, x, z, y + 1.3, w * 0.66, d * 0.66, 3.4);
      b.box(f, x, y + 5.2, z, w * 0.7, 1, d * 0.7, flat(a, tone + 0.35), 0, 0, 0);
      b.box(f, x, y + 7.2, z, w * 0.36, 3, d * 0.36, flat(a, tone + 0.2), 0, 0, 0);
      b.box(f, x, y + 14, z, 0.7, 12, 0.7, tone, 0, 0, 0);
    } else if (k < 0.84) {
      /* A rooflight in panes over the middle of the building. */
      const [rw, rd] = [w * 0.5, d * 0.62];
      b.box({ o: point(f, x - i * w * 0.12, y + 1.7, z), x: f.x.clone().multiplyScalar(0.7), y: f.z.clone().multiplyScalar(0.7), z: a < TIPPED ? LEAN : f.y }, 0, 0, 0, rw / 0.7, rd / 0.7, 0.14, 0.9, 0.8, 1, s.seed);
      b.box(f, x + i * w * 0.32, y + 2.6, z + j * d * 0.15, w * 0.18, 2.8, d * 0.4, flat(a, tone + 0.3), 0, 0, 0);
    } else {
      /* A mast in two thicknesses on a low block. */
      b.box(f, x, y + 2.4, z, w * 0.42, 2.2, d * 0.42, flat(a, tone + 0.25), 0, 0, 0);
      b.box(f, x + i * w * 0.32, y + 2, z + j * d * 0.12, w * 0.14, 1.6, d * 0.5, flat(a, tone + 0.45), 0, 0, 0);
      b.box(f, x, y + 9, z, 1.3, 11, 1.3, tone + 0.1, 0, 0, 0);
      b.box(f, x, y + 19, z, 0.5, 10, 0.5, tone, 0, 0, 0);
    }
  };

  /** A tower on a lot. They come in five shapes. `simple` is for the ones nobody can get near, and a `tucked` one has others all round it, so it goes without the parts that would not show. */
  const build = (f: Frame, a: number, x: number, z: number, w: number, d: number, h: number, s: Skin, simple: boolean, tucked: boolean) => {
    const { tone } = s;
    const lip = (y: number, lw: number, ld: number) => b.box(f, x, y, z, lw + 1, 0.9, ld + 1, flat(a, tone + 0.3), 0, 0, 0);
    const k = simple ? 1 : roll();
    if (k < 0.24) {
      /* Steps in twice as it goes up, and ends in a lit storey. */
      const [y1, y2] = [h * pick(0.42, 0.58), h * pick(0.72, 0.84)];
      walls(b, f, x, z, 0, y1, w, d, s);
      lip(y1, w, d);
      walls(b, f, x, z, y1, y2, w * 0.76, d * 0.76, s);
      lip(y2, w * 0.76, d * 0.76);
      walls(b, f, x, z, y2, h, w * 0.52, d * 0.52, s);
      glowing(b, f, x, z, h, w * 0.4, d * 0.4, 4);
      b.box(f, x, h + 4.4, z, w * 0.46, 0.9, d * 0.46, flat(a, tone + 0.4), 0, 0, 0);
      b.box(f, x, h + 12, z, 0.8, 15, 0.8, tone, 0, 0, 0);
      if (!tucked) b.box(f, x + w * 0.1, h + 6, z - d * 0.08, w * 0.16, 2.6, d * 0.22, flat(a, tone + 0.7), 0, 0, 0);
    } else if (k < 0.42) {
      /* Four corner piers that run past the roof, with the glass set back between them. */
      walls(b, f, x, z, 0, h, w - 1.6, d - 1.6, s);
      if (!tucked) for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(f, x + i * (w / 2 - 1.1), (h + 5) / 2, z + j * (d / 2 - 1.1), 2.2, h + 5, 2.2, tone + 0.35, 0, 0, 0);
      glowing(b, f, x, z, h, w - 5, d - 5, 3.6);
      b.box(f, x, h + 4.1, z, w - 4, 1, d - 4, flat(a, tone + 0.45), 0, 0, 0);
      clutter(f, a, x, z, h + 4.6, w - 4, d - 4, s, tucked ? 2 : 3);
    } else if (k < 0.56 && w > 21) {
      /* Two slim towers on one base, joined by lit floors in the air. */
      const t = w * 0.38;
      walls(b, f, x, z, 0, 11, w, d, { ...s, lit: 0.6, style: 3 });
      lip(11, w, d);
      for (const i of [-1, 1]) {
        const top = i < 0 ? h : h * 0.88;
        const tx = x + (i * (w - t)) / 2;
        walls(b, f, tx, z, 11, top, t, d * 0.8, { ...s, seed: s.seed + i * 0.2 });
        b.box(f, tx, top + 0.6, z, t + 0.6, 1.2, d * 0.8 + 0.6, flat(a, tone + 0.4), 0, 0, 0);
        clutter(f, a, tx, z, top + 1.2, t, d * 0.8, s, 1);
        if (i < 0) b.box(f, tx, top + 7, z, 0.8, 12, 0.8, tone, 0, 0, 0);
      }
      glowing(b, f, x, z, h * 0.62, w * 0.3, d * 0.4, 5);
    } else if (k < 0.72) {
      /* A wide base with a slab standing to one side of it. */
      const side = roll() < 0.5 ? -1 : 1;
      const base = pick(14, 24);
      walls(b, f, x, z, 0, base, w, d, { ...s, lit: 0.5 });
      lip(base, w, d);
      const tx = x + side * w * 0.18;
      walls(b, f, tx, z, base, h, w * 0.6, d * 0.84, s);
      roof(f, a, tx, z, h, w * 0.6, d * 0.84, s, simple);
    } else {
      /* One shaft, belted by its plant floor. */
      walls(b, f, x, z, 0, h, w, d, s, simple);
      if (!simple && h > (tucked ? 110 : 70)) b.box(f, x, h * 0.55, z, w + 0.7, 2, d + 0.7, flat(a, tone + 0.25), 0, 0, 0);
      if (a > 0.35 && roll() < 0.5) glowing(b, f, x, z, h - 4.4, w + 0.5, d + 0.5, 4);
      roof(f, a, x, z, h, w, d, s, simple);
    }
  };

  /** A tower half built: its lower floors are glazed, and above them the bare frame shows what is coming. */
  const frame = (f: Frame, a: number, x: number, z: number, w: number, d: number, h: number, s: Skin) => {
    const y = h * pick(0.46, 0.62);
    const storey = (h - y) / 5;
    const steel = 0.95;
    walls(b, f, x, z, 0, y, w, d, s);
    const [px, pz] = [w / 2 - 0.5, d / 2 - 0.5];
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(f, x + i * px, (y + h) / 2 + 0.5, z + j * pz, 1, h - y + 1, 1, steel, 0, 0, 0);
    /* Three floors are poured from wall to wall, and the posts go through them. */
    for (let n = 1; n < 4; n++) b.box(f, x, y + storey * n, z, w + 0.5, 0.9, d + 0.5, flat(a, 0.5 + 0.12 * n), 0, 0, 0);
    /* The next one is part poured, and the last is only its beams. Both have a beam on all four sides. */
    const side = roll() < 0.5 ? -1 : 1;
    b.box(f, x + side * w * 0.22, y + storey * 4 + 0.2, z, w * 0.52, 0.7, d - 1, flat(a, 0.9), 0, 0, 0);
    for (const n of [4, 5]) for (const i of [-1, 1]) {
      b.box(f, x, y + storey * n - 0.4, z + i * pz, w - 1.2, 0.8, 0.6, steel, 0, 0, 0);
      b.box(f, x + i * px, y + storey * n - 0.4, z, 0.6, 0.8, d - 1.2, steel, 0, 0, 0);
    }
    /* A brace in the open bay, which holds the frame square until the walls are on. */
    const lean = roll() < 0.5 ? -1 : 1;
    line(b, point(f, x - lean * px, y + storey * 4, z + pz), point(f, x + lean * px, h - 0.6, z + pz), 0.4, steel);
    /* The lift core stands a floor ahead of the last beams, with a collar near its top and one small work light. */
    const [cx, cw, cd] = [x - side * w * 0.12, w * 0.26, d * 0.28];
    b.box(f, cx, (y + h + storey * 0.7) / 2, z, cw, h - y + storey * 0.7, cd, flat(a, 0.55), 0, 0, 0);
    b.box(f, cx, y + storey * 5.6, z, cw + 0.6, 0.6, cd + 0.6, flat(a, 1), 0, 0, 0);
    lamp(b, f, cx + (roll() < 0.5 ? -1 : 1) * cw * 0.4, h + storey * 0.7 + 0.5, z + cd * 0.4, 0.9);
  };

  /** Bars that zigzag between two long ones, `n` of them. The long ones run from `p` to `q`, and `across` is the way from one to the other. */
  const laced = (p: THREE.Vector3, q: THREE.Vector3, across: THREE.Vector3, n: number, thick: number, tone: number) => {
    const spot = (k: number, s: number) => p.clone().lerp(q, k).addScaledVector(across, s);
    for (const s of [-1, 1]) line(b, spot(0, s), spot(1, s), thick, tone);
    for (let k = 0; k < n; k++) line(b, spot(k / n, k % 2 ? 1 : -1), spot((k + 1) / n, k % 2 ? -1 : 1), thick * 0.55, tone);
  };

  /** A tower crane: a mast and an arm of laced bars, the weight on the arm's short end, the cab, the stays and a load on its line. */
  const crane = (f: Frame, h: number, reach: number, turn: number) => {
    const g = sub(f, 0, 0, 0, turn);
    /* The mast's two bars stand at opposite corners, so it has a width from every side. */
    laced(point(g, 0, 0, 0), point(g, 0, h, 0), g.x.clone().multiplyScalar(0.9).addScaledVector(g.z, 0.9), 5, 0.55, 1.4);
    laced(point(g, 0, h + 1.6, -reach * 0.34), point(g, 0, h + 1.6, reach), g.y.clone().addScaledVector(g.x, 0.5), 7, 0.42, 1.4);
    b.box(g, 0, h - 0.6, -reach * 0.3, 2.6, 3.4, 3, 0.5, 0, 0, 0);
    /* The turntable, and the cab hung beside it. */
    b.box(g, 0, h, 0, 2.6, 0.9, 2.6, 0.9, 0, 0, 0);
    glowing(b, g, 2, 0.8, h - 1.8, 1.8, 2, 2);
    const top = point(g, 0, h + 9, 0);
    line(b, point(g, 0, h, 0), top, 0.7, 1.4);
    line(b, top, point(g, 0, h + 2.7, reach * 0.72), 0.22, 1);
    line(b, top, point(g, 0, h + 2.7, -reach * 0.3), 0.22, 1);
    line(b, point(g, 0, h, reach * 0.84), point(g, 0, h - 16, reach * 0.84), 0.2, 1);
    b.box(g, 0, h - 16.6, reach * 0.84, 6, 0.8, 0.8, 0.9, 0, 0, 0);
  };

  for (const { from, cols, rows, sun } of WINGS) {
    const patch = (x: number, r: Row): Frame => ramp(at(x, r.z), 0, GROUND + r.y, 0, r.a);
    /** Whether a column is the boulevard, and whether it is too far out for a visitor to get close to. */
    const main = (col: number) => sun < 0 && col === MAIN;
    const far = (col: number) => from + col * LOT < -620;
    /* How many rows each column has. It stops at the sun's edge or at the end of what the camera sees. */
    const tops = Array.from({ length: cols }, (_, col) => {
      const x = from + col * LOT;
      let n = 0;
      for (const r of rows) {
        const free = street(x, r.z) >= (x < middle(r.z) ? Math.max(CLEAR, sunEdge(r.z)) : CLEAR);
        if (!free || Math.hypot(Math.abs(x) + LOT / 2, r.y, r.z - LOT / 2) > REACH) break;
        n++;
      }
      if (main(col)) return n;
      /* The top edge is not a ruled line, and the page is torn lower toward the sun. */
      const inner = sun > 0 ? cols - 1 - col : col;
      const torn = (sun > 0 ? [7, 5, 3, 2] : [5, 2, 3, 1])[inner] ?? Math.max(0, Math.round(1.1 + 1.2 * Math.sin(col * 0.9) + 0.9 * Math.sin(col * 2.3 + 1)));
      return Math.max(0, n - torn);
    });
    const has = (col: number, row: number) => row < (tops[col] ?? 0);

    rows.forEach((r, row) => {
      const { a } = r;
      /* The underside runs round the outside of the bend, so its pieces are a little longer. */
      const long = LOT + 0.4 + (row ? (a - rows[row - 1]!.a) * 9 : 0);

      /* The sheet of ground, one slab for each unbroken run of lots. */
      for (let col = 0; col < cols; col++) {
        if (!has(col, row) || has(col - 1, row)) continue;
        let end = col;
        while (has(end + 1, row)) end++;
        const w = (end - col + 1) * LOT;
        const f = patch(from + ((col + end) / 2) * LOT, r);
        b.box(f, 0, -3, 0, w, 6, long, flat(a, 0.05), 0, 0, 0);
        /* The street across, at the back of the lots. */
        lane(f, a, 0, -18.6, 3, w, 0.42, 2, true);
        /* The back of the page, built head down on a patch that looks out of it. */
        const u = under(f);
        b.box(u, 0, 0.5, 0, w - 1, 2, long, 0.15, 0, 0, 0);
        /* A deep girder across, with floors of small windows in its sides and a pale plate along its outer edge. */
        walls(b, u, 0, 0, 1, 12, w - 6, 6, { tone: 0.4, lit: 0.26, style: 1, seed: roll() });
        if (sun < 0) b.box(u, 0, 12.4, 0, w - 5, 0.8, 7.6, 1, 0, 0, 0);
        /* The cut edge of the page: a parapet along the street, and below it the windows of the tunnels that run under the ground. */
        for (const s of [-1, 1]) {
          const e = s * (w / 2);
          const seed = roll();
          if (e > 0 || sun < 0) pane(b, f, e + s * 0.7, -3, 0, 1.8, 10.8, long, 0.75, 0.84, 0.65, 0.42, 1, seed);
        }
      }

      for (let col = 0; col < cols; col++) {
        if (!has(col, row)) continue;
        const f = patch(from + col * LOT, r);
        const simple = far(col);

        /* The streets that climb the slope. Every third is an avenue. The two beside the boulevard are part of it. */
        const wide = col % 3 === 1;
        if (has(col + 1, row) && !main(col) && !main(col + 1)) {
          const seed = roll();
          if (wide) lane(f, a, LOT / 2, 0, 6.6, LOT, 0.5, 4, false, seed);
          else if (!simple) lane(f, a, LOT / 2, 0, 2.6, LOT, 0.4, 2, false, seed);
        }

        /* Behind: ribs that run up the page, heavy ones under the avenues, and a zigzag of bars between each pair of them. */
        const u = under(f);
        if (has(col + 1, row) && !simple && (wide || (col % 3 === 0 && sun < 0))) b.box(u, LOT / 2, wide ? 6 : 5, 0, wide ? 4 : 2.4, wide ? 13 : 10, long + 1.2, wide ? 1 : 0.8, 0, 0, 0);
        if (sun < 0 && wide && has(col, row + 1) && has(col + 1, row + 1)) {
          const over = under(patch(from + col * LOT, rows[row + 1]!));
          const s = row % 2 ? 1 : -1;
          line(b, point(u, (s * LOT) / 2, 7, 0), point(over, (-s * LOT) / 2, 7, 0), 1.6, 0.9);
        }
        /* In a few of the wide bays a cluster of buildings hangs head down with its lights on: a tall one, a shorter one against it, and a mast. */
        if (!simple && roll() < 0.15) {
          const deep = pick(34, 58);
          const [hw, nudge, s] = [pick(17, 21), pick(-1, 1), roll() < 0.5 ? -1 : 1];
          const hx = nudge - s * 4;
          const hung: Skin = { tone: pick(0.3, 0.9), lit: pick(0.25, 0.5), style: roll() < 0.6 ? 1 : 3, seed: roll() };
          if (hangs(col, row)) {
            walls(b, u, hx, 0, 0, deep, hw, 24, hung);
            b.box(u, hx, deep + 0.6, 0, hw + 1.2, 1.2, 25.2, 1.1, 0, 0, 0);
            walls(b, u, hx, 0, deep + 1.2, deep + 9, hw * 0.6, 14, hung);
            b.box(u, hx, deep + 9.4, 0, hw * 0.6 + 1, 0.8, 15, 1.1, 0, 0, 0);
            b.box(u, hx, deep + 18, 0, 1, 17, 1, 0.9, 0, 0, 0);
            walls(b, u, hx + s * (hw / 2 + 4), 2, 0, deep * 0.6, 8, 17, { ...hung, seed: hung.seed + 0.3 });
            b.box(u, hx + s * (hw / 2 + 4), deep * 0.6 + 0.5, 2, 9, 1, 18, 1, 0, 0, 0);
          }
        }
        if (main(col)) {
          /* The boulevard: pale paving its whole width, so it shows as one road from top to bottom, two streets, and a lamp on each pavement. */
          b.box(f, 0, 0.1, 0, 45, 0.5, long, flat(a, 0.95), 0, 0, 0);
          for (const i of [-1, 1]) {
            lane(f, a, i * 11.4, 0, 4.4, LOT, 0.24, 2);
            b.box(f, i * 17.2, 3, i * 10, 0.4, 6, 0.4, 0.8, 0, 0, 0);
            pane(b, f, i * 17.2, 6.8, i * 10, 1.3, 1.8, 1.3, 0.54, 0.56, 0.5, 1, 2, 0.4);
          }
          continue;
        }

        /* Clusters of tall towers with lower ground between them, so it has a skyline of its own. The grandest line the boulevard. */
        const grand = main(col - 1) || main(col + 1);
        const rise = 0.5 + 0.28 * Math.sin(col * 0.75 + row * 0.35) + 0.22 * Math.sin(row * 1.05 - col * 0.3 + 2);
        const h = 44 + (r.tall - 44) * Math.min(1, Math.max(0, rise * 0.75 + (roll() - 0.3) * 0.5 + (grand ? 0.2 : 0)));
        const [w, d] = [pick(18, 26), pick(18, 24)];
        const k = roll();
        const skin: Skin = {
          tone: k < 0.5 ? pick(0.05, 0.4) : k < 0.84 ? pick(0.4, 0.9) : pick(1.1, 1.5),
          lit: roll() < 0.12 + 0.2 * a ? pick(0.5, 0.8) : pick(0.08, 0.32),
          style: roll() < 0.4 ? (roll() < 0.5 ? 2 : 3) : 1,
          seed: roll(),
        };
        const [x, z] = [pick(-2, 1), pick(-1, 1)];
        /* The last lots of a column are still going up. */
        const last = !has(col, row + 1);
        if (last && !simple) {
          frame(f, a, x, z, w, d, Math.min(h, 84), skin);
          if (col % 3 === 0) crane(sub(f, 17, 0, 14), Math.min(h, 84) + 14, 34, sun * 1.2 + col);
        } else build(f, a, x, z, w, d, h, skin, simple, !grand && col > 0 && col < cols - 1);

        /* A low building at the front of the lot, with its lights on. These rows of light are what draws the curve of the streets. */
        if (simple) continue;
        const low = pick(7, 16);
        const [lx, lw, bright, tall, seed] = [pick(-2, 2), pick(20, 30), pick(0.45, 0.8), roll() < 0.5, roll()];
        if (grand || col === 0 || (col + row) % 6 === 0) pane(b, f, lx, low / 2, 16.5, lw, low, 5, 0.7, 0.75, skin.tone + 0.2, bright, tall ? 2 : 1, seed);
      }
    });
  }

  /* A canal runs between downtown and the foot of the bend. The boulevard and the avenues cross it on short bridges, each with a parapet on both sides. */
  for (const [x, w] of [[140, 9], [260, 9], [MAIN_X, 45], [380, 9]] as const) {
    const f = at(x, START + 4);
    beam(b, f, 0, GROUND + 0.05, 0, w, 0.9, 13, 0.95);
    for (const i of [-1, 1]) beam(b, f, i * (w / 2 - 0.3), GROUND + 1, 0, 0.6, 1.7, 13.4, 1.2);
    if (w > 9) for (const i of [-1, 1]) lane(ramp(f, 0, GROUND, 0, 0), 0, i * 11.4, 0, 4.4, 12, 0.24, 2);
  }

  boulevard();

  function boulevard() {
    /* The railway up the middle: a deck on portals, in lengths short enough that the bend looks smooth. */
    const step = TIP / 24;
    for (let s = step / 2; s < TIP; s += step) {
      const f = up(s);
      beam(b, f, 0, 9, 0, 8.4, 0.8, step + 0.3, flat(s / RADIUS, 0.05));
      /* The two tracks lie dark either side of a pale walkway. */
      beam(b, f, 0, 9.5, 0, 1, 0.5, step + 0.3, flat(s / RADIUS, 1.3));
      for (const i of [-1, 1]) {
        beam(b, f, i * 4.4, 9.1, 0, 0.6, 2.4, step + 0.4, 0.8);
        if (s < EDGE) b.box(f, i * 3.4, 3.8, 0, 1, 9.6, 1.4, 0.8, 0, 0, 0);
      }
    }
    /* Past the edge of the ground the railway is carried by its own long beams, let into the edge, and they are still being joined up. */
    const from = EDGE - 6;
    const bay = (TIP - from) / 4;
    for (let n = 0; n < 4; n++) {
      const f = up(from + bay * (n + 0.5));
      for (const i of [-1, 1]) {
        beam(b, f, i * 15, -2.2, 0, 1.4, 4, bay + 0.4, 0.9);
        b.box(f, i * 3.4, 4, 0, 0.8, 8.8, 0.8, 0.8, 0, 0, 0);
        line(b, point(f, i * 15, -1.4, -bay / 2), point(f, -i * 15, -1.4, bay / 2), 0.7, 0.7);
      }
      b.box(f, 0, -1, 0, 30, 1.2, 1.2, 0.9, 0, 0, 0);
    }

    /* It starts from a station at the foot of the bend: a hall across the end of the line, and a platform down each side of the tracks under a long roof on posts. */
    const hall = up(1.4);
    walls(b, hall, 0, 0, 0, 17, 16, 5, { tone: 0.9, lit: 0.6, style: 2, seed: 0.3 });
    b.box(hall, 0, 17.5, 0, 17.4, 1, 6.4, 1.2, 0, 0, 0);
    b.box(hall, 0, 19, 0, 7, 2.2, 3.4, 0.9, 0, 0, 0);
    for (const s of [14, 34]) for (const i of [-1, 1]) {
      const f = up(s);
      beam(b, f, i * 6.3, 9.4, 0, 3, 1.4, 20.4, flat(s / RADIUS, 0.9));
      beam(b, f, i * 6.5, 16.6, 0, 4.2, 0.6, 20.4, flat(s / RADIUS, 0.7));
      /* Glass runs along the middle of the roof. */
      b.box({ o: point(f, i * 6.5, 17.1, 0), x: f.x.clone().multiplyScalar(0.4), y: f.z.clone().multiplyScalar(0.5), z: LEAN }, 0, 0, 0, 4.8, 38.4, 0.4, 0.4, 0.16, 1, 0.37);
      /* A row of lamps under the roof's outer edge. */
      pane(b, f, i * 8.2, 15.9, 0, 0.3, 0.7, 20, 0.7, 0.22, 0.5, 1, 1, 0.4);
      for (const z of [-5, 5]) b.box(f, i * 6.9, 8.1, z, 0.6, 16.6, 0.6, 1.1, 0, 0, 0);
    }
    /* Each track ends at a buffer: a block with a pale bar across it. */
    for (const i of [-1, 1]) {
      b.box(up(6.4), i * 2.1, 10.8, 0, 1.4, 2.4, 2.2, 0.2, 0, 0, 0);
      b.box(up(7.7), i * 2.1, 11.6, 0, 3, 0.9, 0.5, 2.6, 0, 0, 0);
    }

    /* Trains on it, one up and one down. A car is pale, with a dark band of windows let into its sides, and it stands clear of the girders beside it. */
    const train = (x: number, s0: number, cars: number) => {
      for (let n = 0; n < cars; n++) {
        const s = s0 + n * 15.4;
        const f = up(s);
        b.box(f, x, 12.1, 0, 3, 4.4, 14, 4.4, 0, 0, 0);
        pane(b, f, x, 12.9, 0, 3.12, 1.5, 12.6, 0.55, 0.47, 0.1, 0.85, 1, 0.4);
        b.box(f, x, 14.5, 0, 2.3, 0.6, 13.2, flat(s / RADIUS, 2.2), 0, 0, 0);
        b.box(f, x, 15, 2.6, 1.5, 0.7, 4.4, flat(s / RADIUS, 0.7), 0, 0, 0);
        /* The dark joint to the next car. */
        if (n < cars - 1) b.box(f, x, 11.6, -7.7, 1.8, 3, 1.6, 0, 0, 0, 0);
        /* Both ends of the train have a cab: a shorter nose, a windscreen, and two lamps low down. */
        for (const e of [n ? 0 : 1, n < cars - 1 ? 0 : -1]) {
          if (!e) continue;
          b.box(f, x, 11.7, e * 7.7, 2.6, 3.4, 1.6, 3.6, 0, 0, 0);
          b.box(f, x, 12.6, e * 8.52, 2, 1.1, 0.1, 0, 0, 0, 0);
          for (const i of [-1, 1]) lamp(b, f, x + i * 0.85, 10.9, e * 8.5, 0.55);
        }
      }
    };
    train(-2.1, 150, 6);
    train(2.1, 452, 6);

    /* The cable car: a pylon near the foot, another near the top, and a straight line between them where the ground goes the long way round. */
    const [low, high] = [up(80), up(600)];
    const H = 48;
    for (const [f, away] of [[low, 1], [high, -1]] as const) {
      /** A spot on one of the four legs. They lean in as they rise. */
      const leg = (i: number, j: number, y: number) => point(f, i * (7.6 - y / 40), y, j * (4 - y / 15));
      for (const i of [-1, 1]) {
        for (const j of [-1, 1]) line(b, leg(i, j, -1.5), leg(i, j, H), 0.8, 1.1);
        /* Bars zigzag up the narrow sides, all the way from the ground. */
        for (let n = 0; n < 5; n++) line(b, leg(i, n % 2 ? 1 : -1, n * 9.4), leg(i, n % 2 ? -1 : 1, n * 9.4 + 9.4), 0.4, 1.1);
        /* Behind the pylon the cable comes down to the ground. */
        line(b, point(f, i * 6.4, H + 1, 0), point(up((away > 0 ? 80 : 600) - away * 40), i * 6.4, 0, 0), 0.55, 1.6);
        line(b, point(low, i * 6.4, H + 1, 0), point(high, i * 6.4, H + 1, 0), 0.55, 1.6);
        /* The cable runs over a row of wheels on a rocking beam. */
        b.box(f, i * 5.7, H - 0.1, 0, 0.5, 0.8, 7.4, 0.7, 0, 0, 0);
        for (const z of [-2.8, 0, 2.8]) b.box(f, i * 6.4, H + 0.1, z, 0.7, 1.3, 1.3, 1.9, 0, 0, 0);
      }
      /* The wide sides are crossed above the railway, so the trains can pass under. */
      for (const j of [-1, 1]) for (const [y0, y1] of [[18, 33], [33, H]] as const) {
        line(b, leg(-1, j, y0), leg(1, j, y0), 0.6, 1.1);
        for (const i of [-1, 1]) line(b, leg(i, j, y0), leg(-i, j, y1), 0.4, 1.1);
      }
      /* The head: a narrow deck from wheel to wheel, and a small hut on it for the machine. */
      b.box(f, 0, H + 0.1, 0, 12.4, 0.6, 2.6, 1.2, 0, 0, 0);
      pane(b, f, 0, H + 1.6, 0, 4.4, 2.4, 2.4, 0.6, 0.75, 0.7, 0.4, 1, 0.37);
      b.box(f, 0, H + 3, 0, 5, 0.5, 3, 1.5, 0, 0, 0);
    }
    for (const i of [-1, 1]) {
      const [p, q] = [point(low, i * 6.4, H + 1, 0), point(high, i * 6.4, H + 1, 0)];
      for (let n = 0; n < 6; n++) {
        /* A cabin hangs straight down, whatever the city round it does. */
        const m = p.clone().lerp(q, (n + (i > 0 ? 0.75 : 0.3)) / 6.1);
        const f: Frame = { o: m, x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
        b.box(f, 0, -1.6, 0, 0.35, 3.4, 0.35, 0.9, 0, 0, 0);
        b.box(f, 0, -3.5, 0, 6, 0.6, 7.6, 1.6, 0, 0, 0);
        pane(b, f, 0, -5.6, 0, 5.6, 3.6, 7.2, 0.58, 1.12, 1, 1, 2, 0.4);
        /* The floor is laid upside down, so it is closed from below. */
        b.box({ ...f, y: new THREE.Vector3(0, -1, 0) }, 0, 8.2, 0, 5.8, 1.6, 7.4, 1.2, 0, 0, 0);
      }
    }

    /* Two cranes out on the bare beams, setting the next ones. Each stands on a crossbeam. */
    crane(sub(up(from + bay * 3.5), 10, -1, 0), 40, 42, 2.7);
    crane(sub(up(from + bay * 1.5), -10, -1, 0), 56, 38, -2.2);
  }
}

/** Which of the spots drawn for a hung cluster are built. A few big ones read as buildings, where many read as crates. */
const hangs = (col: number, row: number) => row > 1 && (col + row) % 2 === 0;

/** A patch on the back of the page: up points out of the back, away from the towers. */
const under = (f: Frame): Frame => ({ o: point(f, 0, -6, 0), x: f.x, y: f.y.clone().negate(), z: f.z.clone().negate() });
