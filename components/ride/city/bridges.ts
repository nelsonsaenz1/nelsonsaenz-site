import * as THREE from "three";
import { WATER } from "@/lib/ride";
import { sub, tilt, type Frame } from "../kit";
import type { District } from "./kit";

/**
 * The great bridges. Two of them cross the whole river from bank to bank, high
 * over the rail, so the marble rides under both.
 *
 * The first, at z -140, is the old one. It is a suspension bridge with stone
 * towers, iron trusses, a string of lamps on each cable, a cable car line down the
 * middle of the road, and a stone hall at each end that the cars run into. The
 * second, at z -412, is the new one: two thin needles that lean away from each
 * other, a fan of straight stays from each, a line of light along the deck, and a
 * corkscrew ramp down to the street.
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
  /**
   * A low wall from one spot to another. It may run downhill, but its ends stay
   * upright, so the next piece meets it along one line. The shader sets glass in a
   * ribbon at a fixed height up a wall, so to make one thin unbroken line of light
   * the wall is measured as 7 long and `glass` tall, whatever its real size. With
   * `every`, the line is broken into short lamps, one to that many units.
   */
  const strip = (p: Spot, q: Spot, tall: number, thick: number, tone: number, glass = 0, over = 0, every = 0) => {
    const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)];
    const x = c.clone().sub(a);
    const long = x.length() + over;
    x.normalize();
    const z = new THREE.Vector3().crossVectors(x, WORLD.y).normalize();
    const y = WORLD.y.clone();
    const o = a.add(c).multiplyScalar(0.5);
    const run = every ? 2.4 * Math.round(long / every) : 7;
    if (glass) b.box({ o, x: x.multiplyScalar(long / run), y: y.multiplyScalar(tall / glass), z }, 0, 0, 0, run, glass, thick, tone, 1, every ? 1 : 3, 0.5);
    else b.box({ o, x, y, z }, 0, 0, 0, long, tall, thick, tone, 0, 0, 0);
  };

  /** Glass with a light in it, any size, given by its foot. The lowest third is the dark holder, and the rest is lit. */
  const light = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number, style = 3) => {
    const k = h / 2.45;
    b.box({ ...f, y: f.y.clone().multiplyScalar(k) }, x, y / k + 2.45 / 2, z, w, 2.45, d, tone, 1, style, 0.2);
  };
  /**
   * Tall panes of lit glass side by side, any size, given by the middle. The wall
   * shows between them as mullions. `ends` is how many panes the two narrow sides
   * have. The box is measured as very low, so no floor line crosses the glass.
   */
  const glass = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number, panes: number, ends = 0, lit = 1, seed = 0.5) => {
    const [mw, mh, md] = [2.4 * panes, 0.5, ends ? 2.4 * ends : 0.3];
    const g = sub(f, x, y, z);
    b.box({ o: g.o, x: f.x.clone().multiplyScalar(w / mw), y: f.y.clone().multiplyScalar(h / mh), z: f.z.clone().multiplyScalar(d / md) }, 0, 0, 0, mw, mh, md, tone, lit, 2, seed);
  };
  /** A flat piece of road with no thickness, given by one corner and the two corners next to it. Pieces of one tone may lie over each other and no seam shows. */
  const sheet = (corner: Spot, p: Spot, q: Spot, tone: number) => {
    const [c, a, e] = [new THREE.Vector3(...corner), new THREE.Vector3(...p), new THREE.Vector3(...q)];
    const o = a.clone().add(e).multiplyScalar(0.5);
    const [x, z] = [a.sub(c), e.sub(c)];
    const [w, d] = [x.length(), z.length()];
    const y = new THREE.Vector3().crossVectors(z, x).normalize();
    if (y.y < 0) y.negate();
    b.box({ o, x: x.divideScalar(w), y, z: z.divideScalar(d) }, 0, 0, 0, w, 0, d, tone, 0, 0, 0);
  };
  /** A lamp post: a slim post, a narrow lantern and a thin cap. */
  const lamp = (x: number, y: number, z: number, tall: number, tone: number) => {
    put(x, y + tall / 2, z, 0.18, tall, 0.18, tone);
    light(WORLD, x, y + tall - 0.1, z, 0.5, 1.05, 0.5, tone);
    put(x, y + tall + 0.99, z, 0.7, 0.1, 0.7, tone + 0.2);
  };
  /** A lantern hung under a deck. It has no bottom, so from the water you look up into the light. */
  const hung = (x: number, y: number, z: number) => {
    put(x, y - 0.4, z, 0.14, 0.8, 0.14, 0.6);
    light(WORLD, x, y - 1.8, z, 0.95, 1.1, 0.95, 0.6);
  };
  /** A patch lying on the road at a spot, with x along it. `up` gives the height of the road. */
  const on = (up: (x: number) => number, x: number, z: number) => tilt(WORLD, x, up(x), z, Math.atan((up(x + 0.5) - up(x - 0.5))));
  /** A car with its lights on, 4 long. `way` is 1 when it drives toward +x. The wheels stand a little proud of the body, and the cabin is dark glass under a thin roof. */
  const car = (f: Frame, way: number, tone: number) => {
    for (const i of SIDES) b.box(f, i * 1.28, 0.34, 0, 0.7, 0.68, 1.9, -0.45, 0, 0, 0);
    b.box(f, 0, 0.62, 0, 4.1, 0.64, 1.8, tone, 0, 0, 0);
    b.box(f, -way * 0.32, 1.17, 0, 2.2, 0.48, 1.5, -0.35, 0, 0, 0);
    b.box(f, -way * 0.4, 1.18, 0, 0.14, 0.47, 1.56, tone, 0, 0, 0);
    b.box(f, -way * 0.4, 1.45, 0, 1.7, 0.09, 1.52, tone + 0.2, 0, 0, 0);
    for (const j of SIDES) glass(sub(f, way * 2.05, 0.74, j * 0.66, Math.PI / 2), 0, 0, 0, 0.42, 0.17, 0.08, tone, 1);
  };
  /** The height at `x` on a line that runs straight from node to node, the way the deck is built. What stands on the deck uses it, so nothing floats. */
  const straight = (nodes: number[], up: (x: number) => number) => (x: number) => {
    let k = 0;
    while (k + 2 < nodes.length && x > nodes[k + 1]!) k++;
    const [a, c] = [nodes[k]!, nodes[k + 1]!];
    return up(a) + ((up(c) - up(a)) * (x - a)) / (c - a);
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
    /** The ground on both banks. */
    const QUAY = -4;

    /** The road rises to the middle of the river. It is laid in eight long pieces, and the joints at the towers are where the slope changes. */
    const curve = (x: number) => (Math.abs(x) < TOWER ? 62 + 3 * (1 - (x / TOWER) ** 2) : 62 - 0.04 * (Math.abs(x) - TOWER));
    const last = 21 * PANEL;
    const NODES = [-21, -17, -11, -5, 0, 5, 11, 17, 21].map((n) => n * PANEL);
    const road = straight([-220, ...NODES, 220], curve);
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
      const line = [...Array.from({ length: 27 }, (_, k) => -TOWER + (k * TOWER) / 13)];
      for (const s of SIDES) {
        for (let k = 0; k < 8; k++) {
          const [a, c] = [0, 1].map((n) => s * (TOWER + ((END - TOWER) * (k + n)) / 8));
          bar([a!, cable(a!), Z + j * CABLE], [c!, cable(c!), Z + j * CABLE], 1, 1, PALE, 0.25);
        }
      }
      for (let k = 0; k + 1 < line.length; k++) bar([line[k]!, cable(line[k]!), Z + j * CABLE], [line[k + 1]!, cable(line[k + 1]!), Z + j * CABLE], 1, 1, PALE, 0.25);
    }

    /* The hangers, thin as rope, and a light on every third one. */
    const hangers: number[] = [];
    for (let k = -16; k <= 16; k++) hangers.push(k * PANEL);
    for (const s of SIDES) for (let k = 1; k * PANEL < 72; k++) hangers.push(s * (TOWER + k * PANEL));
    for (const x of hangers) {
      const n = Math.round((Math.abs(x) > TOWER ? Math.abs(x) - TOWER : x) / PANEL);
      for (const j of SIDES) {
        post(x, Z + j * CABLE, road(x) - 0.6, cable(x), 0.2, 0.2, PALE);
        if (n % 3 === 0) light(WORLD, x, cable(x) + 0.3, Z + j * CABLE, 0.62, 1.3, 0.62, PALE);
      }
    }

    /* The deck over the water: the road, the two trusses under its edges, and the beams that join them. */
    for (let k = 0; k + 1 < NODES.length; k++) {
      const [a, c] = [NODES[k]!, NODES[k + 1]!];
      const [ya, yc] = [road(a), road(c)];
      bar([a, ya - 0.5, Z], [c, yc - 0.5, Z], ROAD * 2, 1, DARK - 0.3);
      for (const j of SIDES) {
        const z = Z + j * (ROAD - 0.1);
        bar([a, ya - LOW, z], [c, yc - LOW, z], 0.8, 0.8, IRON, 0.1);
        /* The girder along the edge of the road. */
        bar([a, ya - 0.5, Z + j * (ROAD + 0.2)], [c, yc - 0.5, Z + j * (ROAD + 0.2)], 0.6, 1.4, PALE);
        /* Two thin rails run from hanger to hanger and stop at the legs of the towers. */
        const [p, q] = [a, c].map((x) => (Math.abs(Math.abs(x) - TOWER) < 1 ? Math.sign(x) * (TOWER + (Math.abs(a + c) / 2 > TOWER ? 4 : -4)) : x)) as [number, number];
        for (const up of [0.75, 1.4]) bar([p, road(p) + up, Z + j * (CABLE - 0.16)], [q, road(q) + up, Z + j * (CABLE - 0.16)], 0.12, 0.16, PALE);
      }
    }
    for (let k = -21; k < 21; k++) {
      const [a, c] = [k * PANEL, (k + 1) * PANEL];
      const flip = k % 2 ? 1 : -1;
      const [ta, tc] = flip > 0 ? [0.8, LOW] : [LOW, 0.8];
      for (const j of SIDES) bar([a, road(a) - ta, Z + j * (ROAD - 0.1)], [c, road(c) - tc, Z + j * (ROAD - 0.1)], 0.42, 0.5, IRON + 0.4);
      /* Flat bracing across the bottom, which is what is seen from the water. */
      bar([a, road(a) - LOW, Z - flip * ROAD], [c, road(c) - LOW, Z + flip * ROAD], 0.36, 0.36, IRON + 0.9);
    }
    /* A beam across under the road at every joint, long enough to reach the hangers. */
    for (let k = -21; k <= 21; k++) bar([k * PANEL, road(k * PANEL) - 1.3, Z - CABLE - 0.4], [k * PANEL, road(k * PANEL) - 1.3, Z + CABLE + 0.4], 0.42, 0.9, IRON + 0.5);
    /* Lanterns hang down the middle, from the spots where the flat bracing crosses the line of the bridge. */
    for (let k = -13.5; k <= 14; k += 4.5) hung(k * PANEL, road(k * PANEL) - LOW - 0.1, Z);

    /* On the road: two tracks for the cable cars down the middle, between low kerbs, and a lane for cars on each side. */
    const rails = [[-184, -last], ...NODES.slice(1).map((c, k) => [NODES[k]!, c]), [last, 184]] as [number, number][];
    for (const [a, c] of rails) {
      const run = (z: number, w: number, up: number, tone: number) => bar([a, road(a) + up / 2, Z + z], [c, road(c) + up / 2, Z + z], w, up, tone);
      for (const j of SIDES) {
        for (const z of [0.7, 2.1]) run(j * z, 0.13, 0.12, 2.6);
        run(j * 2.95, 0.3, 0.26, PALE);
      }
    }
    /* Two cable cars pass each other. They take their pull from under the road, so there is no wire over them. */
    for (const [x, j] of [[-38, 1], [52, -1]] as const) {
      const f = on(road, x, Z + j * 1.4);
      /* Four pairs of wheels under a dark frame. */
      b.box(f, 0, 0.62, 0, 10.4, 0.3, 1.5, -0.4, 0, 0, 0);
      for (const w of [-4.4, -2.9, 2.9, 4.4]) b.box(f, w, 0.42, 0, 0.84, 0.84, 1.78, -0.45, 0, 0, 0);
      /* The floor runs the whole length. The saloon stands in the middle of it, and there is an open platform at each end. */
      b.box(f, 0, 0.94, 0, 12.3, 0.22, 2.3, PALE + 0.3, 0, 0, 0);
      b.box(f, 0, 1.5, 0, 8.2, 0.96, 2.2, PALE, 0, 0, 0);
      glass(f, 0, 2.62, 0, 8.1, 1.3, 2.1, STONE, 9, 3);
      for (const i of SIDES) {
        /* A door in the end wall, the dash at the front, two posts that hold the roof, and one lamp. */
        glass(sub(f, i * 4.1, 2.05, 0, Math.PI / 2), 0, 0, 0, 1.1, 1.9, 0.1, STONE - 0.4, 1);
        b.box(f, i * 6.08, 1.52, 0, 0.12, 0.96, 2.1, PALE, 0, 0, 0);
        for (const w of SIDES) b.box(f, i * 6.02, 2.18, w * 1.02, 0.13, 2.28, 0.13, PALE + 0.3, 0, 0, 0);
      }
      glass(sub(f, j * 6.18, 1.62, 0, Math.PI / 2), 0, 0, 0, 0.62, 0.36, 0.1, PALE, 1);
      b.box(f, 0, 3.4, 0, 12.8, 0.2, 2.5, PALE + 0.4, 0, 0, 0);
      glass(f, 0, 3.72, 0, 8, 0.4, 1.3, STONE, 9, 2);
      b.box(f, 0, 3.98, 0, 8.6, 0.13, 1.6, PALE, 0, 0, 0);
    }
    for (const [x, j, tone] of [[-63, 1, 1.4], [74, -1, 1.2]] as const) car(on(road, x, Z + j * 4.7), j, tone);
    for (const s of SIDES) for (const j of SIDES) {
      for (const n of [2, 7, 12]) lamp(s * n * PANEL, road(n * PANEL), Z + j * (ROAD - 0.35), 4.6, IRON);
      /* On the bank the lamps stand on the stone wall, over the first pier and the last. */
      for (const k of [0, 2]) lamp(s * (133.6 + k * 16.8), road(133.6 + k * 16.8) + 1.9, Z + j * (ROAD + 0.1), 2.7, IRON);
    }

    for (const s of SIDES) {
      const X = s * TOWER;

      /* ---------- A tower. ---------- */

      /* The footing: three steps of stone with pointed ends that part the current. */
      for (const [top, w, d, tone] of [[-3.4, 17, 25, STONE - 0.2], [-0.6, 15, 24, STONE], [3, 13, 23, STONE + 0.1]] as const) {
        post(X, Z, BED, top, w, d, tone);
        for (const j of SIDES) b.box(sub(WORLD, X, 0, Z + j * (d / 2), Math.PI / 4), 0, (BED + top) / 2, 0, w * 0.5, top - BED - 0.03, w * 0.5, tone, 0, 0, 0);
      }
      put(X, 3.3, Z, 13.8, 0.7, 23.8, PALE);
      /* A lamp on each bow of the footing, for the boats. */
      for (const j of SIDES) lamp(X, 2.9, Z + j * 14, 2.6, IRON);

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
      arch(across(80), 6.7, 13, 5.4, STONE, 11, 1.3, 3);
      put(X, 93.6, Z, 6.6, 1.2, 13.6, PALE);
      for (const i of SIDES) {
        bar([X + i * 1.6, 94.6, Z - 6.8], [X + i * 1.6, 112, Z + 6.8], 0.9, 0.9, IRON);
        bar([X + i * 1.6 - 0.05, 94.6, Z + 6.8], [X + i * 1.6 - 0.05, 112, Z - 6.8], 0.9, 0.9, IRON);
        put(X + i * 1.6, 103.3, Z, 1.5, 3, 3, IRON + 0.3);
      }
      bar([X, 112.4, Z - 7], [X, 112.4, Z + 7], 5.4, 1.4, PALE);
      arch(across(115), 6.9, 17, 4.8, STONE, 11, 1.3, 3);

      /* The crown: a heavy ledge on blocks, the houses the cables run through, and a lantern room with a spire. */
      put(X, 132.7, Z, 9, 1.5, 25.6, PALE);
      for (const i of SIDES) for (let k = -2; k <= 2; k++) put(X + i * 3.9, 131.3, Z + k * 5.4, 1.2, 1.4, 1.4, STONE + 0.2);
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
        /* A lantern on each face of the pier lights the ground between the arches. */
        for (const j of SIDES) {
          light(WORLD, x + j * 2.8, 7.5, Z, 0.9, 1.5, 0.9, IRON);
        }
        /* The arch to the next pier, and the road over it between two stone walls. */
        arch(sub(WORLD, x + s * (PITCH / 2), spring, Z), 6.6, road(out + PITCH / 2) - 1.2 - spring, 11.6, STONE, 9, 1.3, 3);
        const [a, c] = [s * (k ? out : last), s * next];
        bar([a, road(a) - 0.5, Z], [c, road(c) - 0.5, Z], ROAD * 2, 1, DARK - 0.3);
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
        const [SILL, SPRING, R] = [14, 45.6, 1.8];
        for (let k = 0; k < 4; k++) {
          const x = H + (k - 1.5) * 7.2;
          /* One tall window to a bay: a single sheet of lit glass with two stone mullions, carried up into a round arch. The ring of stones covers the corners of the glass. */
          glass(WORLD, x, (SILL + SPRING + R - 0.12) / 2, Z + j * 9.2, 4, SPRING + R - 0.12 - SILL, 0.5, STONE + 0.1, 3, 0, 1, 0.2 + k * 0.17);
          arch(sub(WORLD, x, SPRING, Z + j * 9.36), R, 5, -0.06, STONE + 0.15, j > 0 ? 7 : 5, 0.7, 0);
        }
        for (let k = 0; k < 5; k++) {
          const x = H + (k - 2) * 7.2;
          post(x, Z + j * 9.5, 7.6, 52.8, 1.9, 1.6, STONE + 0.25);
          /* Behind each pier, the stone that frames the windows on both sides of it. */
          post(x, Z + j * 9.45, SILL, SPRING, k % 4 ? 3.6 : 3.2, 0.7, STONE + 0.1);
        }
        /* One sill and three transoms run through all four windows. The top one is where the arches start. */
        put(H, SILL - 0.3, Z + j * 9.6, 30.4, 0.7, 1.3, PALE);
        for (const y of [24, 35, SPRING]) put(H, y, Z + j * 9.4, 31.2, y === SPRING ? 0.6 : 0.34, y === SPRING ? 1.3 : 0.5, STONE + 0.3);
        put(H, 53.4, Z + j * 9.6, 31.8, 1.4, 1.2, PALE);
        /* The street door: tall lit glass between two stone jambs, under a hood, with a step. */
        light(WORLD, H, QUAY - 1.4, Z + j * 10.5, 3.6, 7.4, 0.3, DARK);
        for (const i of [-1, 0, 1]) post(H + i * 1.9, Z + j * 10.6, QUAY - 0.4, 2, i ? 0.7 : 0.16, 0.7, i ? PALE : DARK);
        put(H, 2.3, Z + j * 11, 6, 0.6, 1.8, PALE);
        put(H, QUAY + 0.15, Z + j * 11.4, 6.4, 0.5, 2.4, PALE);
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
        for (let k = 0; k < 2; k++) post(G, z, 80.8 + k * 2.6, 83.5 + k * 2.6, 3.8 - k * 1.8, 3.6 - k * 1.7, STONE - 0.1);
      }
      arch(sub(WORLD, G, 66, Z, Math.PI / 2), 5.7, 12, 3, STONE, 11, 1.1, 3);
      put(G, 78.4, Z, 4, 1, 12, PALE);
      /* The doors the cable cars go in by: lit glass over dark panels, held in thin bars. */
      light(WORLD, s * 196.4, 56.4, Z, 2, 15.4, 6.9, DARK);
      for (const j of SIDES) light(WORLD, s * 196.5, 56.4, Z + j * 4.6, 2, 15.4, 2.4, DARK);
      for (const z of [-3.4, -1.7, 0, 1.7, 3.4]) post(s * 195.3, Z + z, 58.2, 72, z ? 0.24 : 0.34, z ? 0.24 : 0.5, STONE);
      for (const y of [61.4, 65.6]) put(s * 195.3, y, Z, 0.3, 0.3, 11.4, STONE);
      /* The hall's upper floor and its pitched roof, with a glazed ridge and a stepped gable at each end. */
      glass(WORLD, s * 205.5, 64.4, Z, 19.2, 12.8, 14.4, STONE, 8, 6, 1, 0.6);
      for (const y of [59, 66.4]) put(s * 205.5, y, Z, 19.5, y < 60 ? 2.4 : 0.4, 14.7, STONE + 0.2);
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
    const [WHITE, SHADE, STEEL, SLOT] = [1.75, 1.0, 0.55, 0.1];
    /** The road is dark, like the one on the old bridge. The pale edges draw its curve, and the seams between its pieces do not show. */
    const TAR = -0.1;
    /** The deck over the river, near the color of the evening sky behind it. */
    const MIST = 3;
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
    /** The deck is laid in straight pieces: ten over the river, one over each quay, and short ones round the bend. */
    const SPAN = Array.from({ length: 11 }, (_, k) => ((k - 5) * TOWER) / 5);
    const rise = straight(SPAN, (x) => 63 + 3.5 * (1 - (x / TOWER) ** 2));
    const height = (out: number) => (out < TOWER ? rise(out) : 63 - 0.05 * (out - TOWER));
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
    const xs = [...SPAN];
    for (const s of SIDES) {
      xs.push(s * TURN);
      for (let k = 1; k <= 7; k++) xs.push(s * (TURN + (k * (ramp.x - TURN)) / 7));
    }
    xs.sort((a, c) => a - c);
    for (let k = 0; k + 1 < xs.length; k++) {
      const [a, c] = [xs[k]!, xs[k + 1]!];
      const [p, q] = [middle(a), middle(c)];
      const w = half(a) + half(c);
      const out = Math.abs(a + c) / 2;
      const under = (p0: Spot, up: number): Spot => [p0[0], p0[1] + up, p0[2]];
      if (out < TOWER) {
        /* Over the river the deck is a thin pale blade close to the color of the sky, with a row of small lamps along its edge. The first picture of the ride looks at it across the sun, so it must stay quiet. */
        sheet(edge(a, -1, 0, 0.2), edge(a, 1, 0, 0.2), edge(c, -1, 0, 0.2), TAR);
        bar(under(p, -0.4), under(q, -0.4), w + 0.4, 0.7, MIST);
        bar(under(p, -1.3), under(q, -1.3), w * 0.46, 1.1, MIST, 0.1);
        for (const j of SIDES) strip(edge(a, j, -0.3, 0.35), edge(c, j, -0.3, 0.35), 1.1, 0.5, MIST, 3.9, 0, 2);
      } else {
        /* On the bank and round the bend the edge is a wall with one line of light. It is the same wall that goes down the corkscrew. */
        const more = (x: number) => 0.35 - 0.45 * ease(Math.abs(x));
        if (out < TURN) bar(under(p, -0.4), under(q, -0.4), w + 0.5, 0.8, TAR);
        else {
          /* The road narrows toward the ramp. Two flat pieces share all four corners, the near two and the far two. */
          const [n, f] = Math.abs(a) < Math.abs(c) ? [a, c] : [c, a];
          sheet(edge(f, -1, 0, more(f)), edge(f, 1, 0, more(f)), edge(n, -1, 0, more(n)), TAR);
          sheet(edge(f, 1, 0, more(f)), edge(n, 1, 0, more(n)), edge(n, -1, 0, more(n)), TAR);
        }
        bar(under(p, -1.9), under(q, -1.9), w * 0.44, 2.2, SHADE - 0.1, 0.1);
        for (const j of SIDES) strip(edge(a, j, 0.05, more(a)), edge(c, j, 0.05, more(c)), 2, 0.4, WHITE, 3.9, out < TURN ? 0 : 0.05);
      }
      /* A kerb down the middle of the road holds the feet of the stays. */
      if (out < TURN) bar(under(p, 0.12), under(q, 0.12), 1.3, 0.3, SHADE + 0.2);
    }
    const deck = (x: number) => height(Math.abs(x));
    /* Under the deck a rib runs from edge to edge. On the bank two struts carry it back to the box. A lantern hangs under every second one. */
    for (let k = -11; k <= 11; k++) {
      const x = k * 14.6;
      const y = deck(x);
      const [low, tone] = Math.abs(x) < TOWER ? [1.7, MIST - 0.3] : [2.8, SHADE];
      bar([x, y - 0.9, Z - 7.3], [x, y - 0.9, Z + 7.3], 0.4, 0.5, tone);
      if (tone === SHADE) for (const j of SIDES) bar([x, y - low, Z + j * 3], [x, y - 1, Z + j * 7], 0.36, 0.36, tone + 0.3);
      if (k % 2 && Math.abs(k) < 9) hung(x, y - low - 0.1, Z);
      /* The dashes between the lanes. */
      if (k % 2 === 0) for (const j of SIDES) b.box(on(deck, x + 5, Z + j * 4), 0, 0.03, 0, 6, 0.06, 0.2, 2.8, 0, 0, 0);
    }
    /* Mast lights, each with an arm that reaches over the road. There are none near the needles, because from the start of the ride the sun sets right behind the left one. */
    for (const out of [17, 150]) for (const s of SIDES) for (const j of SIDES) {
      const [x, y] = [s * out, height(out)];
      put(x, y + 3, Z + j * 7.2, 0.16, 6, 0.16, SHADE);
      put(x, y + 6.02, Z + j * 6.4, 0.1, 0.1, 1.7, SHADE);
      /* The head: a thin dark hood with a slip of light under it. The box lies on its side, because a box here has no underside. */
      put(x, y + 6, Z + j * 5.7, 0.42, 0.14, 1.1, TAR);
      glass({ o: new THREE.Vector3(x, y + 5.9, Z + j * 5.7), x: WORLD.x, y: WORLD.z, z: WORLD.y }, 0, 0, 0, 0.4, 0.95, 0.06, TAR, 1);
    }
    for (const [x, z, tone] of [[-118, 2.4, 1.4], [12, 5.6, 1.1], [-66, -5.6, 1.7], [3, -5.6, 1.3]] as const) car(on(deck, x, Z + z), Math.sign(z), tone);
    /* A painter's cradle hangs under the box on four rods, with a rail round it and a lamp left on. */
    {
      const [x, y] = [-58, deck(-58) - 8.2];
      for (const i of SIDES) for (const j of SIDES) post(x + i * 2.6, Z + j * 1.4, y, y + 6.4, 0.12, 0.12, SHADE);
      put(x, y, Z, 5.8, 0.3, 3.4, SHADE + 0.2);
      for (const j of SIDES) put(x, y + 1.3, Z + j * 1.5, 5.6, 0.14, 0.14, WHITE);
      hung(x, y + 6.3, Z);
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
      for (const j of SIDES) lamp(s * TOWER, -0.9, Z + j * 13, 3, SHADE);
      for (const j of SIDES) {
        const line: [number, number, number][] = [[-1, 4.6, 6.6], [30, 8, 5.8], [60, 10.6, 5], [84, 6.8, 4.6], [108, 2, 4.2]];
        for (let k = 0; k + 1 < line.length; k++) {
          const [[y0, z0, w0], [y1, z1]] = [line[k]!, line[k + 1]!];
          leg(at(y0, j * z0), at(y1, j * z1), w0, 3.2, WHITE - 0.25, 0.5);
          /* A fin along the outer edge. */
          leg(at(y0, j * (z0 + 1.5)), at(y1, j * (z1 + 1.5)), w0 * 0.4, 1.4, WHITE + 0.15, 0.5);
          if (k > 2) continue;
          /* A dark slot down the faces along the river, and one down the face toward the road. */
          leg(at(y0, j * z0), at(y1, j * z1), w0 + 0.16, 0.8, SLOT, 0.3);
          leg(at(y0, j * z0), at(y1, j * z1), 1.1, 3.34, SLOT, 0.3);
          if (j < 0) continue;
          /* A caged ladder beside the slot on the river side. Its rungs are the walls between unlit windows. */
          const [g, h] = [new THREE.Vector3(...at(y0, j * (z0 - 1), -w0 / 2 - 0.14)), new THREE.Vector3(...at(y1, j * (z1 - 1), -w0 / 2 - 0.14))];
          const y = h.clone().sub(g);
          const rungs = Math.round(y.length() / 0.8);
          b.box({ o: g.add(h).multiplyScalar(0.5), x: WORLD.x, y: y.divideScalar(rungs * 3.2), z: WORLD.z.clone().multiplyScalar(0.7 / 2.4) }, 0, 0, 0, 0.2, rungs * 3.2, 2.4, WHITE + 0.5, 0, 1, 0.3);
        }
        /* The joints between one pour of concrete and the next. */
        for (const y of [10, 20, 40, 50, 72]) {
          const k = line.findIndex((l) => l[0] > y) - 1;
          const [[y0, z0, w0], [y1, z1]] = [line[k]!, line[k + 1]!];
          put(s * lean(y), y, Z + j * (z0 + ((z1 - z0) * (y - y0)) / (y1 - y0) + 0.33), w0 + 0.42, 0.4, 4.4, WHITE - 0.7);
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
        /* The slot of light stands further out than the ledge, so nothing breaks it. */
        glass(f, 0, 0, 0, 0.85, y1 - y0 + 0.4, d + 0.7, WHITE, 1);
        put(s * lean(y1), y1, Z, w + 0.8, 0.5, d + 0.4, WHITE + 0.2);
      }
      bar(at(149, 0), at(158, 0), 1.6, 1.6, WHITE - 0.1);
      bar(at(158, 0), at(170, 0), 0.6, 0.6, STEEL);
      put(s * lean(158), 158.6, Z, 1.2, 2.2, 1.2, WHITE, 1, 3, 0.2);

      /* ---------- The stays: one fan in one plane, from the blade to the middle of the road. ---------- */

      /* Seen from the start of the ride the sun sets behind the left needle, so the stays are few and far apart. Two planes of them drew a tangle across it. */
      /* Each stay goes into the blade through a steel collar. Its foot is held in the kerb. */
      const stay = (from: Spot, x: number) => {
        const y = middle(x)[1] + 0.2;
        const n = 3.4 / Math.hypot(from[0] - x, from[1] - y);
        bar(from, [x, y, Z], 0.36, 0.36, WHITE);
        bar(from, [from[0] + (x - from[0]) * n, from[1] + (y - from[1]) * n, Z], 0.84, 0.84, SHADE);
      };
      for (let k = 0; k < MAIN; k++) {
        const [x, y] = [s * (54 - k * 8), 118 + k * 4.6];
        stay(at(y, 0, -1.4), x);
      }
      for (let k = 0; k < SIDE; k++) {
        const [x, y] = [s * (128 + k * 7), 118 + k * 5.4];
        stay(at(y, 0, 1.4), x);
      }

      /* ---------- Piers on the bank. Each is one stem that opens into two arms under the deck. ---------- */

      for (const out of [134, 166]) {
        const x = s * out;
        const y = height(out) - 2.6;
        post(x, Z, BED, -1.6, 9, 11, SHADE - 0.1);
        post(x, Z, -1.6, 34, 3, 5, WHITE - 0.25);
        /* A slot down the broad faces and a raised rib down the narrow ones, with a joint at every pour. */
        put(x, 16, Z, 3.12, 30, 0.9, SLOT);
        post(x, Z, -1.6, 33.8, 1.9, 5.5, WHITE);
        for (const at of [7, 15.5, 24]) put(x, at, Z, 3.4, 0.4, 5.8, WHITE - 0.7);
        put(x, 33, Z, 3.6, 1, 6, SHADE);
        const arm = (t: number, j: number): Spot => [x, 32 + (y - 32) * t, Z + j * (1 + 4.4 * t)];
        for (const j of SIDES) {
          bar(arm(0, j), arm(1, j), 3, 2.6, WHITE - 0.25);
          bar(arm(0.06, j), arm(0.97, j), 3.14, 0.7, SLOT);
          for (const t of [0.52]) put(x, arm(t, j)[1], arm(t, j)[2], 3.4, 0.4, 3.4, WHITE - 0.7);
          /* The pad on top of the arm, and the steel bearing between it and the deck. */
          put(x, y - 0.2, Z + j * 5.2, 3.6, 1, 3, SHADE);
          put(x, y + 1, Z + j * 5.2, 1.7, 1.8, 1.7, SLOT);
        }
        bar([x, y - 5, Z - 4.4], [x, y - 5, Z + 4.4], 1.2, 1.2, SHADE);
        hung(x, y - 5.6, Z);
      }

      /* ---------- The corkscrew down to the street, wound round a glass lift tower. ---------- */

      const C = s * ramp.x;
      /* It goes round two and three quarter times, so it comes off heading along the quay, clear of the street that climbs the bank. The quay is at -4 on both sides. */
      const [STEPS, TURNS, QUAY] = [40, 2.75, -4];
      const step = (TURNS * Math.PI * 2) / STEPS;
      const top = height(ramp.x);
      const low = QUAY + 0.17;
      const turn = (k: number, r: number, up = 0): Spot => {
        const a = -Math.PI / 2 + k * step;
        return [C + s * Math.cos(a) * r, top + ((low - top) * k) / STEPS + up, Z + Math.sin(a) * r];
      };
      /** Half the width of the road, and how far a wall stands from its middle. */
      const [WIDE, WALL] = [3.5, 3.4];
      const [IN, OUT] = [ramp.r - WIDE, ramp.r + WIDE];
      for (let k = 0; k < STEPS; k++) {
        /* The road twists as it goes down, so each step is two flat pieces that share a slanting line. Every corner lies on the corner of the step before, and there is no gap and no lip. */
        sheet(turn(k, IN), turn(k, OUT), turn(k + 1, IN), TAR);
        sheet(turn(k + 1, OUT), turn(k + 1, IN), turn(k, OUT), TAR);
        /* The outer wall carries a line of light all the way down, on both its faces. The inner wall hangs lower and hides the underside of the road. */
        strip(turn(k, ramp.r + WALL, 0.05), turn(k + 1, ramp.r + WALL, 0.05), 2, 0.4, WHITE, 3.9, 0.08);
        strip(turn(k, ramp.r - WALL, -0.3), turn(k + 1, ramp.r - WALL, -0.3), 2.7, 0.4, WHITE, 0, 0.08);
        /* An arm from the lift tower holds up every sixth piece. */
        if (k % 6 === 2 && turn(k, ramp.r)[1] > 8) bar(turn(k + 0.5, 3.4, -4.4), turn(k + 0.5, 13.4, -1.7), 0.5, 0.7, WHITE - 0.25);
      }
      /* Where the lit wall of the deck becomes the dark inner wall of the ramp, a post stands on the joint. */
      const [jx, jy, jz] = turn(0, ramp.r - WALL);
      put(jx, jy + 0.15, jz, 0.7, 2.6, 0.7, WHITE + 0.3);
      /* The road runs out onto the quay in line with its last step, between two walls and a pair of gate posts with a lamp on each. The lane marks go with it. */
      const end = turn(STEPS, ramp.r);
      put(end[0], low - 0.5, Z - 5.5, WIDE * 2, 1, 11, TAR);
      for (const j of SIDES) {
        const x = end[0] - s * j * WALL;
        strip([x, low + 0.05, Z], [x, low + 0.05, Z - 4], 2, 0.4, WHITE, j > 0 ? 3.9 : 0);
        post(x, Z - 4.3, QUAY - 0.5, low + 1.6, 0.9, 0.9, WHITE);
        lamp(x, low + 1.7, Z - 4.3, 1, SHADE);
      }
      for (const n of [1, 4.6, 8.2]) put(end[0], low + 0.02, Z - n - 0.9, 0.2, 0.06, 2, 2.8);
      for (let k = 0; k < 4; k++) b.box(sub(WORLD, C, 0, Z, (k * Math.PI) / 4), 0, (BED + 66) / 2, 0, 7.6, 66 - BED - k * 0.05, 3.15, SHADE, 0.24, 2, 0.3 + k * 0.1);
      for (let k = 0; k < 4; k++) b.box(sub(WORLD, C, 0, Z, (k * Math.PI) / 4), 0, 66.6 - k * 0.03, 0, 9, 1.2, 3.8, WHITE, 0, 0, 0);
      /* The lift tower stands on a stone ring, and its door is on the side where the road runs out, clear of the walls. */
      for (let k = 0; k < 4; k++) b.box(sub(WORLD, C, 0, Z, (k * Math.PI) / 4), 0, (BED + QUAY + 1.1) / 2 - k * 0.02, 0, 9.4, QUAY + 1.1 - BED, 3.9, SHADE + 0.3, 0, 0, 0);
      post(C, Z - 4.2, QUAY - 0.5, 0.2, 2.8, 1.6, SHADE);
      light(WORLD, C, QUAY - 1, Z - 4.95, 1.9, 4.6, 0.24, TAR);
      put(C, 0.35, Z - 5.1, 3.6, 0.3, 3, WHITE);
      post(C, Z, 67, 70, 3, 3, SHADE);
      post(C, Z, 70, 79, 0.5, 0.5, STEEL);
    }
  };

  old();
  young();
}
