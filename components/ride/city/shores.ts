import * as THREE from "three";
import { dice, point, ramp, sub, tilt, type Frame } from "../kit";
import { SUN } from "../state";
import { at, KEPT, open, tower, Towers, type District } from "./kit";

/**
 * The two shores: the banks of the river the ride runs down. Each bank is land.
 * It has a quay with a sea wall at the water, then two broad steps up, so the
 * back rows show over the front ones. Walking along it, the district changes
 * every hundred units or so: brick mills, long housing slabs, a works with gas
 * holders and cooling stacks, a cluster of tall towers, a park, a terminal.
 *
 * A spot on a bank is given as `off`, how far it is from the middle of the river,
 * and `z`. A patch from `spot` has x pointing away from the water, y up from the
 * ground, and z along the bank, so the water front of anything is its -x side.
 */

/** Where the bank starts and ends, and how long one length of quay is. */
const [NEAR, FAR, CELL] = [150, -600, 25];
/** The three levels of ground: where each one starts, and how high it is. The water is at 1. */
const STEPS = [[126, 4], [207, 12], [305, 22]] as const;
const BACK = 462;
/** The middle of each row of buildings. */
const ROWS = [149, 185, 225, 255, 285, 324, 354, 384, 414, 444] as const;
const levelAt = (off: number) => (off < STEPS[1][0] ? 0 : off < STEPS[2][0] ? 1 : 2);

/** The banks bend a little, the same way on both sides. */
const bend = (z: number) => Math.sin(z / 90) * 10;
const spot = (side: number, off: number, z: number, up: number): Frame =>
  sub(at(side * off + bend(z), z, Math.atan(Math.cos(z / 90) / 9) + (side > 0 ? 0 : Math.PI)), 0, up, 0);
/** The same spot, but square to the map. Wide pieces of ground and the cross streets use this: a piece 300 across that turned with the bank would swing its far end away from the piece beside it. */
const square = (side: number, off: number, z: number, up: number): Frame => sub(at(side * off + bend(z), z, side > 0 ? 0 : Math.PI), 0, up, 0);
/** The middle of the length of quay a spot is on. */
const cellAt = (z: number) => NEAR - CELL * (Math.floor(Math.min(NEAR - z, NEAR - FAR - 1) / CELL) + 0.5);

/** Adds boxes to another mesh, raised. The stock tower stands in the water, and this puts it on the ground. */
class Raised extends Towers {
  constructor(private onto: Towers, private up: number, private far: boolean) {
    super();
  }
  override box(f: Frame, ...rest: [number, number, number, number, number, number, number, number, number, number]) {
    const [x, y, z, w, h, d, tone] = rest;
    /* Behind the quay the four parapets of a roof become one coping, which reads the same from there and saves three boxes. */
    if (this.far && h === 1 && (w === 0.4 || d === 0.4)) {
      if (w === 0.4 && x < 0) this.onto.box(sub(f, 0, this.up, 0), 0, y - 0.15, z, 0.9 - 2 * x, 0.7, d + 0.5, tone + 0.1, 0, 0, 0);
      return;
    }
    this.onto.box(sub(f, 0, this.up, 0), ...rest);
  }
}

/** A box given by where its foot is, not its middle. */
type Put = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number, lit?: number, style?: number, seed?: number) => void;

/** The cross streets on each bank, and how wide they are. Each one stays inside one length of quay, so it meets one edge at each step. They keep clear of the bridges, the landmarks and the set pieces. */
const STREETS: Record<number, number[]> = { [-1]: [81, -14, -93, -206, -308, -434, -541], 1: [81, -14, -93, -206, -308, -387, -487] };
const STREET = 9;

/** What a stretch of the bank is made of. */
type Kind = "mills" | "slabs" | "works" | "tall" | "park" | "steps" | "houses";

/** Each bank, from the near end to the far end: where a stretch stops, and what it is. */
const LEFT: [number, Kind][] = [[30, "mills"], [-105, "slabs"], [-205, "works"], [-312, "tall"], [-398, "park"], [-530, "slabs"], [FAR, "steps"]];
const RIGHT: [number, Kind][] = [[40, "tall"], [-105, "houses"], [-245, "slabs"], [-388, "steps"], [-485, "park"], [FAR, "works"]];

