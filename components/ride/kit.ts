import { BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Sphere, Vector3 } from "three";

/**
 * The box kit. Every place on the ride is built from boxes in code and merged into
 * one mesh, so a whole place is one draw call. Each corner of each box carries its
 * color, the hinge it folds on and when it rises, and what kind of surface it is.
 * The shader in shaders.ts does the rest from one number: how far the marble has gone.
 */

export type V3 = [number, number, number];
/** What a surface is. The numbers match the shader. */
export const FX = { solid: 0, lamp: 1, code: 2, dial: 3, foam: 4, mover: 5, bob: 6, hop: 7, flag: 8, sign: 9, windows: 10, planks: 11, cobbles: 12, apps: 13 } as const;

const colors = new Map<string, Color>();
const color = (c: string) => colors.get(c) ?? (colors.set(c, new Color(c)), colors.get(c)!);
/** A color part of the way from one to another. */
export const tint = (a: string, b: string, k: number) => `#${color(a).clone().lerp(color(b), k).getHexString()}`;

type Face = { n: V3; c: [V3, V3, V3, V3] };
const FACES: Face[] = [
  { n: [0, 0, 1], c: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], c: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
  { n: [1, 0, 0], c: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], c: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], c: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], c: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
];
const UV: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export type BoxOpts = {
  yaw?: number;
  rot?: V3;
  /** A different surface and color for the face that looks back down the rail. */
  front?: { kind: number; param?: number; color?: string };
  /** The same two numbers on every corner, in place of each face's own 0 to 1. */
  uv?: [number, number];
};

export class Kit {
  private P: number[] = [];
  private N: number[] = [];
  private C: number[] = [];
  private PV: number[] = [];
  private AX: number[] = [];
  private TM: number[] = [];
  private F: number[] = [];
  private IX: number[] = [];
  private m = new Matrix4();
  private stack: Matrix4[] = [];
  private hp = new Vector3();
  private ha = new Vector3(1, 0, 0);
  private hang = 0;
  private u0 = -1;
  private u1 = 9;
  private kind = 0;
  private param = 0;
  private foams: Matrix4[] = [];
  count = 0;

  /** Build in this frame from now on. */
  to(m: Matrix4) {
    this.m.copy(m);
    this.stack.length = 0;
    return this;
  }
  push(m: Matrix4) {
    this.stack.push(this.m.clone());
    this.m.multiply(m);
    return this;
  }
  move(x: number, y: number, z: number, yaw = 0) {
    return this.push(new Matrix4().makeRotationY(yaw).setPosition(x, y, z));
  }
  pop() {
    this.m.copy(this.stack.pop()!);
    return this;
  }
  /** Boxes from here on fold flat about this line, by this angle, until the marble reaches u0, and fold again after u1. */
  hinge(pivot: V3, axis: V3, angle: number, u0: number, u1 = 9) {
    this.hp.set(...pivot).applyMatrix4(this.m);
    this.ha.set(...axis).transformDirection(this.m);
    this.hang = angle;
    this.u0 = u0;
    this.u1 = u1;
    return this;
  }
  /** The hinge in the world, for a logo that has to fold with its board. */
  hinged() {
    return { pivot: this.hp.clone(), axis: this.ha.clone(), angle: this.hang, u0: this.u0, u1: this.u1 };
  }
  /** Boxes from here on stand still. */
  still() {
    this.hang = 0;
    this.u0 = -1;
    this.u1 = 9;
    this.hp.set(0, 0, 0);
    return this;
  }
  /** Boxes from here on slide along this line and start again, a given number of trips a second. */
  mover(travel: V3, rate: number) {
    this.still();
    this.hp.set(...travel).transformDirection(this.m).multiplyScalar(Math.hypot(...travel));
    this.hang = rate;
    return this;
  }
  /** Boxes from here on wave along this direction. */
  wave(dir: V3) {
    this.still();
    this.ha.set(...dir).transformDirection(this.m);
    return this;
  }
  fx(kind = 0, param = 0) {
    this.kind = kind;
    this.param = param;
    return this;
  }

