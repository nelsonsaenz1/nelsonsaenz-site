import { sub, tilt, type Frame } from "../kit";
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
const PALE = 1.45;

/** A lit floor. */
const lamp = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, seed = 0.37) => b.box(f, x, y + h / 2, z, w, h, d, 0.9, 0.9, 3, seed);
/** A line of light: tall strips of glass, all lit, from the foot up. */
const line = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number) => b.box(f, x, y + h / 2, z, w, h, d, 1, 1, 2, 0.5);
/** A plain block, from its foot up. */
const stone = (b: Box, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone = PALE) => b.box(f, x, y + h / 2, z, w, h, d, tone, 0, 0, 0);
/** A straight bar in the plane a patch faces, from one point to another. It reaches `d` front to back. */
const bar = (b: Box, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, t: number, d: number, tone = PALE) =>
  b.box(tilt(f, (x0 + x1) / 2, (y0 + y1) / 2, z, Math.atan2(y1 - y0, x1 - x0)), 0, 0, 0, Math.hypot(x1 - x0, y1 - y0) + t * 0.4, t, d, tone, 0, 0, 0);
/** A mast that thins twice on the way up. */
const mast = (b: Box, f: Frame, x: number, y: number, z: number, h: number, t: number) => {
  stone(b, f, x, y, z, t, h * 0.45, t, 0.9);
  stone(b, f, x, y + h * 0.45, z, t * 0.66, h * 0.33, t * 0.66, 0.6);
  stone(b, f, x, y + h * 0.78, z, Math.max(0.8, t * 0.4), h * 0.22, Math.max(0.8, t * 0.4), 0.4);
};

/** The ground a tower stands on: a wall from the water up, two broad steps, stairs on all four sides and lamps at the corners. */
function plinth(b: Box, f: Frame, w: number, d: number) {
  stone(b, f, 0, 0, 0, w, 5.3, d, 0.6);
  stone(b, f, 0, 0, 0, w - 4, 6.4, d - 4, 0.9);
  stone(b, f, 0, 0, 0, w - 8, FLOOR, d - 8, 1.15);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      stone(b, f, 0, 0, s * (d / 2 - 1.1 - k * 2), 12, 5.85 + k * 1.08, 1.8, 1.4);
      stone(b, f, s * (w / 2 - 1.1 - k * 2), 0, 0, 1.8, 5.83 + k * 1.08, 12, 1.4);
    }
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
  /* The hall at the foot: a tall lit room behind a row of piers, under a heavy ledge. */
  b.box(f, 0, FLOOR + 7, 0, 36, 14, 36, 0.9, 0.9, 2, 0.21);
  for (const s of [-1, 1]) for (const i of [-3, -2, -1, 1, 2, 3]) {
    stone(b, f, i * 5.6, FLOOR, s * 18.6, 1.6, 15, 1.6);
    stone(b, f, s * 18.6, FLOOR, i * 5.6, 1.6, 15, 1.6);
  }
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
      for (const s of [-1, 1]) for (const i of n < 2 ? [-0.24, 0, 0.24] : [-0.2, 0.2]) {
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
   * the shaft. The lowest is on the side toward the sun: at the last stop the
   * picture ends about 120 up, and that head stands inside it.
   */
  const outer = 27.4;
  const heads = [124, 109, 94, 139];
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
    lamp(b, o, 0, h, 0, 6.6, 6.4, 6.6, 0.2 + q * 0.1);
    stone(b, o, 0, h + 6.4, 0, 10, 1.4, 10);
    stone(b, o, 0, h + 7.8, 0, 6, 2.4, 6, 1.1);
    stone(b, o, 0, h + 10.2, 0, 3.4, 2.4, 3.4, 1.2);
    mast(b, o, 0, h + 12.6, 0, 14, 1.4);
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

  /* The lantern, wider than the shaft that carries it: brackets, a deck, a tall lit room in a cage of ribs, and a stepped cap with a short spire. */
  for (const [p, k, lift] of [[f, 1, 0], [g, 0.98, 0.2]] as const) {
    for (const s of [-1, 1]) bar(b, p, s * 6, 248, s * 10.6, 257, 0, 1.6, 8);
    stone(b, p, 0, 257 + lift, 0, 23 * k, 2, 23 * k);
    b.box(p, 0, 277, 0, 15 * k, 36, 15 * k, 1, 0.97, 2, 0.6);
    for (const s of [-1, 1]) for (const j of [-0.33, 0.33]) {
      stone(b, p, s * 9.4, 259, j * 15, 1.2, 37, 1.2);
      stone(b, p, j * 15, 259, s * 9.4, 1.2, 37, 1.2);
    }
    for (const y of [270, 282]) stone(b, p, 0, y + lift, 0, 18.4 * k, 1.1, 18.4 * k);
    stone(b, p, 0, 295 + lift, 0, 22.4 * k, 2, 22.4 * k);
    stone(b, p, 0, 297.2, 0, 16 * k, 3.4 + lift, 16 * k, 1.1);
    stone(b, p, 0, 300.6, 0, 11 * k, 3.4 + lift, 11 * k, 1.2);
    lamp(b, p, 0, 304, 0, 6.4 * k, 4.2, 6.4 * k);
    stone(b, p, 0, 308.2 + lift, 0, 8 * k, 1.3, 8 * k);
  }
  mast(b, f, 0, 309.6, 0, 26, 2.2);
}

