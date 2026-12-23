import * as THREE from "three";
import { point, sub, tilt, type Frame } from "../kit";
import { at, type District } from "./kit";

/**
 * The six towers a visitor knows the skyline by. Each has one shape that nothing
 * else in the city has, and it is there low down as well as at the top, because
 * the ride's camera often sees only the lower half. From the rail the sun is
 * behind them and their walls go dark, so each also has one line of light that
 * follows its shape. Every one is our own.
 * Heights are measured in a patch from `at`: the water is at 1 and the island's
 * quay is at about 4, so every plinth here starts under water and ends above it.
 */

type Box = District["b"];

/** The top of every plinth. Floors start here. */
const FLOOR = 7.4;
/** Pale stone, for the ribs and ledges that draw each outline. */
const PALE = 1.95;

/** A lit floor. */
const lamp = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, seed = 0.37) => b.box(f, x, y + h / 2, z, w, h, d, 0.9, 0.9, 3, seed);
/** A line of light: tall strips of glass, all lit, from the foot up. */
const line = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number) => b.box(f, x, y + h / 2, z, w, h, d, 1, 1, 2, 0.5);
/** A glass wall with a light on behind nearly all of it, cut by upright bars. The bars stand 2.4 apart, so a width that is a whole number of those comes out even. */
const glass = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, seed = 0.6, lit = 0.96) => b.box(f, x, y + h / 2, z, w, h, d, 0.9, lit, 2, seed);
/** A plain block, from its foot up. */
const stone = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone = PALE) => b.box(f, x, y + h / 2, z, w, h, d, tone, 0, 0, 0);
/** A straight bar in the plane a patch faces, from one point to another. It reaches `d` front to back. A box has no bottom, so the bar's length is the box's height and the open end is buried. */
const bar = (b: Box, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, t: number, d: number, tone = PALE) =>
  b.box(tilt(f, (x0 + x1) / 2, (y0 + y1) / 2, z, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2), 0, 0, 0, t, Math.hypot(x1 - x0, y1 - y0) + t * 0.4, d, tone, 0, 0, 0);
/** A straight beam between any two points of a patch. Its flat side, `t` thick, looks out from the patch's middle, and it is `d` across. */
const beam = (b: Box, f: Frame, from: [number, number, number], to: [number, number, number], t: number, d: number, tone = PALE, lit = 0) => {
  const [p, q] = [point(f, ...from), point(f, ...to)];
  const y = q.clone().sub(p);
  const long = y.length();
  y.normalize();
  const x = f.x.clone().multiplyScalar(from[0] + to[0]).addScaledVector(f.z, from[2] + to[2]);
  x.addScaledVector(y, -x.dot(y)).normalize();
  b.box({ o: p.add(q).multiplyScalar(0.5), x, y, z: new THREE.Vector3().crossVectors(x, y) }, 0, 0, 0, t, long + 0.24, d, tone, lit, lit ? 2 : 0, 0.5);
};
/** Glass with windows of its own size: `u` is how wide a bay is front and back, `v` how tall a floor is, and `e` how wide a bay is on the ends. A width that is a whole number of bays comes out even. */
const pane = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, u: number, v: number, tone: number, lit: number, style: number, seed: number, e = u) => {
  const [i, j, k] = [u / 2.4, v / 3.2, e / 2.4];
  b.box({ o: point(f, x, y + h / 2, z), x: f.x.clone().multiplyScalar(i), y: f.y.clone().multiplyScalar(j), z: f.z.clone().multiplyScalar(k) }, 0, 0, 0, w / i, h / j, d / k, tone, lit, style, seed);
};
/** A length of a tower's edge: a bar that is plain stone from the front, with a wall of windows down its narrow side. The bays across the front are made so wide that no window falls on it. */
const flank = (b: Box, f: Frame, x0: number, y0: number, x1: number, y1: number, t: number, d: number, floors: number, seed: number) => {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const g = tilt(f, (x0 + x1) / 2, (y0 + y1) / 2, 0, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
  pane(b, g, 0, -long / 2 - 0.1, 0, t, long + 0.2, d, t * 8, (long + 0.2) / floors, PALE, 0.3, 1, seed, d / Math.round(d / 2.3));
};
/** A box stood on one corner, so it comes to a point: `r` out from its middle and `h` from its shoulder to its tip. The foot is as far down as the tip is up. */
const tip = (b: Box, f: Frame, x: number, y: number, z: number, r: number, h: number, turn: number, tone: number) => {
  const side = (k: number) => {
    const a = turn + (k * Math.PI * 2) / 3;
    return f.x.clone().multiplyScalar(r * Math.cos(a)).addScaledVector(f.z, r * Math.sin(a)).addScaledVector(f.y, h);
  };
  b.box({ o: point(f, x, y, z), x: side(0), y: side(1), z: side(2) }, 0, 0, 0, 1, 1, 1, tone, 0, 0, 0);
};
/** A mast that thins twice on the way up. */
const mast = (b: Box, f: Frame, x: number, y: number, z: number, h: number, t: number) => {
  stone(b, f, x, y, z, t, h * 0.45, t, 0.9);
  stone(b, f, x, y + h * 0.45, z, t * 0.66, h * 0.33, t * 0.66, 0.6);
  stone(b, f, x, y + h * 0.78, z, Math.max(0.8, t * 0.4), h * 0.22, Math.max(0.8, t * 0.4), 0.4);
};

/** The ground a tower stands on: a wall from the water up, two broad steps, stairs front and back and lamps at the corners. */
function plinth(b: Box, f: Frame, w: number, d: number) {
  stone(b, f, 0, 0, 0, w, 5.3, d, 0.6);
  stone(b, f, 0, 0, 0, w - 4, 6.4, d - 4, 0.9);
  stone(b, f, 0, 0, 0, w - 8, FLOOR, d - 8, 1.15);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) stone(b, f, 0, 0, s * (d / 2 - 1.1 - k * 2), 12, 5.85 + k * 1.08, 1.8, 1.4);
    for (const e of [-1, 1]) {
      stone(b, f, s * (w / 2 - 1.3), 5.3, e * (d / 2 - 1.3), 0.9, 5, 0.9, 0.3);
      lamp(b, f, s * (w / 2 - 1.3), 10.3, e * (d / 2 - 1.3), 2, 2.2, 2);
    }
  }
}

