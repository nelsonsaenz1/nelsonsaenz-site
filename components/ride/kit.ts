import * as THREE from "three";
import { curve, LEN, UP, WATER } from "@/lib/ride";

/**
 * The building kit. Every place on the ride is made of plain boxes, and all the
 * boxes of one kind are joined into a single mesh colored per corner, so a whole
 * street costs one draw. The picture is drawn small, so boxes are all it needs.
 */

/** A level patch to build on. x runs to the right of the rail, y up, z along it. */
export type Frame = { o: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; z: THREE.Vector3 };

const turned = (x: THREE.Vector3, z: THREE.Vector3, turn: number) => {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return { x: x.clone().multiplyScalar(c).addScaledVector(z, -s), z: z.clone().multiplyScalar(c).addScaledVector(x, s) };
};

/** A patch at a place on the rail, moved out to the right and up, then turned to the right. Past 1 it carries straight on beyond the end of the rail. */
export function frame(u: number, out = 0, lift = 0, turn = 0): Frame {
  const c = Math.min(1, Math.max(0, u));
  const p = curve.getPointAt(c);
  const t = curve.getTangentAt(c);
  if (u > 1) p.addScaledVector(t, (u - 1) * LEN);
  const z = new THREE.Vector3(t.x, 0, t.z).normalize();
  const x = new THREE.Vector3(-z.z, 0, z.x);
  const o = p.addScaledVector(x, out).addScaledVector(UP, lift);
  return { o, y: UP.clone(), ...turned(x, z, turn) };
}

/** A patch placed inside another one. */
export function sub(f: Frame, dx: number, dy: number, dz: number, turn = 0): Frame {
  const o = f.o.clone().addScaledVector(f.x, dx).addScaledVector(f.y, dy).addScaledVector(f.z, dz);
  return { o, y: f.y, ...turned(f.x, f.z, turn) };
}

/** A point inside a patch. */
export const point = (f: Frame, dx: number, dy: number, dz: number) => f.o.clone().addScaledVector(f.x, dx).addScaledVector(f.y, dy).addScaledVector(f.z, dz);

const tones = new Map<string, THREE.Color>();
const tone = (hex: string) => {
  let c = tones.get(hex);
  if (!c) tones.set(hex, (c = new THREE.Color(hex)));
  return c;
};

/** A color partway between two others. Every place is tinted from its level's four colors this way. */
export const mix = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** A repeatable stream of numbers from 0 to 1, so a skyline comes out the same every time. */
export const dice = (seed: number) => {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
};

const PAIRS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

/** A box big enough to hide a sign: its middle, its three directions, and half its size along each. */
export type Block = { c: THREE.Vector3; axes: THREE.Vector3[]; half: number[]; reach: number };

const from = new THREE.Vector3();
const run = new THREE.Vector3();
/** Whether a box stands between two points. */
export function blocked(b: Block, a: THREE.Vector3, to: THREE.Vector3) {
  from.subVectors(a, b.c);
  run.subVectors(to, a);
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const o = from.dot(b.axes[i]!);
    const d = run.dot(b.axes[i]!);
    const h = b.half[i]!;
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(o) > h) return false;
      continue;
    }
    const n = (-h - o) / d;
    const f = (h - o) / d;
    t0 = Math.max(t0, Math.min(n, f));
    t1 = Math.min(t1, Math.max(n, f));
    if (t0 > t1) return false;
  }
  return true;
}

export class Build {
  /** The boxes in this build that are big enough to hide a sign. */
  blocks: Block[] = [];
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private uv: number[] = [];

  /** A box centered at a spot in a patch: w across, h up, d along. */
  box(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, d: number, color: string) {
    const c = tone(color);
    const axes = [f.x, f.y, f.z];
    const half = [w / 2, h / 2, d / 2];
    const mid = point(f, cx, cy, cz);
    if ([w, h, d].sort((p, q) => p - q)[1]! >= 1.5) this.blocks.push({ c: mid, axes: axes.map((a) => a.clone()), half, reach: Math.hypot(w, h, d) / 2 });
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      const e = (a + 2) % 3;
      for (const s of [-1, 1]) {
        const n = axes[a]!.clone().multiplyScalar(s);
        const q = PAIRS.map(([i, j]) => mid.clone().addScaledVector(axes[a]!, s * half[a]!).addScaledVector(axes[b]!, i * half[b]!).addScaledVector(axes[e]!, j * half[e]!));
        /* Wind each face so it shows from outside, whichever way the patch is turned. */
        const flip = ab.subVectors(q[1]!, q[0]!).cross(ac.subVectors(q[2]!, q[0]!)).dot(n) < 0;
        for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
          this.pos.push(q[k]!.x, q[k]!.y, q[k]!.z);
          this.nor.push(n.x, n.y, n.z);
          this.col.push(c.r, c.g, c.b);
          this.uv.push(PAIRS[k]![0] * 0.5 + 0.5, PAIRS[k]![1] * 0.5 + 0.5);
        }
      }
    }
  }

  /** A box whose top is at a height in the patch and whose foot stands in the water. */
  pile(f: Frame, cx: number, cz: number, w: number, d: number, top: number, color: string) {
    const h = f.o.y + top - (WATER - 0.8);
    this.box(f, cx, top - h / 2, cz, w, h, d, color);
  }

  /** A flat sheet facing back down the rail, w across and h up, with a number carried on every corner. */
  sheet(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, mark: number) {
    const q = PAIRS.map(([i, j]) => point(f, cx + (i * w) / 2, cy + (j * h) / 2, cz));
    for (const k of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(q[k]!.x, q[k]!.y, q[k]!.z);
      this.nor.push(-f.z.x, 0, -f.z.z);
      this.col.push(mark, w, h);
      this.uv.push(PAIRS[k]![0] * 0.5 + 0.5, PAIRS[k]![1] * 0.5 + 0.5);
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}