/** Two leaves standing edge to edge: straight on the inside, swelling and drawing in to a point on the outside, with three lit bridges between. */
function leaves(b: Box, f: Frame) {
  plinth(b, f, 52, 42);
  lamp(b, f, 0, FLOOR, 0, 40, 8, 26, 0.4);
  for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) stone(b, f, i * 4.7, FLOOR, s * 13.6, 1.1, 8.6, 1.1);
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
      /* The outer edge is one smooth pale line, and a second thin one runs up each face inside it. */
      bar(b, f, s * (gap + a), y, s * (gap + c), y + step, 0, 1.5, 17 - i * 0.25);
      for (const e of [-1, 1]) bar(b, f, s * (gap + a * 0.52), y, s * (gap + c * 0.52), y + step, e * (7.6 - i * 0.125), 0.9, 0.9, 1.1);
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
    lamp(b, f, 0, y, 0, gap * 2, 6.4, 8, y / 200);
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
  for (let i = 0; i < n; i++) {
    const g = sub(f, 0, 0, 0, turn(i));
    const k = 1 - 0.36 * (i / n);
    const [w, d] = [42 * k, 13 * k];
    const y = from + i * step;
    const bright = i % 12 === 11;
    b.box(g, 0, y + step / 2, 0, w, step, d, bright ? 0.9 : 0.4, bright ? 0.92 : 0.2, 3, 0.05 + (i % 7) * 0.13);
    stone(b, g, 0, y + step - 0.84, 0, w + 0.6, 0.9, d + 1.2, 0.95);
    /* One edge is pale stone and the other is lit, so a line of light winds up round the tower. */
    stone(b, g, -(w / 2 + 0.3), y - 0.2, 0, 1.6, step + 0.4, d * 0.5, 1.6);
    b.box(g, w / 2 + 0.3, y + step / 2, 0, 1.6, step + 0.4, d * 0.5, 1, 1, 2, 0.5);
  }
  /* The two pale edges carry on past the roof as horns, with a lit room between. */
  const g = sub(f, 0, 0, 0, turn(n));
  lamp(b, g, 0, 238, 0, 18, 6.4, 6.4);
  stone(b, g, 0, 244.4, 0, 20, 1.2, 8);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) stone(b, sub(f, 0, 0, 0, turn(n + k * 1.5)), s * 13.4, 238 + k * 5, 0, 1.6, 5.2, 4.2 - k * 0.8, 1.6);
}

