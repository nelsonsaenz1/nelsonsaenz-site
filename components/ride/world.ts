import * as THREE from "three";
import { along, center, ringAt, RINGS, stops } from "@/lib/ride";
import { BANNER } from "./signs";
import { type Block, Build, FLAT, frame, mix, point, Sheets, sub } from "./kit";
import { board, CREAM, INK, plane, type Lamp, type Mover, type Plane, type Site } from "./parts";
import { start } from "./places/start";
import { cinch } from "./places/cinch";
import { metaortho } from "./places/metaortho";
import { dumbo } from "./places/dumbo";
import { glacwell } from "./places/glacwell";
import { wired } from "./places/wired";
import { kingCompany } from "./places/kingco";
import { pier } from "./places/pier";
import { shoreA } from "./life/shore-a";
import { shoreB } from "./life/shore-b";
import { shoreC } from "./life/shore-c";
import { shoreD } from "./life/shore-d";
import { harbor } from "./life/harbor";
import { air } from "./life/air";

/**
 * The world the rail goes through. Each stop is a place, and each place stands
 * for something true: the desk and the 29 slabs of code are Cinch, the 28 lamps
 * are MetaOrtho's 28 biomarkers, the street is Dumbo, where the agent work
 * happens, and so on. Between the places and the far city is the shore, and on
 * the water and in the air are things that move.
 * Every piece is one file under `places/` or `life/`, and this file only puts
 * them together. The parts they share are in `parts.ts`. The far city is in
 * `towers.ts`. How to add to any of it is in `README.md` beside this file.
 * Each place uses its own level's four colors plus cream and ink. Brick, steel
 * and ice are tints of those, never a new hue.
 */

export { CREAM, G, INK, WARM, type Plane } from "./parts";
export { GATE } from "./places/kingco";

/** What one piece came to: how many boxes, and what went wrong if it could not be built. */
export type Tally = { name: string; boxes: number; error?: string };

/** The side of the squares of ground each piece is cut into, for drawing. */
const SQUARE = 56;

/** What some places hand back for the scene to move: the train on the bridge, the robots at the shop. */
type Extras = { train?: ReturnType<typeof dumbo>; robots?: ReturnType<typeof glacwell> };

/** Every piece, in the order it is built. The last entry is whether the piece is near enough to the rail to stand between the camera and a sign. */
const PIECES: [name: string, make: (s: Site, x: Extras) => void, hides: boolean][] = [
  ["start", (s) => start(s), true],
  ["cinch", (s) => cinch(s.solid, s.glow, s.screens, s.planes), true],
  ["metaortho", (s) => metaortho(s.solid, s.lamps, s.glow), true],
  ["dumbo", (s, x) => void (x.train = dumbo(s.solid, s.glow, s.planes)), true],
  ["glacwell", (s, x) => void (x.robots = glacwell(s.solid, s.glow, s.planes)), true],
  ["wired", (s) => wired(s), true],
  ["kingco", (s) => kingCompany(s.solid, s.planes, s.glow), true],
  ["pier", (s) => pier(s.solid, s.glow), true],
  ["shore-a", (s) => shoreA(s), false],
  ["shore-b", (s) => shoreB(s), false],
  ["shore-c", (s) => shoreC(s), false],
  ["shore-d", (s) => shoreD(s), false],
  ["harbor", (s) => harbor(s), false],
  ["air", (s) => air(s), false],
];

/** What the pieces write into together: the code screens, where the signs go, and the lamps that are counted. */
type Shared = { screens: Sheets; planes: Record<string, Plane>; lamps: Lamp[]; extras: Extras };
const shared = (): Shared => ({ screens: new Sheets(), planes: {}, lamps: [], extras: {} });

/** Builds one piece. One that fails to build leaves a gap, not a blank page. */
function raise(name: string, make: (s: Site, x: Extras) => void, to: Shared) {
  const solid = new Build(name);
  const glow = new Build(name);
  const movers: Mover[] = [];
  const site: Site = {
    solid,
    glow,
    screens: to.screens,
    planes: to.planes,
    lamps: to.lamps,
    mover: (shape, where) => {
      const m = { solid: new Build(`${name}:mover`), glow: new Build(`${name}:mover`), where };
      shape(m.solid, m.glow);
      movers.push(m);
    },
  };
  let error: string | undefined;
  try {
    make(site, to.extras);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    console.error(`The place "${name}" could not be built: ${error}`);
  }
  return { solid, glow, movers, error };
}

