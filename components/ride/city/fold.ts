import * as THREE from "three";
import { point, ramp, sub, type Frame } from "../kit";
import { SUN } from "../state";
import { at, END, street, type District } from "./kit";

/**
 * The far side of the city. Past downtown the ground does not end. It bends
 * upward along an arc, like a page being lifted, and the streets and towers go up
 * with it until they hang out sideways over the rest. The sun's avenue is left
 * open, so this is two wings with the sun setting in the gap between them.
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
  { from: -1040, cols: 15, rows: climb(16, 270, 1.25, 900), sun: 1 },
  { from: 80, cols: 13, rows: climb(17, 385, 9, 385), sun: -1 },
];

/** The shader lights a face that looks up evenly, and stops once the face has tipped past this angle. */
const TIPPED = Math.acos(0.6);
/** The tone for a face that points out of the ground, so roofs and streets keep one shade the whole way up the bend. */
const flat = (a: number, tone: number) => (a < TIPPED ? tone : (0.126 + 0.216 * tone) / 0.1008 - 0.14 / 0.24);
/** The shader puts no lights on a face that looks up. A street low on the bend says it leans this way instead. */
const LEAN = new THREE.Vector3(0, 0.55, 0.835);

export function fold(c: District) {
  const { b, roll } = c;
  const pick = (lo: number, hi: number) => lo + (hi - lo) * roll();

  /**
   * A street of lights lying on the ground, `long` along one direction and `wide`
   * across it. The patch is squeezed across its width, so the whole width counts
   * as one window. That is what lets a street show from the rail, a mile away,
   * where a row of real windows has faded into the haze.
   */
  const lane = (f: Frame, a: number, x: number, z: number, wide: number, long: number, lit: number, across = false) => {
    const [w, l] = across ? [f.z, f.x] : [f.x, f.z];
    const g: Frame = { o: point(f, x, across ? 3 : 3.3, z), x: w.clone().multiplyScalar(wide / 1.9), y: l, z: a < TIPPED ? LEAN : f.y };
    b.box(g, 0, 0, 0, 1.9, long, 0.4, 0.9, lit, 2, roll());
  };

  for (const { from, cols, rows, sun } of WINGS) {
    const patch = (x: number, r: Row): Frame => ramp(at(x, r.z), 0, GROUND + r.y, 0, r.a);
    /* How many rows each column has. It stops at the sun's edge or at the end of what the camera sees. */
    const tops = Array.from({ length: cols }, (_, col) => {
      const x = from + col * LOT;
      let n = 0;
      for (const r of rows) {
        const free = street(x, r.z) >= (x < middle(r.z) ? Math.max(CLEAR, sunEdge(r.z)) : CLEAR);
        if (!free || Math.hypot(Math.abs(x) + LOT / 2, r.y, r.z - LOT / 2) > REACH) break;
        n++;
      }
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
        lane(f, a, 0, -18.6, 2.4, w, 0.72, true);
        /* The back of the page, built head down on a patch that looks out of it. */
        const u = under(f);
        b.box(u, 0, 0.5, 0, w - 1, 2, long, 0.15, 0, 0, 0);
        /* A deep girder across, with two floors of windows let into its outer face. */
        b.box(u, 0, 5, 0, w - 6, 8, 6, 0.5, 0.34, 3, roll());
        b.box(u, 0, 9.6, 0, w - 4, 1.2, 6.8, 0.9, 0.3, 1, roll());
        /* A wall along each end of the row, so the slabs read as one edge. */
        for (const s of [-1, 1]) b.box(f, s * (w / 2 + 0.6), -2.5, 0, 2.4, 15, long, 0.75, 0, 0, 0);
      }

      for (let col = 0; col < cols; col++) {
        if (!has(col, row)) continue;
        const f = patch(from + col * LOT, r);

        /* Clusters of tall towers with lower ground between them, so it has a skyline of its own. */
        const rise = 0.5 + 0.28 * Math.sin(col * 0.75 + row * 0.35) + 0.22 * Math.sin(row * 1.05 - col * 0.3 + 2);
        const h = 50 + (r.tall - 50) * Math.min(1, Math.max(0, rise * 0.75 + (roll() - 0.3) * 0.5));
        const [w, d] = [pick(18, 26), pick(18, 24)];
        const tone = roll() < 0.2 ? pick(1, 1.5) : pick(0.1, 0.8);
        const style = roll() < 0.34 ? (roll() < 0.5 ? 2 : 3) : 1;
        const lit = roll() < 0.16 + 0.32 * a ? pick(0.55, 0.9) : pick(0.08, 0.3);
        const seed = roll();
        const [x, z] = [pick(-3, 1), pick(-1, 1)];
        /* A roof: a pale rim, a darker deck inside it, and one thing standing on the deck. */
        const cap = (y: number, cw: number, cd: number) => {
          b.box(f, x, y + 1.3, z, cw, 2.6, cd, flat(a, tone + 0.35), 0, 0, 0);
          b.box(f, x, y + 1.7, z, cw - 2.6, 2.6, cd - 2.6, flat(a, tone - 0.15), 0, 0, 0);
          const k = roll();
          if (k < 0.5) b.box(f, x + cw * pick(-0.16, 0.16), y + 5, z + cd * pick(-0.16, 0.16), cw * pick(0.3, 0.5), 5, cd * pick(0.3, 0.5), flat(a, tone + 0.2), k < 0.3 ? 0.85 : 0, k < 0.3 ? 1 : 0, seed);
          else if (k < 0.75) b.box(f, x + cw * 0.2, y + 5.5, z - cd * 0.18, 4.4, 5, 4.4, flat(a, tone + 0.5), 0, 0, 0);
          else b.box(f, x - cw * 0.2, y + 11, z, 1.4, 17, 1.4, tone, 0, 0, 0);
        };
        /* A crown: one tall band of light round the head of a tower. The patch is stretched upward so the band is a single window high. These are what the ride can see. */
        const crown = (cw: number, cd: number) => {
          if (a < 0.45 || roll() > 0.55) return;
          const tall = pick(5, 9);
          b.box({ o: point(f, x, h - tall * 0.5 - 1.5, z), x: f.x, y: f.y.clone().multiplyScalar(tall / 2.4), z: f.z }, 0, 0, 0, cw + 0.9, 2.4, cd + 0.9, tone + 0.2, 1, 3, seed);
        };
        if (h > 86 && roll() < 0.6) {
          /* A tall one steps in as it goes up. */
          const y = h * pick(0.5, 0.72);
          b.box(f, x, y / 2, z, w, y, d, tone, lit, style, seed);
          b.box(f, x, y + 0.6, z, w + 1, 1.2, d + 1, flat(a, tone + 0.2), 0, 0, 0);
          b.box(f, x, (y + h) / 2, z, w * 0.66, h - y, d * 0.66, tone, lit, style, seed);
          crown(w * 0.66, d * 0.66);
          cap(h, w * 0.66 + 1.8, d * 0.66 + 1.8);
        } else {
          b.box(f, x, h / 2, z, w, h, d, tone, lit, style, seed);
          crown(w, d);
          cap(h, w + 1.8, d + 1.8);
        }

        /* A low building at the front of the lot, with its lights on. These rows of light are what draws the curve of the streets. */
        const low = pick(9, 20);
        b.box(f, pick(-2, 2), low / 2, 16.5, pick(20, 30), low, 5, tone + 0.2, pick(0.55, 0.95), 3, seed + 0.4);

        /* The streets that climb the slope. Every third is an avenue, with a line of traffic each way. */
        const wide = col % 3 === 0;
        if (has(col + 1, row)) {
          if (wide) for (const s of [-1, 1]) lane(f, a, LOT / 2 + s * 2.4, 0, 3.2, LOT, 0.9);
          else lane(f, a, LOT / 2, 0, 2, LOT, 0.6);
        }

        /* Behind: ribs that run up the page, heavy ones under the avenues, braces, and here and there a building hung head down with its lights on. */
        const u = under(f);
        if (has(col + 1, row)) b.box(u, LOT / 2, wide ? 6 : 3.5, 0, wide ? 5 : 2.4, wide ? 12 : 7, long, wide ? 1 : 0.7, 0, 0, 0);
        const k = roll();
        if (k < 0.3) {
          const deep = pick(12, 30);
          b.box(u, pick(-6, 6), deep / 2, pick(-1, 1) < 0 ? -11.5 : 11.5, pick(12, 20), deep, 11, pick(0.3, 0.9), pick(0.2, 0.6), roll() < 0.6 ? 1 : 3, seed);
        } else if (k < 0.62) b.box(sub(u, 0, 2.6, 0, (k < 0.46 ? 1 : -1) * 0.72), 0, 0, 0, 1.8, 2.4, 50, 0.6, 0, 0, 0);
      }
    });
  }
}

/** A patch on the back of the page: up points out of the back, away from the towers. */
const under = (f: Frame): Frame => ({ o: point(f, 0, -6, 0), x: f.x, y: f.y.clone().negate(), z: f.z.clone().negate() });