  box(c: V3, s: V3, col: string, o: BoxOpts = {}) {
    const q = new Quaternion().setFromEuler(o.rot ? new Euler(o.rot[0], o.rot[1], o.rot[2], "YXZ") : new Euler(0, o.yaw ?? 0, 0));
    return this.boxM(new Matrix4().compose(new Vector3(...c), q, new Vector3(...s)), col, o);
  }
  /** A square bar from one point to another. */
  beam(a: V3, b: V3, w: number, col: string, o: BoxOpts = {}) {
    const va = new Vector3(...a);
    const vb = new Vector3(...b);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), vb.clone().sub(va).normalize());
    return this.boxM(new Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new Vector3(w, w, va.distanceTo(vb))), col, o);
  }
  /** A ring of foam on the water around something that stands in it. It never folds. */
  foam(x: number, z: number, sx: number, sz: number, y: number, yaw = 0) {
    this.foams.push(this.m.clone().multiply(new Matrix4().compose(new Vector3(x, y + 0.05, z), new Quaternion().setFromEuler(new Euler(0, yaw, 0)), new Vector3(sx, 0.02, sz))));
    return this;
  }

  private boxM(local: Matrix4, col: string, o: BoxOpts) {
    const full = this.m.clone().multiply(local);
    const v = new Vector3();
    const n = new Vector3();
    const base = color(col);
    FACES.forEach((f, fi) => {
      const front = fi === 0 && o.front ? o.front : null;
      const c = front?.color ? color(front.color) : base;
      const kind = front ? front.kind : this.kind;
      const param = front ? front.param ?? 0 : this.param;
      const at = this.P.length / 3;
      n.set(...f.n).transformDirection(full);
      f.c.forEach((corner, ci) => {
        v.set(corner[0] / 2, corner[1] / 2, corner[2] / 2).applyMatrix4(full);
        this.P.push(v.x, v.y, v.z);
        this.N.push(n.x, n.y, n.z);
        this.C.push(c.r, c.g, c.b);
        this.PV.push(this.hp.x, this.hp.y, this.hp.z);
        this.AX.push(this.ha.x, this.ha.y, this.ha.z, this.hang);
        this.TM.push(this.u0, this.u1);
        this.F.push(kind, param, o.uv ? o.uv[0] : UV[ci]![0], o.uv ? o.uv[1] : UV[ci]![1]);
      });
      this.IX.push(at, at + 1, at + 2, at, at + 2, at + 3);
    });
    this.count++;
    return this;
  }

  build() {
    const save = { hp: this.hp.clone(), ha: this.ha.clone(), hang: this.hang, u0: this.u0, u1: this.u1, kind: this.kind, param: this.param, m: this.m.clone() };
    this.still().fx(4);
    this.m.identity();
    for (const f of this.foams) this.boxM(f, "#ffffff", {});
    this.foams.length = 0;
    Object.assign(this, { hang: save.hang, u0: save.u0, u1: save.u1, kind: save.kind, param: save.param });
    this.hp.copy(save.hp);
    this.ha.copy(save.ha);
    this.m.copy(save.m);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.N, 3));
    g.setAttribute("aColor", new Float32BufferAttribute(this.C, 3));
    g.setAttribute("aPivot", new Float32BufferAttribute(this.PV, 3));
    g.setAttribute("aAxis", new Float32BufferAttribute(this.AX, 4));
    g.setAttribute("aTime", new Float32BufferAttribute(this.TM, 2));
    g.setAttribute("aFx", new Float32BufferAttribute(this.F, 4));
    g.setIndex(this.IX);
    /* A folded part lies outside the box its standing shape fills, so the sphere used to skip off-screen places is drawn generously. */
    g.computeBoundingSphere();
    const b = g.boundingSphere as Sphere;
    b.radius = b.radius * 1.5 + 6;
    return g;
  }
}

/** Gives a plain three.js shape the same per-corner data as a kit box, so it can share the shader. */
export function dress(g: BufferGeometry, col: string) {
  const n = g.getAttribute("position").count;
  const c = color(col);
  const C = new Float32Array(n * 3);
  const TM = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    C.set([c.r, c.g, c.b], i * 3);
    TM.set([-1, 9], i * 2);
  }
  g.setAttribute("aColor", new Float32BufferAttribute(C, 3));
  g.setAttribute("aPivot", new Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("aAxis", new Float32BufferAttribute(new Float32Array(n * 4), 4));
  g.setAttribute("aTime", new Float32BufferAttribute(TM, 2));
  g.setAttribute("aFx", new Float32BufferAttribute(new Float32Array(n * 4), 4));
  return g;
}
