import { Matrix4, Vector3 } from "three";
import { center, curve, frame, LEN, R, ringAt, UP, WATER } from "@/lib/ride";

/**
 * Where things stand. The places (places.ts), the logos (stickers.ts) and the
 * camera (Scene.tsx) all read this file, so a sign and the logo on it are always
 * in the same spot.
 */

/** Half the distance between the two rails, and how far below the marble's middle they run. */
export const GAUGE = 0.3;
export const DROP = Math.sqrt((R + 0.08) ** 2 - GAUGE ** 2);
/** The top of a deck the rail lies on, measured from the marble's middle. */
export const DECK = -0.9;

/** A place's own frame at a stop: x to the right of the rail, y up, z back the way the marble came. */
export function site(stop: number, ahead = 0) {
  const u = center(stop) + ahead / LEN;
  const f = frame(u);
  const m = new Matrix4().makeBasis(f.s, UP, f.t.clone().negate()).setPosition(f.o);
  return {
    m,
    c: center(stop),
    /** The water, in this frame. */
    yw: WATER - f.o.y,
    /** How far along the rail a point this far back is. */
    uz: (z: number) => u - z / LEN,
    /** A point in this frame, in the world. */
    at: (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(m),
    /** A direction in this frame, in the world. */
    dir: (x: number, y: number, z: number) => new Vector3(x, y, z).transformDirection(m),
  };
}
/** The same kind of frame anywhere along the rail. */
export function railSite(u: number) {
  const f = frame(u);
  const m = new Matrix4().makeBasis(f.s, UP, f.t.clone().negate()).setPosition(f.o);
  return { m, yw: WATER - f.o.y };
}

export type Hinge = { pivot: Vector3; axis: Vector3; angle: number; u0: number; u1: number };
/** A flat square in the world that a logo sits on. */
export type Board = { at: Vector3; right: Vector3; up: Vector3; size: number; hinge?: Hinge };

const FOLD = -Math.PI / 2;

/* ---------- Camera ---------- */

type Note = { back: number; up: number; side: number; ahead: number; ls: number; lu: number };
/**
 * One note per stop for a wide screen and one for a tall one: how far behind the
 * marble the camera sits, how high, how far to the left, how far up the rail it
 * looks, and where that look lands beside and above the rail. Low and three-quarter,
 * always behind the marble, always looking a little ahead of it.
 */
const WIDE: Note[] = [
  { back: 13.5, up: 3.6, side: -2.4, ahead: 12, ls: -1.6, lu: 0.4 },
  { back: 10.5, up: 2.7, side: -2.4, ahead: 11, ls: -0.6, lu: 2.1 },
  { back: 9.5, up: 2.5, side: -2.4, ahead: 11, ls: -0.6, lu: 1.9 },
  { back: 10.5, up: 2.1, side: -1.6, ahead: 16, ls: -1.8, lu: 3.6 },
  { back: 10.5, up: 2.4, side: -2.4, ahead: 12, ls: -1.2, lu: 1.8 },
  { back: 9.5, up: 3.4, side: -5.2, ahead: 12, ls: 1.4, lu: -0.4 },
  { back: 10.5, up: 2.3, side: -2.4, ahead: 12, ls: -1.4, lu: 2.8 },
  { back: 10, up: 2.6, side: -2.6, ahead: 9, ls: -1.2, lu: 1.0 },
];
/* On a tall screen the card covers the lower half, so the camera stands further back and looks down the rail at an angle: the marble sits just above the card and the place stands above the marble. */
const TALL: Note[] = [
  { back: 17, up: 4, side: -3.2, ahead: 10, ls: 0.6, lu: -2.6 },
  { back: 20, up: 3, side: -5, ahead: 10, ls: 3, lu: -4.4 },
  { back: 20, up: 3, side: -5.4, ahead: 10, ls: 3.8, lu: -4.4 },
  { back: 34, up: 3, side: -1.4, ahead: 14, ls: 0, lu: -5.7 },
  { back: 22, up: 3, side: -2, ahead: 10, ls: 0, lu: -1.8 },
  { back: 16, up: 3.4, side: -4, ahead: 12, ls: 1.4, lu: -3.4 },
  { back: 18, up: 3.2, side: -1.6, ahead: 12, ls: 0, lu: -2.1 },
  { back: 18, up: 3, side: -5, ahead: 8, ls: 2.6, lu: -4 },
];
/** Doorways the rail goes through. The camera tucks in behind the marble for these, so it fits through too. */
export const DOORS: [number, number][] = [
  [center(1) + 28 / LEN, center(1) + 44 / LEN],
  [center(3) + 15 / LEN, center(3) + 45 / LEN],
  [center(4) + 10 / LEN, center(4) + 34 / LEN],
];

const sm = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const v = { o: new Vector3(), t: new Vector3(), s: new Vector3(), l: new Vector3() };

/** Where the camera is and what it looks at, as a function of how far the marble has gone and nothing else. So it never drifts while the marble rests. */
export function shot(p: number, wide: boolean, eye: Vector3, look: Vector3) {
  const notes = wide ? WIDE : TALL;
  const f = Math.min(notes.length - 1 - 1e-6, Math.max(0, p * (notes.length - 1)));
  const i = Math.floor(f);
  const k = sm(0.15, 0.85, f - i);
  const a = notes[i]!;
  const b = notes[i + 1]!;
  const n = (key: keyof Note) => a[key] + (b[key] - a[key]) * k;
  let tight = 0;
  for (const [d0, d1] of DOORS) tight = Math.max(tight, sm(d0 - 0.02, d0, p) * (1 - sm(d1, d1 + 0.02, p)));
  const c = Math.min(1, Math.max(0, p));
  curve.getPointAt(c, v.o);
  curve.getTangentAt(c, v.t);
  v.s.crossVectors(v.t, UP).normalize();
  const side = n("side") * (1 - 0.74 * tight);
  const up = n("up") + (1.5 - n("up")) * tight;
  const back = n("back") + (8.5 - n("back")) * tight;
  eye.copy(v.o).addScaledVector(v.t, -back).addScaledVector(UP, up).addScaledVector(v.s, side);
  const ahead = c + n("ahead") / LEN;
  curve.getPointAt(Math.min(1, ahead), v.l);
  if (ahead > 1) v.l.addScaledVector(curve.getTangentAt(1), (ahead - 1) * LEN);
  look.copy(v.l).addScaledVector(v.s, n("ls") * (1 - tight)).addScaledVector(UP, n("lu") * (1 - 0.6 * tight));
}

/* ---------- Signs ---------- */

/** A sign beside a stop, turned to face the camera where it rests there. It folds back on a hinge at its foot. */
function facing(stop: number, x: number, y: number, z: number, size: number, foot: number, u0: number, u1: number): Board & { hinge: Hinge; yaw: number; local: [number, number, number]; foot: number } {
  const S = site(stop);
  const at = S.at(x, y, z);
  const eye = new Vector3();
  shot(center(stop), true, eye, new Vector3());
  const n = eye.sub(at).setY(0).normalize();
  const right = new Vector3().crossVectors(UP, n).normalize();
  /* The same turn, in the place's own frame, for the builder. */
  const ln = n.clone().transformDirection(S.m.clone().invert());
  return { at, right, up: UP.clone(), size, yaw: Math.atan2(ln.x, ln.z), local: [x, y, z], foot, hinge: { pivot: S.at(x, foot, z), axis: right.clone(), angle: FOLD * 0.97, u0, u1 } };
}

const c = center;
export const boards = {
  /* Cinch's billboard is up from the start, so there is something to ride toward. */
  cinch: facing(1, 5.9, 3.1, -12.5, 3.8, site(1).yw + 0.3, -1, c(1) + 0.075),
  metaortho: facing(2, 6.8, 2.2, -13.5, 3.2, DECK, c(2) - 0.052, c(2) + 0.075),
  github: facing(7, 3.2, 2.7, -8, 2.6, DECK, c(7) - 0.07, 9),
};

/** The warehouse at the end of the Dumbo street. Its sign stands on the roof and rises with the front wall. */
export const dumbo = {
  wallZ: -20,
  backZ: -34,
  roof: 5.4,
  rise: c(3) - 0.062,
  sign: { x: 5.6, y: 7.5, size: 3.2 },
};
export const officeHinge = (): Hinge => {
  const S = site(3);
  return { pivot: S.at(0, DECK, dumbo.wallZ - 0.7), axis: S.dir(1, 0, 0), angle: FOLD * 0.985, u0: dumbo.rise, u1: 9 };
};
export const officeBoard = (): Board => {
  const S = site(3);
  return { at: S.at(dumbo.sign.x, dumbo.sign.y, dumbo.wallZ + 0.3), right: S.dir(1, 0, 0), up: UP.clone(), size: dumbo.sign.size, hinge: officeHinge() };
};

/** The fifteen sockets. Each is two jaws that close around the rail, with a sign on one and a cable on the other side. */
export const socket = (i: number) => {
  const u = ringAt(i);
  const sign = i % 2 ? -1 : 1;
  return { u, sign, rise: c(5) - 0.09 + i * 0.004, plug: u - 0.003 };
};
export const SOCKET = { half: 1.5, low: -1.45, high: 1.65, signOut: 2.3, signUp: 0.55, signSize: 1.05 };
export const socketBoard = (i: number): Board => {
  const s = socket(i);
  const f = frame(s.u);
  const back = f.t.clone().negate();
  return {
    at: f.o.clone().addScaledVector(f.s, s.sign * SOCKET.signOut).addScaledVector(UP, SOCKET.signUp).addScaledVector(back, 0.2),
    right: f.s.clone(),
    up: UP.clone(),
    size: SOCKET.signSize,
    hinge: { pivot: f.o.clone().addScaledVector(UP, SOCKET.low), axis: back, angle: -s.sign * Math.PI * 0.5, u0: s.rise, u1: 9 },
  };
};

/** The 28 lamps along the MetaOrtho pier. They light a little ahead of the marble, so all of them are on by the time it rests. */
export const LAMPS = 28;
export const lamp = (i: number) => {
  const u = c(2) - 0.012 + i * 0.003;
  return { u, on: u - 0.075 };
};

/** The stilts that hold the rail up: where each one stands and how high its top is. */
export const railPosts = () => {
  const out: { x: number; z: number; top: number; water: number }[] = [];
  const o = new Vector3();
  for (let u = 0.02; u < 1; u += 0.04) {
    curve.getPointAt(u, o);
    out.push({ x: o.x, z: o.z, top: o.y - DROP - 0.1, water: WATER });
  }
  return out;
};