/** A tall slab that swells round one great round window, open to the sky behind it, with a ring of light set in the edge. */
function eye(b: Box, f: Frame) {
  plinth(b, f, 50, 36);
  /* The window is 136 up. Higher and the top of the ride's picture cuts it off at the first stops. Lower and the towers in front hide it. */
  const [R, mid, deep] = [17.5, 136, 14];
  lamp(b, f, 0, FLOOR, 0, 33, 8, 16, 0.6);
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) stone(b, f, i * 5.4, FLOOR, s * 9, 1.4, 9, 1.4);
  stone(b, f, 0, FLOOR + 8, 0, 39, 1.6, 21);
  /* Half the width of the slab at a height: narrow at the foot, widest at the window, narrow again at the top. */
  const half = (y: number) => {
    const k = (y - mid) / (y < mid ? mid - 16 : 212 - mid);
    return 13 + 13 * Math.pow(Math.cos(Math.min(1, Math.abs(k)) * Math.PI * 0.5), 1.3);
  };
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
      const h = half(y + (more * step) / 2);
      b.box(f, 0, y + (more * step) / 2, 0, h * 2, more * step, deep, 0.5, 0.24, 1, 0.1 + (i % 5) * 0.17);
      i += more - 1;
      continue;
    }
    const h = half(c);
    const inner = off < R + 1 ? Math.sqrt((R + 1) ** 2 - off * off) : 0;
    for (const s of [-1, 1]) b.box(f, (s * (h + inner)) / 2, c, 0, h - inner, step, deep, 0.5, 0.24, 1, 0.3 + s * 0.1 + (i % 5) * 0.17);
  }
  /* The outline, drawn in one smooth pale line up each side. */
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) {
    const [y0, y1] = [from + ((top - from) * i) / 18, from + ((top - from) * (i + 1)) / 18];
    bar(b, f, s * half(y0), y0, s * half(y1), y1, 0, 1.6, deep + 2);
  }
  /* The window's rim: a pale ring, and a brighter one standing out on each face. */
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    const p = tilt(f, 0, mid, 0, a);
    b.box(p, 0, -R - 0.4, 0, R * 0.21, 1.8, deep + 2.4, PALE, 0, 0, 0);
    for (const s of [-1, 1]) b.box(p, 0, -R - 2.5, s * (deep / 2 + 0.4 + (i % 2) * 0.06), R * 0.24, 1.6, 0.9, 1, 1, 3, 0.4);
  }
  /* A walk across the window near its foot, with people's lights on it. */
  stone(b, f, 0, mid - 9.4, 0, 30, 1, 5, 1.2);
  lamp(b, f, 0, mid - 8.4, 0, 30, 3.2, 3.2, 0.8);
  stone(b, f, 0, mid - 5.2, 0, 30, 0.9, 5, 1.2);
  /* Ledges, each laid on the line between two floors so none cuts a row of windows. */
  for (const floor of [8, 17, 26, 48, 53]) {
    const y = from + floor * step - 0.6;
    stone(b, f, 0, y, 0, half(y) * 2 + 0.4, 1.2, deep + 1.4, 1.1);
  }
  /* The top: a cap, a lit room, a smaller cap and two masts. */
  stone(b, f, 0, top, 0, 29, 1.6, deep + 2);
  lamp(b, f, 0, top + 1.6, 0, 22, 6.4, 10);
  stone(b, f, 0, top + 8, 0, 25, 1.4, 12.4);
  stone(b, f, 0, top + 9.4, 0, 14, 4, 7, 1);
  for (const s of [-1, 1]) mast(b, f, s * 4.6, top + 13.4, 0, s < 0 ? 24 : 16, 1.4);
}

/** Five round shafts in a circle, each lower than the last, bound together by three broad rings of light. */
function bundle(b: Box, f: Frame) {
  plinth(b, f, 42, 42);
  const tops = [170, 150, 130, 108, 86];
  const rings = [36, 66, 96];
  for (let k = 0; k < 2; k++) {
    const g = sub(f, 0, 0, 0, (k * Math.PI) / 4);
    lamp(b, g, 0, FLOOR, 0, 27, 6.4, 27, 0.2 + k * 0.3);
    stone(b, g, 0, FLOOR + 6.4 + k * 0.2, 0, 31, 1.4, 31);
  }
  /* A lower core in the middle holds the lifts. */
  b.box(f, 0, 61, 0, 7, 107, 7, 0.1, 0.1, 1, 0.8);
  tops.forEach((top, i) => {
    const o = sub(f, 0, 0, 0, i * Math.PI * 0.4 + 0.5);
    const s = sub(o, 14.6, 0, 0);
    for (let k = 0; k < 2; k++) {
      const g = sub(s, 0, 0, 0, (k * Math.PI) / 4);
      const w = 9.6 - k * 0.3;
      b.box(g, 0, (FLOOR + top) / 2, 0, w, top - FLOOR, w, 0.6 + i * 0.1, 0.24, 2, 0.1 + i * 0.16);
      /* Belts every few floors, and a lit head under a cap in two steps. */
      if (!k) for (let y = 26; y < top - 12; y += 20) stone(b, g, 0, y, 0, w + 1.6, 1.1, w + 1.6, 1.25);
      stone(b, g, 0, top + k * 0.2, 0, w + 2, 1.4, w + 2);
      lamp(b, g, 0, top + 1.4, 0, w - 2, 5.6, w - 2, 0.3 + i * 0.1);
      stone(b, g, 0, top + 7 + k * 0.2, 0, w + 0.8, 1.3, w + 0.8);
      stone(b, g, 0, top + 8.3 + k * 0.2, 0, w - 4, 2.4, w - 4, 1.1);
    }
    mast(b, s, 0, top + 10.8, 0, 12, 1.2);
    /* An arm ties each shaft to the core. */
    for (const y of rings) if (y < top) stone(b, o, 7, y + 1, 0, 9, 3, 3, 0.8);
  });
  stone(b, f, 0, 114.5, 0, 9, 1.4, 9);
  /* The rings. Each is a deck, a lit gallery on it and a roof. */
  const sides = 16;
  for (const y of rings) for (let i = 0; i < sides; i++) {
    const p = sub(f, 0, 0, 0, (i * 2 * Math.PI) / sides);
    const long = (r: number) => 2 * r * Math.tan(Math.PI / sides) + 0.1;
    stone(b, p, 21, y - 1.3, 0, 4.6, 1.3, long(23.3));
    lamp(b, p, 21, y, 0, 3, 4, long(22.5), 0.4);
    stone(b, p, 21, y + 4, 0, 4.6, 1.2, long(23.3));
  }
}