function build() {
  const to = shared();
  const movers: Mover[] = [];
  /* Each piece is cut into squares of ground, each its own mesh, so the squares out of sight are not drawn. `glow` meshes are always lit and cast no shadow. */
  const parts: { key: string; geometry: THREE.BufferGeometry; glow: boolean }[] = [];
  const blocks: Build["blocks"] = [];
  const tally: Tally[] = [];
  let boxes = 0;
  for (const [name, make, hides] of PIECES) {
    const { solid, glow, movers: mine, error } = raise(name, make, to);
    solid.chunks(SQUARE).forEach((geometry, i) => parts.push({ key: `${name}:${i}`, geometry, glow: false }));
    glow.chunks(SQUARE).forEach((geometry, i) => parts.push({ key: `${name}:glow:${i}`, geometry, glow: true }));
    movers.push(...mine);
    if (hides) blocks.push(...solid.blocks, ...glow.blocks);
    const n = solid.count + glow.count + mine.reduce((sum, m) => sum + m.solid.count + m.glow.count, 0);
    boxes += n;
    tally.push({ name, boxes: n, error });
  }
  /* A mover's boxes are joined into its own two meshes, which are carried along its path. */
  const moving = movers.map((m) => ({ where: m.where, shape: { solid: m.solid.geometry(), glow: m.glow.geometry() } }));
  return { parts, screens: to.screens.geometry(), blocks, planes: to.planes, lamps: to.lamps, movers: moving, train: to.extras.train, robots: to.extras.robots, boxes, tally };
}

/**
 * One piece on its own, for showing a place away from the ride: its lit mesh,
 * its glowing mesh, its code screens, the lamps it counts, and the box it fits
 * in. Nothing else of the world is built.
 */
export function piece(name: string) {
  const entry = PIECES.find((p) => p[0] === name);
  if (!entry) throw new Error(`There is no piece called "${name}".`);
  const to = shared();
  const { solid, glow } = raise(name, entry[1], to);
  const lit = solid.geometry();
  lit.computeBoundingBox();
  return { solid: lit, glow: glow.geometry(), screens: to.screens.geometry(), lamps: to.lamps, box: lit.boundingBox!.clone() };
}

let made: ReturnType<typeof build> | null = null;
/** Everything that stands still, built once. */
export const world = () => (made ??= build());

/**
 * The sign boards beside the rail, and where every sign lies. A phone sees a
 * narrow slice of the world, so on a tall screen the boards stand closer to the
 * rail and a little smaller.
 */
