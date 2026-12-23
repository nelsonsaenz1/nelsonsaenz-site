import * as THREE from "three";
import { WATER } from "@/lib/ride";
import { sub, tilt, type Frame } from "../kit";
import type { District } from "./kit";

/**
 * The great bridges. Two of them cross the whole river from bank to bank, high
 * over the rail, so the marble rides under both.
 *
 * The first, at z -140, is the old one. It is a suspension bridge with stone
 * towers, iron trusses, a string of lamps on each cable, and a stone hall at each
 * end that the road runs into. The second, at z -412, is the new one: two thin
 * needles that lean away from each other, a fan of straight stays from each, a
 * line of light along the deck, and a corkscrew ramp down to the street.
 *
 * Everything here is in world numbers. `s` is -1 on the left bank and 1 on the
 * right, and `out` is how far something is from the middle of the river.
 */

type Spot = [x: number, y: number, z: number];

/** The world itself as a patch. */
const WORLD: Frame = { o: new THREE.Vector3(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
/** Where the feet of things in the water start, well under the surface. */
const BED = WATER - 1;
/** How far out the towers of both bridges stand. */
const TOWER = 104;
const SIDES = [-1, 1] as const;

export function bridges({ b }: District) {
  /** A plain box in the world. */
  const put = (x: number, y: number, z: number, w: number, h: number, d: number, tone: number, lit = 0, style = 0, seed = 0) => b.box(WORLD, x, y, z, w, h, d, tone, lit, style, seed);
  /** A plain box given by its foot and its top. */
  const post = (x: number, z: number, y0: number, y1: number, w: number, d: number, tone: number, lit = 0, style = 0, seed = 0) => put(x, (y0 + y1) / 2, z, w, y1 - y0, d, tone, lit, style, seed);

  /** A straight bar from one spot to another, `wide` across and `thick` the other way. A box here has no underside, so the bar is laid with that missing face at its end, where it is hidden, and it looks right from below. */
  const bar = (p: Spot, q: Spot, wide: number, thick: number, tone: number, over = 0) => {
    const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)];
    const y = c.clone().sub(a);
    const long = y.length();
    y.normalize();
    const x = new THREE.Vector3(0, 1, 0).cross(y);
    if (x.lengthSq() < 1e-6) x.set(0, 0, 1);
    x.normalize();
    b.box({ o: a.add(c).multiplyScalar(0.5), x, y, z: new THREE.Vector3().crossVectors(x, y) }, 0, 0, 0, wide, long + over, thick, tone, 0, 0, 0);
  };
  /** A bar that stands up, more or less, and keeps its broad face square to the bridge however it leans. */
  const leg = (p: Spot, q: Spot, wide: number, thick: number, tone: number, over = 0) => {
    const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)];
    const y = c.clone().sub(a);
    const long = y.length();
    y.normalize();
    const z = new THREE.Vector3().crossVectors(WORLD.x, y).normalize();
    b.box({ o: a.add(c).multiplyScalar(0.5), x: new THREE.Vector3().crossVectors(y, z), y, z }, 0, 0, 0, wide, long + over, thick, tone, 0, 0, 0);
  };
  /** A bar that stays upright, with its long side level. The shader can lay one unbroken line of light along it. */
  const strip = (p: Spot, q: Spot, tall: number, thick: number, tone: number, lit: number, over = 0) => {
    const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)];
    const x = c.clone().sub(a);
    const long = x.length();
    x.normalize();
    const z = new THREE.Vector3().crossVectors(x, WORLD.y).normalize();
    b.box({ o: a.add(c).multiplyScalar(0.5), x, y: new THREE.Vector3().crossVectors(z, x), z }, 0, 0, 0, long + over, tall, thick, tone, lit, 3, 0.5);
  };

  /** A lamp post: the post, a collar, the glass and a cap. The shader leaves the lowest part of a lit wall dark, and the collar covers that part. */
  const lamp = (x: number, y: number, z: number, tall: number, tone: number) => {
    put(x, y + tall / 2, z, 0.5, tall, 0.5, tone);
    put(x, y + tall + 0.35, z, 1.2, 0.8, 1.2, tone);
    put(x, y + tall + 1.1, z, 1, 2.3, 1, tone, 1, 3, 0.2);
    put(x, y + tall + 2.4, z, 1.5, 0.35, 1.5, tone + 0.2);
  };

  /**
   * A round arch in a wall. The patch stands at the middle of the opening, where
   * the curve starts, with x across the opening and z through the wall. The ring
   * of stones stands a little proud of the wall it carries.
   */
  const arch = (f: Frame, r: number, top: number, deep: number, tone: number, stones = 11, ring = 1.3, wall = 4) => {
    for (let k = 0; k < stones; k++) {
      const a = ((k + 0.5) / stones - 0.5) * Math.PI;
      const key = k * 2 + 1 === stones;
      const mid = r + ring / 2 + (key ? 0.25 : 0);
      const g = tilt(f, Math.sin(a) * mid, Math.cos(a) * mid, 0, Math.PI - a);
      b.box(g, 0, 0, 0, ((r + ring) * Math.PI) / stones + 0.02, ring + (key ? 0.5 : 0), deep + (key ? 1.1 : 0.7), tone + (key ? 0.35 : k % 2 ? 0.16 : 0.26), 0, 0, 0);
    }
    if (!wall) return;
    const step = r / (wall + 0.5);
    for (let k = -wall; k <= wall; k++) {
      const near = Math.max(0, Math.abs(k) - 0.5) * step;
      const foot = Math.sqrt((r + 0.25) ** 2 - near ** 2);
      b.box(f, k * step, (foot + top) / 2, 0, step, top - foot, deep, tone, 0, 0, 0);
    }
  };

  /* ================ The old bridge, at z -140. ================ */

  const old = () => {
    const Z = -140;
    const [STONE, PALE, DARK, IRON] = [1.05, 1.5, 0.45, 0.6];
    /** The towers are cut from paler stone than the banks, so they stand out from the slabs behind them in the opening view. */
    const [SHAFT, BAND] = [1.7, 2.3];
    /** Half the width of the road, how far out the trusses hang, and where the cables run. */
    const [ROAD, CABLE] = [6.3, 7.6];
    /** How long one panel of the truss is. There is a hanger at each end of it. */
    const PANEL = 6.1176;
    const LOW = 5.6;

    /** The road rises to the middle of the river. */
    const road = (x: number) => (Math.abs(x) < TOWER ? 62 + 3 * (1 - (x / TOWER) ** 2) : 62 - 0.04 * (Math.abs(x) - TOWER));
    /** The cable: over the towers, lowest at the middle of the river, and down to the halls on the banks. */
    const HIGH = 137.4;
    const END = 187;
    const cable = (x: number) => {
      const a = Math.abs(x);
      if (a <= TOWER) return 69.2 + (HIGH - 69.2) * (a / TOWER) ** 2;
      const t = (a - TOWER) / (END - TOWER);
      return HIGH + (61 - HIGH) * t - 34 * t * (1 - t);
    };

    /* The two cables, in short lengths that follow the curve. */
    for (const j of SIDES) {
      const line = [...Array.from({ length: 41 }, (_, k) => -TOWER + (k * TOWER) / 20)];
      for (const s of SIDES) {
        for (let k = 0; k < 9; k++) {
          const [a, c] = [0, 1].map((n) => s * (TOWER + ((END - TOWER) * (k + n)) / 9));
          bar([a!, cable(a!), Z + j * CABLE], [c!, cable(c!), Z + j * CABLE], 1.3, 1.3, PALE, 0.3);
        }
      }
      for (let k = 0; k + 1 < line.length; k++) bar([line[k]!, cable(line[k]!), Z + j * CABLE], [line[k + 1]!, cable(line[k + 1]!), Z + j * CABLE], 1.3, 1.3, PALE, 0.3);
    }

    /* The hangers, each with a clamp where it takes hold, and a light on every third one. */
    const hangers: number[] = [];
    for (let k = -16; k <= 16; k++) hangers.push(k * PANEL);
    for (const s of SIDES) for (let k = 1; k * PANEL < 72; k++) hangers.push(s * (TOWER + k * PANEL));
    for (const x of hangers) {
      const n = Math.round((Math.abs(x) > TOWER ? Math.abs(x) - TOWER : x) / PANEL);
      for (const j of SIDES) {
        post(x, Z + j * CABLE, road(x) - 0.6, cable(x), 0.36, 0.36, PALE);
        if (n % 3 === 0) put(x, cable(x) + 0.95, Z + j * CABLE, 0.8, 1.9, 0.8, PALE, 1, 3, 0.3);
      }
    }

    /* The deck over the water: the road, the two trusses under its edges, and the beams that join them. The long parts run two panels at a time. */
    const last = 21 * PANEL;
    for (let k = 0; k < 21; k++) {
      const [a, m, c] = [0, 1, 2].map((n) => -last + (k * 2 + n) * PANEL) as [number, number, number];
      const [ya, ym, yc] = [road(a), road(m), road(c)];
      bar([a, ya - 0.5, Z], [c, yc - 0.5, Z], ROAD * 2, 1, DARK);
      for (const j of SIDES) {
        const z = Z + j * (ROAD - 0.1);
        bar([a, ya - LOW, z], [c, yc - LOW, z], 0.9, 0.9, IRON, 0.1);
        bar([a, ya - 0.8, z], [m, ym - LOW, z], 0.6, 0.6, IRON);
        bar([m, ym - LOW, z], [c, yc - 0.8, z], 0.6, 0.6, IRON);
        /* The edge of the road, and the rail over it. */
        bar([a, ya - 0.5, Z + j * (ROAD + 0.2)], [c, yc - 0.5, Z + j * (ROAD + 0.2)], 0.6, 1.4, PALE);
        bar([a, ya + 1.5, Z + j * ROAD], [c, yc + 1.5, Z + j * ROAD], 0.45, 0.35, PALE);
      }
      /* Flat bracing across the bottom, which is what is seen from the water. */
      bar([a, ya - LOW, Z - ROAD], [m, ym - LOW, Z + ROAD], 0.5, 0.5, IRON);
      bar([m, ym - LOW, Z + ROAD], [c, yc - LOW, Z - ROAD], 0.5, 0.5, IRON);
    }
    /* A beam across under the road at every joint, long enough to reach the hangers. */
    for (let x = -last; x <= last + 1; x += PANEL) bar([x, road(x) - 1.3, Z - CABLE - 0.4], [x, road(x) - 1.3, Z + CABLE + 0.4], 0.6, 0.9, IRON);
    for (const s of SIDES) for (const n of [2.5, 7.5, 12.5, 20.5, 26.5]) for (const j of SIDES) lamp(s * n * PANEL, road(n * PANEL) + 0.1, Z + j * (ROAD - 0.7), 4.6, IRON);

    for (const s of SIDES) {
      const X = s * TOWER;

      /* ---------- A tower. ---------- */

      /* The footing: three steps of stone with pointed ends that part the current. */
      for (const [top, w, d, tone] of [[-3.4, 17, 25, STONE - 0.2], [-0.6, 15, 24, STONE], [3, 13, 23, STONE + 0.1]] as const) {
        post(X, Z, BED, top, w, d, tone);
        for (const j of SIDES) b.box(sub(WORLD, X, 0, Z + j * (d / 2), Math.PI / 4), 0, (BED + top) / 2, 0, w * 0.5, top - BED - 0.03, w * 0.5, tone, 0, 0, 0);
      }
      put(X, 3.3, Z, 13.8, 0.7, 23.8, PALE);

      /* Two legs that step in as they rise. Each has a band of pale stone at every step, and raised ribs up all four faces. */
      const tiers = [[3.6, 32, 9.6, 6], [32, 63, 8.8, 5.6], [63, 101, 7.8, 5.2], [101, 132, 7, 4.8]] as const;
      for (const j of SIDES) {
        const z = Z + j * 9.4;
        for (const [y0, y1, w, d] of tiers) {
          post(X, z, y0, y1, w, d, SHAFT);
          put(X, y1 - 0.5, z, w + 1, 1, d + 1, BAND);
          /* Corner piers, which leave a long sunk panel in the middle of every face. */
          for (const a of SIDES) for (const c of SIDES) post(X + a * (w / 2 - 0.7), z + c * (d / 2 - 0.6), y0, y1 - 1, 2, 1.8, SHAFT + 0.4);
          post(X, z, y0 + 5, y1 - 4.5, w + 0.12, 1.1, DARK - 0.4);
          /* The panel that faces along the river has the stair behind it, so its slit is lit here and there. */
          post(X, z, y0 + 5, y1 - 4.5, 1.5, d + 0.12, DARK - 0.4, 0.5, 2, 0.3 + y0 * 0.01 + j * 0.1);
        }
      }

      /* Under the road the legs are held by crossed iron braces with a strut between them. */
      for (const i of SIDES) {
        const x = X + i * 2.6;
        for (const [lo, hi] of [[5, 28], [31, 53]] as const) {
          bar([x, lo, Z - 6.6], [x, hi, Z + 6.6], 0.9, 0.9, IRON);
          bar([x - 0.05, lo, Z + 6.6], [x - 0.05, hi, Z - 6.6], 0.9, 0.9, IRON);
          put(x, (lo + hi) / 2, Z, 1.5, 3, 3, IRON + 0.3);
        }
        bar([x, 29.5, Z - 6.8], [x, 29.5, Z + 6.8], 1.2, 1.8, IRON);
      }
      bar([X, 54.4, Z - 6.8], [X, 54.4, Z + 6.8], 7, 2.2, STONE);

      /* Over the road: a great arch the traffic goes through, then an open bay with a cross in it, then a smaller arch under the crown. */
      const across = (y: number): Frame => sub(WORLD, X, y, Z, Math.PI / 2);
      arch(across(80), 6.7, 13, 5.4, STONE);
      put(X, 93.6, Z, 6.6, 1.2, 13.6, PALE);
      for (const i of SIDES) {
        bar([X + i * 1.6, 94.6, Z - 6.8], [X + i * 1.6, 112, Z + 6.8], 0.9, 0.9, IRON);
        bar([X + i * 1.6 - 0.05, 94.6, Z + 6.8], [X + i * 1.6 - 0.05, 112, Z - 6.8], 0.9, 0.9, IRON);
        put(X + i * 1.6, 103.3, Z, 1.5, 3, 3, IRON + 0.3);
      }
      bar([X, 112.4, Z - 7], [X, 112.4, Z + 7], 5.4, 1.4, PALE);
      arch(across(115), 6.9, 17, 4.8, STONE);

      /* The crown: a heavy ledge on blocks, the houses the cables run through, and a lantern room with a spire. */
      put(X, 132.7, Z, 9, 1.5, 25.6, PALE);
      for (const i of SIDES) for (let k = -3; k <= 3; k++) put(X + i * 3.9, 131.3, Z + k * 3.8, 1.2, 1.4, 1.4, STONE + 0.2);
      put(X, 134.2, Z, 7.6, 1.6, 24, STONE);
      for (const j of SIDES) {
        const z = Z + j * 9.4;
        post(X, z, 135, 139.4, 6.4, 5.2, STONE + 0.1);
        put(X, 139.8, z, 7.4, 0.9, 6.2, PALE);
        post(X, z, 140.2, 142.4, 4.4, 3.8, STONE);
        post(X, z, 142.4, 143, 5, 4.4, PALE);
      }
      post(X, Z, 135, 137, 6, 7.4, STONE);
      post(X, Z, 136.2, 141.6, 4.6, 5.4, STONE, 1, 2, 0.4);
      for (const i of SIDES) for (const j of SIDES) post(X + i * 2.3, Z + j * 2.7, 136.8, 141.9, 0.9, 0.9, PALE);
      put(X, 142.2, Z, 6.2, 0.9, 7, PALE);
      post(X, Z, 142.6, 144.4, 4.2, 4.8, STONE);
      post(X, Z, 144.4, 146, 2.6, 3, STONE);
      post(X, Z, 146, 155, 0.8, 0.8, IRON);

      /* ---------- The way up through the bank, on tall arches. ---------- */

      const PITCH = 16.8;
      const spring = 46.6;
      const first = 133.6;
      /* A broad pier where the iron ends and the stone begins. The trusses rest on it. */
      post(s * 130.6, Z, BED, 56, 6.4, 13.4, STONE - 0.05);
      put(s * 130.6, 55.8, Z, 7.2, 1, 14.2, PALE);
      for (const j of SIDES) for (const [y0, y1] of [[6, 23], [31, 51]] as const) post(s * 130.6, Z + j * 3.1, y0, y1, 6.52, 2.6, DARK - 0.4);
      for (let k = 0; k < 3; k++) {
        const [out, next] = [first + k * PITCH, first + (k + 1) * PITCH];
        const x = s * out;
        /* A slim pier that is wider at the bottom, with a rib up each narrow side. */
        post(x, Z, BED, 4, 6.4, 15, STONE - 0.1);
        put(x, 4.3, Z, 6.8, 0.7, 15.4, PALE);
        post(x, Z, 4.4, 27, 4.8, 13.2, STONE);
        put(x, 27, Z, 5.4, 0.9, 13.9, PALE);
        post(x, Z, 27.4, 57, 3.6, 12, STONE);
        for (const j of SIDES) post(x, Z + j * 6.2, 4.6, 57, 1.8, 1.6, STONE + 0.25);
        post(x, Z, 7, 24, 4.92, 4, DARK - 0.4);
        put(x, spring - 0.3, Z, 4.6, 0.9, 13.4, PALE);
        /* The arch to the next pier, and the road over it between two stone walls. */
        arch(sub(WORLD, x + s * (PITCH / 2), spring, Z), 6.6, road(out + PITCH / 2) - 1.2 - spring, 11.6, STONE, 9, 1.3, 3);
        const [a, c] = [s * (k ? out : last), s * next];
        bar([a, road(a) - 0.5, Z], [c, road(c) - 0.5, Z], ROAD * 2, 1, DARK);
        for (const j of SIDES) {
          bar([a, road(a) + 0.2, Z + j * (ROAD + 0.1)], [c, road(c) + 0.2, Z + j * (ROAD + 0.1)], 1, 2.6, STONE + 0.1);
          bar([a, road(a) + 1.7, Z + j * (ROAD + 0.1)], [c, road(c) + 1.7, Z + j * (ROAD + 0.1)], 1.4, 0.5, PALE);
        }
      }
      /* The last arch lands on the wall of the hall. */
      post(s * 183.7, Z, 7, spring, 1.8, 12.4, STONE + 0.1);
      put(s * 183.6, spring - 0.3, Z, 2.4, 0.9, 13.4, PALE);

      /* ---------- The hall at the end. It holds the cables down, and the road goes in at its upper floor. ---------- */

      const H = s * 200;
      post(H, Z, BED, 7, 33, 21, STONE - 0.15);
      post(H, Z, 7, 57, 31, 18.6, STONE);
      for (const j of SIDES) {
        for (let k = 0; k < 4; k++) {
          const x = H + (k - 1.5) * 7.2;
          /* A tall window in each bay, with a stone arch over it and a heavy sill. */
          post(x, Z + j * 9.2, 14.4, 40, 4.8, 0.7, STONE, 0.35, 1, 0.2 + k * 0.17);
          arch(sub(WORLD, x, 40, Z + j * 9.2), 2.2, 5, 0.6, STONE + 0.1, j > 0 ? 5 : 3, 0.9, 0);
          put(x, 40.8, Z + j * 9.2, 3.8, 1.8, 0.6, DARK - 0.4);
          put(x, 13.6, Z + j * 9.4, 5.6, 0.9, 1.2, PALE);
        }
        for (let k = 0; k < 5; k++) {
          const x = H + (k - 2) * 7.2;
          post(x, Z + j * 9.5, 7.6, 52.8, 1.9, 1.6, STONE + 0.25);
        }
        put(H, 53.4, Z + j * 9.6, 31.8, 1.4, 1.2, PALE);
      }
      put(H, 57.4, Z, 33, 1.2, 20.6, PALE);
      /* The stone blocks the cables go down into. */
      for (const j of SIDES) {
        post(s * 187.2, Z + j * CABLE, 58, 62.6, 5.4, 2.5, STONE + 0.1);
        put(s * 187.2, 62.9, Z + j * CABLE, 6, 0.7, 3, PALE);
      }
      /* Two turrets with the gate between them, and the light of the hall behind it. */
      const G = s * 193;
      for (const j of SIDES) {
        const z = Z + j * 8;
        post(G, z, 58, 80, 4.4, 4.2, STONE + 0.05);
        put(G, 69, z, 5, 0.8, 4.8, PALE);
        put(G, 80.4, z, 5.6, 1, 5.4, PALE);
        post(G, z, 60.8, 67, 4.52, 1.4, DARK, 1, 2, 0.1);
        post(G, z, 71, 78, 4.52, 1.4, DARK, 1, 2, 0.7);
        for (let k = 0; k < 4; k++) post(G, z, 80.8 + k * 1.7, 82.6 + k * 1.7, 4 - k, 3.8 - k, STONE - 0.1);
      }
      arch(sub(WORLD, G, 66, Z, Math.PI / 2), 5.7, 12, 3, STONE, 11, 1.1);
      put(G, 78.4, Z, 4, 1, 12, PALE);
      put(s * 196.4, 64.6, Z, 2, 12, 11.6, DARK, 1, 3, 0.9);
      /* The hall's upper floor and its pitched roof, with a glazed ridge and a stepped gable at each end. */
      post(s * 205.5, Z, 58, 70.8, 19.2, 14.4, STONE, 0.6, 1, 0.6);
      put(s * 205.5, 71.7, Z, 20.6, 1.9, 15.6, PALE);
      for (const j of SIDES) b.box({ ...WORLD, ...rolled(j * 0.62), o: new THREE.Vector3(s * 205.5, 75.4, Z + j * 4.3) }, 0, 0, 0, 20.4, 0.7, 10.6, DARK, 0, 0, 0);
      for (const i of SIDES) for (let k = 0; k < 4; k++) post(s * 205.5 + i * 10.4, Z, k ? 72.7 + k * 1.9 : 70.8, 74.6 + k * 1.9, 1, 17 - k * 5, STONE + 0.1);
      put(s * 205.5, 78.4, Z, 16, 2.3, 1.8, DARK, 1, 3, 0.4);
      put(s * 205.5, 79.7, Z, 17, 0.4, 2.8, PALE);
    }
  };

  /** Two directions turned about the world's x, for a pitched roof. */
  const rolled = (a: number) => ({ y: new THREE.Vector3(0, Math.cos(a), Math.sin(a)), z: new THREE.Vector3(0, -Math.sin(a), Math.cos(a)) });

  /* ================ The new bridge, at z -412. ================ */

  const young = () => {
    const Z = -412;
    const [WHITE, SHADE, STEEL] = [1.75, 1.0, 0.55];
    /** The road is dark, like the one on the old bridge. The pale edges draw its curve, and the seams between its pieces do not show. */
    const TAR = -0.1;
    const HALF = 7.4;
    /** How many stays each needle has over the river, and over the bank. */
    const [MAIN, SIDE] = [7, 6];
    /** Each needle leans away from the river as it rises. */
    const lean = (y: number) => TOWER + 0.075 * y;

    /** The middle of the road at a distance out. Past the last pier it swings aside and narrows, to meet the ramp. */
    const TURN = 166;
    const ramp = { x: 200, r: 11 };
    const ease = (out: number) => {
      const t = Math.min(1, Math.max(0, (out - TURN) / (ramp.x - TURN)));
      return t * t * (3 - 2 * t);
    };
    const height = (out: number) => (out < TOWER ? 63 + 3.5 * (1 - (out / TOWER) ** 2) : 63 - 0.05 * (out - TOWER));
    const half = (x: number) => HALF - 3.9 * ease(Math.abs(x));
    const middle = (x: number): Spot => [x, height(Math.abs(x)), Z - ramp.r * ease(Math.abs(x))];
    /** A spot on the edge of the road, square to the way it runs. */
    const edge = (x: number, j: number, up: number, more = 0): Spot => {
      const [a, c] = [middle(x - 0.5), middle(x + 0.5)];
      const [dx, dz] = [c[0] - a[0], c[2] - a[2]];
      const by = (j * (half(x) + more)) / Math.hypot(dx, dz);
      const m = middle(x);
      return [m[0] - dz * by, m[1] + up, m[2] + dx * by];
    };

    /* The deck, a thin blade: the road, a slim box under it, a lit edge, and a wind screen. */
    const xs = Array.from({ length: 19 }, (_, k) => ((k - 9) * TOWER) / 9);
    for (const s of SIDES) {
      for (let k = 1; k <= 5; k++) xs.push(s * (TOWER + (k * (TURN - TOWER)) / 5));
      for (let k = 1; k <= 7; k++) xs.push(s * (TURN + (k * (ramp.x - TURN)) / 7));
    }
    xs.sort((a, c) => a - c);
    for (let k = 0; k + 1 < xs.length; k++) {
      const [a, c] = [xs[k]!, xs[k + 1]!];
      const [p, q] = [middle(a), middle(c)];
      const w = half(a) + half(c);
      const bank = Math.abs(a + c) > TURN * 2;
      const [n, m] = [[p[0], p[1] - 1.7, p[2]], [q[0], q[1] - 1.7, q[2]]] as [Spot, Spot];
      bar([p[0], p[1] - 0.4, p[2]], [q[0], q[1] - 0.4, q[2]], w + 0.5, 0.8, TAR, bank ? 0.8 : 0);
      bar(n, m, w * 0.6, 1.8, SHADE - 0.1, 0.1);
      for (const j of SIDES) {
        strip(edge(a, j, -0.45, 0.35), edge(c, j, -0.45, 0.35), 1.7, 0.7, WHITE, 1);
        /* A low wind screen stands on the edge. */
        if (!bank) strip(edge(a, j, 0.8, 0.2), edge(c, j, 0.8, 0.2), 0.9, 0.3, SHADE, 0);
      }
      if (bank) continue;
      /* A rib under each joint, from edge to edge, and a mast light on alternate sides. There are none near the needles, because from the start of the ride the sun sets right behind the left one. */
      bar(edge(a, -1, -1.2, -0.4), edge(a, 1, -1.2, -0.4), 0.6, 1, SHADE);
      const mid = Math.abs(a + c) / 2;
      if (mid > 36 && mid < 128) continue;
      const l = edge((a + c) / 2, k % 2 ? 1 : -1, 0, -0.8);
      put(l[0], l[1] + 2.7, l[2], 0.5, 5.4, 0.5, SHADE);
      put(l[0], l[1] + 6.4, l[2], 0.9, 2.4, 0.9, SHADE, 1, 3, 0.2);
    }

    for (const s of SIDES) {
      /* ---------- A needle. Two legs rise out of one foot, open round the road, and close over it into one blade. ---------- */

      const at = (y: number, z: number, dx = 0): Spot => [s * (lean(y) + dx), y, Z + z];
      /* The foot, a low hull with a sharp bow at each end. */
      for (const [top, w, d] of [[-3.6, 15, 20], [-0.8, 12, 18]] as const) {
        post(s * TOWER, Z, BED, top, w, d, top < -2 ? SHADE - 0.2 : SHADE + 0.2);
        for (const j of SIDES) b.box(sub(WORLD, s * TOWER, 0, Z + j * (d / 2), Math.PI / 4), 0, (BED + top) / 2, 0, w * 0.68, top - BED - 0.03, w * 0.68, top < -2 ? SHADE - 0.2 : SHADE + 0.2, 0, 0, 0);
      }
      put(s * TOWER, -0.6, Z, 12.6, 0.5, 18.6, WHITE);
      for (const j of SIDES) {
        const line: [number, number, number][] = [[-1, 4.6, 6.6], [30, 8, 5.8], [60, 10.6, 5], [84, 6.8, 4.6], [108, 2, 4.2]];
        for (let k = 0; k + 1 < line.length; k++) {
          const [[y0, z0, w0], [y1, z1]] = [line[k]!, line[k + 1]!];
          leg(at(y0, j * z0), at(y1, j * z1), w0, 3.2, WHITE - 0.25, 0.5);
          /* A fin along the outer edge, and a dark joint down the face. */
          leg(at(y0, j * (z0 + 1.5)), at(y1, j * (z1 + 1.5)), w0 * 0.4, 1.4, WHITE + 0.15, 0.5);
          leg(at(y0, j * (z0 - 0.2)), at(y1, j * (z1 - 0.2)), w0 + 0.12, 0.7, STEEL - 0.2);
        }
      }
      bar(at(57.6, -10), at(57.6, 10), 5, 3, WHITE - 0.25);
      bar(at(28, -7.6), at(28, 7.6), 3.4, 1.8, WHITE - 0.25);
      bar(at(96, -4.2), at(96, 4.2), 3, 1.6, WHITE - 0.25);
      /* The blade the stays are held in, thinner toward the top, with a line of light up each side. */
      for (const [y0, y1, w, d] of [[104, 121, 4.8, 5], [121, 136, 4, 4], [136, 149, 3.2, 3]] as const) {
        bar(at(y0, 0), at(y1, 0), d, w, WHITE - 0.1, 0.2);
        bar(at(y0 + 0.4, 0), at(y1 - 0.6, 0), 1.3, w + 1.2, WHITE + 0.15);
        const f = tilt(WORLD, s * lean((y0 + y1) / 2), (y0 + y1) / 2, Z, -s * Math.atan(0.075));
        b.box(f, 0, 0, 0, 1.6, y1 - y0 - 2, d + 0.5, WHITE, 1, 3, 0.5);
        put(s * lean(y1), y1, Z, w + 0.8, 0.7, d + 0.8, WHITE + 0.2);
      }
      bar(at(149, 0), at(158, 0), 1.6, 1.6, WHITE - 0.1);
      bar(at(158, 0), at(170, 0), 0.6, 0.6, STEEL);
      put(s * lean(158), 158.6, Z, 1.2, 2.2, 1.2, WHITE, 1, 3, 0.2);

      /* ---------- The stays: one fan in one plane, from the blade to the middle of the road. ---------- */

      /* Seen from the start of the ride the sun sets behind the left needle, so the stays are few and far apart. Two planes of them drew a tangle across it. */
      for (let k = 0; k < MAIN; k++) {
        const [x, y] = [s * (54 - k * 8), 118 + k * 4.6];
        bar(at(y, 0, -1.4), [x, middle(x)[1] + 0.2, Z], 0.55, 0.55, WHITE);
        put(x, middle(x)[1] + 0.5, Z, 1.8, 1, 1.2, SHADE);
      }
      for (let k = 0; k < SIDE; k++) {
        const [x, y] = [s * (128 + k * 7), 118 + k * 5.4];
        bar(at(y, 0, 1.4), [x, middle(x)[1] + 0.2, Z], 0.55, 0.55, WHITE);
        put(x, middle(x)[1] + 0.5, Z, 1.8, 1, 1.2, SHADE);
      }

      /* ---------- Piers on the bank. Each is one stem that opens into two arms under the deck. ---------- */

      for (const out of [134, 150, 166]) {
        const x = s * out;
        const y = height(out) - 2.6;
        post(x, Z, BED, -1.6, 9, 11, SHADE - 0.1);
        post(x, Z, -1.6, 34, 3, 5, WHITE - 0.25);
        put(x, 16, Z, 3.12, 30, 0.9, STEEL - 0.2);
        for (const j of SIDES) {
          bar([x, 32, Z + j * 1], [x, y, Z + j * 5.4], 3, 2.6, WHITE - 0.25);
          put(x, y - 0.2, Z + j * 5.2, 3.6, 1, 3, SHADE);
        }
        bar([x, y - 5, Z - 4.4], [x, y - 5, Z + 4.4], 1.2, 1.2, SHADE);
      }

      /* ---------- The corkscrew down to the street, wound round a glass lift tower. ---------- */

      const C = s * ramp.x;
      /* It goes round three and three quarter times, so it comes off heading along the quay, clear of the street that climbs the bank. The quay is at -4 on both sides. */
      const [STEPS, TURNS, QUAY] = [64, 3.75, -4];
      const step = (TURNS * Math.PI * 2) / STEPS;
      const top = height(ramp.x);
      const low = QUAY + 0.1;
      const turn = (k: number, r: number, up = 0): Spot => {
        const a = -Math.PI / 2 + k * step;
        return [C + s * Math.cos(a) * r, top + ((low - top) * k) / STEPS + up, Z + Math.sin(a) * r];
      };
      /** Half the width of the road, and how far a wall stands from its middle. */
      const [WIDE, WALL] = [3.5, 3.4];
      for (let k = 0; k < STEPS; k++) {
        /* The road is two lanes of flat pieces. Each lane has the slope of its own radius, so one piece meets the next with no lip. Each piece is as long as its outer edge needs. */
        for (const j of SIDES) {
          const r = ramp.r + (j * WIDE) / 2;
          bar(turn(k, r, -0.5), turn(k + 1, r, -0.5), WIDE, 1, TAR, WIDE * Math.tan(step / 2));
          strip(turn(k, ramp.r + j * WALL, 0.2), turn(k + 1, ramp.r + j * WALL, 0.2), 2.2, 0.5, WHITE, 0, 0.5 * Math.tan(step / 2));
        }
        /* An arm from the lift tower holds up every sixth piece. */
        if (k % 6 === 2 && turn(k, ramp.r)[1] > 8) bar(turn(k + 0.5, 3.4, -3.6), turn(k + 0.5, 13.6, -1.5), 1.1, 1.3, WHITE - 0.25);
      }
      /* The road runs out onto the quay between two pale posts. */
      const foot = turn(STEPS, ramp.r);
      put(foot[0], low - 0.5, Z - 4.4, WIDE * 2, 1, 9, TAR);
      for (const j of SIDES) post(foot[0] + j * WALL, Z - 0.5, QUAY - 0.5, 0.2, 1.1, 1.3, WHITE);
      for (let k = 0; k < 4; k++) b.box(sub(WORLD, C, 0, Z, (k * Math.PI) / 4), 0, (BED + 66) / 2, 0, 7.6, 66 - BED - k * 0.05, 3.15, SHADE, 0.45, 2, 0.3 + k * 0.1);
      for (let k = 0; k < 4; k++) b.box(sub(WORLD, C, 0, Z, (k * Math.PI) / 4), 0, 66.6 - k * 0.03, 0, 9, 1.2, 3.8, WHITE, 0, 0, 0);
      post(C, Z, 67, 70, 3, 3, SHADE);
      post(C, Z, 70, 79, 0.5, 0.5, STEEL);
    }
  };

  old();
  young();
}