/**
 * A hill of terraces wound into a stair. Each block stands a quarter turn on from
 * the last, one great step higher and a good deal smaller, so four blocks later
 * there is a deep garden left on its roof. One open flight of steps climbs round
 * the outside from the ground to the lit room at the top.
 */
function stair(c: District, f: Frame) {
  const { b, roll } = c;
  plinth(b, f, 42, 42);
  const n = 13;
  const wide = (i: number) => 18.8 - 14 * Math.pow(i / (n - 1), 0.86);
  const high = (i: number) => 19 + (119 * i) / (n - 1);
  for (let i = 0; i < n; i++) {
    const g = sub(f, 0, 0, 0, ((i % 4) * Math.PI) / 2);
    const [r, top, y] = [wide(i), high(i), i < 4 ? FLOOR : high(i - 4)];
    b.box(g, r / 2, (y + top) / 2, r / 2, r, top - y, r, 0.45 + (i % 4) * 0.1, 0.24, i % 3 ? 1 : 3, 0.07 * i);
    /* A line of light under the roof, then the deck of the garden, which stands out past the wall. */
    lamp(b, g, r / 2 + 0.1, top - 4.6, r / 2 + 0.1, r + 0.6, 3.2, r + 0.6, 0.05 * i);
    stone(b, g, r / 2 + 0.35, top - 1.4, r / 2 + 0.35, r + 1.3, 1.6, r + 1.3);
    /* The garden wall on the two open sides, with a gap where the flight comes up. */
    stone(b, g, r + 0.4, top, r / 2 + 0.4, 0.9, 1.7, r + 0.9);
    stone(b, g, r / 2 - 1.6, top, r + 0.4, r - 3.4, 1.7, 0.9);
    /* The flight up to this roof, along the outer wall, from the roof before it. The solid side of the stair stands a little above the steps. */
    const from = i ? high(i - 1) : FLOOR;
    bar(b, g, 0.6, from + 0.4, r - 0.8, top - 0.4, r + 1.5, 1.3, 2.2, 1.2);
    bar(b, g, 0.6, from + 2, r - 0.8, top + 1.2, r + 2.5, 1.7, 0.8);
    if (i >= n - 4) continue;
    /* A bed along each open side, and cypresses in it: each is a wide skirt, a narrower crown and a tip. */
    const left = r - wide(i + 4);
    const row = r - 1.5;
    stone(b, g, row, top, r / 2, 1.7, 1.2, r - 0.4, 0.15);
    stone(b, g, r / 2 - 1.5, top, row, r - 4, 1.21, 1.7, 0.15);
    const tree = (x: number, z: number) => {
      const p = sub(g, x, top + 1, z, roll() * 0.5);
      const s = Math.min(2.7, left * 0.6) * (0.88 + roll() * 0.24);
      stone(b, p, 0, 0, 0, s, s * 0.9, s, 0.4);
      stone(b, p, 0, s * 0.9, 0, s * 0.72, s * 0.9, s * 0.72, 0.55);
      stone(b, p, 0, s * 1.8, 0, s * 0.4, s * 0.9, s * 0.4, 0.7);
    };
    tree(row, row);
    tree(row, row * 0.3);
    if (i < 6) tree(row * 0.5, row);
  }
  /* The lit room at the head of the stair, on a core that comes up through the last blocks, under a broad flat roof. */
  b.box(f, 0, 119, 0, 8, 38, 8, 0.6, 0.2, 1, 0.9);
  stone(b, f, 0, 138.4, 0, 11, 1.4, 11);
  lamp(b, f, 0, 139.8, 0, 6, 16, 6, 0.2);
  for (const i of [-1, 1]) for (const j of [-1, 1]) stone(b, f, i * 3.8, 139.8, j * 3.8, 1.1, 16, 1.1);
  stone(b, f, 0, 155.8, 0, 12, 1.6, 12);
  stone(b, f, 0, 157.4, 0, 6, 2.4, 6, 1.1);
  mast(b, f, 0, 159.8, 0, 10, 1.4);
}

/** The six, each turned so its best side faces the rail. */
export function landmarks(c: District) {
  const { b } = c;
  lantern(b, at(0, -900, 0.217));
  leaves(b, at(-240, -820, 0.42));
  ribbon(b, at(250, -850, -0.4));
  eye(b, at(150, -700, -0.42));
  bundle(b, at(-210, -250, 0.5));
  stair(c, at(230, -440, -0.5));
}