/** The tallest thing in the world: an eight-sided shaft that steps in as it climbs, held by four outer towers with flying braces, with a lamp gallery at every step and a great lantern on top. */
function lantern(b: Box, f: Frame) {
  const g = sub(f, 0, 0, 0, Math.PI / 4);
  plinth(b, f, 56, 56);
  /* An arm of the plinth reaches out under each outer tower. */
  for (const p of [f, sub(f, 0, 0, 0, Math.PI / 2)]) {
    const odd = p === f ? 0 : 0.03;
    stone(b, p, 0, 0, 0, 70, 5.4 + odd, 19, 0.6);
    stone(b, p, 0, 0, 0, 66.5, 6.5 + odd, 15.5, 0.9);
    stone(b, p, 0, 0, 0, 63, 7.5 + odd, 11, 1.15);
  }
  /* The hall at the foot: a tall lit room under a heavy ledge. The corner buttresses below carry the ledge. */
  glass(b, f, 0, FLOOR, 0, 36, 14, 36, 0.21, 0.9);
  stone(b, f, 0, FLOOR + 14, 0, 39.4, 2.2, 39.4);
  b.box(f, 0, FLOOR + 21, 0, 33, 10, 33, 0.5, 0.35, 1, 0.5);
  stone(b, f, 0, FLOOR + 26, 0, 34.6, 1.2, 34.6);

  /* The shaft. Each tier is two squares, one turned an eighth, so it has eight corners. */
  const tiers: [number, number, number][] = [
    [30, 98, 27],
    [98, 166, 23],
    [166, 220, 19],
    [220, 250, 15],
  ];
  tiers.forEach(([y0, y1, w], n) => {
    for (const [p, k, lift] of [[f, 1, 0], [g, 0.97, 0.2]] as const) {
      const r = w * k;
      b.box(p, 0, (y0 + y1) / 2, 0, r, y1 - y0, r, 0.45 + n * 0.12, 0.22, 2, 0.13 + n * 0.17);
      /* Ribs up every face. They run past the ledge and stand up as a crown round the gallery. */
      for (const s of [-1, 1]) for (const i of n === 1 ? [-0.24, 0, 0.24] : [-0.2, 0.2]) {
        const tall = y1 - y0 + (i === 0 ? 11 : 8);
        stone(b, p, i * r, y0, s * (r / 2 + 0.2), 1.3, tall, 1.3);
        stone(b, p, s * (r / 2 + 0.2), y0, i * r, 1.3, tall, 1.3);
      }
      /* The gallery at the step. */
      stone(b, p, 0, y1 - 1 + lift, 0, r + 2.8, 1.6, r + 2.8, 1.25);
      lamp(b, p, 0, y1 + 0.6, 0, r - 1.6, 5.4 + lift, r - 1.6, 0.3 + n * 0.1);
      stone(b, p, 0, y1 + 6 + lift, 0, r + 0.6, 1.2, r + 0.6, 1.3);
    }
    /* A thin belt of light halfway up. */
    if (n < 3) for (const p of [f, g]) lamp(b, p, 0, (y0 + y1) / 2, 0, (p === f ? w : w * 0.97) + 0.6, 3.2, (p === f ? w : w * 0.97) + 0.6, 0.7);
  });

  /*
   * Four outer towers standing clear of the shaft, and the braces that lean from
   * them onto it. Each is taller than the last, so their lit heads climb round
   * the shaft. The lowest is on the side toward the sun. From the last two
   * stops it is the only part of this tower in the open, and the picture ends
   * about 118 up there, so it carries a small copy of the great lantern.
   */
  const outer = 27.4;
  const heads = [124, 109, 88, 139];
  for (let q = 0; q < 4; q++) {
    const t = sub(f, 0, 0, 0, (q * Math.PI) / 2);
    const o = sub(t, outer, 0, 0);
    const h = heads[q]!;
    b.box(o, 0, (6 + h) / 2, 0, 7.6, h - 6, 7.6, 0.8, 0.26, 1, 0.31 + q * 0.1);
    for (const i of [-1, 1]) for (const j of [-1, 1]) stone(b, o, i * 3.7, FLOOR, j * 3.7, 1.4, h - 3, 1.4);
    /* The foot: a lit porch between two heavy steps. */
    stone(b, o, 0, FLOOR, 0, 11, 2.4, 10.6, 1.2);
    lamp(b, o, 0, FLOOR + 2.4, 0, 8.6, 5.2, 8.6, 0.5);
    stone(b, o, 0, FLOOR + 7.6, 0, 11, 1.6, 10.6);
    /* A line of light up the middle of each face. It is what picks this tower out from the last stops. */
    line(b, o, 0, FLOOR + 9, 0, 2.4, h - FLOOR - 9, 8.4);
    line(b, o, 0, FLOOR + 9, 0, 8.4, h - FLOOR - 9, 2.4);
    /* Ledges cut the height into short lengths. */
    for (let k = 1; k < 5; k++) stone(b, o, 0, 15 + ((h - 15) * k) / 5, 0, 9.4, 1.3, 9.4);
    if (q === 2) {
      for (let k = 0; k < 2; k++) {
        const p = sub(o, 0, 0, 0, (k * Math.PI) / 4);
        stone(b, p, 0, h + k * 0.2, 0, 13, 1.3, 13);
        pane(b, p, 0, h + 1.3, 0, 9.6, 12.4, 9.6, 1.6, 12.4, 1, 1, 2, 0.4);
        stone(b, p, 0, h + 13.7 + k * 0.2, 0, 12, 1.2, 12);
        stone(b, p, 0, h + 14.9 + k * 0.2, 0, 7.4, 2.2, 7.4, 1.2);
      }
      stone(b, o, 0, h + 17.2, 0, 3.6, 2.6, 3.6, 1.3);
      mast(b, o, 0, h + 19.8, 0, 12, 1.3);
    } else {
      lamp(b, o, 0, h, 0, 6.6, 6.4, 6.6, 0.2 + q * 0.1);
      stone(b, o, 0, h + 6.4, 0, 10, 1.4, 10);
      stone(b, o, 0, h + 7.8, 0, 6, 2.4, 6, 1.1);
      stone(b, o, 0, h + 10.2, 0, 3.4, 2.4, 3.4, 1.2);
      mast(b, o, 0, h + 12.6, 0, 14, 1.4);
    }
    /* Two pairs of flying braces, one over the other, and two lit bridges. The top pair of the lowest tower lands under the gallery, and the others land above it. */
    for (const e of [-2.4, 2.4]) {
      if (h < 100) bar(b, t, outer - 3.4, h - 14, 13.6, 96, e, 1.7, 1.4);
      else bar(b, t, outer - 3.4, h - 14, 11, h + 20, e, 1.7, 1.4);
      bar(b, t, outer - 3.4, h - 54, 13.2, h - 34, e, 1.5, 1.3);
    }
    for (const y of [28, h - 28]) {
      stone(b, t, 18.6, y - 1, 0, 11, 1, 5);
      lamp(b, t, 18.6, y, 0, 11, 3.2, 4);
      stone(b, t, 18.6, y + 3.2, 0, 11, 1, 5);
    }
  }
  /* Low on the shaft, where it would be a plain wall: a heavy ledge, and a stepped buttress on each corner of the hall. */
  for (const [p, lift] of [[f, 0], [g, 0.15]] as const) stone(b, p, 0, 46 + lift, 0, p === f ? 29.4 : 28.6, 1.4, p === f ? 29.4 : 28.6);
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    stone(b, f, i * 19.4, FLOOR, j * 19.4, 3.6, 19.6, 3.6, 1.2);
    stone(b, f, i * 17.4, FLOOR, j * 17.4, 3, 30, 3, 1.3);
  }

  /* The lantern, wider than the shaft that carries it: a deck on thin brackets with a wall round its edge, a tall lit room in a cage of ribs, and a stepped cap with a short spire. */
  for (const [p, k, lift] of [[f, 1, 0], [g, 0.98, 0.2]] as const) {
    stone(b, p, 0, 257 + lift, 0, 23 * k, 1.3, 23 * k);
    glass(b, p, 0, 258, 0, 14.4, 37, 14.4);
    for (const s of [-1, 1]) for (const j of [-0.33, 0.33]) {
      stone(b, p, s * 9.4, 258, j * 15, 0.8, 38, 0.8);
      stone(b, p, j * 15, 258, s * 9.4, 0.8, 38, 0.8);
    }
    for (const y of [270, 282]) stone(b, p, 0, y + lift, 0, 18.7 * k, 0.6, 18.7 * k);
    stone(b, p, 0, 295 + lift, 0, 22.4 * k, 1.1, 22.4 * k);
    stone(b, p, 0, 296.1, 0, 19 * k, 1.5 + lift, 19 * k, 1.1);
    stone(b, p, 0, 297.6, 0, 15.5 * k, 2.2 + lift, 15.5 * k, 1.1);
    stone(b, p, 0, 299.8, 0, 11 * k, 4.2 + lift, 11 * k, 1.2);
    glass(b, p, 0, 304, 0, 7.2 * k, 4.4, 7.2 * k);
    stone(b, p, 0, 308.4 + lift, 0, 8.6 * k, 0.9, 8.6 * k);
  }
  for (let q = 0; q < 8; q++) {
    const p = sub(f, 0, 0, 0, (q * Math.PI) / 4);
    for (const z of [-3, 3]) bar(b, p, 7, 249.4, 11, 257, z, 0.9, 0.8);
    stone(b, p, 11, 258.2, 0, 0.4, 1.5, 9);
  }
  mast(b, f, 0, 309.6, 0, 26, 1.8);
  for (const [y, w] of [[319, 6], [327, 3.6]] as const) stone(b, f, 0, y, 0, w, 0.5, 0.5, 0.9);
}