export function shores(c: District) {
  const { b, roll } = c;
  const put: Put = (f, x, y, z, w, h, d, tone, lit = 0, style = 0, seed = 0) => b.box(f, x, y + h / 2, z, w, h, d, tone, lit, style, seed);
  const pick = (a: number, z: number) => a + (z - a) * roll();
  /** A second stream of numbers, for traffic and other small things. With it they can change without moving a single building. */
  const extra = dice(4301);

  /** The same as `put`, with the shader's windows drawn `k` times their usual size. The patch is scaled by `k` and the box by one over `k`, so only the glass gets finer. */
  const fine = (k: number, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number, lit: number, style: number, seed: number) => {
    const s = (v: THREE.Vector3) => v.clone().multiplyScalar(k);
    b.box({ o: f.o, x: s(f.x), y: s(f.y), z: s(f.z) }, x / k, (y + h / 2) / k, z / k, w / k, h / k, d / k, tone, lit, style, seed);
  };
  type V = THREE.Vector3;
  const half = (a: V, z: V) => a.clone().add(z).multiplyScalar(0.5);
  /** A flat leaf with a corner at `a` and its two sides running to `p` and `q`. The sides need not be square to each other, which is what makes true points and slopes out of boxes. */
  const leaf = (a: V, p: V, q: V, n: V, tone: number, lit = 0, style = 0, seed = 0, k = 1) => {
    const [y, z] = [p.clone().sub(a), q.clone().sub(a)];
    const [h, d] = [y.length(), z.length()];
    b.box({ o: half(p, q), x: n, y: y.multiplyScalar(k / h), z: z.multiplyScalar(k / d) }, 0, 0, 0, 0.3, h / k, d / k, tone, lit, style, seed);
  };
  /** A triangle, from three leaves, one in each corner. */
  const tri = (p: V, q: V, r: V, tone: number) => {
    const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
    const [pq, qr, rp] = [half(p, q), half(q, r), half(r, p)];
    leaf(p, pq, rp, n, tone);
    leaf(q, pq, qr, n, tone);
    leaf(r, rp, qr, n, tone);
  };
  /** A spire with `n` flat sides that meet in a point. `r` is from its middle to the middle of a side. On a round one every second side is a little paler, so its edges show from anywhere. */
  const spire = (f: Frame, y: number, r: number, rise: number, n: number, tone: number) => {
    const tip = point(f, 0, y + rise, 0);
    const foot = (k: number) => {
      const a = ((k - 0.5) / n) * Math.PI * 2;
      const R = r / Math.cos(Math.PI / n);
      return point(f, Math.cos(a) * R, y, Math.sin(a) * R);
    };
    for (let k = 0; k < n; k++) tri(tip, foot(k), foot(k + 1), tone + (n > 4 ? (k % 2) * 0.35 : 0));
  };
  /** Small warning lamps round something tall, in the color of the horizon. */
  const beacons = (f: Frame, y: number, r: number, n: number, size = 0.8) => {
    for (let k = 0; k < n; k++) put(sub(f, 0, 0, 0, (k / n) * Math.PI * 2), r, y, 0, size, size, size, 9);
  };
  /** A car or a bus that runs along the patch's x. A bus is a row of lit windows, and a car has a lit cabin on a low body. */
  const vehicle = (f: Frame, x: number, y: number, z: number) => {
    if (extra() < 0.25) fine(0.9, f, x, y + 0.3, z, 8.64, 3, 2.16, 1.3, 0.95, 1, extra());
    else {
      put(f, x, y + 0.2, z, 4.4, 0.85, 1.9, 0.5 + extra() * 1.2);
      put(f, x - 0.3, y + 0.2, z, 2.4, 1.6, 1.6, 0.8, 0.95, 3, extra());
    }
  };

  /** A street lamp: a thin post, a lit head and the cap that sheds the rain off it. */
  const lamp = (f: Frame, x: number, y: number, z: number) => {
    put(f, x, y, z, 0.3, 5, 0.3, 0.1);
    put(f, x, y + 5, z, 1.3, 0.95, 1.3, 0.8, 1, 2, 0);
  };

  /* ---------- Where there is ground. ---------- */

  /** Where a level of ground starts along one length of bank. The port has a quay of its own back to x = 227, and the upper levels go round the landmarks and the bridges. */
  const edge = (side: number, spotZ: number, level: number) => {
    const z = cellAt(spotZ);
    let off: number = STEPS[level]![0];
    if (side > 0 && z < -125 && z > -375) off = Math.max(off, 230 + level * 2 - bend(z));
    if (level === 0) return off;
    for (const [kx, kz, r, who] of KEPT) {
      if (who === "port" || kx * side < 0) continue;
      const near = Math.max(0, Math.abs(z - kz) - CELL / 2);
      if (near < r) off = Math.max(off, Math.abs(kx) - side * bend(z) + Math.sqrt(r * r - near * near) + 2);
    }
    return off;
  };

  /* ---------- What is already built on, so nothing stands in anything else. ---------- */

  const taken: [number, number, number, number, number][] = [];
  /** Whether a lot is free, and if it is, takes it. `dep` runs back from the water and `len` along the bank. */
  const claim = (side: number, off: number, z: number, dep: number, len: number) => {
    if (z + len / 2 > NEAR - 2 || z - len / 2 < FAR + 2) return false;
    for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, -0.25, 0, 0.25, 0.5]) if (!open(side * (off + i * dep) + bend(z), z + j * len, 2)) return false;
    /* All of it has to stand on its own level, clear of the wall at the edge. */
    const level = levelAt(off);
    for (const j of [-0.5, -0.25, 0, 0.25, 0.5]) {
      if (off - dep / 2 < edge(side, z + j * len, level) + 6.3) return false;
      if (level < 2 && off + dep / 2 > edge(side, z + j * len, level + 1) - 1.2) return false;
    }
    if (taken.some(([s, o, y, d, l]) => s === side && Math.abs(o - off) < (d + dep) / 2 + 1 && Math.abs(y - z) < (l + len) / 2 + 1)) return false;
    taken.push([side, off, z, dep, len]);
    return true;
  };

  /* ---------- The ground. ---------- */

  /** Whether a cross street climbs from one level to the next at `z`. It needs room for the slope. */
  const climbs = (side: number, z: number, level: number) => level > 0 && edge(side, z, level) - edge(side, z, level - 1) >= 40;
  for (const side of [-1, 1]) {
    for (let z = NEAR - CELL / 2; z > FAR; z -= CELL) {
      const L = CELL + 1.4;
      const starts = STEPS.map((_, i) => edge(side, z, i));
      const crossed = STREETS[side]!.find((y) => cellAt(y) === z);
      STEPS.forEach(([, top], i) => {
        const a = starts[i]!;
        const foot = i ? STEPS[i - 1]![1] : 0;
        const low = i ? foot - 0.5 : 0;
        const tone = 0.34 + i * 0.12;
        /* Where the level behind starts at the same place, this one is under it and has no edge to show. */
        const hidden = i < 2 && starts[i + 1]! - a < 6;
        /* The ground is one wide piece square to the map, and a narrow one in front of it that turns with the bank. */
        const lip = hidden ? 0 : 5;
        put(square(side, 0, z, 0), (a + lip + BACK) / 2, low, 0, BACK - a - lip, top - low, CELL + 0.1, tone - 0.18);
        if (hidden) return;
        put(spot(side, a + 6, z, 0), 0, low, 0, 12, top - low, L, tone - 0.18);
        /* The wall along the edge: a coping that stands out over it, and piers that hold it up. The coping stops either side of a street that climbs through it. */
        const gap = crossed !== undefined && climbs(side, crossed, i) ? crossed : null;
        const runs = gap === null ? [[z + L / 2, z - L / 2]] : [[z + L / 2, gap + STREET / 2], [gap - STREET / 2, z - L / 2]];
        for (const [from, to] of runs as [number, number][]) {
          const g = spot(side, a, (from + to) / 2, 0);
          put(g, 0.3, top - 0.5, 0, 2.2, 1.7, from - to, tone + 0.45);
          /* A post ends the coping at each side of the street. */
          if (gap !== null) put(g, 0.3, top - 0.5, (to === gap + STREET / 2 ? -1 : 1) * ((from - to) / 2 - 0.9), 2.8, 3.2, 1.6, tone + 0.55);
        }
        for (const k of [[-1, 1], [0], []][i]!) {
          const y = z + (k * CELL) / 4;
          if (gap === null || Math.abs(y - gap) > STREET / 2 + 1) put(spot(side, a, y, 0), -0.7, i ? foot : 0, 0, 1.6, top - foot - (i ? 0.8 : 0.6), 1.8, tone + 0.2);
        }
        /* A road runs along behind it. */
        const road = spot(side, a + (i ? 4.1 : 6.5), z, 0);
        put(road, 0, top, 0, i ? 4 : 6, 0.14, L, -0.25);
        if (i === 0) put(road, 0, top, 0, 0.3, 0.22, L, 1.1);
        if (i === 0 && extra() < 0.4) vehicle(sub(road, 0, 0, 0, Math.PI / 2), (extra() - 0.5) * 14, top + 0.14, extra() < 0.5 ? 1.6 : -1.6);
      });
      /* Lamps along the front. */
      const top = STEPS[0][1];
      if (starts[1]! - starts[0]! > 6) for (const k of [-0.25, 0.25]) {
        const g = spot(side, starts[0]! + 2.6, z + k * CELL, top);
        lamp(g, 0, 0, 0);
      }
    }
  }

  /* ---------- Small parts. ---------- */

  /** A round thing: slabs through one middle make a wall with `n` times two sides. */
  const drum = (f: Frame, y: number, r: number, h: number, tone: number, n = 4, lit = 0, style = 0) => {
    for (let k = 0; k < n; k++) put(sub(f, 0, 0, 0, (k * Math.PI) / n), 0, y, 0, r * 2, h, 2 * r * Math.tan(Math.PI / (2 * n)), tone, lit, style, 0.3);
  };
  /** A roof with a ridge along the bank, and a stepped gable at each end. */
  const pitched = (f: Frame, y: number, w: number, d: number, rise: number, tone: number, gable: number) => {
    const slope = Math.atan2(rise, w / 2);
    const run = Math.hypot(rise, w / 2) + 0.9;
    for (const s of [-1, 1]) b.box(tilt(f, (s * w) / 4, y + rise / 2, 0, -s * slope), 0, 0, 0, run, 0.7, d - 1.2, tone, 0, 0, 0);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) put(f, 0, y, s * (d / 2 - 0.4), w * (1 - k * 0.3), rise * (0.42 + k * 0.34), 1.2 - k * 0.1, gable);
  };
  /** A brick chimney: three lengths, each slimmer than the last, with a collar at the top. */
  const chimney = (f: Frame, h: number, r: number, tone: number) => {
    put(f, 0, 0, 0, r * 3, 5, r * 3, tone + 0.1);
    for (let k = 0; k < 3; k++) drum(f, 5 + (k * (h - 5)) / 3, r * (1 - k * 0.14), (h - 5) / 3, tone + k * 0.05, 3);
    drum(f, h - 3.4, r * 0.95, 1.1, tone + 0.4, 3);
    drum(f, h, r * 0.92, 1.2, tone - 0.3, 3);
    /* A pale band and a ring of warning lamps, so pilots see it. The tall ones carry a second of each. */
    drum(f, h * 0.8, r * 0.76, 2.2, tone + 1, 3);
    beacons(f, h + 1.2, r * 0.75, 3, 0.55);
    if (h > 50) {
      drum(f, h * 0.5, r * 0.9, 2.2, tone + 1, 3);
      beacons(f, h * 0.5 + 2.6, r * 0.85, 6, 0.55);
    }
  };
  /** A lantern of glass along a ridge at height `y`: a curb that covers where the two slopes meet, bays of small panes between posts, and a pitched cap. */
  const skylight = (f: Frame, y: number, want: number, tone: number, seed: number) => {
    const len = Math.round(want / 7.2) * 7.2;
    put(f, 0, y - 2.3, 0, 5, 3, len + 1.4, tone + 0.3);
    fine(0.75, f, 0, y + 0.7, 0, 3.6, 2.4, len, tone + 0.2, 0.75, 1, seed);
    for (let k = 0; k <= len / 7.2; k++) put(f, 0, y + 0.7, k * 7.2 - len / 2, 4.1, 2.4, 0.5, tone + 0.45);
    const lean = Math.atan2(1.2, 2.3);
    for (const s of [-1, 1]) b.box(tilt(f, s * 1.2, y + 3.65, 0, -s * lean), 0, 0, 0, 2.9, 0.35, len + 1.6, tone + 0.1, 0, 0, 0);
    put(f, 0, y + 3.1, 0, 2.2, 0.75, len + 0.6, tone + 0.45);
  };
  /** A water tank on four legs. */
  const tank = (f: Frame, x: number, y: number, z: number) => {
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(f, x + i * 1.2, y, z + j * 1.2, 0.6, 3, 0.6, -0.1);
    drum(sub(f, x, 0, z), y + 3, 2, 3.8, 0.75, 3);
    drum(sub(f, x, 0, z), y + 6.8, 1.3, 0.8, 0.3, 3);
  };

  /* ---------- Buildings. Each stands on `f` and fills `dep` back from the water and `len` along it. ---------- */

  /** A long housing slab, side on to the water: stair towers that stand proud of it, a deck along each few floors, legs under it. */
  const slab = (f: Frame, dep: number, len: number, h: number, far = false) => {
    const tone = pick(0.35, 0.95);
    const seed = roll();
    const lit = pick(0.12, 0.34);
    const stairs = pick(0.1, 0.3);
    const n = Math.max(2, Math.round(len / 22));
    if (!far) for (let k = 0; k <= n * 2; k++) put(f, -dep / 2 + 1, 0, (k / (n * 2) - 0.5) * (len - 2), 1, 3.4, 1, tone + 0.2);
    put(f, 1.4, 0, 0, dep - 4, 3.4, len - 3, tone - 0.4, 0.5, 3, seed);
    put(f, 0, 3.4, 0, dep, h - 3.4, len, tone, lit, 1, seed);
    for (let y = 6.6; y < h - 2; y += 6.4) put(f, -dep / 2 - 0.6, y, 0, 1.6, 0.9, len - 1, tone + 0.35);
    for (let k = 0; k < n; k++) {
      const z = ((k + 0.5) / n - 0.5) * len;
      /* The stair is two bays of small windows, with a landing between every second floor, half a flight off the decks. */
      put(f, -dep / 2 - 0.9, 0, z, 3.4, h + 4.5, 4.8, tone + 0.2, stairs, 1, seed + k);
      if (!far) for (let y = 5.9; y < h + 3; y += h > 45 ? 12.8 : 6.4) put(f, -dep / 2 - 0.9, y, z, 3.9, 0.95, 5.3, tone + 0.5);
      put(f, -dep / 2 - 0.9, h + 4.5, z, 4, 0.7, 5.4, tone - 0.2);
      put(f, dep * 0.15, h, z + 6, 4, 2.4, 5, tone - 0.1);
    }
    for (const s of [-1, 1]) put(f, s * (dep / 2 - 0.3), h, 0, 0.6, 1.1, len, tone + 0.25);
    for (const s of [-1, 1]) put(f, 0, h, s * (len / 2 - 0.3), dep - 1.3, 1.1, 0.6, tone + 0.25);
  };

  /** Homes stacked like a flight of stairs that climbs away from the water, each with a terrace on the roof of the one below. */
  const stepped = (f: Frame, dep: number, len: number, h: number, far = false) => {
    const tone = pick(0.4, 1);
    const seed = roll();
    const n = Math.max(3, Math.round(h / 7));
    const th = h / n;
    const cut = (dep * 0.68) / (n - 1);
    for (let k = 0; k < n; k++) {
      const [w, l] = [dep - cut * k, len - k * 1.6];
      put(f, dep / 2 - w / 2, k * th, 0, w, th, l, tone, pick(0.2, 0.45), 3, seed + k * 0.13);
      put(f, dep / 2 - w + 0.3, (k + 1) * th, 0, 0.8, 1.2, l, tone + 0.3);
    }
    /* Fins between the homes, and the spine with the lifts. */
    if (!far) for (const s of [-0.5, 0, 0.5]) for (let k = 1; k < n; k += 2) put(f, dep / 2 - (dep - cut * k) - cut * 0.3, k * th, s * (len - 8), cut * 0.7, th * 0.8, 0.9, tone + 0.2);
    put(f, dep / 2 - 2.4, 0, len * 0.22, 5, h + 7, 6, tone - 0.15, 0.5, 2, seed);
    put(f, dep / 2 - 2.4, h + 7, len * 0.22, 5.8, 0.8, 6.8, tone + 0.3);
  };

  /** A tower on a podium: shops under a canopy, a garden on the podium's roof, then a shaft with proud corners and a lit crown. */
  const podium = (f: Frame, dep: number, len: number, h: number, mast = true, far = false) => {
    const tone = pick(0, 0.7);
    const seed = roll();
    const base = pick(8, 13);
    put(f, 0, 0, 0, dep, base, len, tone + 0.2, 0.55, 3, seed);
    put(f, -0.7, 4, 0, dep + 1.6, 0.7, len + 1.4, tone + 0.6);
    put(f, 0, base, 0, dep + 0.5, 0.8, len + 0.5, tone + 0.4);
    const s = Math.min(dep, len) * 0.62;
    const [ox, oz] = [(dep - s) * 0.3, (len - s) * 0.5 * (roll() < 0.5 ? 0.6 : -0.6)];
    if (!far) for (const k of [-0.36, -0.12, 0.12, 0.36]) put(f, -dep / 2 + 2.4, base + 0.8, k * len, 3, 2.2 + Math.abs(k) * 3, 3, 0.1);
    const shaft = sub(f, ox, base, oz);
    put(shaft, 0, 0, 0, s, h - base, s, tone, pick(0.1, 0.35), 2, seed);
    if (!far) for (const i of [-1, 1]) for (const j of [-1, 1]) put(shaft, (i * s) / 2, 0, (j * s) / 2, 2, h - base + 2.4, 2, tone + 0.3);
    put(shaft, 0, h - base, 0, s * 0.8, 4, s * 0.8, tone + 0.2, 0.95, 3, seed);
    put(shaft, 0, h - base + 4, 0, s * 0.9, 0.8, s * 0.9, tone - 0.2);
    if (roll() < 0.5 && mast) put(shaft, 0, h - base + 4.8, 0, 0.7, h * 0.16, 0.7, tone);
  };

  /** Two thin towers side by side, joined by bridges. */
  const pair = (f: Frame, dep: number, len: number, h: number, far: boolean) => {
    const tone = pick(0.1, 0.8);
    const seed = roll();
    const l = len * 0.34;
    const hs = [h, h * pick(0.72, 0.9)];
    hs.forEach((t, k) => {
      const z = (k ? 1 : -1) * (len / 2 - l / 2);
      put(f, 0, 0, z, dep * 0.8, t, l, tone, 0.25, 2, seed + k);
      put(f, 0, 0, z, dep * 0.8 + 1.4, t + 3, l * 0.3, tone + 0.25);
      if (!far) put(f, 0, t, z, dep * 0.8 + 0.5, 1, l + 0.5, tone + 0.3);
      if (!far) put(f, dep * 0.1, t + 1, z, dep * 0.4, 2.6, l * 0.6, tone - 0.1);
    });
    for (const k of far ? [0.62] : [0.36, 0.62]) put(f, 0, h * k, 0, dep * 0.4, 4.2, len - 2 * l + 0.4, tone + 0.4, 0.8, 3, seed);
    put(f, 0, 0, 0, dep, 6, len, tone + 0.15, 0.5, 3, seed);
  };

  /** A tower with a cross for a plan and a roof that slopes to the water. */
  const wedge = (f: Frame, dep: number, len: number, h: number, far = false) => {
    const tone = pick(0.1, 0.8);
    const seed = roll();
    const w = Math.min(dep, len);
    const cut = h * 0.82;
    put(f, 0, 0, 0, w, cut * 0.94, w * 0.62, tone, 0.22, 3, seed);
    put(f, 0, 0, 0, w * 0.62, cut, w, tone + 0.1, 0.22, 2, seed + 0.4);
    put(f, 0, 0, 0, w * 1.06, 5, w * 1.06, tone + 0.3, 0.4, 2, seed);
    const rise = h - cut;
    const s = w * 0.62;
    const D = w * 0.7;
    /* The top floors are a wedge: a tall wall at the back, and a side that comes to a point, with glass in its square corner. */
    put(f, s / 2 - 0.4, cut, 0, 0.8, rise, D - 0.4, tone + 0.05, 0.3, 2, seed);
    for (const j of [-1, 1]) {
      const [low, foot, top] = [point(f, -s / 2, cut, (j * D) / 2), point(f, s / 2, cut, (j * D) / 2), point(f, s / 2, cut + rise, (j * D) / 2)];
      tri(low, foot, top, tone + 0.15);
      const proud = f.z.clone().multiplyScalar(j * 0.12);
      leaf(foot.clone().add(proud), half(foot, top).add(proud), half(foot, low).add(proud), f.z, tone + 0.15, 0.4, 2, seed);
    }
    /* The roof is one thin sheet with a pale edge down each side and two ribs. */
    const lean = Math.atan2(rise, s);
    const g = tilt(f, 0, cut + rise / 2, 0, lean);
    const run = Math.hypot(rise, s);
    b.box(g, 0.1, 0.35, 0, run + 0.6, 0.5, D + 0.3, tone + 0.1, 0, 0, 0);
    for (const j of [-1, 1]) b.box(g, 0.1, 0.35, j * (D / 2 + 0.25), run + 0.9, 1, 0.45, tone + 0.8, 0, 0, 0);
    if (!far) for (const j of [-1, 1]) b.box(g, 0.1, 0.55, (j * D) / 6, run + 0.6, 0.6, 0.4, tone + 0.5, 0, 0, 0);
  };

  /** A brick mill: floors of small windows, piers, a pitched roof with stepped gables, a stair tower with a tank or a cap. */
  const mill = (f: Frame, dep: number, len: number, h: number) => {
    const tone = pick(0.15, 0.6);
    const seed = roll();
    put(f, 0, 0, 0, dep, h, len, tone, pick(0.08, 0.3), 1, seed);
    const n = Math.round(len / 8);
    for (let k = 0; k <= n; k++) put(f, -dep / 2 - 0.2, 0, (k / n - 0.5) * (len - 1.4), 1, h - 0.6, 1.2, tone + 0.16);
    put(f, 0, h - 0.6, 0, dep + 1.8, 1, len + 0.8, tone + 0.45);
    pitched(f, h + 0.4, dep, len, dep * 0.3, tone - 0.22, tone + 0.12);
    skylight(f, h + 0.4 + dep * 0.3, len * 0.56, tone, seed);
    const z = (roll() < 0.5 ? 1 : -1) * (len / 2 - 5);
    put(f, -dep / 2 - 0.4, 0, z, 6, h + 9, 6, tone + 0.1, 0.4, 2, seed);
    put(f, -dep / 2 - 0.4, h + 9, z, 7, 0.9, 7, tone + 0.5);
    if (roll() < 0.6) tank(f, -dep / 2 - 0.4, h + 9.9, z);
    else spire(sub(f, -dep / 2 - 0.4, 0, z), h + 9.9, 3.1, 5.5, 4, tone - 0.1);
  };

  /** A works hall with a saw roof: every tooth has a wall of glass on one side and a slope on the other. */
  const hall = (f: Frame, dep: number, len: number, h: number) => {
    const tone = pick(0.2, 0.6);
    const seed = roll();
    put(f, 0, 0, 0, dep, h, len, tone, 0.18, 2, seed);
    put(f, 0, h, 0, dep + 0.8, 0.7, len + 0.8, tone + 0.4);
    const n = Math.max(3, Math.round(len / 9));
    const p = len / n;
    for (let k = 0; k < n; k++) {
      const z = (k + 0.5) * p - len / 2;
      put(f, 0, h + 0.7, z - p / 2 + 1, dep - 1, 3.85, 1, tone + 0.1, 0.75, 3, seed + k);
      b.box(ramp(f, 0, h + 2.6, z + 0.7, -Math.atan2(3.8, p - 1.4)), 0, 0, 0, dep - 0.4, 0.7, Math.hypot(3.8, p - 1.4), tone - 0.2, 0, 0, 0);
      /* The ends of the tooth are closed in two steps under the slope. */
      put(f, 0, h + 0.7, z + p * 0.24, dep - 1.4, 1.5, p * 0.48, tone + 0.05);
      put(f, 0, h + 0.7, z + p * 0.37, dep - 1.44, 2.4, p * 0.24, tone + 0.05);
    }
    put(f, 0, h + 0.7, len / 2 - 0.3, dep - 1, 3.85, 0.8, tone + 0.1, 0.6, 3, seed);
    for (const k of [-0.25, 0.25]) put(f, -dep / 2 - 0.3, 0, k * len, 0.8, 5.4, 6, tone - 0.35);
  };

  /** A run of tall narrow houses, every one a different height, each with its own gable. */
  const houses = (f: Frame, dep: number, len: number, h: number) => {
    const n = Math.max(3, Math.round(len / 8));
    const w = len / n;
    for (let k = 0; k < n; k++) {
      const g = sub(f, 0, 0, ((k + 0.5) / n - 0.5) * len);
      const t = h * pick(0.62, 1);
      const tone = pick(0.1, 1);
      const back = pick(0, 0.8);
      put(g, back, 0, 0, dep - 1, t, w - 0.1, tone, pick(0.2, 0.5), 1, roll());
      const slope = Math.atan2(3.4, w / 2);
      for (const s of [-1, 1]) b.box(ramp(g, 0, t + 1.7, (s * w) / 4, s * slope), 0, 0, 0, dep - 0.4, 0.5, Math.hypot(3.4, w / 2) + 0.3, tone - 0.35, 0, 0, 0);
      /* The gable: one box stood on its corner and leaned to the pitch of the roof. Its lower half is inside the house. */
      const [ry, rz] = [new THREE.Vector3(), new THREE.Vector3()].map((v, i) => v.copy(g.y).multiplyScalar(-3.2).addScaledVector(g.z, ((i ? 1 : -1) * w) / 2));
      const side = ry!.length();
      b.box({ o: point(g, back, t, 0), x: g.x, y: ry!.divideScalar(side), z: rz!.divideScalar(side) }, 0, 0, 0, dep - 1.3, side, side, tone + 0.05, 0, 0, 0);
      if (k % 2) put(g, dep * 0.2, t, w * 0.3, 1.1, 4.6, 0.9, tone + 0.3);
    }
  };

  /** A gas holder: a drum that has sunk partway inside its ring of columns. */
  const holder = (f: Frame, r: number, h: number, full: number) => {
    drum(f, 0, r + 0.4, 2, 0.5, 8);
    drum(f, 2, r - 1.6, (h - 2) * full, 0.3, 8);
    drum(f, 2 + (h - 2) * full, (r - 1.6) * 0.8, 0.9, 0.55, 8);
    const n = 16;
    const side = 2 * r * Math.tan(Math.PI / n);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      put(sub(f, 0, 0, 0, a + Math.PI / n), r + 0.2, 0, 0, 0.65, h + 1, 0.65, 0.8);
      for (const y of [0.4, 0.7, 1]) put(sub(f, 0, 0, 0, a), r, h * y - 0.5, 0, 0.36, 0.5, side, 0.65);
    }
  };

  /** A cooling stack: a shell of leaning panels, wide at the foot, drawn in at the waist, open at the top. It stands on a ring of legs. */
  const stack = (f: Frame, r: number, h: number) => {
    const n = 16;
    const at4 = [[0.1, 1], [0.36, 0.77], [0.7, 0.63], [1, 0.66]] as const;
    /* The light falls in three flat steps. The ring is turned so the sun looks straight at a joint, which keeps each step's edge on one straight seam from foot to rim. */
    const sun = Math.atan2(SUN.x * 3 * f.z.x + SUN.z * f.z.z, SUN.x * 3 * f.x.x + SUN.z * f.x.z);
    /* The lit basin in the middle, seen between the legs. */
    for (let k = 0; k < 4; k++) fine(1.2, sub(f, 0, 0, 0, (k * Math.PI) / 4), 0, 0, 0, r * 1.72, h * 0.095, r * 0.71, 0.6, 1, 2, 0.4);
    for (let k = 0; k < n; k++) {
      const g = sub(f, 0, 0, 0, ((k + 0.5) / n) * Math.PI * 2 - sun);
      for (let j = 0; j < 3; j++) {
        const [[y0, a], [y1, z]] = [at4[j]!, at4[j + 1]!];
        const [dy, dr] = [(y1 - y0) * h, (z - a) * r];
        b.box(tilt(g, ((a + z) / 2) * r, ((y0 + y1) / 2) * h, 0, -Math.atan2(dr, dy)), 0, 0, 0, 0.8, Math.hypot(dy, dr) + 0.3, 2 * Math.max(a, z) * r * Math.tan(Math.PI / n) + 0.2, 0.62 + j * 0.08, 0, 0, 0);
      }
      /* The legs lean in pairs, so they make a zigzag all round. */
      b.box(ramp(g, r * 0.98, h * 0.055, 0, (k % 2 ? 1 : -1) * 0.5), 0, 0, 0, 0.8, h * 0.125, 0.8, 0.9, 0, 0, 0);
      put(g, r * 0.66, h - 0.8, 0, 1.5, 1.3, 2 * r * 0.68 * Math.tan(Math.PI / n), 1.05);
    }
    /* Warning lamps on the rim and round the waist. */
    beacons(f, h + 0.5, r * 0.68, 8, 0.7);
    beacons(f, h * 0.7, r * 0.67, 6, 0.7);
  };

  /** The river terminal: a long hall under a round roof, open ends full of glass, an arcade on the water, and a clock tower. */
  const terminal = (f: Frame, dep: number, len: number) => {
    const h = 13;
    const tone = 0.6;
    put(f, 0, 0, 0, dep, h, len, tone, 0.5, 2, 0.37);
    put(f, 0, h, 0, dep + 1.6, 1, len + 1.6, tone + 0.4);
    /* The roof: nine strips laid round half of a flat circle, with ribs over them. */
    const R = dep / 2 - 1;
    const rise = 13;
    const rim = (k: number) => [-Math.cos((k / 9) * Math.PI) * R, h + 1 + Math.sin((k / 9) * Math.PI) * rise] as const;
    for (let k = 0; k < 9; k++) {
      const [[x0, y0], [x1, y1]] = [rim(k), rim(k + 1)];
      const g = tilt(f, (x0 + x1) / 2, (y0 + y1) / 2, 0, Math.atan2(y1 - y0, x1 - x0));
      const run = Math.hypot(x1 - x0, y1 - y0) + 0.5;
      b.box(g, 0, 0, 0, run, 0.8, len - 3, k === 4 ? 0.2 : 0.45, 0, 0, 0);
      for (let j = 0; j <= 5; j++) b.box(g, 0, 0.5, (j / 5 - 0.5) * (len - 4), run, 0.8, 1.2, 0.95, 0, 0, 0);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) put(f, 0, h + 1, s * (len / 2 - 2.6 - k * 0.12), 2 * R * Math.sqrt(1 - ((k + 1) / 5.4) ** 2), ((k + 1) / 5.4) * rise, 0.8, 0.5, 0.9, 2, 0.2);
    /* A lantern of glass runs the length of the ridge. */
    skylight(f, h + 14.6, len - 9, tone, 0.2);
    /* The arcade, with a run of lit shop fronts along the back of it. */
    put(f, -dep / 2 - 0.2, 0.8, 0, 0.6, 3.4, len - 3, tone, 0.92, 3, 0.61);
    const n = 16;
    for (let k = 0; k <= n; k++) put(f, -dep / 2 - 5, 0, (k / n - 0.5) * (len - 2), 1.2, 6, 1.2, tone + 0.35);
    put(f, -dep / 2 - 2.8, 6, 0, 6.4, 1, len, tone + 0.45);
    put(f, -dep / 2 - 2.8, 7, 0, 5, 0.5, len - 2, tone - 0.1);
    /* The clock tower, at the near end where the ride sees it first. */
    const T = sub(f, -dep / 2 + 3, 0, -len * 0.3);
    put(T, 0, 0, 0, 9, 40, 9, tone + 0.15, 0.25, 2, 0.6);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(T, i * 4.4, 0, j * 4.4, 1.6, 42, 1.6, tone + 0.4);
    put(T, 0, 40, 0, 10.6, 1.2, 10.6, tone + 0.5);
    put(T, 0, 41.2, 0, 8.4, 8, 8.4, tone + 0.2);
    for (let k = 0; k < 4; k++) {
      const g = sub(T, 0, 0, 0, (k * Math.PI) / 2);
      /* The face: a ring, a round of light in it, twelve sided both, then four marks and two thin hands. */
      for (let j = 0; j < 6; j++) for (const [r, x, tn] of [[3.5, 4.2, -0.4], [3.1, 4.34, 9]] as const) b.box(ramp(g, x, 45.2, 0, (j * Math.PI) / 6), 0, 0, 0, 0.4, 2 * r, 2 * r * Math.tan(Math.PI / 12), tn, 0, 0, 0);
      for (const j of [0, 1, 2, 3]) b.box(ramp(g, 4.5, 45.2, 0, (j * Math.PI) / 2), 0, 2.6, 0, 0.2, 0.6, 0.22, -0.5, 0, 0, 0);
      b.box(ramp(g, 4.52, 45.2, 0, 0.35), 0, 1.05, 0, 0.2, 2.3, 0.2, -0.5, 0, 0, 0);
      b.box(ramp(g, 4.54, 45.2, 0, -1.54), 0, 0.7, 0, 0.2, 1.6, 0.3, -0.5, 0, 0, 0);
    }
    put(T, 0, 49.2, 0, 10, 1, 10, tone + 0.5);
    /* The belfry: a lit room behind corner posts, with a small post in the middle of each side. */
    fine(0.7, T, 0, 50.2, 0, 5.04, 5, 5.04, tone, 1, 2, 0.2);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(T, i * 3.5, 50.2, j * 3.5, 1.1, 5, 1.1, tone + 0.4);
    for (let k = 0; k < 4; k++) {
      const g = sub(T, 0, 0, 0, (k * Math.PI) / 2);
      put(g, 3.5, 50.2, 0, 0.5, 5, 0.5, tone + 0.4);
      put(g, 3.6, 50.2, 0, 0.3, 1, 6, tone + 0.2);
    }
    put(T, 0, 55.2, 0, 9, 0.9, 9, tone + 0.5);
    /* The spire: eight flat sides to a point, four little ones at the corners, and a lamp on the tip. */
    spire(T, 56.1, 3.9, 15, 8, tone - 0.1);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(T, i * 3.9, 56.1, j * 3.9, 0.8, 2.6, 0.8, tone + 0.4);
    put(T, 0, 70.6, 0, 0.3, 4.4, 0.3, tone + 0.4);
    put(T, 0, 74.9, 0, 0.6, 0.6, 0.6, 9);
  };

  /** A store shed: a low hall with a ridge along it, two big doors on the water side and a lit office on one end. */
  const shed = (f: Frame, dep: number, len: number, h: number) => {
    const tone = pick(0.25, 0.75);
    const w = dep - 2;
    const rise = w * 0.22;
    const slope = Math.atan2(rise, w / 2);
    put(f, 1, 0, 0, w, h, len, tone, 0.1, 1, roll());
    put(f, 1, h, 0, w * 0.5, rise * 0.55, len - 0.6, tone);
    for (const s of [-1, 1]) b.box(tilt(f, 1 + (s * w) / 4, h + rise / 2 + 0.2, 0, -s * slope), 0, 0, 0, Math.hypot(rise, w / 2) + 0.9, 0.7, len + 1, tone - 0.3, 0, 0, 0);
    for (const k of [-0.3, 0.06]) put(f, 0.8 - w / 2, 0, k * len, 0.8, h * 0.72, 4.6, tone - 0.45);
    put(f, 0.4 - w / 2, 0, len * 0.36, 3, h * 0.62, 5, tone + 0.3, 0.8, 3, roll());
  };

  /** An open yard: a dark hard floor, and either lorries in a row, stacks of boxes, or piles of timber. */
  const yard = (f: Frame, dep: number, len: number) => {
    put(f, 0, 0, 0, dep, 0.16, len, 0.95);
    const k = roll();
    if (k < 0.45) {
      /* Lorries backed up side by side: a pale body and a darker cab. */
      const n = Math.floor(len / 4.6);
      for (let i = 0; i < n; i++) {
        if (roll() < 0.2) continue;
        const y = ((i + 0.5) / n - 0.5) * len;
        const [body, cab] = [pick(0.6, 1.1), pick(0, 0.4)];
        if (extra() < 0.45) continue;
        put(f, 1.4, 0.9, y, 7.4, 3, 2.6, body);
        put(f, -3.8, 0.4, y, 2.2, 2.6, 2.5, cab);
      }
    } else if (k < 0.75) {
      for (const i of [-1, 1]) for (const j of [-1, 0, 1]) {
        const n = 1 + Math.floor(roll() * 3);
        for (let t = 0; t < n; t++) {
          const tone = pick(0.1, 0.95);
          if (t < 2) put(f, i * 3.4, 0.16 + t * 2.7, j * 6.3, 2.7, 2.64, 6, tone);
        }
      }
    } else {
      for (const j of [-1, 0, 1]) for (let t = 0; t < 2; t++) put(f, 0, 0.16 + t * 1.6, j * 5.4, dep - 4 - t * 2.4, 1.6, 3.8 - t * 1.2, pick(0.5, 0.8));
    }
  };

  /** A tree big enough to see from the rail: a thin trunk under a crown of boxes tipped and turned through each other, so it has points and slopes all round and no flat side. Half are full and round, and half are poplars, tall and slim. A tree that is skipped still rolls its numbers, so the rest of the bank stays as it is. */
  const tree = (f: Frame, s: number, skip = false) => {
    const g = sub(f, 0, 0, 0, roll() * 1.5);
    const kind = pick(0, 0.45);
    if (skip) return;
    const tone = 0.95 + kind;
    const T = Math.PI / 4;
    put(g, 0, 0, 0, 0.45 * s, 2.6 * s, 0.45 * s, 0);
    const poplar = kind < 0.23;
    const [w, h, y] = poplar ? [1.6, 4.4, 3.6] : [2.7, 2.7, 3.7];
    b.box(sub(g, 0, y * s, 0, poplar ? 0 : T), 0, 0, 0, w * s, h * s, w * s, tone, 0, 0, 0);
    if (poplar) {
      b.box(sub(g, 0, y * s, 0, T), 0, 0, 0, w * 0.94 * s, (h + 0.9) * s, w * 0.94 * s, tone + 0.1, 0, 0, 0);
      b.box(ramp(tilt(g, 0, 6.2 * s, 0, T), 0, 0, 0, T), 0, 0, 0, 1.1 * s, 1.1 * s, 1.1 * s, tone + 0.2, 0, 0, 0);
    } else {
      b.box(tilt(g, 0, y * s, 0, T), 0, 0, 0, w * s, h * s, w * s, tone + 0.08, 0, 0, 0);
      b.box(ramp(g, 0, (y + 0.05) * s, 0, T), 0, 0, 0, w * s, h * s, w * s, tone + 0.16, 0, 0, 0);
    }
  };

  /** A palm house: a round middle under a glass dome, and two long wings with curved glass roofs. All the glass has fine bars. */
  const palms = (f: Frame) => {
    const K = 0.42;
    fine(K, f, 0, 0, 0, 12, 4.2, 40, 1, 0.94, 2, 0.4);
    put(f, 0, 4.2, 0, 12.5, 0.35, 40.5, 1.3);
    /* Each side of a wing's roof is two sheets of glass at a slope. They are lit as if they stood upright, because the shader draws no bars on a roof. */
    for (const s of [-1, 1]) {
      for (const [x0, y0, x1, y1] of [[6, 4.5, 4.6, 7.6], [4.6, 7.6, 1.2, 9.6]] as const) leaf(point(f, s * x0, y0, -20), point(f, s * x1, y1, -20), point(f, s * x0, y0, 20), f.x, 1, 0.94, 2, 0.3 + x0, K);
      put(f, s * 4.6, 7.45, 0, 0.3, 0.3, 40.3, 1.4);
      /* The end walls, stepped in under the curve. */
      fine(K, f, 0, 4.5, s * 19.7, 9.2, 3, 0.4, 1, 0.94, 2, 0.7);
      fine(K, f, 0, 7.5, s * 19.7, 4.6, 1.4, 0.4, 1, 0.94, 2, 0.7);
    }
    put(f, 0, 9.4, 0, 2.6, 0.5, 40.3, 1.4);
    for (let k = 0; k < 4; k++) fine(K, sub(f, 0, 0, 0, (k * Math.PI) / 4), 0, 0, 0, 19, 7, 19 * Math.tan(Math.PI / 8), 1, 0.94, 2, 0.5);
    drum(f, 7, 9.8, 0.5, 1.3);
    /* The dome: eight sides in three rises. Each panel is narrower at the top, so it is two leaves, one along each edge. */
    const rings = [[9.4, 7.5], [8, 11.3], [5.4, 14.2], [2.9, 15.8]] as const;
    const at8 = (j: number, k: number) => {
      const [r, y] = rings[j]!;
      const a = ((k - 0.5) / 8) * Math.PI * 2;
      return point(f, (Math.cos(a) * r) / Math.cos(Math.PI / 8), y, (Math.sin(a) * r) / Math.cos(Math.PI / 8));
    };
    for (let j = 0; j < 3; j++) for (let k = 0; k < 8; k++) {
      const [bl, br, tl, tr] = [at8(j, k), at8(j, k + 1), at8(j + 1, k), at8(j + 1, k + 1)];
      const across = tr.clone().sub(tl);
      const n = half(bl, br).sub(f.o).setY(0).normalize();
      leaf(bl, tl, bl.clone().add(across), n, 1, 1, 2, 0.2 + j, K);
      const back = n.clone().multiplyScalar(-0.1);
      leaf(br.add(back), tr.add(back), br.clone().sub(across), n, 1, 1, 2, 0.2 + j, K);
    }
    drum(f, 11.15, 8.15, 0.35, 1.4);
    drum(f, 15.6, 3.1, 0.4, 1.4);
    fine(K, f, 0, 16, 0, 3.6, 1.7, 3.6, 1, 1, 2, 0.5);
    spire(f, 17.7, 2.3, 2, 4, 1.2);
    put(f, 0, 19.4, 0, 0.35, 3.2, 0.35, 1.4);
  };

  /** A park on the quay: lawns and paths, trees, a glass palm house, a column in the middle and a bandstand. */
  const park = (side: number, z: number, len: number) => {
    const top = STEPS[0][1];
    const mid = 170;
    const f = spot(side, mid, z, top);
    const dep = 60;
    /* Pale gravel over all of it, and four dark lawns on that, each with a kerb. What shows between them is the paths. */
    put(f, 0, 0, 0, 61, 0.2, len - 3, 1.25);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(f, i * 15.5, 0, j * (len / 4 + 1), 26, 0.5, len / 2 - 6, 0.12);
    palms(sub(f, 17, 0.5, 0));
    /* Lamps down both sides of the long path, and across the front of the palm house. */
    for (const k of [-0.42, -0.28, -0.14, 0.14, 0.28, 0.42]) for (const i of [-1, 1]) lamp(f, i * 1.7, 0, k * len);
    /* The column. */
    const C = sub(f, -13, 0.5, 0);
    for (let k = 0; k < 3; k++) put(C, 0, k * 1.2, 0, 11 - k * 3, 1.2, 11 - k * 3, 0.7);
    drum(C, 3.6, 1.5, 24, 0.9, 3);
    put(C, 0, 27.6, 0, 4.4, 1.2, 4.4, 1);
    put(C, 0, 28.8, 0, 2, 3, 2, 0.8, 1, 2, 0);
    put(C, 0, 31.8, 0, 2.6, 0.5, 2.6, 0.6);
    /* The bandstand. */
    const B = sub(f, -16, 0.5, len * 0.32);
    drum(B, 0, 5, 1.2, 0.7);
    put(B, 0, 1.2, 0, 3.2, 3, 3.2, 0.8, 1, 2, 0);
    for (let k = 0; k < 8; k++) put(sub(B, 0, 0, 0, ((k + 0.5) * Math.PI) / 4), 4.5, 1.2, 0, 0.6, 4.4, 0.6, 0.9);
    for (let k = 0; k < 3; k++) drum(B, 5.6 + k * 1.1, 5.4 - k * 1.8, 1.1, 0.35 + k * 0.1);
    /* Trees along the edges, in rows, with a few let loose on the lawn. */
    const n = Math.floor(len / 8);
    for (let k = 0; k <= n; k++) {
      const y = (k / n - 0.5) * (len - 6);
      tree(sub(f, -dep / 2 + 2, 0.4, y), pick(0.9, 1.3));
      if (Math.abs(y) > 21) tree(sub(f, dep / 2 - 3, 0.4, y), pick(1.2, 1.7));
      if (Math.abs(y) > 8 && Math.abs(y - len * 0.32) > 8) tree(sub(f, pick(-20, -6), 0.4, y), pick(0.8, 1.4));
    }
  };

  /* ---------- The set pieces, put down first so the rows leave room for them. ---------- */

  /** The pavement a lot stands on: a pale floor a little bigger than the lot. Each block between two streets has its own tone, so from the air the ground reads as a plan. */
  const pave = (f: Frame, side: number, off: number, z: number, dep: number, len: number) => {
    const block = STREETS[side]!.filter((y) => y > z).length;
    put(f, 0, 0, 0, dep + 2.2, 0.26, len + 2.2, 0.34 + levelAt(off) * 0.12 + [0.7, 0.4, 0.95][block % 3]!);
  };
  const set = (side: number, off: number, z: number, dep: number, len: number, make: (f: Frame) => void) => {
    if (!claim(side, off, z, dep, len)) return;
    const f = spot(side, off, z, STEPS[levelAt(off)]![1]);
    pave(f, side, off, z, dep - 1, len - 1);
    make(f);
  };
  const parks = (side: number, z: number, len: number) => {
    if (claim(side, 170, z, 68, len)) park(side, z, len);
  };
  /* The left works, seen from the first two stops. */
  set(-1, 183, -178, 34, 34, (f) => holder(f, 15, 34, 0.5));
  set(-1, 243, -128, 40, 40, (f) => stack(f, 19, 58));
  set(-1, 243, -170, 40, 40, (f) => stack(f, 19, 58));
  set(-1, 283, -150, 16, 16, (f) => chimney(f, 74, 3.4, 0.35));
  /* The right works, seen from the middle stops to the end. */
  set(1, 183, -508, 34, 34, (f) => holder(f, 15, 36, 0.72));
  set(1, 183, -546, 34, 34, (f) => holder(f, 15, 30, 0.35));
  set(1, 243, -522, 42, 42, (f) => stack(f, 20, 62));
  set(1, 243, -566, 42, 42, (f) => stack(f, 20, 62));
  set(1, 283, -545, 16, 16, (f) => chimney(f, 82, 3.6, 0.35));
  set(1, 283, -500, 16, 16, (f) => chimney(f, 66, 3, 0.45));
  /* The mills at the near end have two chimneys of their own. */
  set(-1, 185, 96, 12, 12, (f) => chimney(f, 52, 2.6, 0.4));
  set(-1, 185, 60, 12, 12, (f) => chimney(f, 60, 2.8, 0.3));
  /* The terminal, across from the last stops. */
  set(-1, 158, -485, 44, 92, (f) => terminal(f, 32, 92));
  parks(-1, -353, 76);
  /* The right park is smaller, because a landmark stands behind it. */
  set(1, 156, -460, 24, 44, palms);

  /* Cross streets run up from the water, and climb each wall on a slope. Nothing is built on them, so from the river there is a way to look in. */
  for (const side of [-1, 1]) {
    for (const z of STREETS[side]!) {
      taken.push([side, 300, z, 350, STREET + 1]);
      const starts = STEPS.map((_, i) => edge(side, z, i));
      STEPS.forEach(([, top], i) => {
        const f = square(side, 0, z, top);
        const [a, e] = [starts[i]!, starts[i + 1] ?? BACK];
        const up = i < 2 && climbs(side, z, i + 1);
        const rise = up ? STEPS[i + 1]![1] - top : 0;
        const run = rise * 3;
        /* The road starts at the head of the slope from the level below, or behind the quay wall, and stops at the foot of the next slope. */
        const [from, to] = [a + (climbs(side, z, i) ? -0.3 : 9.6), e - run + (up ? 0.4 : -3)];
        if (to - from > 6) put(f, (from + to) / 2, 0, 0, to - from, 0.18, STREET - 2, -0.28);
        /* A string of small lights along each kerb, so from the air every street is drawn in light. Each one leans back, so its lit side shows from above too. */
        if (to - from > 6) for (const j of [-1, 1]) b.box(ramp(f, (from + to) / 2, 0.38, j * (STREET / 2 - 0.6), j * 0.6), 0, 0, 0, to - from - 1, 0.8, 0.3, 0.3, 0.85, 2, 0.2 + i * 0.3);
        if (to - from > 14) {
          put(f, (from + to) / 2, 0, 0, to - from - 2, 0.26, 0.3, 1.1);
          /* Traffic, thinner the further it is from the water, and a lamp or two on the pavement. */
          const n = Math.ceil((to - from) / (32 + i * 14));
          for (let k = 0; k < n; k++) {
            vehicle(f, from + 3 + ((k + 0.2 + extra() * 0.6) / n) * (to - from - 6), 0.18, extra() < 0.5 ? 1.8 : -1.8);
            if (i === 0 || (i === 1 && k === 0)) lamp(f, from + ((k + 0.5) / n) * (to - from), 0, (k % 2 ? 1 : -1) * (STREET / 2 + 0.1));
          }
        }
        if (!up) return;
        /* The body of the slope is one thick slab laid at a lean. What hangs below the street is inside the ground. */
        const deep = rise * Math.cos(Math.atan2(rise, run));
        b.box(tilt(f, e - run / 2, rise / 2 - 0.3, 0, Math.atan2(rise, run)), 0, -deep / 2, 0, Math.hypot(rise, run), deep, STREET - 0.6, 0.5, 0, 0, 0);
        b.box(tilt(f, e - run / 2, rise / 2 - 0.25, 0, Math.atan2(rise, run)), 0, 0, 0, Math.hypot(rise, run) + 0.4, 0.7, STREET, -0.2, 0, 0, 0);
        /* A low wall runs up each side of the slope. */
        for (const j of [-1, 1]) b.box(tilt(f, e - run / 2 - 0.5, rise / 2 + 0.5, j * (STREET / 2 - 0.1), Math.atan2(rise, run)), 0, 0, 0, Math.hypot(rise, run), 1.6, 0.7, 0.75, 0, 0, 0);
      });
    }
  }

  /* ---------- The rows. ---------- */

  /** A tower in the last rows, where only its outline shows: a shaft, a cap, and a plant room or a mast. */
  const plain = (f: Frame, dep: number, len: number, h: number, dice: () => number) => {
    const tone = dice() * 0.8;
    const s = 0.7 + 0.25 * dice();
    put(f, 0, 0, 0, dep * s, h, len * s, tone, 0.06 + 0.34 * dice(), 1 + Math.floor(dice() * 3), dice());
    if (h > 60) put(f, 0, h, 0, dep * s * 0.86, 3, len * s * 0.86, tone + 0.2);
    if (h > 80) put(f, 0, h, 0, dep * 0.4, h * 0.1 + 3, len * 0.4, tone);
    if (h > 80 && dice() < 0.6) put(f, 0, h * 1.1 + 3, 0, 0.8, h * 0.13, 0.8, tone);
  };

  /** What stands on one lot of a row: how long it is and what is built. */
  const lot = (kind: Kind, row: number): [number, (f: Frame, dep: number, len: number, side: number, off: number, z: number) => void] => {
    const back = row / (ROWS.length - 1);
    const front = row < 2;
    /* The back rows show little more than an outline, so they leave out what only shows close to. */
    const far = row > 4;
    const k = roll();
    /* Heights climb from the front row to the back, and each kind climbs its own way. */
    const h = (lo: number, hi: number) => (front ? pick(20, 37) : lo + (hi - lo) * roll() * (0.45 + 0.55 * back));
    const stock = (lo: number, hi: number): [number, (f: Frame, dep: number, len: number, side: number, off: number, z: number) => void] => [
      pick(16, 22),
      (f, dep, len, side, off, z) => {
        const t = h(lo, hi);
        if (row > 6) return plain(f, dep, len, t, roll);
        /* Halfway back, a plain tower takes the place of a stock one. The stock one is still rolled, into a mesh nobody sees, so every tower after it stays where it was. */
        const onto = row > 3 ? new Towers() : new Raised(b, STEPS[levelAt(off)]![1], levelAt(off) > 0);
        tower({ b: onto, roll }, side * off + bend(z), z, dep - 2, len - 1, t);
        if (row > 3) plain(f, dep, len, t, extra);
      },
    ];
    if (kind === "works" || kind === "mills") {
      if (row > 4) return stock(26, 70);
      if (k < 0.5) return [pick(28, 42), (f, d, l) => mill(f, d, l, pick(16, 27))];
      if (k < 0.85) return [pick(30, 46), (f, d, l) => hall(f, d, l, pick(8, 13))];
      return [12, (f) => chimney(f, pick(38, 60), 2.4, pick(0.2, 0.6))];
    }
    if (kind === "slabs") {
      if (front) return k < 0.6 ? [pick(40, 58), (f, d, l) => slab(f, 11, l, pick(23, 39))] : k < 0.8 ? [pick(24, 30), (f, d, l) => podium(f, d, l, pick(27, 39), false)] : [pick(30, 44), (f, d, l) => houses(f, 15, l, 20)];
      if (k < 0.34) return [pick(36, 60), (f, d, l) => slab(f, 11, l, h(34, 92), far)];
      if (k < 0.5) return [26, (f, d, l) => pair(f, 16, l, h(50, 110), far)];
      return stock(34, 92);
    }
    if (kind === "tall") {
      if (front) return k < 0.55 ? [pick(24, 30), (f, d, l) => podium(f, d, l, pick(27, 40), false)] : k < 0.8 ? [pick(30, 40), (f, d, l) => stepped(f, d, l, pick(24, 38))] : [24, (f, d, l) => wedge(f, d, l, pick(32, 44))];
      if (k < 0.2) return [26, (f, d, l) => pair(f, 18, l, h(90, 165), far)];
      if (k < 0.4) return [24, (f, d, l) => wedge(f, d, 22, h(90, 175), far)];
      if (k < 0.55) return [26, (f, d, l) => podium(f, d, l, h(80, 170), true, far)];
      return stock(80, 180);
    }
    if (kind === "steps") {
      if (k < (front ? 0.8 : 0.42)) return [pick(30, 46), (f, d, l) => stepped(f, d, l, h(26, 62), far)];
      if (k < 0.55) return [24, (f, d, l) => wedge(f, d, 22, h(50, 120), far)];
      return stock(36, 100);
    }
    /* Behind a park, and along the quiet stretch: houses in front, plain blocks behind them. */
    if (row < 4) return k < 0.75 ? [pick(32, 56), (f, d, l) => houses(f, 15, l, pick(16, 27))] : [pick(34, 48), (f, d, l) => slab(f, 11, l, pick(24, 40))];
    return stock(28, 84);
  };

  for (const [side, plan] of [[-1, LEFT], [1, RIGHT]] as const) {
    ROWS.forEach((off, row) => {
      const kindAt = (z: number) => plan.find(([to]) => z > to)?.[1] ?? plan[plan.length - 1]![1];
      let z = NEAR - 2 - roll() * 6;
      while (z > FAR + 8) {
        const [len, make] = lot(kindAt(z - 12), row);
        const dep = row < 2 ? 25 : 23;
        const y = z - len / 2;
        if (!claim(side, off, y, dep, len)) {
          z -= 6;
          continue;
        }
        const f = spot(side, off, y, STEPS[levelAt(off)]![1]);
        if (row < 6) pave(f, side, off, y, dep, len);
        make(f, dep, len, side, off, y);
        z -= len + pick(4, 9);
      }
    });
    /* Sheds and yards fill the gaps between the rows, most of all under the bridges and behind the port, where no tower may stand. */
    for (const [low, high] of [[136, 200], [217, 298]] as const) {
      for (let z = NEAR - 12; z > FAR + 12; z -= 5) {
        for (let off = low; off < high; off += 5) {
          const g = () => spot(side, off, z, STEPS[levelAt(off)]![1]);
          if (claim(side, off, z, 18, 24)) {
            pave(g(), side, off, z, 17, 23);
            shed(g(), 16, 22, pick(6, 10));
          }
          else if (claim(side, off, z, 13, 20)) yard(g(), 13, 19);
        }
      }
    }
    /* Under the two bridges the ground is too tight for sheds. A hard floor runs in under each approach, with trees, vans and small stores up to the edge of the ground the bridge keeps. */
    for (const [z, to] of [[-140, 222], [-412, 184]] as const) {
      const from = edge(side, z, 0) + 10;
      put(square(side, (from + to) / 2, z, STEPS[0][1]), 0, 0, 0, to - from, 0.1, 27, 0.8);
      for (const way of [-1, 1]) for (let dz = 16; dz < 48; dz += 4) for (let off = 137; off < 224; off += 4) {
        const y = z + way * dz;
        if (!claim(side, off, y, 6.6, 6.6)) continue;
        const f = spot(side, off, y, STEPS[levelAt(off)]![1]);
        const k = roll();
        if (k < 0.5) tree(f, pick(1, 1.6));
        else if (k < 0.8) for (const j of [-1, 1]) {
          put(f, 0.8, 0.5, j * 1.8, 4.4, 2.5, 2.3, pick(0.5, 1.1));
          put(f, -2.2, 0.4, j * 1.8, 1.7, 1.7, 2.2, pick(0.1, 0.5));
        } else {
          put(f, 0, 0, 0, 5, 4, 6, 0.45, 0.6, 2, roll());
          put(f, -0.3, 4, 0, 6.4, 0.7, 7, 0.75);
        }
      }
    }
    /* Trees fill the bare plots between the towers on the top level. */
    for (const off of [318, 332, 346, 360, 374, 388, 402, 416, 430, 444]) {
      for (let z = NEAR - 10; z > FAR + 10; z -= 17) {
        if (!claim(side, off, z, 9, 9)) continue;
        tree(spot(side, off, z, STEPS[2][1]), pick(1.2, 1.9), extra() < 0.6);
      }
    }
    /* What is left over near the water is planted, with a low lit kiosk here and there, so no ground is bare. */
    for (const off of [146, 160, 174, 188, 224, 240, 256, 272, 288]) {
      for (let z = NEAR - 8; z > FAR + 8; z -= 13) {
        const y = z + pick(-2, 2);
        if (!claim(side, off, y, 9, 9)) continue;
        const f = spot(side, off, y, STEPS[levelAt(off)]![1]);
        if (roll() < 0.8) tree(f, pick(1.1, 1.9), extra() < 0.25);
        else {
          put(f, 0, 0, 0, 6, 4.6, 7, 0.5, 0.7, 2, roll());
          put(f, -0.6, 4.6, 0, 8.4, 0.7, 8.4, 0.8);
        }
      }
    }
  }
}
