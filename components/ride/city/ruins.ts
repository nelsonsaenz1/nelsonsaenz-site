import * as THREE from "three";
import { dice, point, ramp, sub, tilt, type Frame } from "../kit";
import { at, district, open, street, Towers, type District } from "./kit";
import { shores } from "./shores";

/**
 * The old front: one design of slab block, built over and over right at the
 * water, and now going into it. In front of downtown two wrecks are left: a tower
 * split from top to bottom, and one that fell flat and is lived on. Stumps and
 * rubble lie round them. A thinner line of the same blocks runs down both banks
 * of the river.
 *
 * People have moved back in. Small huts, plank walks, rope bridges and lanterns
 * sit on the wrecks, and most of the light here is theirs. Water is left open
 * between the wrecks on purpose, so the port and the downtown quay show from the rail.
 *
 * Everything is measured in the block's own parts. A bay is 2.4 wide and a floor
 * is 3.2 high, which is what the window shader draws, so a wall that is built
 * from several boxes still lines up. A cell is two bays: one flat.
 */
const FLOOR = 3.2;
const CELL = 4.8;
/** How deep every block is, front to back. */
const DEEP = 10.8;

/** What one block is made of. */
type Skin = { tone: number; lit: number; seed: number };
/** Shades that do not change from block to block: the inside of a room, a broken floor, a crack. */
const [ROOM, SLAB, CRACK] = [-0.2, 1.15, -0.2];