/** Two leaves standing edge to edge: straight on the inside, swelling and drawing in to a point on the outside, with three lit bridges between. */
function leaves(b: Box, f: Frame) {
  plinth(b, f, 52, 42);
  glass(b, f, 0, FLOOR, 0, 40.8, 8, 26.4, 0.4);
  stone(b, f, 0, FLOOR + 8, 0, 43, 1.5, 30);
  const gap = 4.2;
  const from = FLOOR + 9.5;
  /* How wide a leaf is, t of the way up. */
  const wide = (t: number) => 2.4 + 15.4 * Math.pow(Math.max(0, 1 - t), 0.62) * (0.62 + 1.05 * t);
  for (const s of [-1, 1]) {
    const top = s < 0 ? 256 : 222;
    const n = 18;
    const step = (top - from) / n;
    for (let i = 0; i < n; i++) {
      const [y, a, c] = [from + i * step, wide(i / n), wide((i + 1) / n)];
      const w = Math.min(a, c);
      b.box(f, s * (gap + w / 2), y + step / 2, 0, w, step, 15 - i * 0.25, 0.55, 0.24, 3, 0.1 + (i % 4) * 0.2);
      /* The outer edge is one smooth pale line, and a second thin one runs up inside it, right through the leaf, so it shows on both faces. */
      flank(b, f, s * (gap + a), y, s * (gap + c), y + step, 1.5, 17 - i * 0.25, 4, 0.2 + (i % 5) * 0.13);
      bar(b, f, s * (gap + a * 0.52), y, s * (gap + c * 0.52), y + step, 0, 0.6, 16 - i * 0.25, 1.5);
      if (i % 6 === 5) stone(b, f, s * (gap + w / 2), y + step - 0.6, 0, w - 0.3, 1.2, 16.2 - i * 0.25, 1.1);
    }
    /* The inside edge is lit all the way up, so the gap between the leaves is a slit of light. */
    line(b, f, s * (gap - 0.2), from, 0, 1.2, top - from, 12.6);
    /* The spine up the inside edge runs past the tip. */
    stone(b, f, s * (gap + 0.4), FLOOR, 0, 1.8, top + 6 - FLOOR, 5);
    mast(b, f, s * (gap + 0.4), top + 6, 0, 22, 1.5);
  }
  /* The bridges, each two lit floors deep on a pair of braces. */
  for (const y of [66, 120, 174]) {
    stone(b, f, 0, y - 1.2, 0, gap * 2, 1.2, 9.4);
    glass(b, f, 0, y, 0, gap * 2, 6.4, 7.2, y / 200);
    stone(b, f, 0, y + 6.4, 0, gap * 2, 1.2, 9.4);
    for (const s of [-1, 1]) bar(b, f, s * gap, y - 8, 0, y - 1.4, 0, 1.1, 5);
  }
}