function stand(tall: boolean) {
  const solid = new Build();
  const planes: Record<string, Plane> = { ...world().planes };
  const lamps: Lamp[] = [];
  const cables: { from: THREE.Vector3; to: THREE.Vector3 }[] = [];
  /* The small boards are too thin to count as walls, but a far sign must still wait behind a near one. */
  const blocks: Block[] = [];
  const k = tall ? 0.62 : 1;

  /* Cinch: a roadside billboard with three lamps over it. */
  const a = stops[1]!;
  /* On a phone it stands low enough to clear the header's buttons. */
  const cf = tall ? frame(along(1, 20), 4.0, 5.3, 0.25) : frame(along(1, 15.5), 7.4, 4, 0.5);
  const kc = tall ? 0.5 : 0.7;
  board(solid, cf, 5 * kc, 5 * kc, INK, mix(a.deep, a.horizon, 0.4));
  planes.cinch = plane(sub(cf, 0, 0, 0.04), 4.4 * kc, 4.4 * kc);
  for (const x of [-1.5, 0, 1.5]) {
    solid.box(cf, x * kc, 2.5 * kc + 0.45, -0.35, 0.1, 0.1, 1.3, INK);
    solid.box(cf, x * kc, 2.5 * kc + 0.5, -1, 0.5, 0.08, 0.5, INK);
    lamps.push({ at: point(cf, x * kc, 2.5 * kc + 0.32, -1), u: 0 });
  }

  /* MetaOrtho: the board at the head of the pier. */
  const m = stops[2]!;
  const mf = tall ? frame(along(2, 24), 3.4, 4.2, 0.25) : frame(along(2, 19), 7.6, 3.2, 0.42);
  board(solid, mf, 7.2 * k, 4.1 * k, INK, mix(m.deep, m.horizon, 0.3));
  planes.metaortho = plane(sub(mf, 0, 0, 0.04), 6.6 * k, 3.5 * k);

  /* Between the pier and the street: a wide billboard for a picture of my own. It is built only when there is a picture to put on it. */
  if (BANNER) {
    const d = stops[3]!;
    const bf = tall ? frame(along(3, -14), -4.6, 5.2, 0.3) : frame(along(3, -15), -12.5, 3.4, 0.5);
    board(solid, bf, 12.6 * k, 3.6 * k, INK, mix(d.deep, d.horizon, 0.3));
    planes.banner = plane(sub(bf, 0, 0, 0.04), 12 * k, 3 * k, along(3, -80));
  }

  /* Integrations: a post beside each hoop with the service's sign on it, and a cable from the post to the hoop. */
  const w = stops[5]!;
  const post = mix(w.deep, w.horizon, 0.45);
  for (let i = 0; i < RINGS; i++) {
    /* On a wide screen the camera rides left of the rail with the card under it, and a post on that side would pass close enough to fill a third of the picture. So there every post stands to the right, in two rows: the near row as before, and every other one further out and higher, seen through the gaps. On a phone they stand on both sides. */
    const back = !tall && i % 2 === 1;
    const s = tall && i % 2 ? -1 : 1;
    /* Every second post in a row stands taller, so the signs fan out and do not hide each other. */
    const f = frame(ringAt(i), s * (tall ? 1.75 : back ? 4.3 : 2.35), (tall ? 1.4 : back ? 1.3 : 0.6) + ((i >> 1) % 2) * 1.25, s * (back ? 0.34 : 0.22));
    solid.box(f, 0, 0, 0.16, 1.46, 1.46, 0.1, post);
    blocks.push({ c: point(f, 0, 0, 0.13), axes: [f.x.clone(), f.y.clone(), f.z.clone()], half: [0.73, 0.73, 0.08], reach: 1.04 });
    solid.box(f, 0, 0, 0.1, 1.3, 1.3, 0.1, CREAM, FLAT);
    for (const e of [-1, 1]) solid.box(f, 0, e * 0.76, 0.14, 1.56, 0.06, 0.16, post);
    solid.pile(f, 0, 0.28, 0.14, 0.14, -0.7, post);
    /* The socket the cable leaves from, and the collar where it meets the hoop. */
    solid.box(f, 0, -0.9, 0.28, 0.3, 0.2, 0.2, INK);
    solid.box(frame(ringAt(i)), s * 1.25, 0, 0, 0.22, 0.3, 0.22, post);
    planes[`ring-${i}`] = plane(sub(f, 0, 0, 0.04), 1.1, 1.1, center(5) - 0.09);
    cables.push({ from: point(f, 0, -0.95, 0.28), to: point(frame(ringAt(i)), s * 1.22, 0, 0) });
  }

  /* The last sign stands on the pier past the buffer stop. */
  const e = stops[7]!;
  const gf = tall ? frame(along(7, 8.5), -2.5, 3.5, -0.24) : frame(along(7, 6.5), 3.1, 2.8, 0.3);
  board(solid, gf, 2.4, 2.4, INK, mix(e.deep, e.horizon, 0.1));
  planes.github = plane(sub(gf, 0, 0, 0.04), 1.9, 1.9, center(7) - 0.1);

  return { solid: solid.geometry(), planes, lamps, cables, blocks };
}

const stands: Partial<Record<"tall" | "wide", ReturnType<typeof stand>>> = {};
export const boards = (tall: boolean) => (stands[tall ? "tall" : "wide"] ??= stand(tall));
