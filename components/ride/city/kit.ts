import * as THREE from "three";
import { curve, WATER } from "@/lib/ride";
import { dice, point, type Frame } from "../kit";
import { SUN } from "../state";

/**
 * What the far city is built with. A tower is a few plain boxes, and the shader
 * in `City.tsx` draws the floors and windows on them, so there can be thousands.
 * These boxes take no shadow and have no brick or stone. For anything the rail
 * passes close to, use the box kit in `../kit.ts`.
 */

/** Boxes without bottoms. Each corner carries where it is on its wall, in units, so the shader can lay out floors and windows. */
export class Towers {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private info: number[] = [];
  private idx: number[] = [];
  private n = 0;
  count = 0;

  /** `tone` lightens the wall, `lit` is the share of windows with a light on, `style` is 0 for no windows and otherwise picks how they are set, `seed` tells one tower from the next. */
  box(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, d: number, tone: number, lit: number, style: number, seed: number) {
    const m = point(f, cx, cy, cz);
    const sides: [THREE.Vector3, THREE.Vector3, THREE.Vector3, number, number, number, number[]][] = [
      [f.x, f.z, f.y, w / 2, d / 2, h / 2, [1, -1]],
      [f.z, f.x, f.y, d / 2, w / 2, h / 2, [1, -1]],
      [f.y, f.x, f.z, h / 2, w / 2, d / 2, [1]],
    ];
    for (const [N, U, V, hn, hu, hv, signs] of sides) {
      for (const s of signs) {
        const base = this.n;
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
          this.pos.push(m.x + N.x * s * hn + U.x * i * hu + V.x * j * hv, m.y + N.y * s * hn + U.y * i * hu + V.y * j * hv, m.z + N.z * s * hn + U.z * i * hu + V.z * j * hv);
          this.nor.push(N.x * s, N.y * s, N.z * s);
          this.uv.push((i + 1) * hu, (j + 1) * hv);
          this.info.push(tone, lit, style, seed);
          this.n++;
        }
        this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    this.count++;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("info", new THREE.Float32BufferAttribute(this.info, 4));
    g.setIndex(this.idx);
    return g;
  }
}

/** A patch standing in the water at a spot on the map, turned by `yaw`. */
export const at = (x: number, z: number, yaw = 0): Frame => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { o: new THREE.Vector3(x, WATER - 1, z), x: new THREE.Vector3(c, 0, -s), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(s, 0, c) };
};


/** Where the rail ends. The city is laid out from here. */
export const END = curve.getPointAt(1);
/** The way to the sun, flat on the map. */
const AZ = new THREE.Vector2(SUN.x, SUN.z).normalize();
/** How far a spot is from the middle of the avenue that is left open from the end of the rail toward the sun, so the sun sets at the end of a street. Behind the end of the rail it is very far. */
export const street = (x: number, z: number) => {
  const dx = x - END.x;
  const dz = z - END.z;
  return dx * AZ.x + dz * AZ.y < 30 ? 1e9 : Math.abs(dx * AZ.y - dz * AZ.x);
};

/**
 * Ground that is spoken for: [x, z, radius, whose]. The downtown, the shores and
 * the old front leave these clear, and the piece named builds there.
 */
export const KEPT: [number, number, number, string][] = [
  /* Six landmarks: four downtown and one on each shore. */
  [0, -900, 42, "landmarks"],
  [-240, -820, 36, "landmarks"],
  [250, -850, 36, "landmarks"],
  [150, -700, 32, "landmarks"],
  [-210, -250, 30, "landmarks"],
  [230, -440, 30, "landmarks"],
  /* The port, on the right shore: three circles along the water's edge. */
  [175, -170, 52, "port"],
  [175, -250, 52, "port"],
  [175, -330, 52, "port"],
  /* Two great bridges cross the water, one over the MetaOrtho stop and one over the King & Company stop: a tower in the water each side, and the way up to the deck through the shore behind it. */
  ...[-140, -412].flatMap((z) => [-1, 1].flatMap((s) => [104, 150, 200].map((x): [number, number, number, string] => [s * x, z, 18, "bridges"]))),
];
/** Whether a spot is free to build on: off the avenue and off kept ground. */
export const open = (x: number, z: number, margin = 0) => street(x, z) >= 44 + margin && KEPT.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + margin);

/** What one district is handed: the mesh to add boxes to, and its own stream of numbers from 0 to 1, the same every time. */
export type District = { b: Towers; roll: () => number };
export const district = (b: Towers, seed: number): District => ({ b, roll: dice(seed) });