/** A ribbon of floors, wide and thin, that turns a little more than half way round as it climbs. From any side it swells, narrows to an edge and swells again. */
function ribbon(b: Box, f: Frame) {
  plinth(b, f, 50, 50);
  for (let k = 0; k < 2; k++) {
    const g = sub(f, 0, 0, 0, (k * Math.PI) / 4);
    lamp(b, g, 0, FLOOR, 0, 33, 7, 33, 0.3 + k * 0.2);
    stone(b, g, 0, FLOOR + 7 + k * 0.2, 0, 36, 1.4, 36);
  }
  const from = FLOOR + 8.6;
  const n = 48;
  const step = (238 - from) / n;
  const turn = (i: number) => 0.5 + i * 0.0715;
  const size = (i: number) => 1 - 0.36 * (i / n);
  /* A point on one of the two edges, at the foot of a floor. Past the last floor the same line runs on, so a horn is the edge itself carried up. */
  const edge = (i: number, s: number): [number, number, number] => {
    const r = s * (21 * size(i) + 0.3);
    return [r * Math.cos(turn(i)), from + i * step, -r * Math.sin(turn(i))];
  };
  for (let i = 0; i < n; i++) {
    const g = sub(f, 0, 0, 0, turn(i + 0.5));
    const k = size(i + 0.5);
    const [w, d] = [42 * k, 13 * k];
    const y = from + i * step;
    /* One row of windows to a floor, a whole number of them on every side. Every twelfth floor has all its lights on. */
    pane(b, g, 0, y, 0, w, step - 1, d, w / Math.round(w / 1.8), step - 1, 0.55, i % 12 === 11 ? 1 : 0.42, 1, 0.05 + (i % 7) * 0.13, d / Math.round(d / 1.8));
    stone(b, g, 0, y + step - 1.04, 0, w + 0.6, 1.1, d + 1.2, 0.95);
    /* One edge is pale stone and the other is lit, so a line of light winds up round the tower. */
    beam(b, f, edge(i, -1), edge(i + 1, -1), 1.6, d * 0.5, 1.6);
    beam(b, f, edge(i, 1), edge(i + 1, 1), 1.6, d * 0.5, 1, 1);
  }
  /* The two edges carry on past the roof as horns. Each is one straight line that thins three times, a little at a time. */
  for (const s of [-1, 1]) {
    const [foot, end] = [edge(n - 0.05, s), edge(n + 5.6, s)];
    const on = (t: number): [number, number, number] => [foot[0] + (end[0] - foot[0]) * t, foot[1] + (end[1] - foot[1]) * t, foot[2] + (end[2] - foot[2]) * t];
    for (const [from, to, t, d] of [[0, 0.34, 1.5, 3.7], [0.34, 0.62, 1.25, 2.9], [0.62, 0.84, 1, 2.1], [0.84, 1, 0.75, 1.3]] as const) beam(b, f, on(from), on(to), t, d, s < 0 ? 1.6 : 1, s < 0 ? 0 : 1);
  }
  /* Between them: a low wall round the roof, a lit room of tall panes under a flat stone, and the lift house on that. */
  const g = sub(f, 0, 0, 0, turn(n - 0.5));
  for (const s of [-1, 1]) {
    stone(b, g, 0, 238, s * 4.4, 26.6, 1.5, 0.4, 1.5);
    stone(b, g, s * 13.1, 238, 0, 0.4, 1.48, 8.6, 1.5);
  }
  pane(b, g, 0, 238, 0, 18, 6, 5, 1.2, 6, 1, 1, 2, 0.4, 1.25);
  stone(b, g, 0, 244, 0, 19.6, 0.8, 6.6);
  stone(b, g, 2.4, 244.8, 0, 7, 2.6, 3.4, 1);
  stone(b, g, 2.4, 247.4, 0, 7.8, 0.5, 4.2, 1.6);
}

