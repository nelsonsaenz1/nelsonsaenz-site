import { ramp, sub, tilt, type Frame } from "../kit";
import { at, district, open, street, Towers, type District } from "./kit";
import { shores } from "./shores";

/**
 * The old front: one design of slab block, built over and over right at the
 * water, and now going into it. At the back the blocks still stand on the island.
 * Each rank further out is worse: cracked, then leaning, then split or broken
 * open, then stumps, fallen blocks and rubble awash. A thinner line of the same
 * blocks runs down both banks of the river.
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
const [ROOM, SLAB, CRACK] = [-0.2, 1.15, -0.4];

export function ruins(c: District) {
  const { b, roll } = c;
  const pick = (a: number, z: number) => a + (z - a) * roll();
  const whole = (a: number, z: number) => Math.floor(pick(a, z + 0.999));
  /** The nearer the sea, the paler the wall, so a broken block stands out against the ones behind it. */
  const skin = (lit = 0, pale = 0.62): Skin => ({ tone: pick(pale - 0.1, pale + 0.1), lit, seed: roll() });
  /** A plain box with no windows. */
  const put = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number) => b.box(f, x, y, z, w, h, d, tone, 0, 0, 0);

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

  /** A crack that runs down the front from a spot, one bent piece at a time. It is sunk in the wall, passes behind the ribs, and turns back before the edge of a wall `wide` across. */
  const crack = (f: Frame, x: number, y: number, long: number, way: number, wide: number) => {
    let [px, py] = [x, y];
    for (let k = 0; k < long; k++) {
      const l = pick(2.4, 5);
      let a = way * pick(0.1, 1.1) * (k % 3 === 2 ? -0.7 : 1);
      if (Math.abs(px + Math.sin(a) * l) > wide / 2 - 0.6) a = -a;
      const [nx, ny] = [px + Math.sin(a) * l, py - Math.cos(a) * l];
      if (ny < 1) return;
      const g = tilt(f, px, py, DEEP / 2 + 0.02 - (k % 2) * 0.02, a);
      put(g, 0, -l / 2, 0, 0.8 - (0.5 * k) / long, l + 0.3, 0.3, CRACK);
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
      put(g, 0, 0, 0, 3.9, 1.1, 1.7, s.tone + 0.3);
    }
  };

  /** A floor that has let go at the back and hangs down off the edge. It tore along its length, so it hangs in strips, and the bent steel shows at the end of the longest. */
  const hang = (f: Frame, x: number, y: number, z: number, w: number, long: number) => {
    const g = ramp(f, x, y, z, pick(0.8, 1.45));
    let [left, most, end] = [-w / 2, 0, 0];
    for (let k = 0; k < 3; k++) {
      const wide = k === 2 ? w / 2 - left : w * pick(0.2, 0.42);
      const l = long * pick(0.35, 1);
      put(g, left + wide / 2, k * 0.03, l / 2 - 0.1, wide - 0.05, 0.42, l + 0.2, SLAB - 0.25);
      if (l > most) [most, end] = [l, left + wide / 2];
      left += wide;
    }
    put(ramp(g, end, 0, most - 0.1, pick(0.2, 0.6)), 0, 0, 0.4, 0.16, 0.16, 0.8, 0.1);
  };

  /** A wall between two flats, one floor of it, broken off at its own depth. Some have the doorway left in them. */
  const party = (f: Frame, x: number, y: number, deep: number, tone: number) => {
    const back = -DEEP / 2 + 0.2;
    const h = FLOOR - 0.5;
    if (deep > 4.6 && roll() < 0.6) {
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
  const torn = (f: Frame, y: number, shut: number[], up: number[], s: Skin) => {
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
          party(f, x - CELL / 2 + (i ? 0 : 0.24), y + k * FLOOR, DEEP * left * pick(0.5, 0.92), s.tone);
          if (i === n - 1 && (k < hi - 1 || roll() < 0.5)) party(f, x + CELL / 2 - 0.24, y + k * FLOOR, DEEP * left * pick(0.4, 0.9), s.tone);
        }
      }
      let [lastWide, lastDeep] = [CELL, DEEP];
      for (let k = lo; k <= hi; k++) {
        /* Higher floors have lost more of their front edge. */
        const deep = DEEP * (k === lo ? 1.04 : pick(0.72, 1.12) - (0.3 * (k - lo)) / Math.max(1, hi - lo));
        const wide = k === hi && k > lo ? CELL * pick(0.4, 0.95) : CELL;
        [lastWide, lastDeep] = [wide, deep];
        put(f, x, y + k * FLOOR + (i % 2 ? 0.03 : 0), -DEEP / 2 + 0.1 + deep / 2, wide - 0.04, 0.5, deep, SLAB);
        /* On the outside, the edge of each floor still stands out of the end wall. */
        const out = i === 0 ? -1 : i === n - 1 ? 1 : 0;
        if (out && k < hi) {
          const [stub, run] = [pick(0.3, 1.6), deep * pick(0.35, 0.9)];
          put(f, x + out * (CELL / 2 + stub / 2 - 0.1), y + k * FLOOR + 0.05, -DEEP / 2 + 0.15 + run / 2, stub + 0.2, 0.42, run, SLAB - 0.1);
        }
        if (k > lo && k < hi && roll() < 0.35) put(f, x + pick(-1.6, 1.6), y + k * FLOOR + FLOOR / 2, -DEEP / 2 + deep - 0.6, 0.5, FLOOR - 0.4, 0.5, s.tone + 0.1);
        if (k < hi && roll() < 0.1) hang(f, x, y + k * FLOOR, -DEEP / 2 + deep, CELL * pick(0.5, 0.9), pick(2, 5));
      }
      /* Steel left standing out of the last floor. */
      if (roll() < 0.7) for (let k = 0; k < 2; k++) put(tilt(f, x + pick(-0.4, 0.4) * lastWide, y + hi * FLOOR, -DEEP / 2 + 0.1 + pick(0.15, 0.9) * lastDeep, pick(-0.5, 0.5)), 0, 1, 0, 0.18, 2, 0.18, 0);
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
    balconies(f, way * CELL * (n / 2 - 0.5), Math.min(floors, 24), s);
    scar(f, n, roll() < 0.5 ? -1 : 1, whole(floors * 0.4, floors * 0.6), whole(4, 7));
    crack(f, -way * n * 1.6, floors * FLOOR * pick(0.6, 0.95), 9, way, n * CELL);
    crack(f, way * n * pick(0.4, 1.8), floors * FLOOR * pick(0.3, 0.5), 5, -way, n * CELL);
    bite(f, way * CELL * (n > 4 ? 1 : 0.5), whole(3, 6), 2, whole(2, 4));
    bite(f, -way * CELL, whole(floors * 0.55, floors * 0.8), 2, whole(2, 3));
  };

  /** Broken off part of the way up, with the rooms at the break standing open. */
  const broken = (f: Frame, left: number, right: number, n: number, gap: number, s: Skin) => {
    const [shut, up] = slope(n, left, right, gap);
    const low = Math.min(...shut);
    if (low > 0) body(f, 0, 0, n, low, s);
    torn(f, low * FLOOR, shut.map((k) => k - low), up.map((k) => k - low), s);
    if (low > 7) {
      crack(f, pick(-0.3, 0.3) * n * CELL, low * FLOOR, 6, roll() < 0.5 ? -1 : 1, n * CELL);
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
  };

  /** Split in two. One half has dropped, turned out and come forward. */
  const split = (f: Frame, floors: number, drop: number, s: Skin, way: 1 | -1) => {
    half(tilt(f, -way * 6.6, 0, 0, way * 0.02), 2, floors, way, s);
    half(ramp(tilt(f, way * 7.4, -drop, 1.2, -way * pick(0.09, 0.14)), 0, 0, 0, 0.07), 2, floors, way > 0 ? -1 : 1, { ...s, seed: s.seed + 0.1 });
    /* Floors that fell and wedged across the gap. */
    for (let k = 0; k < 4; k++) put(tilt(f, 0, floors * FLOOR * (0.12 + k * 0.13), pick(-2, 2), pick(-0.7, 0.7)), 0, 0, 0, 5, 0.5, 6, SLAB - 0.2);
  };

  /** A piece of a block that came off whole: windows on it, and at its foot the plan of the flats, cut through. */
  const piece = (f: Frame, n: number, floors: number, s: Skin, roofed = true) => {
    body(f, 0, 0, n, floors, s);
    put(f, 0, -0.15, 0, n * CELL, 0.3, DEEP, ROOM);
    for (let k = 0; k <= n; k++) put(f, (k - n / 2) * CELL, -0.6, 0, 0.5, pick(0.8, 1.8), DEEP, s.tone + 0.3);
    put(f, 0, -0.5, 0.4, n * CELL, 1, 0.5, s.tone + 0.2);
    for (let k = 0; k < n; k++) if (roll() < 0.6) put(f, (k - (n - 1) / 2) * CELL, -1, pick(-3, 3), 0.4, 1.8, 2.5, SLAB);
    if (roofed) top(f, 0, floors * FLOOR, n, s);
  };

  /** Snapped in the middle. The top half has gone over the front edge and stands on its head in the water, still propped on the half it broke from. */
  const toppled = (f: Frame, n: number, floors: number, off: number, angle: number, s: Skin) => {
    broken(f, floors - 1, floors + 1, n, 2, s);
    for (const x of [-0.3, 0.05, 0.34]) hang(f, x * n * CELL, (floors - 1) * FLOOR, DEEP / 2, CELL * 0.8, pick(3, 6));
    piece(ramp(f, pick(-0.6, 0.6), floors * FLOOR + 2, DEEP / 2 + 5.6, angle), n, off, { ...s, seed: s.seed + 0.2 });
  };

  /** Fallen over sideways into the water, front still to the sea, so its floors run up and down. `dive` is how far its head is lifted: 0 lies flat, and 0.6 stands out of the sea like a ship going down. */
  const fallen = (x: number, z: number, yaw: number, n: number, floors: number, way: 1 | -1, show: number, dive: number, s: Skin) => {
    const h = floors * FLOOR;
    /* It lies on one end wall. `show` is how much of its width is out of the water. */
    const f = tilt(at(x, z, yaw), (way * h) / 2, 1 + show - (n * CELL) / 2, 0, way * (Math.PI / 2 - dive));
    /* Its back broke when it hit. The two parts lie a little apart and at an angle, with the rooms open between them. */
    const low = Math.max(3, Math.round(floors * pick(0.42, 0.56)));
    piece(f, n, low, s, false);
    for (let k = 0; k <= n; k++) {
      const up = pick(0.6, 1.9);
      put(f, (k - n / 2) * CELL, low * FLOOR + up / 2, 0, 0.45, up, DEEP - 0.3, s.tone + 0.3);
    }
    put(f, 0, low * FLOOR + 0.1, 0, n * CELL - 0.2, 0.2, DEEP - 0.2, ROOM);
    for (let k = 0; k < n; k++) if (roll() < 0.7) put(f, (k - (n - 1) / 2) * CELL, low * FLOOR + 0.7, pick(-3, 3), CELL * 0.8, 1.2, 0.45, SLAB);
    const head = tilt(f, -way * 0.5, low * FLOOR + 3.4, 0.5, way * 0.13);
    piece(head, n, floors - low, { ...s, seed: s.seed + 0.3 }, true);
    /* The side that faces up has caved in. */
    scar(f, n, way, 1, Math.min(low - 1, 5));
    scar(head, n, way, 1, Math.min(floors - low - 1, 5));
    bite(f, 0, 1, n - 1, 2);
  };

  /** What fell off: slabs, lengths of wall with windows, beams, all lying at angles in the shallows. Nothing goes in the sun's avenue. */
  const rubble = (x: number, z: number, wide: number, deep: number, many: number, tall = 1) => {
    for (let k = 0; k < many; k++) {
      const [i, j] = [pick(-1, 1), pick(-1, 1)];
      const [px, pz] = [x + (i * wide) / 2, z + (j * deep) / 2];
      if (street(px, pz) < 47 || !open(px, pz, 2)) continue;
      /* The heap is highest in the middle. */
      const lift = tall * 5 * Math.max(0, 1 - Math.hypot(i, j)) - 0.6;
      const f = ramp(tilt(at(px, pz, roll() * 6.28), 0, 1 + lift, 0, pick(-0.55, 0.55)), 0, 0, 0, pick(-0.4, 0.4));
      const kind = roll();
      if (kind < 0.36) put(f, 0, 0, 0, pick(3, 8), 0.55, pick(3, 7), SLAB - roll() * 0.4);
      else if (kind < 0.62) {
        const [cells, floors] = [whole(1, 2), whole(1, 3)];
        b.box(f, 0, 0, 0, cells * CELL, floors * FLOOR, pick(1, 5), pick(0.4, 0.8), 0, 1, roll());
        put(f, 0, (floors * FLOOR) / 2 + 0.1, 0, cells * CELL + 0.6, 0.5, 5.4, SLAB - 0.2);
      } else if (kind < 0.84) put(f, 0, 0, 0, pick(1.4, 3.6), pick(2, 4), pick(1.4, 3.6), pick(0.3, 0.9));
      else put(f, 0, 0.6, 0, pick(6, 12), 0.6, 0.6, 0.2);
    }
  };

  /* ---------- The front, set out by hand. The water here is about 55 wide on the left of the avenue and 95 on the right. ---------- */

  /* Rank one, on the edge of the island. Tall, dark and still up. On the right it starts well in from the avenue: at the last stop that leaves lit towers and sky behind the broken tops of rank two. */
  broken(stand(55, -598, 0.03, 1, 0.02, -0.03), 5, 2, 4, 3, skin(0.02, 0.4));
  cracked(stand(93, -597, -0.02, 2, 0.02, -0.01), 5, 43, skin(0.012, 0.3));
  split(stand(123, -597, 0.03, 1, 0.012, 0), 38, 7, skin(0.015, 0.3), -1);
  cracked(stand(-84, -597, -0.02, 0, 0.015, -0.012), 5, 42, skin(0.012, 0.3));
  split(stand(-112, -597, 0.03, 2, 0.02, 0), 35, 7, skin(0.015, 0.3), -1);

  /* The end wall by the avenue has gone at its foot, where the ride can see in. */
  scar(stand(-84, -597, -0.02, 0, 0.015, -0.012), 5, 1, 3, 7);

  /* Rank two. These lean, and most have lost their heads. The first two are what the last stop shows: one tipped away from the avenue, one tipped back toward it, with sky in the gap between. */
  broken(stand(36.5, -581, 0.05, 3, 0.05, -0.17), 13, 9, 3, 3, skin(0.02, 0.8));
  broken(stand(70, -581, 0.03, 4, 0.08, 0.17), 11, 16, 4, 4, skin(0.012, 0.75));
  toppled(stand(97, -581.5, -0.04, 4, 0.04, -0.02), 4, 12, 13, 2.88, skin(0, 0.7));
  broken(stand(126, -580, -0.05, 5, 0.12, -0.07), 15, 23, 4, 5, skin(0.01, 0.7));
  toppled(stand(-80, -581.5, 0.04, 4, 0.04, 0.02), 3, 10, 11, 2.86, skin(0, 0.7));
  broken(stand(-108, -581, -0.05, 4, 0.1, 0.09), 18, 26, 4, 5, skin(0.01, 0.7));

  /* Rank three. Half down, and only a few, so there is water between them. */
  broken(stand(49, -563, 0.08, 6, 0.08, -0.16), 5, 3, 3, 3, skin(0, 0.9));
  split(stand(119, -563, 0.06, 9, 0.1, 0.05), 11, 6, skin(0, 0.9), -1);
  broken(stand(-117, -564, -0.08, 7, 0.14, -0.12), 7, 11, 3, 4, skin(0, 0.9));

  /* Rank four. Down, and mostly under. All of it stays behind z -549, because the lido and the harbor light stand in front. */
  fallen(74, -556.5, 0.04, 3, 12, 1, 7, 0.2, skin(0, 1));
  broken(stand(101, -555, 0.3, 6, 0.1, 0.22), 1, 2, 3, 2, skin(0, 1));
  fallen(-95, -556, -0.05, 3, 9, -1, 6, 0.24, skin(0, 1));
  rubble(62, -563, 56, 20, 46, 0.7);
  rubble(104, -560, 40, 18, 34, 0.7);
  rubble(-98, -562, 48, 20, 44, 0.7);
  rubble(56, -589, 34, 5, 14, 0.8);
  rubble(-96, -572, 44, 8, 14, 0.8);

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
    for (const side of [-1, 1]) for (let off = from; off < 440; off += 31) {
      const x = side * off;
      if (!clear(x, z, 12)) continue;
      const f = stand(x, z, pick(-0.06, 0.06), 1, pick(0.01, 0.08), pick(-0.04, 0.04));
      const s = skin(0.012, z < -590 ? 0.4 : 0.7);
      if (z < -590) cracked(f, 4, whole(22, 36), s);
      else broken(f, whole(12, 22), whole(12, 22), 4, 4, s);
    }
  }

  /* ---------- Down both banks. Thinner, in runs, with long gaps between them. ---------- */

  for (const side of [-1, 1]) {
    let left = 0;
    for (let z = 118; z > -540; z -= pick(25, 31)) {
      /* A run of blocks, then a gap with only what is left of them. */
      if (left <= -2) left = whole(2, 4);
      left--;
      const x = side * 113 + Math.sin(z / 90) * 10;
      /* A block is 19 long here, so its middle keeps 14 off the ground kept for the bridges and the port. */
      if (!open(x, z, 14)) continue;
      const yaw = (-side * Math.PI) / 2 + pick(-0.1, 0.1);
      if (left < 0) {
        if (roll() < 0.6) broken(stand(x, z, yaw, pick(4, 7), pick(0.05, 0.2), pick(-0.15, 0.15)), whole(1, 5), whole(1, 5), 3, 3, skin());
        rubble(x - side * 3, z, 14, 18, 6);
        continue;
      }
      const f = stand(x, z, yaw, pick(3, 9), pick(0.04, 0.16), pick(-0.07, 0.07));
      const s = skin(roll() < 0.3 ? 0.02 : 0);
      const k = roll();
      if (k < 0.22) cracked(f, 4, whole(15, 23), s);
      else if (k < 0.42) split(f, whole(12, 19), pick(4, 8), s, roll() < 0.5 ? -1 : 1);
      else broken(f, whole(7, 21), whole(7, 21), 4, 4, s);
      rubble(x - side * 9, z, 9, 20, 5, 0.4);
    }
  }
}