export function ruins(c: District) {
  const { b } = c;
  let roll = c.roll;
  const pick = (a: number, z: number) => a + (z - a) * roll();
  const whole = (a: number, z: number) => Math.floor(pick(a, z + 0.999));
  /** The nearer the sea, the paler the wall, so a broken block stands out against the ones behind it. */
  const skin = (lit = 0, pale = 0.62): Skin => ({ tone: pick(pale - 0.1, pale + 0.1), lit, seed: roll() });
  /** A plain box with no windows. */
  const put = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number) => b.box(f, x, y, z, w, h, d, tone, 0, 0, 0);
  /**
   * The shader draws a bay 2.4 wide and a floor 3.2 tall. A patch squeezed along its
   * sides makes them smaller, so a lamp or a hut can have glass of its own size. `u`
   * and `v` say how much smaller, and `q` does it for the two ends.
   */
  const pane = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, u: number, v: number, tone: number, lit: number, style: number, seed: number, q = u) =>
    b.box({ o: point(f, x, y, z), x: f.x.clone().multiplyScalar(u), y: f.y.clone().multiplyScalar(v), z: f.z.clone().multiplyScalar(q) }, 0, 0, 0, w / u, h / v, d / q, tone, lit, style, seed);
  /** A patch at a spot of another one that has tipped over, but set straight again. People build plumb, whatever they build on. */
  const plumb = (f: Frame, x: number, y: number, z: number): Frame => {
    const a = f.x.clone().setY(0).normalize();
    return { o: point(f, x, y, z), x: a, y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(-a.z, 0, a.x) };
  };

  /* ---------- The parts of a block. ---------- */

  /** A run of whole floors, given by its foot: the windows, blank end walls, ribs up the front and back, and a ledge right round every fourth floor. `ends` says which end walls it still has. */
  const body = (f: Frame, x: number, y: number, n: number, floors: number, s: Skin, ends: [boolean, boolean] = [true, true], back = true) => {
    const [w, h] = [n * CELL, floors * FLOOR];
    b.box(f, x, y + h / 2, 0, w, h, DEEP, s.tone, s.lit, 1, s.seed);
    ends.forEach((has, i) => {
      if (!has) return;
      const way = i ? 1 : -1;
      put(f, x + way * (w / 2 + 0.4), y + h / 2, 0, 0.8, h + 0.02, DEEP + 1.1, s.tone + 0.3);
      /* One line of small windows up the end wall lights the stair. */
      b.box(f, x + way * (w / 2 + 0.5), y + h / 2, 1.2, 0.8, h - 0.1, 2.4, s.tone + 0.15, s.lit, 1, s.seed + 0.4);
      b.box(f, x + way * (w / 2 + 0.47), y + h / 2, -3, 0.8, h - 0.1, 2.4, s.tone + 0.22, 0, 1, s.seed + 0.6);
    });
    for (let k = 1; k < n; k++) for (const j of back ? [1, -1] : [1]) put(f, x + (k - n / 2) * CELL, y + h / 2, j * (DEEP / 2 + 0.2), 0.6, h - 0.04, 0.5, s.tone + 0.2);
    for (let k = 4; k < floors; k += 4) put(f, x, y + k * FLOOR, 0, w + 2, 0.6, DEEP + 1.5, s.tone + 0.38);
  };

  /** The roof every block had: a flat lid that stands out, a plant room, a tank and a mast. */
  const top = (f: Frame, x: number, y: number, n: number, s: Skin) => {
    const w = n * CELL;
    put(f, x, y + 0.5, 0, w + 2.4, 1, DEEP + 2.4, s.tone + 0.45);
    /* A rim, vents and a seam, because on a fallen block the roof is a wall that faces the ride. */
    for (const i of [-1, 1]) {
      put(f, x + i * (w / 2 + 0.95), y + 1.3, 0, 0.4, 0.7, DEEP + 2.2, s.tone + 0.3);
      put(f, x, y + 1.28, i * (DEEP / 2 + 0.95), w + 1.4, 0.66, 0.4, s.tone + 0.3);
      put(f, x + w * (0.08 + i * 0.04), y + 1.5, i * 3.6, 0.9, 1.2, 0.9, s.tone);
    }
    put(f, x + w * 0.42, y + 1.05, 0, 0.5, 0.3, DEEP, s.tone - 0.1);
    put(f, x - w * 0.16, y + 2.9, -1, w * 0.36, 3.8, DEEP * 0.55, s.tone + 0.1);
    put(f, x - w * 0.16, y + 5, -1, w * 0.4, 0.5, DEEP * 0.62, s.tone + 0.4);
    const t = x + w * 0.27;
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(f, t + i * 1.2, y + 2, j * 1.2, 0.35, 2.2, 0.35, s.tone);
    put(f, t, y + 4.4, 0, 3.4, 2.8, 3.4, s.tone + 0.3);
    put(tilt(f, x - w * 0.05, y + 5, 1, pick(-0.4, 0.4)), 0, 3.5, 0, 0.35, 7, 0.35, s.tone);
  };

  /** A crack that runs down the front from a spot in short uneven pieces, thinner as it goes, with small ones off its sides. It lies in the face of the wall, passes behind the ribs, and turns back before the edge of a wall `wide` across. Part of the way down it has taken a window out. */
  const crack = (f: Frame, x: number, y: number, long: number, way: number, wide: number) => {
    let [px, py] = [x, y];
    const hole = whole(2, long - 3);
    for (let k = 0; k < long; k++) {
      const l = pick(0.6, 2);
      /* Mostly down, now and then sideways along a joint. */
      let a = way * (k % 4 === 3 ? pick(0.95, 1.35) : pick(-0.45, 0.7));
      if (Math.abs(px + Math.sin(a) * l) > wide / 2 - 0.5) a = -a;
      const [nx, ny] = [px + Math.sin(a) * l, py - Math.cos(a) * l];
      if (ny < 1) return;
      const thick = 0.25 - (0.17 * k) / long;
      put(tilt(f, px, py, DEEP / 2, a), 0, -l / 2, 0, thick, l + thick * 0.5, 0.1 + (k % 3) * 0.02, CRACK);
      if (k % 3 === 1) {
        const side = pick(0.5, 1.4);
        put(tilt(f, px, py, DEEP / 2, a + (roll() < 0.5 ? -1 : 1) * pick(0.7, 1.2)), 0, -side / 2, 0, thick * 0.5, side, 0.08, CRACK);
      }
      if (k === hole) {
        const [hx, hy] = [(Math.floor((px + wide / 2) / 2.4) + 0.5) * 2.4 - wide / 2, (Math.floor(py / FLOOR) + 0.51) * FLOOR];
        put(f, hx, hy + 0.1, DEEP / 2, 1.8, 2.1, 0.16, CRACK);
        put(tilt(f, hx + way * 0.6, hy - 0.8, DEEP / 2, 0.6), 0, 0, 0, 1.2, 0.9, 0.18, CRACK);
        put(tilt(f, hx - way * 0.2, hy - 1.08, DEEP / 2 + 0.2, way * 0.09), 0, 0, 0, 2, 0.16, 0.5, 1.7);
      }
      px = nx;
      py = ny;
    }
  };

  /** A place where the front has come away: the dark of the rooms, and the edges of the floors across it. */
  const bite = (f: Frame, x: number, floor: number, cells: number, floors: number) => {
    for (let k = 0; k < floors; k++) {
      const w = CELL * Math.max(1, cells - (k === 0 || k === floors - 1 ? 1 : 0));
      const y = (floor + k) * FLOOR;
      put(f, x, y + FLOOR / 2, DEEP / 2 + 0.3, w - 0.1, FLOOR, 0.5, ROOM);
      put(f, x + pick(-0.8, 0.8), y, DEEP / 2 + 0.5, w + pick(-1.5, 1), 0.45, pick(1, 2.6), SLAB);
    }
  };

  /** A place where an end wall has come away, wider in the middle than at its top and foot, with the floors standing out of it. */
  const scar = (f: Frame, n: number, side: 1 | -1, floor: number, floors: number) => {
    const x = side * ((n * CELL) / 2 + 0.9);
    for (let k = 0; k < floors; k++) {
      const deep = DEEP * (0.35 + 0.5 * Math.sin((Math.PI * (k + 0.5)) / floors)) * pick(0.8, 1.1);
      const z = (DEEP - deep) / 2;
      const y = (floor + k) * FLOOR;
      put(f, x + side * 0.05, y + FLOOR / 2, z, 0.5, FLOOR + 0.02, deep, ROOM);
      const long = pick(0.5, 2.8);
      put(f, x + (side * long) / 2, y, z, long, 0.5, deep + 0.7, SLAB);
      if (roll() < 0.4) put(f, x + side * 0.6, y + FLOOR / 2, z + pick(-0.3, 0.3) * deep, 1, FLOOR - 0.6, 0.4, 0.7);
    }
  };

  /** A stack of balconies up one bay. Some have dropped off, and a few hang by one end. */
  const balconies = (f: Frame, x: number, floors: number, s: Skin) => {
    for (let k = 2; k < floors - 1; k++) {
      const luck = roll();
      if (luck < 0.3) continue;
      const g = luck < 0.42 ? tilt(f, x, k * FLOOR - 0.6, DEEP / 2 + 0.9, pick(-0.6, 0.6)) : sub(f, x, k * FLOOR + 0.2, DEEP / 2 + 0.9, 0);
      /* A thin floor with a low wall round three sides, open at the top. */
      put(g, 0, -0.45, 0, 3.9, 0.2, 1.8, s.tone + 0.45);
      put(g, 0, 0.1, 0.84, 3.9, 0.9, 0.12, s.tone + 0.25);
      for (const i of [-1, 1]) put(g, i * 1.88, 0.1, -0.05, 0.12, 0.88, 1.66, s.tone + 0.35);
    }
  };

  /** A floor that has let go at the back and hangs down off the edge. It tore along its length, so it hangs in strips, and the bent steel shows at the end of the longest. */
  const hang = (f: Frame, x: number, y: number, z: number, w: number, long: number) => {
    const g = ramp(f, x, y, z, pick(0.8, 1.45));
    let [left, most, end] = [-w / 2, 0, 0];
    for (let k = 0; k < 3; k++) {
      const wide = k === 2 ? w / 2 - left : w * pick(0.2, 0.42);
      const l = long * pick(0.35, 1);
      put(g, left + wide / 2, k * 0.03, l / 2 - 0.1, wide - 0.05, 0.28, l + 0.2, SLAB - 0.25);
      if (l > most) [most, end] = [l, left + wide / 2];
      left += wide;
    }
    put(ramp(g, end, 0, most - 0.1, pick(0.2, 0.6)), 0, 0, 0.4, 0.16, 0.16, 0.8, 0.1);
  };

  /** A wall between two flats, one floor of it, broken off at its own depth. Some have the doorway left in them. */
  const party = (f: Frame, x: number, y: number, deep: number, tone: number) => {
    const back = -DEEP / 2 + 0.2;
    const h = FLOOR - 0.5;
    if (deep > 4.6 && roll() < 0.3) {
      const door = pick(1.4, deep - 2.6);
      put(f, x, y + 0.25 + h / 2, back + door / 2, 0.4, h, door, tone);
      put(f, x, y + 0.25 + h / 2, back + (door + 1.5 + deep) / 2, 0.4, h, deep - door - 1.5, tone);
      put(f, x, y + h, back + door + 0.75, 0.36, 0.6, 1.5, tone);
    } else put(f, x, y + 0.25 + h / 2, back + deep / 2, 0.4, h, deep, tone);
  };

  /**
   * The top of a block that has been torn open. Each cell has its own height: the
   * front stands up to `shut` floors, and above that the back wall, the floors
   * and the walls between flats stand open like shelves up to `up` floors.
   */
  const torn = (f: Frame, y: number, shut: number[], up: number[], s: Skin, camps = false) => {
    const n = shut.length;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * CELL;
      const [lo, hi] = [shut[i]!, Math.max(shut[i]!, up[i]!)];
      if (lo > 0) b.box(f, x, y + (lo * FLOOR) / 2, 0, CELL, lo * FLOOR, DEEP, s.tone, s.lit, 1, s.seed);
      const tall = (hi - lo) * FLOOR;
      const foot = y + lo * FLOOR;
      if (tall > 0) {
        b.box(f, x, foot + tall / 2, -DEEP / 2 + 0.3, CELL, tall, 0.6, ROOM + 0.2, 0, 1, s.seed);
        /* The walls between flats step back as they rise, and the last floor has only a stub. */
        for (let k = lo; k < hi; k++) {
          const left = 1 - (0.6 * (k - lo)) / Math.max(1, hi - lo);
          party(f, x - CELL / 2 + (i ? 0 : 0.24), y + k * FLOOR, DEEP * left * (camps && k > lo ? 0.55 : 1) * pick(0.5, 0.92), camps ? s.tone + 0.7 : s.tone);
          if (i === n - 1 && (k < hi - 1 || roll() < 0.5)) party(f, x + CELL / 2 - 0.24, y + k * FLOOR, DEEP * left * pick(0.4, 0.9), s.tone);
        }
      }
      let [lastWide, lastDeep] = [CELL, DEEP];
      for (let k = lo; k <= hi; k++) {
        /* Higher floors have lost more of their front edge. */
        const deep = DEEP * (k === lo ? 1.04 : pick(camps ? 0.42 : 0.72, camps ? 0.7 : 1.12) - (0.3 * (k - lo)) / Math.max(1, hi - lo));
        const last = k === hi && k > lo;
        const wide = last ? CELL * pick(0.6, 0.95) : CELL;
        [lastWide, lastDeep] = [wide, deep];
        const level = y + k * FLOOR + (i % 2 ? 0.03 : 0);
        if (last) {
          /* The last floor broke along its length, so from the air its edge steps in and out. It has lost its roof but not its walls: the back with its windows, one side, and a post at the front. */
          lastDeep = deep * 0.55;
          const back = -DEEP / 2 + 0.1;
          const cuts = [0.62, 1, 0.55].map((_, j, all) => deep * all[(j + i) % 3]!);
          for (let j = 0; j < 3; j++) put(f, x + ((j - 1) * wide) / 3, level + (j - 1) * 0.03, back + cuts[j]! / 2, wide / 3, 0.34, cuts[j]!, 0.3);
          const [rise, run] = [FLOOR * pick(0.62, 1), deep * pick(0.36, 0.6)];
          b.box(f, x, level + 0.17 + rise / 2, back + 0.2, wide, rise, 0.4, 1.35, 0, 1, s.seed);
          put(f, x - wide / 2 + 0.18, level + 0.17 + rise * 0.36, back + 0.4 + run / 2, 0.34, rise * 0.72, run, 1.6);
          put(f, x + wide / 2 - 0.3, level + 0.17 + rise * 0.3, back + cuts[2]! - 0.4, 0.42, rise * 0.6, 0.42, 1.5);
        } else {
          put(f, x, level, -DEEP / 2 + 0.1 + deep / 2, wide - 0.04, 0.44, deep, camps ? 0.25 : SLAB);
          /* Where it broke, the edge is fresh and pale. */
          if (camps) put(f, x, level - 0.05, -DEEP / 2 + 0.1 + deep, wide - 0.1, 0.3, 0.14, 2.3);
        }
        /* Here and there somebody lives in what is left of a floor. */
        if (k >= lo && k < hi && roll() < (camps ? 0.42 : 0.2)) pane(f, x + 0.1, y + k * FLOOR + 1.6, -DEEP / 2 + 0.7, CELL - 0.7, 2.3, 0.12, 0.57, 0.72, 0.9, 0.85, 2, s.seed + i);
        /* On the outside, the edge of each floor still stands out of the end wall. */
        const out = i === 0 ? -1 : i === n - 1 ? 1 : 0;
        if (out && k < hi && roll() < 0.6) {
          const [stub, run] = [pick(0.3, 1.6), deep * pick(0.35, 0.9)];
          put(f, x + out * (CELL / 2 + stub / 2 - 0.1), y + k * FLOOR + 0.05, -DEEP / 2 + 0.15 + run / 2, stub + 0.2, 0.42, run, SLAB - 0.1);
        }
        if (k > lo && k < hi && roll() < 0.35) put(f, x + pick(-1.6, 1.6), y + k * FLOOR + FLOOR / 2, -DEEP / 2 + deep - 0.6, 0.5, FLOOR - 0.4, 0.5, s.tone + 0.1);
        if (k < hi && roll() < 0.1) hang(f, x, y + k * FLOOR, -DEEP / 2 + deep, CELL * pick(0.5, 0.9), pick(2, 5));
      }
      /* The first open floor is a deck now, with no roof. Bits of its front still stand along the edge, and most have a camp behind them. */
      if (camps) {
        const deck = foot + 0.22;
        const parts: [number, number][] = [[-1.2, pick(0.5, 2.9)], [1.2, pick(-0.8, 2.2)]];
        for (const [dx, h] of parts) if (h > 0.3) b.box(f, x + dx, deck + h / 2, DEEP / 2 - 0.2, 2.3, h, 0.36, s.tone + 0.75, 0, 1, s.seed);
        put(f, x + 2.1, deck + 0.9, pick(-0.5, 1.5), 0.42, pick(1.8, 3.4), 0.42, s.tone + 0.9);
        put(sub(f, x + pick(-1.5, 1.5), deck + 0.2, 4.1, roll() * 3), 0, 0, 0, pick(0.6, 1.4), 0.5, 0.7, 1.7);
        if (i !== n >> 1 && roll() < 0.8) camp(sub(f, x - 0.4, deck, 2.4, pick(-0.4, 0.4)), roll() < 0.5);
      }
      /* The stair and lift shaft stands higher than anything round it, open at the top. */
      if (camps && i === n >> 1) {
        const tall = (hi - lo + 1.2) * FLOOR;
        b.box(f, x + CELL / 2 - 1.3, foot + tall / 2, -DEEP / 2 + 2.3, 2.4, tall, 3.2, s.tone + 0.55, 0.3, 1, s.seed);
        put(f, x + CELL / 2 - 1.3, foot + tall + 0.02, -DEEP / 2 + 2.3, 1.9, 0.06, 2.6, -0.4);
      }
      /* Steel left standing out of the last floor. */
      if (roll() < 0.7) for (let k = 0; k < 2; k++) put(tilt(f, x + pick(-0.4, 0.4) * lastWide, y + hi * FLOOR, -DEEP / 2 + 0.1 + pick(0.15, 0.9) * lastDeep, pick(-0.5, 0.5)), 0, 0.8, 0, 0.12, 1.7, 0.12, 0);
    }
  };

  /** The heights for a torn top: a slope from one end to the other, with some noise in it. */
  const slope = (n: number, left: number, right: number, open: number): [number[], number[]] => {
    const shut = Array.from({ length: n }, (_, i) => Math.max(0, Math.round(left + ((right - left) * i) / (n - 1) + pick(-1.4, 1.4))));
    return [shut, shut.map((k) => k + Math.max(1, Math.round(open * pick(0.4, 1.25))))];
  };

  /* ---------- The blocks. ---------- */

  /** Where a block stands: how far it has sunk, how far it leans to the sea, and how far to one side. */
  const stand = (x: number, z: number, yaw: number, sunk: number, lean: number, side: number) => ramp(tilt(at(x, z, yaw), 0, -sunk, 0, side), 0, 0, 0, lean);

  /** Still whole, but cracked, with pieces of its front gone. */
  const cracked = (f: Frame, n: number, floors: number, s: Skin) => {
    body(f, 0, 0, n, floors, s);
    top(f, 0, floors * FLOOR, n, s);
    const way = roll() < 0.5 ? -1 : 1;
    balconies(f, way * CELL * (n / 2 - 0.5), Math.min(floors, 14), s);
    scar(f, n, roll() < 0.5 ? -1 : 1, whole(floors * 0.4, floors * 0.6), whole(4, 7));
    crack(f, -way * n * 1.6, floors * FLOOR * pick(0.6, 0.95), 13, way, n * CELL);
    crack(f, way * n * pick(0.4, 1.8), floors * FLOOR * pick(0.3, 0.5), 7, -way, n * CELL);
    bite(f, way * CELL * (n > 4 ? 1 : 0.5), whole(3, 6), 2, whole(2, 4));
    bite(f, -way * CELL, whole(floors * 0.55, floors * 0.8), 2, whole(2, 3));
  };

  /** Broken off part of the way up, with the rooms at the break standing open. */
  const broken = (f: Frame, left: number, right: number, n: number, gap: number, s: Skin, camps = false) => {
    const [shut, up] = slope(n, left, right, gap);
    const low = Math.min(...shut);
    if (low > 0) body(f, 0, 0, n, low, s);
    torn(f, low * FLOOR, shut.map((k) => k - low), up.map((k) => k - low), s, camps);
    /* Lanterns from deck to deck along the front. */
    if (camps) {
      const poles = shut.map((k, i) => point(f, (i - (n - 1) / 2) * CELL + (i === n - 1 ? 1.7 : -1.7), k * FLOOR, 4.2));
      for (const [i, p] of poles.entries()) {
        const up = p.clone().addScaledVector(f.y, 3.8);
        bar(p, up, 0.16, 0.2);
        if (i) lanterns(poles[i - 1]!.clone().addScaledVector(f.y, 3.7), up, 3, 0.5);
      }
    }
    if (low > 7) {
      crack(f, pick(-0.3, 0.3) * n * CELL, low * FLOOR, 9, roll() < 0.5 ? -1 : 1, n * CELL);
      bite(f, (whole(0, n - 2) - (n - 2) / 2) * CELL, whole(3, low - 4), 2, 2);
    }
  };

  /** One half of a block that has split from top to bottom. The torn side shows the end of every floor. */
  const half = (f: Frame, n: number, floors: number, torn: 1 | -1, s: Skin) => {
    const [w, h] = [n * CELL, floors * FLOOR];
    body(f, 0, 0, n, floors, s, torn > 0 ? [true, false] : [false, true]);
    put(f, torn * (w / 2 + 0.15), h / 2, 0, 0.3, h, DEEP - 0.1, ROOM);
    for (let k = 1; k <= floors; k++) {
      const long = 0.5 + roll() * roll() * 4.4;
      const deep = DEEP * pick(0.55, 1);
      put(f, torn * (w / 2 + long / 2), k * FLOOR - 0.3, ((DEEP - deep) / 2) * (roll() < 0.7 ? 1 : -1), long, 0.5, deep, SLAB);
      if (roll() < 0.3) put(f, torn * (w / 2 + 0.7), k * FLOOR - FLOOR / 2, pick(-3, 3), 1.2, FLOOR - 0.5, 0.4, s.tone);
    }
    put(f, 0, h + 0.4, 0, w + 0.6, 0.8, DEEP + 1.8, s.tone + 0.45);
    /* A pale rim round three sides, a stair house and a vent. The torn side has no rim left. */
    for (const j of [-1, 1]) put(f, 0, h + 1.08, j * (DEEP / 2 + 0.7), w + 0.5, 0.6, 0.35, 1.7);
    put(f, -torn * (w / 2 + 0.1), h + 1.1, 0, 0.35, 0.6, DEEP + 1, 1.7);
    put(f, -torn * w * 0.2, h + 2.1, -2, 3.2, 2.7, 3.6, 0.7);
    put(f, -torn * w * 0.2, h + 3.55, -2, 3.7, 0.24, 4.1, -0.1);
    put(f, torn * w * 0.2, h + 1.3, 2.4, 1.1, 1.1, 1.1, 1.5);
  };

  /** Split in two. One half has dropped, turned out and come forward. */
  const split = (f: Frame, floors: number, drop: number, s: Skin, way: 1 | -1) => {
    half(tilt(f, -way * 6.6, 0, 0, way * 0.02), 2, floors, way, s);
    half(ramp(tilt(f, way * 7.4, -drop, 1.2, -way * pick(0.09, 0.14)), 0, 0, 0, 0.07), 2, floors, way > 0 ? -1 : 1, { ...s, seed: s.seed + 0.1 });
    /* Floors that fell and wedged across the gap. */
    for (let k = 0; k < 4; k++) put(tilt(f, 0, floors * FLOOR * (0.12 + k * 0.13), pick(-2, 2), pick(-0.7, 0.7)), 0, 0, 0, 5, 0.5, 6, SLAB - 0.2);
  };

  /**
   * A piece of a tower that lies on its side. Its floors stand on edge now, so a
   * pale band runs from the water to the street at every one of them, and its tall
   * windows lie flat. At its foot is the plan of the flats, cut through.
   */
  const lying = (f: Frame, n: number, floors: number, s: Skin) => {
    const [w, h] = [n * CELL, floors * FLOOR];
    pane(f, 0, h / 2, 0, w, h, DEEP, 2 / 3, 1, s.tone, s.lit, 1, s.seed);
    put(f, w / 2 + 0.4, h / 2, 0, 0.8, h + 0.02, DEEP + 1.1, s.tone + 0.3);
    for (let k = 0; k <= floors; k++) {
      const big = k % 3 === 0;
      put(f, 0, k * FLOOR, 0, w + 0.2, big ? 0.6 : 0.3, DEEP + (big ? 1.9 : 0.8), s.tone + (big ? 0.75 : 0.5));
    }
    put(f, 0, -0.35, 0, w - 0.1, 0.3, DEEP - 0.1, ROOM);
    for (let k = 0; k <= n; k++) put(f, (k - n / 2) * CELL * 0.98, -1.1, 0, 0.4, pick(1.2, 2.6), DEEP - 0.3, s.tone + 0.4);
    put(f, 0, -0.8, 0.4, w - 0.2, 1, 0.4, s.tone + 0.2);
    for (let k = 0; k < n; k++) if (roll() < 0.6) put(f, (k - (n - 1) / 2) * CELL, -1.6, pick(-3, 3), 0.3, 1.9, 2.5, SLAB);
  };
  /** The roof of a tower that lies on its side: a wall now, with the stair house, the water tank on its legs and the mast all sticking out of it sideways.  */
  const toppled = (f: Frame, y: number, n: number, s: Skin) => {
    const w = n * CELL;
    put(f, 0, y + 0.6, 0, w + 2.2, 0.9, DEEP + 2.4, s.tone + 0.5);
    for (const i of [-1, 1]) {
      put(f, i * (w / 2 + 0.9), y + 1.4, 0, 0.35, 0.8, DEEP + 2.2, 1.8);
      put(f, 0, y + 1.38, i * (DEEP / 2 + 0.98), w + 1.4, 0.76, 0.35, 1.8);
      put(f, 0.4 + i * 0.9, y + 1.6, 4 + i * 0.3, 0.8, 1.1, 0.8, s.tone);
    }
    /* The stair house, with its door and its own small roof. */
    put(f, 1.6, y + 2.6, -2.6, 3.4, 3.1, 3.6, s.tone + 0.15);
    put(f, 1.6, y + 4.25, -2.6, 3.9, 0.26, 4.1, s.tone + 0.7);
    put(f, 1.2, y + 2.1, -0.78, 1.1, 2, 0.12, ROOM);
    /* The tank is a drum with hoops, a lid and a ladder. */
    const t = sub(f, 4.4, y, 2.2, 0);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(t, i * 1.15, 2.3, j * 1.15, 0.24, 2.6, 0.24, s.tone - 0.2);
    put(t, 0, 3.55, 0, 3.3, 0.22, 3.3, s.tone);
    for (const a of [0, Math.PI / 4]) {
      put(sub(t, 0, 0, 0, a), 0, 5.4, 0, 2.7, 3.5, 2.7, 1.35);
      for (const k of [4.4, 6.3]) put(sub(t, 0, 0, 0, a), 0, k, 0, 2.8, 0.14, 2.8, -0.1);
      put(sub(t, 0, 0, 0, a), 0, 7.3, 0, 2.2, 0.4, 2.2, s.tone);
    }
    /* The mast snapped, and its end hangs down to the water. */
    put(f, 5.6, y + 4, -4, 0.3, 6, 0.3, s.tone + 0.2);
    for (const k of [3, 4.6, 6.2]) put(f, 5.6, y + k, -4, 1.9 - k * 0.2, 0.12, 0.12, s.tone + 0.4);
    const bent = tilt(f, 5.6, y + 7, -4, 1.9);
    put(bent, 0, 2.6, 0, 0.2, 5.4, 0.2, s.tone + 0.2);
    for (const k of [1.4, 3]) put(bent, 0, k, 0, 1.1, 0.1, 0.1, s.tone + 0.4);
  };

  /** What fell off: broken slabs with their steel, lengths of window wall, beams and lumps, all small and thin, lying at angles in the shallows. Nothing goes in the sun's avenue. */
  const rubble = (x: number, z: number, wide: number, deep: number, many: number, tall = 1) => {
    for (let k = 0; k < many; k++) {
      const [i, j] = [pick(-1, 1), pick(-1, 1)];
      const [px, pz] = [x + (i * wide) / 2, z + (j * deep) / 2];
      if (street(px, pz) < 47 || !open(px, pz, 2)) continue;
      /* The heap is highest in the middle. */
      const lift = tall * 4 * Math.max(0, 1 - Math.hypot(i, j)) - 0.1;
      const f = ramp(tilt(at(px, pz, roll() * 6.28), 0, 1 + lift, 0, pick(-0.5, 0.5)), 0, 0, 0, pick(-0.4, 0.4));
      const kind = roll();
      if (kind < 0.36) {
        const [w, d] = [pick(1.8, 4.2), pick(1.4, 3.2)];
        put(f, 0, 0, 0, w, 0.26, d, pick(0.4, 0.9));
        put(f, w / 2, 0.01, 0, 0.12, 0.24, d * 0.96, 2.4);
        for (const r of [-0.3, 0.25]) put(tilt(f, w / 2, 0, r * d, pick(-0.5, 0.5)), 0.6, 0, 0, 1.3, 0.07, 0.07, 0);
      } else if (kind < 0.62) {
        const cells = whole(1, 2);
        b.box(f, 0, 0.6, 0, cells * 2.4, FLOOR, 0.34, pick(0.5, 1), 0, 1, roll());
        put(f, 0.1, 2.25, 0, cells * 2.4 + 0.3, 0.14, 0.7, 2.2);
      } else if (kind < 0.86) {
        put(f, 0, 0, 0, pick(0.7, 1.6), pick(0.6, 1.4), pick(0.7, 1.6), pick(0.4, 1.4));
        put(sub(f, pick(1, 1.8), 0, pick(-1, 1), 0.7), 0, 0, 0, 0.7, 0.6, 0.8, pick(0.6, 1.7));
      } else put(f, 0, 0.5, 0, pick(4, 8), 0.34, 0.4, 0.9);
    }
  };

  /* ---------- The people who live here now. ---------- */

  type Spot = [number, number, number];
  /** A thin straight bar between two points: a rope, a rail, a line of washing. `flat` makes it a plank that lies level across. */
  const bar = (p: THREE.Vector3, q: THREE.Vector3, w: number, tone: number, flat = w) => {
    const y = q.clone().sub(p);
    const long = y.length();
    y.normalize();
    const x = new THREE.Vector3().crossVectors(y, new THREE.Vector3(0, 1, 0));
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    put({ o: p.clone().add(q).multiplyScalar(0.5), x, y, z: new THREE.Vector3().crossVectors(x, y) }, 0, 0, 0, w, long, flat, tone);
  };
  /** A lantern: one lit pane to a side between dark ends, `w` wide and `h` tall, given by its middle. */
  const glass = (f: Frame, x: number, y: number, z: number, w: number, h: number) => pane(f, x, y, z, w, h, w, w / 2.4, h / 3.2, 0.1, 1, 3, 0);
  /** A lamp on a thin post, with a small head and a cap no wider than it needs. */
  const lamp = (f: Frame, x: number, y: number, z: number, post: number, size = 0.3) => {
    put(f, x, y + post / 2 - 0.1, z, 0.11, post + 0.2, 0.11, 0.1);
    glass(f, x, y + post + size, z, size, size * 2);
    put(f, x, y + post + size * 2.02, z, size + 0.16, 0.07, size + 0.16, 0.9);
  };
  /** Lanterns on a rope that sags between two points. */
  const lanterns = (p: THREE.Vector3, q: THREE.Vector3, n: number, sag: number) => {
    const spot = (k: number) => p.clone().lerp(q, k / n).setY(p.y + ((q.y - p.y) * k) / n - (sag * 4 * k * (n - k)) / (n * n));
    for (let k = 0; k < n; k++) {
      bar(spot(k), spot(k + 1), 0.06, -0.1);
      if (k) glass({ o: spot(k), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, 0, -0.3, 0, 0.29, 0.58);
    }
  };
  /** A plank bridge hung on two ropes. It sags, and every other hanger carries a light. */
  const rope = (p: THREE.Vector3, q: THREE.Vector3, n: number, sag: number) => {
    const across = q.clone().sub(p).setY(0).normalize();
    const out = new THREE.Vector3(-across.z, 0, across.x);
    const spot = (k: number, s: number, up: number) => p.clone().lerp(q, k / n).addScaledVector(out, s * 0.9).add(new THREE.Vector3(0, up - (sag * 4 * k * (n - k)) / (n * n), 0));
    for (let k = 0; k < n; k++) {
      bar(spot(k, 0, 0), spot(k + 1, 0, 0), 1.7, 1.5 + (k % 2) * 0.4, 0.14);
      for (const s of [-1, 1]) {
        bar(spot(k, s, 1.2), spot(k + 1, s, 1.2), 0.11, 1.9);
        bar(spot(k, s, 0), spot(k, s, 1.2), 0.1, 1.9);
      }
    }
    for (const s of [-1, 1]) bar(spot(n, s, 0), spot(n, s, 1.2), 0.1, 1.9);
    for (let k = 1; k < n; k += 2) glass({ o: spot(k, 1, 1.2), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, 0, 0.24, 0, 0.27, 0.56);
  };
  /** A walk of planks on posts from one spot of a patch to another, both at the same height. */
  const walk = (f: Frame, a: Spot, z: Spot, wide = 2.4, rail = true) => {
    const [p, q] = [point(f, ...a), point(f, ...z)];
    const n = Math.max(2, Math.round(p.distanceTo(q) / 2.6));
    const along = q.clone().sub(p).normalize();
    const out = new THREE.Vector3(-along.z, 0, along.x);
    const spot = (k: number, s: number, up: number) => p.clone().lerp(q, k / n).addScaledVector(out, s).add(new THREE.Vector3(0, up, 0));
    for (let k = 0; k < n; k++) bar(spot(k + 0.03, 0, 0), spot(k + 0.97, 0, 0), wide - (k % 3) * 0.15, 1.2 + (k % 3) * 0.35, 0.2);
    for (const s of [-1, 1]) bar(spot(0, s * wide * 0.36, -0.25), spot(n, s * wide * 0.36, -0.25), 0.26, 0.3);
    for (let k = 0; k <= n; k += 2) for (const s of [-1, 1]) bar(spot(k, s * wide * 0.42, -5), spot(k, s * wide * 0.42, rail && s > 0 ? 1.1 : 0.35), 0.26, 0.5);
    if (rail) bar(spot(0, wide * 0.42, 1.1), spot(n, wide * 0.42, 1.1), 0.14, 1.8);
  };
  /** A hut of boards with a pitched roof. All its windows are lit. It stands on a floor at the foot of the patch, or on four stilts if there is water under it. */
  const hut = (f: Frame, w: number, d: number, stilts = 0) => {
    if (stilts) {
      put(f, 0, -0.12, 0, w + 1, 0.24, d + 1.2, 1.5);
      for (const i of [-1, 1]) for (const j of [-1, 1]) put(f, i * (w / 2 + 0.2), -stilts / 2, j * (d / 2 + 0.3), 0.28, stilts, 0.28, 0.4);
    }
    put(f, 0, 1.4, 0, w, 2.8, d, 0.7);
    /* A belt of small windows: three along the front and back, two at each end, with board wall between. */
    pane(f, 0, 1.5, 0, w + 0.1, 1.7, d + 0.1, (w + 0.1) / 7.2, 1.7 / FLOOR, 0.95, 0.88, 1, w + d, (d + 0.1) / 4.8);
    /* A sill and a bar across run right round, and the upright bars go through from one wall to the other. */
    put(f, 0, 1.01, 0, w + 0.3, 0.09, d + 0.3, 1.9);
    put(f, 0, 1.66, 0, w + 0.18, 0.06, d + 0.18, 1.5);
    for (const i of [-1, 0, 1]) put(f, (i * w) / 3, 1.52, 0, 0.07, 0.94, d + 0.2, 1.5);
    for (const j of [-1, 1]) put(f, 0, 1.52, (j * d) / 4, w + 0.2, 0.94, 0.07, 1.5);
    /* Posts at the corners, and a door. */
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(f, (i * w) / 2, 1.4, (j * d) / 2, 0.24, 2.84, 0.24, 1.1);
    put(f, w * 0.33, 1.1, d / 2 + 0.09, w * 0.22, 2.2, 0.2, -0.2);
    /* Two slopes with a wide eave, a beam along the top, and the gable under them. */
    const pitch = 0.62;
    const long = (d / 2 + 0.7) / Math.cos(pitch);
    for (const j of [-1, 1]) put(ramp(f, 0, 2.75 + ((d / 2) * Math.tan(pitch)) / 2, (j * d) / 4 + j * 0.2, j * pitch), 0, 0.1, 0, w + 1, 0.2, long, -0.3 + (w % 1));
    put(f, 0, 2.95 + (d / 2) * Math.tan(pitch), 0, w + 1.2, 0.24, 0.3, 0.9);
    put(f, 0, 2.8 + d * 0.09, 0, w - 0.1, d * 0.18, d * 0.55, 0.8);
    put(f, -w * 0.28, 3.4 + d * 0.3, -d * 0.2, 0.5, 1.8, 0.5, 1);
  };
  /** An open rowing boat, lying on the water: a dark hull that narrows to its bow and stern, a pale rail on top, and a small lantern at the bow. Some have an awning, the rest have oars. */
  const skiff = (x: number, z: number, yaw: number, light = true) => {
    if (street(x, z) < 46 || !open(x, z, 2)) return;
    const f = sub(at(x, z, yaw), 0, 1, 0);
    put(f, 0, 0.14, -0.1, 1.1, 0.16, 3.2, 0.9);
    for (const i of [-1, 1]) {
      const sides: [Frame, number][] = [[sub(f, i * 0.68, 0, -0.1, 0), 2.6], [sub(f, i * 0.37, 0, 1.97, -i * 0.39), 1.74], [sub(f, i * 0.5, 0, -1.94, i * 0.35), 1.2]];
      for (const [g, long] of sides) {
        put(g, 0, 0.26, 0, 0.1, 0.52, long, 0);
        put(g, i * 0.03, 0.57, 0, 0.2, 0.1, long + 0.06, 2.1);
      }
    }
    put(f, 0, 0.36, -2.46, 0.72, 0.56, 0.12, 1.2);
    for (const j of [-1.2, 0.5]) put(f, 0, 0.44, j, 1.26, 0.08, 0.34, 1.6);
    if (light) {
      put(f, 0, 0.8, 2.3, 0.07, 1.1, 0.07, 0.2);
      glass(f, 0, 1.45, 2.3, 0.24, 0.5);
    }
    if (roll() < 0.4) {
      for (const j of [-1.3, 0.3]) put(f, 0, 1, j, 1.3, 0.9, 0.07, 0.5);
      put(f, 0, 1.5, -0.5, 1.5, 0.1, 2.2, 1.9);
    } else for (const i of [-1, 1]) put(ramp(sub(f, i * 0.75, 0.68, -0.2, i * 0.25), 0, 0, 0, 0.09), 0, 0, 0, 0.09, 0.07, 2.9, 2.2);
  };
  /** A small tree in a planter: a thin trunk that forks, and a round crown. */
  const tree = (f: Frame, x: number, y: number, z: number, h: number) => {
    put(f, x, y + 0.25, z, 1.3, 0.6, 1.3, 1.5);
    put(f, x, y + 0.57, z, 1.1, 0.06, 1.1, 0);
    put(f, x, y + h * 0.32, z, 0.15, h * 0.64, 0.15, 0.4);
    const turn = roll() * 6;
    for (const i of [-1, 1]) put(tilt(sub(f, x, y + h * 0.42, z, turn), 0, 0, 0, i * 0.6), 0, h * 0.17, 0, 0.1, h * 0.36, 0.1, 0.4);
    /* The crown is many thin sprays laid round an egg like shingles, each one hanging outward, dark inside and paler toward the top. */
    const many = 28;
    put(sub(f, x, y + h * 0.76, z, turn), 0, 0, 0, h * 0.24, h * 0.22, h * 0.24, 0.5);
    for (let k = 0; k < many; k++) {
      const up = 1 - (1.75 * (k + 0.5)) / many;
      const a = turn + k * 2.4;
      const out = h * 0.23 * Math.sqrt(1 - up * up) * pick(0.8, 1.15);
      const w = h * pick(0.12, 0.19);
      put(ramp(tilt(sub(f, x + Math.cos(a) * out, y + h * (0.76 + up * 0.2), z + Math.sin(a) * out, -a), 0, 0, 0, -0.25 - 0.7 * Math.sqrt(1 - up * up) + pick(-0.2, 0.2)), 0, 0, 0, pick(-0.3, 0.3)), 0, 0, 0, w * 1.15, h * 0.028, w * 0.8, 1.1 + up * 0.35 + roll() * 0.7);
    }
  };
  /** Somebody's camp on an open floor: a tent of pale cloth with a light in it, or a fire in a ring of stones. */
  const LEAN = new THREE.Vector3(0, 0.55, 0.835);
  const camp = (f: Frame, tent: boolean) => {
    if (tent) {
      for (const i of [-1, 1]) put(tilt(f, i * 0.62, 0.85, 0, i * 0.62), 0, 0, 0, 0.08, 2.1, 2.6, 2.3);
      pane(f, 0, 0.6, 1.1, 1.3, 1.1, 0.08, 0.54, 0.34, 0.6, 1, 3, 0);
      return;
    }
    put(f, 0, 0.12, 0, 1.4, 0.24, 1.4, 0.2);
    /* The shader puts no light on a face that looks up. Glass that lies flat says it leans. */
    b.box({ o: point(f, 0, 0.27, 0), x: f.x.clone().multiplyScalar(0.4), y: f.z.clone().multiplyScalar(0.55), z: LEAN }, 0, 0, 0, 3.2, 3.2, 0.04, 0.6, 1, 3, 0);
    glass(f, 0, 0.8, 0, 0.5, 1.3);
    put(tilt(f, 1.3, 0.2, 0.2, 0.1), 0, 0, 0, 0.4, 0.4, 1.7, 1.2);
  };
  /** Washing on a line between two points. */
  const washing = (p: THREE.Vector3, q: THREE.Vector3, n: number) => {
    bar(p, q, 0.07, 1.6);
    for (let k = 1; k < n; k++) {
      const long = pick(0.7, 1.6);
      const o = p.clone().lerp(q, k / n);
      bar(o, o.clone().setY(o.y - long), pick(0.7, 1.2), pick(0.6, 2.8), 0.06);
    }
  };

  /**
   * Half of the tower that split, standing open. Two flats are still closed. The
   * third is torn from top to bottom, so every floor of it is a room without a
   * side: a floor, what is left of the front and back walls, and a lit room here
   * and there with a table and somebody's washing. `side` is the way it is torn.
   */
  const opened = (f: Frame, floors: number, side: 1 | -1, s: Skin) => {
    const h = floors * FLOOR;
    body(sub(f, -side * (CELL / 2), 0, 0), 0, 0, 2, floors, s, side > 0 ? [true, false] : [false, true]);
    const wall = side * (CELL / 2);
    put(f, wall + side * 0.1, h / 2, 0, 0.3, h - 0.1, DEEP - 0.3, 0.05);
    for (let k = 0; k <= floors; k++) {
      const y = k * FLOOR;
      const long = CELL * pick(0.66, 1.12);
      const deep = DEEP * pick(0.82, 1);
      put(f, wall + (side * long) / 2, y, -(DEEP - deep) / 2, long, 0.46, deep, SLAB);
      if (roll() < 0.3) put(tilt(f, wall + side * long, y, pick(-4, 3), side * -1.2 + pick(-0.3, 0.3)), 0, 0.7, 0, 0.14, 1.6, 0.14, 0);
      if (k === floors) break;
      /* The walls stop at the side of a window, so the bays still line up. */
      const [back, front] = [roll() < 0.6 ? CELL : CELL / 2, [0, CELL / 2, CELL / 2, CELL][Math.floor(roll() * 4)]!];
      b.box(f, wall + (side * back) / 2, y + FLOOR / 2, -DEEP / 2 + 0.25, back, FLOOR, 0.44, s.tone + 0.1, s.lit, 1, s.seed);
      if (front) b.box(f, wall + (side * front) / 2, y + FLOOR / 2, DEEP / 2 - 0.25, front, FLOOR, 0.44, s.tone + 0.1, s.lit, 1, s.seed);
      const z = pick(-1.6, 1.6);
      if (roll() < 0.5) put(f, wall + side * long * 0.4, y + FLOOR / 2, z, long * 0.8, FLOOR - 0.5, 0.26, 0.9);
      if (roll() < 0.34) {
        const way = z > 0 ? -1 : 1;
        pane(f, wall + side * 0.32, y + 1.6, z + way * 2.4, 0.14, 2.3, 3.8, 0.53, 0.72, 0.9, 0.9, 2, s.seed + k);
        put(f, wall + side * 2.2, y + 0.98, z + way * 2.4, 1, 0.14, 1.9, 1.7);
        put(f, wall + side * 2.2, y + 0.6, z + way * 2.4, 0.3, 0.7, 0.3, 0.6);
        put(f, wall + side * 1.1, y + 0.7, z + way * 3.2, 0.6, 0.9, 0.6, 1.4);
      }
    }
    /* A flat roof over the closed flats, with a rim. */
    const w = 2 * CELL;
    put(f, -side * (CELL / 2), h + 0.45, 0, w + 2, 0.9, DEEP + 1.8, 0.5);
    for (const i of [-1, 1]) {
      put(f, -side * (CELL / 2) + i * (w / 2 + 0.8), h + 1.15, 0, 0.35, 0.6, DEEP + 1.8, 1.7);
      put(f, -side * (CELL / 2), h + 1.13, i * (DEEP / 2 + 0.72), w + 1.3, 0.56, 0.35, 1.7);
    }
  };

  /* ---------- The front, set out by hand. The water here is about 55 wide on the left of the avenue and 95 on the right. ---------- */

  /* On the right, one big wreck, and open water each side of it so the lights of the downtown quay come through. A tower split down the middle, its halves tipped apart, tied together with rope bridges. */
  {
    const floors = 22;
    const base = stand(84, -582, 0.1, 2, 0.02, 0);
    const s = skin(0.05, 0.75);
    const L = tilt(base, -8.4, 0, 0, 0.09);
    const R = tilt(base, 9, -3, 0, -0.1);
    opened(L, floors, 1, s);
    opened(R, floors - 3, -1, { ...s, seed: s.seed + 0.1 });
    /* Bridges from floor to floor, longer the higher they are. */
    for (const [k, z] of [[4, 2.5], [8, -2], [12, 2], [16, 0]] as const) rope(point(L, CELL * 1.3, k * FLOOR + 0.3, z), point(R, -CELL * 1.3, k * FLOOR + 0.3, z), 7, 0.5 + k * 0.07);
    lanterns(point(L, 4, 19 * FLOOR, 4.6), point(R, -4, 19 * FLOOR, 4.6), 9, 3);
    lanterns(point(L, 5, 10 * FLOOR - 0.5, 5), point(R, -5, 10 * FLOOR - 0.5, 5), 7, 1.6);
    lanterns(point(L, 5, 6 * FLOOR - 0.5, 5), point(R, -5, 6 * FLOOR - 0.5, 5), 6, 1.2);
    washing(point(L, 5, 14 * FLOOR + 2.4, 4), point(R, -5, 14 * FLOOR + 2.4, 4), 9);
    /* A yard on each roof. */
    const roofs: [Frame, number][] = [[sub(L, -CELL / 2, floors * FLOOR + 0.9, 0), 1], [sub(R, CELL / 2, (floors - 3) * FLOOR + 0.9, 0), -1]];
    for (const [g, i] of roofs) {
      hut(sub(g, -i * 1.6, 0, -2.6, 0), 4.4, 3.6);
      tree(g, i * 3.2, 0, -3, 4);
      tree(g, -i * 3.6, 0, 3.4, 3);
      lamp(g, i * 3.6, 0, 3.8, 2.2);
      put(g, i * 0.4, 0.35, 3.2, 3, 0.7, 1.4, 1.5);
    }
    for (const [x, k, n, way] of [[-1.6, 17, 24, 1], [2.6, 7, 11, -1]] as const) crack(sub(L, -CELL / 2, 0, 0), x, k * FLOOR, n, way, 2 * CELL);
    /* What came out of the gap lies at its foot. */
    rubble(85, -580, 20, 9, 12, 0.25);
  }

  /* In front of it a small floating market: a plank walk with huts on stilts, boats tied up, and lanterns overhead. It is low, so the quay behind it still shows. */
  {
    const f = sub(at(82, -562, 0.08), 0, 3, 0);
    walk(f, [-23, 0, 0], [23, 0, 0], 3);
    walk(f, [4, 0, -1.6], [4, 0, -12], 2.2);
    walk(f, [-13, 0, 1.6], [-13, 0, 8.6], 2);
    walk(f, [12, 0, 1.6], [12, 0, 8.6], 2);
    const huts: [number, number, number, number, number][] = [[-20, -4.2, 4.6, 4, 0], [-12.6, -4, 5.4, 3.8, 0], [-4, -4.4, 4.2, 4.4, 0], [12, -4.1, 5.6, 4, 0], [19.6, -4.4, 4.4, 4.4, 0], [-4.4, 4, 5, 3.6, Math.PI], [3.8, 4.1, 4.4, 3.8, Math.PI], [20, 4.2, 5, 4, Math.PI]];
    for (const [x, z, w, d, turn] of huts) hut(sub(f, x, 0.02, z, turn), w, d, 5);
    for (const x of [-23, -8.4, 8, 16, 23]) lamp(f, x, 0, x % 2 ? 1.1 : -1.1, 2.2);
    for (const x of [-13, 12]) lamp(f, x + 0.8, 0, 8.4, 2);
    /* Two masts carry the lanterns over the walk. */
    for (const x of [-16.4, 8.6, 24]) put(f, x, 2, 0.6, 0.2, 14, 0.2, 0.3);
    lanterns(point(f, -16.4, 8.6, 0.6), point(f, 8.6, 8.6, 0.6), 10, 1.8);
    lanterns(point(f, 8.6, 8.6, 0.6), point(f, 24, 8.6, 0.6), 7, 1.2);
    for (const [x, z] of [[-9, 0.9], [1, -1], [15, 1], [-18, 0.8], [7, -7]] as const) {
      put(f, x, 0.5, z, 0.9, 0.8, 0.9, 1);
      put(sub(f, x + 1, 0.4, z, 0.4), 0, 0, 0, 0.7, 0.6, 0.7, 1.6);
    }
    for (const [x, z, a] of [[-15.2, 5, 0.05], [-10.8, 7, 3.1], [9.8, 6, 0.1], [14.3, 5.4, 3], [6.4, -9, 0.1], [-26, 2, 1.2]] as const) {
      const p = point(f, x, 0, z);
      skiff(p.x, p.z, a, a < 2);
    }
    for (const [x, z, a] of [[41, -579, 0.7], [57, -590, -0.5], [38, -561, 1.3]] as const) skiff(x, z, a);
  }

  /* By the shore, one block leaning out over the canal with its top floors gone. */
  {
    const f = stand(113, -583, 0.12, 4, 0.05, -0.1);
    broken(f, 15, 9, 3, 5, skin(0.03, 0.55));
  }
  /* A stump, and the head that came off it. Both are low. */
  broken(stand(115, -562, 0.3, 5, 0.1, 0.16), 1, 2, 2, 2, skin(0, 1), true);
  rubble(116, -569, 10, 7, 6, 0.2);

  /* On the left, a tower that fell flat into the water and broke its back, end on to the rail so it hides little. Its end wall faces the sky now, and that is a street: huts, trees, lamps, and stairs down to the boats. */
  {
    const [n, show] = [3, 8];
    const g = at(-97, -571, -0.72);
    const s = skin(0.1, 0.7);
    /** `dive` lifts the far end, and `roll` turns a part about its own length. */
    const lie = (x: number, dive: number, turn: number) => sub(tilt(g, x, 1 + show - (n * CELL) / 2, 0, Math.PI / 2 - dive), 0, 0, 0, turn);
    /* The two parts: the foot rises to the break and tips back, and the head goes down at the far end and tips to the front. */
    const [A, B] = [lie(23, 0.055, 0.05), lie(-7, -0.15, -0.11)];
    lying(A, n, 7, s);
    lying(B, n, 6, { ...s, seed: s.seed + 0.3 });
    toppled(B, 6 * FLOOR, n, s);
    /* Balconies that point sideways now. */
    for (const [f, from, to] of [[A, 5, 7], [B, 1, 6]] as const) for (let k = from; k < to; k++) {
      const h = sub(f, CELL, k * FLOOR + 0.2, DEEP / 2 + 0.9, 0);
      put(h, 0, -0.1, 0, 3.6, 0.2, 1.8, s.tone + 0.6);
      put(h, 0, 0.5, 0.84, 3.6, 1, 0.1, s.tone + 0.3);
      for (const i of [-1, 1]) put(h, i * 1.75, 0.5, -0.05, 0.1, 0.98, 1.66, s.tone + 0.45);
    }
    /* The rooms at the break, open to the air, with their floors on edge. */
    torn(A, 7 * FLOOR, [0, 0, 0], [1, 1, 1], s);
    for (const [x, z, a] of [[5.6, -3, 0.5], [2, 2, -0.4], [6.4, 3.4, 0.9], [0.4, -1, 0.2]] as const) {
      put(tilt(A, x, 8 * FLOOR, z, a), 0, 0.9, 0, 0.1, 2.2, 0.1, 0);
      put(tilt(B, x, -1, z, a), 0, -0.8, 0, 0.1, 2, 0.1, 0);
    }
    const top = (p: Frame, k: number) => tilt(p, (n * CELL) / 2 + 0.82, k * FLOOR, 0, -Math.PI / 2);
    const [S, T] = [top(A, 3.5), top(B, 3)];
    for (const [f, half, row] of [[S, 11, [-8, -1.4, 5.6]], [T, 9.2, [-6.2, 1.2]]] as const) {
      /* A path of slabs down the middle, a rail along each edge. */
      for (let x = -half + 0.8; x < half; x += 1.7) put(f, x, 0.08, 0.7, 1.5, 0.16, 2, 1.9);
      for (const j of [-1, 1]) {
        /* The rail stops short where the stairs start. */
        const end = f === S && j > 0 ? 7.8 : half - 0.3;
        for (const y of [1.1, 0.6]) put(f, (end - half + 0.3) / 2, y, j * 5.6, end + half - 0.3, 0.09, 0.09, 1.9);
        for (let x = -half + 0.4; x <= end; x += 2.1) put(f, x, 0.55, j * 5.6, 0.1, 1.1, 0.1, 1.9);
      }
      for (const [k, x] of row.entries()) {
        const p = plumb(f, x, 0.4, -3);
        put(p, 0, -0.45, 0, 4.8 + k * 0.6, 0.94, 4.4, 1.3);
        hut(sub(p, 0, 0.02, 0, 0), 4 + k * 0.6, 3.6);
        lamp(plumb(f, x + 2.9, 0, 2.4), 0, 0, 0, 2.2);
        tree(plumb(f, x - 0.4, 0, 4), 0, 0, 0, 3.4 + (k % 2) * 1);
        put(f, x + 1.8, 0.45, 4.2, 1.8, 0.1, 0.6, 1.7);
        put(f, x + 1.8, 0.2, 4.2, 1.4, 0.4, 0.3, 0.4);
      }
      const [p, q] = [plumb(f, -half + 0.6, 0, 5), plumb(f, half - 0.6, 0, 5)];
      for (const h of [p, q]) put(h, 0, 2.2, 0, 0.16, 5, 0.16, 0.3);
      lanterns(point(p, 0, 4.6, 0), point(q, 0, 4.6, 0), 10, 1);
    }
    /* Over the break between the two parts. */
    rope(point(S, -11, 0.2, 0.7), point(T, 9.2, 0.2, 0.7), 6, 0.5);
    /* Stairs down the side to a landing. The landing is level, whatever the tower does. */
    const [head, foot] = [point(S, 9, -0.2, 7), point(g, 8.8, 2.8, 7.4)];
    for (let k = 0; k < 17; k++) {
      const h = plumb({ ...g, o: head.clone().lerp(foot, k / 16) }, 0, 0, 0);
      put(h, 0, 0, 0, 0.8, 0.12, 1.6, 1.8);
      if (k % 5 === 1) for (const j of [-0.7, 0.7]) put(h, 0, j > 0 ? -3.4 : -3.9, j, 0.16, j > 0 ? 9 : 8, 0.16, 0.4);
    }
    for (const j of [-0.72, 0.72]) bar(point({ ...g, o: head }, 0, -0.22, j), point({ ...g, o: foot }, 0, -0.22, j), 0.2, 0.6);
    bar(point({ ...g, o: head }, 0, 1.05, 0.7), point({ ...g, o: foot }, 0, 1.05, 0.7), 0.1, 1.9);
    walk(g, [8.4, 2.6, 7.4], [-1.2, 2.6, 7.4], 2.6);
    lamp(g, -0.8, 2.6, 6.6, 2);
    lamp(g, 7.6, 2.6, 6.5, 2);
    for (const [x, z, a] of [[-6, 10, 1.4], [-11, 10.4, 1.7], [-15.6, 8.4, 0.2], [4, 13, 0.9]] as const) {
      const p = point(S, x, 0, z);
      skiff(p.x, p.z, a - 0.72);
    }
  }
  /* What is left of the rest: slabs awash. They are low, and there is open water between them. */
  rubble(-84, -590, 16, 12, 9, 0.2);
  rubble(56, -570, 16, 18, 9, 0.15);

  /* ---------- The same front where it runs inland, between the shores and the island. ---------- */

  /* The shores are laid out once more, on paper only, so no block here stands in one of their buildings. */
  const lots: [number, number, number][] = [];
  class Paper extends Towers {
    override box(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, d: number) {
      const [x, y, z] = [f.o.x + f.x.x * cx + f.z.x * cz, f.o.y + cy, f.o.z + f.x.z * cx + f.z.z * cz];
      /* The ground itself is wide and low. Only what stands on it counts. */
      if (z < -520 && y + h / 2 > 24) lots.push([x, z, Math.hypot(w, d) / 2]);
    }
  }
  try {
    shores(district(new Paper(), 43));
  } catch {
    /* Without the shores there is nothing to keep clear of. */
  }
  const clear = (x: number, z: number, r: number) => open(x, z, 6) && lots.every(([a, o, q]) => Math.hypot(a - x, o - z) > q + r);
  for (const [z, from] of [[-597, 148], [-572, 160]] as const) {
    for (const side of [-1, 1]) for (let off = from; off < 440; off += 92) {
      const x = side * off;
      if (!clear(x, z, 12)) continue;
      const f = stand(x, z, pick(-0.06, 0.06), 1, pick(0.01, 0.08), pick(-0.04, 0.04));
      const s = skin(0.012, z < -590 ? 0.4 : 0.7);
      if (z < -590) cracked(f, 4, whole(22, 36), s);
      else broken(f, whole(12, 22), whole(12, 22), 4, 4, s);
    }
  }

  /* ---------- Down both banks. Thinner, in runs, with long gaps between them. ---------- */

  /* The banks have a stream of numbers of their own, so a change at the front leaves them as they are. */
  roll = dice(4711);
  let landings = 0;
  for (const side of [-1, 1]) {
    let left = 0;
    for (let z = 118; z > -505; z -= pick(27, 33)) {
      /* A run of blocks, then a gap with only what is left of them. */
      if (left <= -2) left = whole(2, 4);
      left--;
      const x = side * 113 + Math.sin(z / 90) * 10;
      /* A block is 19 long here, so its middle keeps 14 off the ground kept for the bridges and the port. */
      if (!open(x, z, 14)) continue;
      /* Nothing stands between the rail and the port, from before the first crane to past the last. */
      if (side > 0 && z < -60 && z > -400) continue;
      const yaw = (-side * Math.PI) / 2 + pick(-0.1, 0.1);
      if (left < 0) {
        if (roll() < 0.6) broken(stand(x, z, yaw, pick(4, 7), pick(0.05, 0.2), pick(-0.15, 0.15)), whole(1, 5), whole(1, 5), 3, 3, skin(0.13), true);
        rubble(x - side * 3, z, 14, 18, 5);
        /* A landing out in front of it: a walk, two huts, a lamp and a boat. */
        if (landings < 4 && open(x - side * 9, z, 16)) {
          landings++;
          const g = sub(at(x - side * 9, z, yaw), 0, 2.8, 0);
          walk(g, [-7, 0, 0], [7, 0, 0], 2.4);
          hut(sub(g, -4, 0.02, -3.6, 0), 4.6, 3.6, 5);
          hut(sub(g, 3, 0.02, -3.6, 0), 3.8, 3.4, 5);
          lamp(g, -0.6, 0, -0.9, 2);
          lamp(g, 6.6, 0, -0.9, 2);
          const p = point(g, 2, 0, 3);
          skiff(p.x, p.z, yaw + 1.5);
        }
        continue;
      }
      const f = stand(x, z, yaw, pick(3, 9), pick(0.04, 0.16), pick(-0.07, 0.07));
      const s = skin(pick(0.03, 0.12), pick(0.25, 0.8));
      const k = roll();
      if (k < 0.22) {
        const floors = whole(15, 23);
        cracked(f, 4, floors, s);
        /* A hut and a lamp on the roof, on the side the river is. */
        const g = sub(f, 0, floors * FLOOR + 1, 0);
        hut(sub(g, 6.4, 0, 3.2, 0), 4, 3.4);
        lamp(g, 1.6, 0, 4, 2);
        tree(g, -1.6, 0, 4, 3);
      }
      else if (k < 0.42) split(f, whole(12, 19), pick(4, 8), s, roll() < 0.5 ? -1 : 1);
      else broken(f, whole(7, 21), whole(7, 21), 4, 3, s, true);
      rubble(x - side * 9, z, 9, 20, 4, 0.4);
    }
  }
}