/** A tall slab that swells round one great round window, open to the sky behind it, with a ring of light set in the edge. */
function eye(b: Box, f: Frame) {
  plinth(b, f, 50, 36);
  /* The window is 136 up. The tour in `Explore.tsx` flies through it at 142 to 146, so it cannot move alone. */
  const [R, mid, deep] = [17.5, 136, 14];
  glass(b, f, 0, FLOOR, 0, 33.6, 8, 16.8);
  stone(b, f, 0, FLOOR + 8, 0, 39, 1.6, 21);
  /* Half the width of the slab at a height: narrow at the foot, widest at the window, narrow again at the top. */
  const half = (y: number) => {
    const k = (y - mid) / (y < mid ? mid - 16 : 212 - mid);
    return 13 + 13 * Math.pow(Math.cos(Math.min(1, Math.abs(k)) * Math.PI * 0.5), 1.3);
  };
  /* The wall behind the outline stops at a whole window, so the windows of every floor stand in line from top to bottom. */
  const whole = (y: number) => Math.floor((half(y) - 0.3) / 2.4) * 2.4;
  const from = FLOOR + 9.6;
  const step = 3.2;
  const n = 58;
  const top = from + n * step;
  for (let i = 0; i < n; i += 1) {
    const y = from + i * step;
    const c = y + step / 2;
    const off = Math.abs(c - mid);
    /* The floors away from the window go three at a time. */
    if (off > R + 1.6 + step) {
      const more = Math.min(3, n - i, c < mid ? Math.max(1, Math.floor((mid - R - 1.6 - step - c) / step) + 1) : 3);
      const h = whole(y + (more * step) / 2);
      b.box(f, 0, y + (more * step) / 2, 0, h * 2, more * step, deep, 0.5, 0.24, 1, 0.1 + (i % 5) * 0.17);
      i += more - 1;
      continue;
    }
    const h = whole(c);
    /* The corner nearest the middle stops inside the rim, so no wall pokes into the window. The rings cover the steps. */
    const near = off - step / 2;
    const inner = near < R + 0.3 ? Math.sqrt((R + 0.3) ** 2 - Math.max(0, near) ** 2) : 0;
    /* Each side is laid out from its outer end, so its windows line up with the floors above and below. */
    for (const s of [0, 1]) b.box(sub(f, 0, 0, 0, s * Math.PI), -(h + inner) / 2, c, 0, h - inner, step, deep, 0.5, 0.24, 1, 0.3 + s * 0.1 + (i % 5) * 0.17);
  }
  /* The outline, one smooth pale frame up each side, with windows down its narrow face. */
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) {
    const [y0, y1] = [from + ((top - from) * i) / 18, from + ((top - from) * (i + 1)) / 18];
    flank(b, f, s * (half(y0) - 1.2), y0, s * (half(y1) - 1.2), y1, 3.4, deep + 2, 3, 0.1 + (i % 5) * 0.17);
  }
  /* Thin fins run up between the windows, broken by the ring. Each goes right through the slab, so one box does both faces. */
  for (let k = -3; k <= 3; k++) {
    const x = k * 4.8;
    const clear = R + 4.6 > Math.abs(x) ? Math.sqrt((R + 4.6) ** 2 - x * x) : 0;
    let [low, high] = [from, top];
    while (half(low) - 2.6 < Math.abs(x)) low += 1;
    while (half(high) - 2.6 < Math.abs(x)) high -= 1;
    stone(b, f, x, low, 0, 0.42, mid - clear - low, deep + 1, 1.5);
    stone(b, f, x, mid + clear, 0, 0.42, high - mid - clear, deep + 1, 1.5);
  }
  /* The window's rim, a thin ring of light round it, and a pale ring round that. These go through the slab too. */
  for (let i = 0; i < 32; i++) {
    const p = tilt(f, 0, mid, 0, (i * Math.PI) / 16);
    const long = (r: number) => 2 * r * Math.tan(Math.PI / 32) + 0.04;
    /* The rim's stones are pale and dark by turns, and a slimmer ring stands in from them half way through, with a line of light on each of its faces. */
    b.box(p, 0, -R - 0.4, 0, long(R + 1.3), 1.8, deep + 2.4 + (i % 2) * 0.04, i % 2 ? 1.5 : PALE, 0, 0, 0);
    pane(b, p, 0, -R - 0.1, 0, long(R + 0.1), 1.1, 6 + (i % 2) * 0.04, 2.4, 1.1, 1, 1, 3, 0.4);
    b.box(p, 0, -R - 2.55, 0, long(R + 3.8), 2.5, deep + 1.5 + (i % 2) * 0.04, 1, 1, 3, 0.4);
    b.box(p, 0, -R - 4.35, 0, long(R + 4.9), 1.1, deep + 2 + (i % 2) * 0.04, PALE, 0, 0, 0);
  }
  /* A glass walk across the window near its foot, on two pairs of struts that spring from the rim. Its ends run into the rim too. */
  stone(b, f, 0, mid - 9.6, 0, 33.6, 0.7, 5, 1.6);
  glass(b, f, 0, mid - 8.9, 0, 33.6, 3.1, 3.4, 0.8, 1);
  stone(b, f, 0, mid - 5.8, 0, 33.6, 0.5, 4.6, 1.6);
  for (const s of [-1, 1]) for (const e of [-1.7, 1.7]) bar(b, f, s * 12.6, mid - 13.6, s * 4.4, mid - 9.4, e, 1.2, 1.1);
  /* Ledges, each laid on the line between two floors so none cuts a row of windows. */
  for (const floor of [8, 17, 26, 48, 53]) {
    const y = from + floor * step - 0.6;
    stone(b, f, 0, y, 0, half(y) * 2 - 2, 1.2, deep + 1.4, 1.1);
  }
  /* The top: a cap with a low wall round it, a lit room, a smaller cap, and two masts on a plant room. */
  stone(b, f, 0, top, 0, 27, 1.2, deep + 2);
  for (const s of [-1, 1]) {
    stone(b, f, 0, top + 1.2, s * (deep / 2 + 0.7), 27, 1.3, 0.4);
    stone(b, f, s * 13.2, top + 1.2, 0, 0.4, 1.31, deep + 1.2);
  }
  glass(b, f, 0, top + 1.2, 0, 21.6, 5.6, 9.6);
  stone(b, f, 0, top + 6.8, 0, 24, 0.8, 12);
  stone(b, f, 0, top + 7.6, 0, 14, 3, 7, 1);
  stone(b, f, 0, top + 10.6, 0, 10, 1.4, 4.6, 0.7);
  for (const s of [-1, 1]) mast(b, f, s * 3.6, top + 12, 0, s < 0 ? 24 : 16, 1.1);
}

