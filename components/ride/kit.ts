import * as THREE from "three";
import { curve, LEN, UP, WATER } from "@/lib/ride";

/**
 * The building kit. Every place on the ride is made of boxes, tens of thousands
 * of them, and all the boxes of one kind are joined into a single mesh, so a whole
 * street costs one draw. Each box carries its color and what it is made of, and
 * the surface shader in `state.ts` draws the bricks, stones or planks on it.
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

/** A patch tipped over about its own z, the way a clock hand turns. Arch stones, braces and stair rails are built on these. */
export function tilt(f: Frame, dx: number, dy: number, dz: number, angle: number): Frame {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { o: point(f, dx, dy, dz), x: f.x.clone().multiplyScalar(c).addScaledVector(f.y, s), y: f.y.clone().multiplyScalar(c).addScaledVector(f.x, -s), z: f.z };
}

/** A patch tipped about its own x, like a ramp: awnings and pitched roofs. */
export function ramp(f: Frame, dx: number, dy: number, dz: number, angle: number): Frame {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { o: point(f, dx, dy, dz), x: f.x, y: f.y.clone().multiplyScalar(c).addScaledVector(f.z, s), z: f.z.clone().multiplyScalar(c).addScaledVector(f.y, -s) };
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
/* For each face of a box, the two directions that run across it. On a side face the second one is up. */
const ACROSS = [[2, 1], [0, 2], [0, 1]] as const;

/** What a box is made of. The surface shader draws each differently. */
export const PLAIN = 0;
export const BRICK = 1;
export const STONE = 2;
export const COBBLE = 3;
export const PLANK = 4;
export const ICE = 5;
export const GLASS = 6;
/** Plain, with no line drawn along its edges. */
export const FLAT = 7;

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

/** Set to a list to have every box of every build written down in it, with the name of the build it belongs to. Only the checker in `Check.tsx` does this. */
export const ledger: { all: (Block & { name: string })[] | null } = { all: null };

export class Build {
  /** Which piece of the world this is, for the checker. */
  constructor(readonly name = "") {}
  /** The boxes in this build that are big enough to hide a sign. */
  blocks: Block[] = [];
  /** How many boxes it holds. */
  count = 0;
  private n = 0;
  private m = 0;
  private cap = 4096;
  private pos = new Float32Array(this.cap * 3);
  private nor = new Int8Array(this.cap * 3);
  private col = new Uint16Array(this.cap * 3);
  private face = new Float32Array(this.cap * 4);
  private made = new Uint8Array(this.cap * 2);
  private idx = new Uint32Array((this.cap * 3) / 2);

  private grow() {
    this.cap *= 2;
    const more = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array | Uint32Array>(old: T, size: number) => {
      const next = new (old.constructor as new (n: number) => T)(size);
      next.set(old);
      return next;
    };
    this.pos = more(this.pos, this.cap * 3);
    this.nor = more(this.nor, this.cap * 3);
    this.col = more(this.col, this.cap * 3);
    this.face = more(this.face, this.cap * 4);
    this.made = more(this.made, this.cap * 2);
    this.idx = more(this.idx, (this.cap * 3) / 2);
  }

  /** A box centered at a spot in a patch: w across, h up, d along. `kind` is what it is made of, and `seed` makes one window differ from the next. */
  box(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, d: number, color: string, kind = PLAIN, seed = 0) {
    if (this.n + 24 > this.cap) this.grow();
    const c = tone(color);
    const A = [f.x, f.y, f.z];
    const H = [w / 2, h / 2, d / 2];
    const mx = f.o.x + f.x.x * cx + f.y.x * cy + f.z.x * cz;
    const my = f.o.y + f.x.y * cx + f.y.y * cy + f.z.y * cz;
    const mz = f.o.z + f.x.z * cx + f.y.z * cy + f.z.z * cz;
    if (w + h + d - Math.max(w, h, d) - Math.min(w, h, d) >= 1.8) this.blocks.push({ c: new THREE.Vector3(mx, my, mz), axes: A.map((a) => a.clone()), half: H, reach: Math.hypot(w, h, d) / 2 });
    if (ledger.all) ledger.all.push({ name: this.name, c: new THREE.Vector3(mx, my, mz), axes: A.map((a) => a.clone()), half: H, reach: Math.hypot(w, h, d) / 2 });
    const { pos, nor, col, face, made, idx } = this;
    for (let a = 0; a < 3; a++) {
      const [b, e] = ACROSS[a]!;
      const X = A[a]!;
      const B = A[b]!;
      const E = A[e]!;
      /* Wind each face so it shows from outside, whichever way the patch is turned. */
      const out = (B.y * E.z - B.z * E.y) * X.x + (B.z * E.x - B.x * E.z) * X.y + (B.x * E.y - B.y * E.x) * X.z;
      for (const s of [-1, 1]) {
        const base = this.n;
        for (const [i, j] of PAIRS) {
          const o = this.n * 3;
          pos[o] = mx + X.x * s * H[a]! + B.x * i * H[b]! + E.x * j * H[e]!;
          pos[o + 1] = my + X.y * s * H[a]! + B.y * i * H[b]! + E.y * j * H[e]!;
          pos[o + 2] = mz + X.z * s * H[a]! + B.z * i * H[b]! + E.z * j * H[e]!;
          nor[o] = Math.round(X.x * s * 127);
          nor[o + 1] = Math.round(X.y * s * 127);
          nor[o + 2] = Math.round(X.z * s * 127);
          col[o] = Math.round(c.r * 65535);
          col[o + 1] = Math.round(c.g * 65535);
          col[o + 2] = Math.round(c.b * 65535);
          /* Where this corner is on its face, and how big the face is, so the shader can draw a line along every edge. */
          const q = this.n * 4;
          face[q] = (i + 1) * H[b]!;
          face[q + 1] = (j + 1) * H[e]!;
          face[q + 2] = 2 * H[b]!;
          face[q + 3] = 2 * H[e]!;
          made[this.n * 2] = kind;
          made[this.n * 2 + 1] = seed & 255;
          this.n++;
        }
        idx.set(out * s < 0 ? [base, base + 2, base + 1, base, base + 3, base + 2] : [base, base + 1, base + 2, base, base + 2, base + 3], this.m);
        this.m += 6;
      }
    }
    this.count++;
  }

  /** A box whose top is at a height in the patch and whose foot stands in the water. */
  pile(f: Frame, cx: number, cz: number, w: number, d: number, top: number, color: string, kind = PLAIN) {
    const h = f.o.y + top - (WATER - 0.8);
    this.box(f, cx, top - h / 2, cz, w, h, d, color, kind);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos.slice(0, this.n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor.slice(0, this.n * 3), 3, true));
    g.setAttribute("color", new THREE.BufferAttribute(this.col.slice(0, this.n * 3), 3, true));
    g.setAttribute("face", new THREE.BufferAttribute(this.face.slice(0, this.n * 4), 4));
    g.setAttribute("made", new THREE.BufferAttribute(this.made.slice(0, this.n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(this.idx.slice(0, this.m), 1));
    return g;
  }

  /**
   * The same boxes as `geometry()`, split into one mesh for each square of
   * ground `cell` units on a side. A big piece drawn as one mesh is drawn whole
   * whenever any corner of it is in view. In squares, only the ones in view and
   * in reach of the shadow light are drawn.
   */
  chunks(cell: number) {
    /* Every box is 24 corners and 36 index entries, written one after the other. */
    const squares = new Map<string, number[]>();
    for (let b = 0; b < this.count; b++) {
      let x = 0;
      let z = 0;
      for (let v = b * 24; v < b * 24 + 24; v++) {
        x += this.pos[v * 3]!;
        z += this.pos[v * 3 + 2]!;
      }
      const key = `${Math.floor(x / 24 / cell)},${Math.floor(z / 24 / cell)}`;
      const list = squares.get(key);
      if (list) list.push(b);
      else squares.set(key, [b]);
    }
    return [...squares.values()].map((list) => {
      const n = list.length * 24;
      const pos = new Float32Array(n * 3);
      const nor = new Int8Array(n * 3);
      const col = new Uint16Array(n * 3);
      const face = new Float32Array(n * 4);
      const made = new Uint8Array(n * 2);
      const idx = new Uint32Array(list.length * 36);
      list.forEach((b, i) => {
        const v = b * 24;
        pos.set(this.pos.subarray(v * 3, (v + 24) * 3), i * 72);
        nor.set(this.nor.subarray(v * 3, (v + 24) * 3), i * 72);
        col.set(this.col.subarray(v * 3, (v + 24) * 3), i * 72);
        face.set(this.face.subarray(v * 4, (v + 24) * 4), i * 96);
        made.set(this.made.subarray(v * 2, (v + 24) * 2), i * 48);
        for (let k = 0; k < 36; k++) idx[i * 36 + k] = this.idx[b * 36 + k]! - v + i * 24;
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nor, 3, true));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3, true));
      g.setAttribute("face", new THREE.BufferAttribute(face, 4));
      g.setAttribute("made", new THREE.BufferAttribute(made, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      return g;
    });
  }
}

/** Flat sheets facing back down the rail, each with a number carried on every corner. The code screens are drawn on these. */
export class Sheets {
  private pos: number[] = [];
  private col: number[] = [];
  private uv: number[] = [];

  sheet(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, mark: number) {
    const q = PAIRS.map(([i, j]) => point(f, cx + (i * w) / 2, cy + (j * h) / 2, cz));
    for (const k of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(q[k]!.x, q[k]!.y, q[k]!.z);
      this.col.push(mark, w, h);
      this.uv.push(PAIRS[k]![0] * 0.5 + 0.5, PAIRS[k]![1] * 0.5 + 0.5);
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}