/** What stands on a roof: a parapet, and then a tank on legs, a plant room, or a mast. */
export function roof({ b, roll }: District, f: Frame, y: number, w: number, d: number, tone: number) {
  for (const s of [-1, 1]) {
    b.box(f, s * (w / 2 - 0.2), y + 0.5, 0, 0.4, 1, d, tone + 0.1, 0, 0, 0);
    b.box(f, 0, y + 0.5, s * (d / 2 - 0.2), w, 1, 0.4, tone + 0.1, 0, 0, 0);
  }
  const k = roll();
  if (k < 0.3) {
    const [x, z] = [(roll() - 0.5) * w * 0.4, (roll() - 0.5) * d * 0.4];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.box(f, x + i * 1.1, y + 1.4, z + j * 1.1, 0.24, 2.8, 0.24, tone - 0.2, 0, 0, 0);
    b.box(f, x, y + 4.4, z, 3.2, 3.4, 3.2, tone + 0.25, 0, 0, 0);
    b.box(f, x, y + 6.4, z, 2.2, 0.7, 2.2, tone + 0.05, 0, 0, 0);
  } else if (k < 0.62) {
    b.box(f, (roll() - 0.5) * w * 0.3, y + 1.6, (roll() - 0.5) * d * 0.3, w * 0.4, 3.2, d * 0.36, tone - 0.1, 0, 0, 0);
    b.box(f, w * 0.28, y + 0.9, -d * 0.26, 1.6, 1.8, 1.6, tone + 0.15, 0, 0, 0);
  } else if (k < 0.8) {
    b.box(f, 0, y + 1.2, 0, w * 0.3, 2.4, d * 0.3, tone, 0, 0, 0);
    b.box(f, 0, y + 2.4 + w * 0.5, 0, 0.5, w, 0.5, tone - 0.2, 0, 0, 0);
  }
}

/** A tower. Some are one shaft, some step back as they rise and end in a spire, and some stand on a wide base. */
export function tower(c: District, x: number, z: number, w: number, d: number, h: number) {
  const { b, roll } = c;
  const f = at(x, z, (roll() - 0.5) * 0.06);
  const tone = roll() * 0.8;
  const lit = 0.05 + roll() * roll() * 0.4;
  const style = 1 + Math.floor(roll() * 3);
  const seed = roll();
  const kind = roll();
  if (kind < 0.42 || h < 34) {
    b.box(f, 0, h / 2, 0, w, h, d, tone, lit, style, seed);
    roof(c, f, h, w, d, tone);
    return;
  }
  if (kind < 0.76) {
    /* Setbacks: each tier narrower than the one under it. */
    let [y, tw, td] = [0, w, d];
    const tiers = 2 + Math.floor(roll() * 3);
    for (let i = 0; i < tiers; i++) {
      const th = (h * (i === 0 ? 0.5 : 0.5 / (tiers - 1))) * (0.9 + roll() * 0.2);
      b.box(f, 0, y + th / 2, 0, tw, th, td, tone, lit, style, seed);
      b.box(f, 0, y + th + 0.3, 0, tw + 0.5, 0.6, td + 0.5, tone + 0.15, 0, 0, 0);
      y += th;
      tw *= 0.7;
      td *= 0.7;
    }
    if (roll() < 0.6) {
      b.box(f, 0, y + 2, 0, tw * 0.8, 4, td * 0.8, tone + 0.1, 0, 0, 0);
      b.box(f, 0, y + 4 + h * 0.07, 0, 0.7, h * 0.14, 0.7, tone - 0.2, 0, 0, 0);
    } else roof(c, f, y, tw / 0.7, td / 0.7, tone);
    return;
  }
  /* A base that fills the lot, and a slimmer shaft on it, set to one side. */
  const base = 8 + roll() * 10;
  b.box(f, 0, base / 2, 0, w, base, d, tone + 0.1, lit * 1.5, 3, seed);
  b.box(f, 0, base + 0.3, 0, w + 0.6, 0.6, d + 0.6, tone + 0.2, 0, 0, 0);
  const [tw, td] = [w * (0.5 + roll() * 0.2), d * (0.5 + roll() * 0.2)];
  const [ox, oz] = [(roll() - 0.5) * (w - tw), (roll() - 0.5) * (d - td)];
  b.box(f, ox, base + (h - base) / 2, oz, tw, h - base, td, tone, lit, style, seed + 0.3);
  /* A crown: a lit band under a dark cap. */
  b.box(f, ox, h + 1, oz, tw + 0.6, 2, td + 0.6, tone + 0.3, 0.9, 3, seed);
  b.box(f, ox, h + 2.4, oz, tw * 0.6, 0.8, td * 0.6, tone - 0.2, 0, 0, 0);
}