/** Five round shafts in a circle, each lower than the last, bound together by three broad rings of light. */
function bundle(b: Box, f: Frame) {
  plinth(b, f, 42, 42);
  const tops = [170, 150, 130, 108, 86];
  const rings = [36, 66, 96];
  for (let k = 0; k < 2; k++) {
    const g = sub(f, 0, 0, 0, (k * Math.PI) / 4);
    lamp(b, g, 0, FLOOR, 0, 24, 6.4, 24, 0.2 + k * 0.3);
    stone(b, g, 0, FLOOR + 6.4 + k * 0.2, 0, 26.6, 1.4, 26.6);
  }
  /* A lower core in the middle holds the lifts. */
  b.box(f, 0, 61, 0, 7, 107, 7, 0.1, 0.1, 1, 0.8);
  tops.forEach((top, i) => {
    const s = sub(sub(f, 0, 0, 0, i * Math.PI * 0.4 + 0.5), 14.6, 0, 0);
    for (let k = 0; k < 2; k++) {
      const g = sub(s, 0, 0, 0, (k * Math.PI) / 4);
      const w = 9.6 - k * 0.3;
      b.box(g, 0, (FLOOR + top) / 2, 0, w, top - FLOOR, w, 0.6 + i * 0.1, 0.24, 2, 0.1 + i * 0.16);
      /* A belt half way between each two rings of light, on both squares so it goes right round, and a lit head under a cap in two steps. */
      for (let y = 53; y < top - 12; y += 30) stone(b, g, 0, y + k * 0.15, 0, w + 1.3, 1.1, w + 1.3, 1.25);
      stone(b, g, 0, top + k * 0.2, 0, w + 2, 1.4, w + 2);
      lamp(b, g, 0, top + 1.4, 0, w - 2, 5.6, w - 2, 0.3 + i * 0.1);
      stone(b, g, 0, top + 7 + k * 0.2, 0, w + 0.8, 1.3, w + 0.8);
      stone(b, g, 0, top + 8.3 + k * 0.2, 0, w - 4, 2.4, w - 4, 1.1);
    }
    mast(b, s, 0, top + 10.8, 0, 12, 1.2);
  });
  /* The core ends in a lit room of its own, down between the shafts. */
  stone(b, f, 0, 114.5, 0, 8.4, 0.9, 8.4, 1.1);
  glass(b, f, 0, 115.4, 0, 4.8, 4, 4.8, 0.7, 1);
  stone(b, f, 0, 119.4, 0, 6.6, 0.7, 6.6, 1.2);
  mast(b, f, 0, 120.1, 0, 9, 0.9);
  /* The rings. Each is a deck, a lit gallery on it and a roof. */
  const sides = 14;
  for (const y of rings) for (let i = 0; i < sides; i++) {
    const p = sub(f, 0, 0, 0, (i * 2 * Math.PI) / sides);
    const long = (r: number) => 2 * r * Math.tan(Math.PI / sides) + 0.1;
    stone(b, p, 21, y - 1.3, 0, 4.6, 1.3, long(23.3));
    glass(b, p, 21, y, 0, 3, 4, long(22.5), 0.4, 1);
    stone(b, p, 21, y + 4, 0, 4.6, 1.2, long(23.3));
  }
}

/**
 * Six blocks stacked one on another with a tall open garden between each two, so
 * the sky shows through the tower. Each block is turned an eighth from the one
 * under it. That leaves the four corners of every roof out in the open, with a
 * few trees on each, and the corners above are held up by struts from a lit core.
 */
function gardens(c: District, f: Frame) {
  const { b, roll } = c;
  plinth(b, f, 42, 42);
  const gap = 10;
  const highs = [19.2, 16.8, 16.8, 12, 12, 9.6];
  /* A corner of the garden: a raised bed with a light all round its edge, a fir of three pointed skirts, each standing in the one below, and on the bigger roofs a bush beside it. The trees are pale, or they would be holes in the light behind them. */
  const corner = (g: Frame, x: number, y: number, z: number, bush: boolean) => {
    const [i, j] = [Math.sign(x), Math.sign(z)];
    pane(b, g, x, y, z, 4.4, 0.9, 4.4, 1.1, 0.9, 0.9, 1, 3, 0.4);
    const k = 0.98 + roll() * 0.2;
    const [px, pz, turn] = [x + i * 0.3, z + j * 0.3, roll() * 2];
    tip(b, g, px, y + 0.9 * k, pz, 1.8 * k, 2.2 * k, turn, 0.9);
    tip(b, g, px, y + 3.2 * k, pz, 1.35 * k, 1.75 * k, turn + Math.PI / 3, 1.45);
    tip(b, g, px, y + 5.2 * k, pz, 0.85 * k, 1.45 * k, turn, 2);
    if (bush) tip(b, g, x + i * 1.2, y + 0.7, z - j * 3.4, 1.1, 0.9, turn, 1.45);
  };
  let y = FLOOR;
  highs.forEach((h, i) => {
    /* The block, a whole number of windows wide. */
    const w = 28.8 - i * 1.8;
    const g = sub(f, 0, 0, 0, ((i % 2) * Math.PI) / 4);
    const foot = y + gap;
    const top = foot + h;
    /* The open floor under it: the lit core, and at each of its corners a pair of struts that spread to the two sides of the block's corner. */
    pane(b, g, 0, y, 0, 7.2, gap + 0.4, 7.2, 1.2, gap + 0.4, 0.9, 1, 2, 0.1 + i * 0.13);
    const [near, far] = [w / 2 - 6.5, w / 2 - 1.2];
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      beam(b, g, [s * 3.7, y - 0.2, e * 3.7], [s * far, foot + 0.2, e * near], 0.7, 0.7);
      beam(b, g, [s * 3.7, y - 0.2, e * 3.7], [s * near, foot + 0.2, e * far], 0.7, 0.7);
    }
    /* What shows from below: a square of light round the core, inside four ribs. */
    pane(b, g, 0, foot - 0.7, 0, w * 0.6, 1, w * 0.6, 1.2, 1, 0.9, 1, 3, 0.4);
    for (const s of [-1, 1]) {
      stone(b, g, s * w * 0.4, foot - 0.4, 0, 0.6, 0.7, w - 0.6, 1.2);
      stone(b, g, 0, foot - 0.42, s * w * 0.4, w - 0.6, 0.7, 0.6, 1.2);
    }
    stone(b, g, 0, foot, 0, w + 1, 0.8, w + 1);
    pane(b, g, 0, foot, 0, w, h, w, 1.8, 2.4, 0.5 + i * 0.06, 0.36, 1, 0.09 + i * 0.15);
    /* The top floor is lit from end to end, then the roof and the low wall round it. */
    pane(b, g, 0, top - 2.4, 0, w + 0.3, 2.4, w + 0.3, (w + 0.3) / Math.round(w / 1.8), 2.4, 0.9, 1, 2, 0.5);
    stone(b, g, 0, top, 0, w + 1.4, 0.7, w + 1.4, 1.1);
    for (const s of [-1, 1]) {
      stone(b, g, 0, top + 0.7, s * (w / 2 + 0.4), w + 1.2, 1.1, 0.3, 1.5);
      stone(b, g, s * (w / 2 + 0.4), top + 0.7, 0, 0.3, 1.11, w + 0.5, 1.5);
    }
    for (const s of [-1, 1]) for (const e of [-1, 1]) corner(g, s * (w / 2 - 2.6), top + 0.7, e * (w / 2 - 2.6), i < 4);
    y = top + 0.7;
  });
  /* The last roof has a lit room among its trees, under a thin flat roof. */
  glass(b, f, 0, y, 0, 7.2, 6.4, 7.2, 0.2, 1);
  stone(b, f, 0, y + 6.4, 0, 11, 0.7, 11);
  stone(b, f, 0, y + 7.1, 0, 4, 1.8, 4, 1.1);
  mast(b, f, 0, y + 8.9, 0, 14, 1);
}

/** The six, each turned so its best side faces the rail. */
export function landmarks(c: District) {
  const { b } = c;
  lantern(b, at(0, -900, 0.217));
  leaves(b, at(-240, -820, 0.42));
  ribbon(b, at(250, -850, -0.4));
  eye(b, at(150, -700, -0.42));
  bundle(b, at(-210, -250, 0.5));
  gardens(c, at(230, -440, -0.5));
}
