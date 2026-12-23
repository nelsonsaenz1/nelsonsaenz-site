import * as THREE from "three";
import { along, bank, curve, R as BALL, stops, UP, WATER } from "@/lib/ride";
import { Build, dice, FLAT, frame, GLASS, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { bulbs, crate, CREAM, drum, G, HALF, INK, lantern, rod, streetlamp, WARM } from "../parts";

/**
 * The end of the line. A timber pier widens as the rail comes in, the rail stops
 * at a pair of sprung buffers, and past them the pier opens into a broad head
 * with a waiting shelter, a clock, a post box, a telephone box and a telescope
 * aimed at the city. A stair and a gangway go down to a landing stage where a
 * rowing boat is tied up. The sun sets to the left of the rail, so everything
 * tall stands to the right and the left side is kept low.
 */

/** Where the pier starts (hard against King & Company's paving), where its narrow arm meets the head, and where the head ends, in units past the last stop. */
const START = -15.04;
const NECK = 12;
const END = 34;
/** The two sides of the head, measured from the rail. */
const LEFT = -4.1;
const RIGHT = 17;
/** Half the width of the arm: narrow where the rail comes in, full width by the time the marble slows. */
const half = (d: number) => 3.4 + 0.7 * THREE.MathUtils.smoothstep(d, START, -5);

/** A bar between two points that is wider than it is tall, or the other way round: a kerb, a rafter, a stringer. */
function beam(b: Build, p: THREE.Vector3, q: THREE.Vector3, w: number, h: number, color: string, kind = 0) {
  const x = q.clone().sub(p);
  const len = x.length();
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, UP).normalize();
  b.box({ o: p.clone().add(q).multiplyScalar(0.5), x, y: new THREE.Vector3().crossVectors(z, x), z }, 0, 0, 0, len, h, w, color, kind);
}

/** A patch with its up pointing along the pier, so a drum built on it lies on its side. */
const lying = (f: Frame, dx: number, dy: number, dz: number): Frame => ({ o: point(f, dx, dy, dz), x: f.x, y: f.z, z: f.y });

/** A rope that hangs between two points. */
function rope(b: Build, p: THREE.Vector3, q: THREE.Vector3, sag: number, n: number, t: number, color: string) {
  const at = (k: number) => {
    const s = k / n;
    const v = p.clone().lerp(q, s);
    v.y -= sag * 4 * s * (1 - s);
    return v;
  };
  for (let k = 0; k < n; k++) rod(b, at(k), at(k + 1), t, color);
}

/** A ring of short pieces in the patch's upright plane: a tyre, a lifebuoy, the rim of a clock. */
function ring(b: Build, f: Frame, r: number, thick: number, deep: number, n: number, tint: (k: number) => string) {
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    b.box(tilt(f, Math.cos(a) * r, Math.sin(a) * r, 0, a), 0, 0, 0, thick, 2 * (r + thick / 2) * Math.tan(Math.PI / n), deep, tint(k), FLAT);
  }
}

export function pier(solid: Build, glow: Build) {
  const c = stops[7]!;
  const timber = mix(c.top, c.horizon, 0.27);
  const worn = mix(timber, CREAM, 0.16);
  const dark = mix(c.deep, c.horizon, 0.13);
  const wet = mix(c.deep, c.horizon, 0.05);
  const iron = mix(mix(c.deep, c.top, 0.6), c.horizon, 0.03);
  const line = mix(timber, CREAM, 0.5);
  const paint = mix(c.horizon, c.top, 0.12);
  const wall = mix(mix(c.top, c.horizon, 0.45), CREAM, 0.42);
  const slate = mix(c.top, c.horizon, 0.12);
  const roll = dice(77);

  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(7, d), out, G + lift, turn);
  /** The head is one level patch. Its z runs from where the arm ends. */
  const H = at(NECK);
  /** The water's height on that patch. */
  const sea = WATER - H.o.y;

  /* ---- The deck ---- */
  /* Boards laid across the pier one by one, each a slightly different brown, with their joints staggered from row to row. */
  const nail = mix(timber, dark, 0.75);
  const row = (f: Frame, a: number, b: number, wide: number, vary: number, nailed = false) => {
    let x = a - 0.04 - roll() * 0.07;
    const to = b + 0.04 + roll() * 0.07;
    let len = 1.3 + roll() * 2.4;
    while (x < to) {
      const next = to - x - len < 0.9 ? to : x + len;
      solid.box(f, (x + next) / 2, -0.06 - roll() * 0.012, 0, next - x - 0.02, 0.1, wide - 0.018, mix(mix(timber, dark, roll() * 0.4 * vary), worn, roll() * 0.7 * vary));
      if (nailed) for (const e of [x + 0.12, next - 0.12]) for (const s of [-1, 1]) solid.box(f, e, -0.012, s * wide * 0.25, 0.028, 0.03, 0.028, nail, FLAT);
      x = next;
      len = 2.4 + roll() * 1.6;
    }
  };
  const BOARD = 0.4;
  const rows = Math.round((NECK - START) / BOARD);
  const each = (NECK - START) / rows;
  for (let k = 0; k < rows; k++) {
    const d = START + (k + 0.5) * each;
    /* Where the marble comes to rest the deck fills the front of the picture, so there each board has its nails. */
    row(at(d), -half(d), half(d), each, 1, d > -8 && d < 1.2);
  }
  /* An iron strip on the first board, where the paving ends and the timber begins. */
  solid.box(at(START + 0.14), 0, 0, 0, half(START) * 2 - 0.5, 0.03, 0.2, iron, FLAT);
  for (let z = BOARD / 2; z < END - NECK; z += BOARD) row(sub(H, 0, 0, z), LEFT, RIGHT, BOARD, z < 8 ? 0.8 : 0.45);

  /* The kerb along each edge, in lengths bolted down on blocks so rain runs off under it. */
  const kerb = (p: THREE.Vector3, q: THREE.Vector3) => {
    const n = Math.max(1, Math.round(p.distanceTo(q) / 3.2));
    for (let k = 0; k < n; k++) {
      const a = p.clone().lerp(q, k / n);
      const b = p.clone().lerp(q, (k + 1) / n);
      a.lerp(b, 0.004);
      a.y += 0.18;
      b.y += 0.18;
      beam(solid, a, b, 0.24, 0.18, dark);
      for (const s of [0.12, 0.5, 0.88]) {
        const m = a.clone().lerp(b, s);
        const x = b.clone().sub(a).normalize();
        const F: Frame = { o: m, x, y: UP, z: new THREE.Vector3().crossVectors(x, UP).normalize() };
        solid.box(F, 0, -0.13, 0, 0.34, 0.1, 0.2, wet);
        solid.box(F, 0, 0.105, 0, 0.08, 0.04, 0.08, iron, FLAT);
      }
    }
  };
  const edge: number[] = [START, -11,  -7.5, -4.5, NECK];
  for (const s of [-1, 1]) for (let i = 0; i < edge.length - 1; i++) kerb(point(at(edge[i]!), s * (half(edge[i]!) - 0.12), 0, 0), point(at(edge[i + 1]!), s * (half(edge[i + 1]!) - 0.12), 0, 0));
  const deep = END - NECK;
  kerb(point(H, LEFT + 0.12, 0, 0), point(H, LEFT + 0.12, 0, deep));
  kerb(point(H, LEFT + 0.24, 0, deep - 0.12), point(H, RIGHT - 0.24, 0, deep - 0.12));
  kerb(point(H, RIGHT - 0.12, 0, deep), point(H, RIGHT - 0.12, 0, 0));
  kerb(point(H, 4.3, 0, 0.12), point(H, 7.2, 0, 0.12));
  kerb(point(H, 8.9, 0, 0.12), point(H, RIGHT - 0.24, 0, 0.12));

  /* ---- What holds it up ---- */
  /* A pile: dark and wet up to the tide line, with a pale crust where the tide stops and an iron band under the beam. */
  const pile = (f: Frame, x: number, z: number, w = 0.36) => {
    const s = WATER - f.o.y;
    solid.pile(f, x, z, w, w, -0.7, dark);
    solid.box(f, x, s + 0.45, z, w + 0.06, 2.1, w + 0.06, wet);
    solid.box(f, x, s + 1.52 + roll() * 0.1, z, w + 0.09, 0.16, w + 0.09, line, FLAT);
    solid.box(f, x, -1.05, z, w + 0.05, 0.12, w + 0.05, iron, FLAT);
  };
  /* A row of piles under one heavy beam, with crossed braces from pile to pile. */
  const bent = (f: Frame, xs: number[], braced = true) => {
    const a = xs[0]!;
    const b = xs[xs.length - 1]!;
    solid.box(f, (a + b) / 2, -0.54, 0, b - a + 0.8, 0.34, 0.4, dark);
    for (const x of xs) pile(f, x, 0);
    const low = WATER - f.o.y + 1.9;
    solid.box(f, (a + b) / 2, low, 0.26, b - a + 0.6, 0.22, 0.14, dark);
    if (!braced) return;
    for (let i = 0; i < xs.length - 1; i++) {
      beam(solid, point(f, xs[i]!, -0.95, -0.25), point(f, xs[i + 1]!, low + 0.2, -0.25), 0.12, 0.2, dark);
      beam(solid, point(f, xs[i + 1]!, -0.95, 0.25), point(f, xs[i]!, low + 0.2, 0.25), 0.12, 0.2, dark);
      for (const [x, y, z] of [[xs[i]!, -0.98, -0.32], [xs[i + 1]!, low + 0.22, -0.32]] as const) solid.box(f, x, y, z, 0.1, 0.1, 0.06, iron, FLAT);
    }
  };
  const bents = [-14.5, -10.6, -6.7, -2.8, 1.1, 5, 8.8];
  bents.forEach((d, i) => {
    const w = half(d) - 0.35;
    bent(at(d), i % 2 ? [-w, w] : [-w, 0.75, w]);
    /* Long braces down each side, from the foot of one row to the head of the next. */
    const next = bents[i + 1];
    if (next === undefined) return;
    for (const s of [-1, 1]) {
      const v = half(next) - 0.35;
      beam(solid, point(at(d), s * (w + 0.22), i % 2 ? -1 : -5.6, 0), point(at(next), s * (v + 0.22), i % 2 ? -5.6 : -1, 0), 0.1, 0.18, dark);
    }
  });
  /* The beams that run the length of the arm, under the boards. */
  for (let i = 0; i < edge.length - 1; i++)
    for (const k of [-1, -0.34, 0.34, 1]) {
      const a = point(at(edge[i]!), k * (half(edge[i]!) - 0.35), -0.24, 0);
      const b = point(at(edge[i + 1]!), k * (half(edge[i + 1]!) - 0.35), -0.24, 0);
      beam(solid, a, b, 0.22, 0.26, dark);
    }
  const legs = [LEFT + 0.5, 1.2, 6.2, 11.4, RIGHT - 0.5];
  for (const z of [0.7, 6, 11.3, 16.6, deep - 0.6]) bent(sub(H, 0, 0, z), legs, z < 1 || z > 20);
  for (const x of [LEFT + 0.35, -1.5, 1.2, 3.7, 6.2, 8.8, 11.4, 14, RIGHT - 0.35]) solid.box(H, x, -0.24, deep / 2, 0.24, 0.26, deep - 0.1, dark);
  for (const x of [LEFT + 0.5, RIGHT - 0.5]) for (let k = 0; k < 4; k++) beam(solid, point(H, x + (x < 0 ? -0.24 : 0.24), k % 2 ? -1 : -5.6, 0.7 + k * 5.3), point(H, x + (x < 0 ? -0.24 : 0.24), k % 2 ? -5.6 : -1, Math.min(deep - 0.6, 6 + k * 5.3)), 0.1, 0.18, dark);

  /* ---- Things fixed to the edge ---- */
  /* A tyre on two ropes, to keep a boat off the timber. The patch faces out from the pier's side, z pointing in. */
  const tyre = (f: Frame, y: number) => {
    ring(solid, sub(f, 0, y, -0.16), 0.36, 0.2, 0.26, 10, () => INK);
    ring(solid, sub(f, 0, y, -0.3), 0.36, 0.1, 0.03, 10, () => iron);
    for (const s of [-1, 1]) rod(solid, point(f, s * 0.12, y + 0.38, -0.12), point(f, s * 0.16, 0.05, -0.1), 0.04, line);
  };
  /* A ladder that goes down into the water, with a hoop at the top to hold on to. */
  const ladder = (f: Frame) => {
    const foot = WATER - f.o.y - 0.5;
    for (const s of [-1, 1]) {
      solid.box(f, s * 0.26, (0.95 + foot) / 2, -0.16, 0.07, 0.95 - foot, 0.07, iron);
      solid.box(f, s * 0.26, 0.92, 0.08, 0.07, 0.07, 0.5, iron);
      solid.box(f, s * 0.26, 0.46, 0.3, 0.07, 0.95, 0.07, iron);
    }
    for (let y = -0.1; y > foot; y -= 0.34) solid.box(f, 0, y, -0.16, 0.5, 0.05, 0.05, y < foot + 2.4 ? wet : iron, FLAT);
  };
  /* An iron bollard with a rope round its waist. */
  const bollard = (f: Frame, turns = 3) => {
    drum(solid, f, 0.05, 0.3, 0.1, iron);
    drum(solid, f, 0.34, 0.17, 0.5, iron);
    drum(solid, f, 0.62, 0.27, 0.12, iron);
    drum(solid, f, 0.71, 0.18, 0.07, iron);
    for (let k = 0; k < turns; k++) drum(solid, sub(f, 0, 0, 0, k * 0.3), 0.2 + k * 0.085, 0.215, 0.07, line);
  };
  /* A horned cleat with a figure of eight on it. */
  const cleat = (f: Frame) => {
    solid.box(f, 0, 0.06, 0, 0.12, 0.12, 0.2, iron);
    solid.box(f, 0, 0.14, 0, 0.09, 0.06, 0.52, iron);
    for (const s of [-1, 1]) solid.box(sub(f, 0, 0, 0, s * 0.5), 0, 0.1, 0, 0.3, 0.05, 0.06, line, FLAT);
  };
  /* A coil of old hemp rope, darker than the lines in use. Each turn is one length of one tone, laid on the turn below with a gap showing between them, round an open eye. Its loose end lies on the boards. */
  const hemp = mix(mix(timber, CREAM, 0.12), dark, 0.55);
  const coil = (f: Frame, r: number) => {
    const turn = (y: number, q: number, dx: number, dz: number, tint: string) => ring(solid, { o: point(f, dx, y, dz), x: f.x, y: f.z, z: f.y }, q, 0.07, 0.07, 18, () => tint);
    const shade = mix(hemp, dark, 0.35);
    turn(0.04, r, 0, 0, shade);
    turn(0.04, r - 0.115, 0.01, 0, hemp);
    turn(0.14, r - 0.03, -0.012, 0.012, hemp);
    turn(0.24, r - 0.05, 0.014, -0.01, mix(hemp, worn, 0.3));
    let a = point(f, r - 0.02, 0.04, 0.04);
    for (let k = 1; k <= 7; k++) {
      const b = point(f, r - 0.02 + Math.sin(k * 0.75) * 0.24, 0.04, 0.04 + k * 0.17);
      rod(solid, a, b, 0.065, shade);
      a = b;
    }
  };
  const rightSide = (d: number) => at(d, half(d) + 0.08, 0, -HALF);
  const leftSide = (d: number) => at(d, -half(d) - 0.08, 0, HALF);
  for (const d of [-12, -8, -4, 0, 9.8]) tyre(rightSide(d), -1.3);
  for (const d of [-12, -8, -4, 0, 4, 8]) tyre(leftSide(d), -1.3);
  ladder(rightSide(-6));
  ladder(leftSide(-2));
  const front = (x: number) => sub(H, x, 0, -0.08);
  tyre(front(5), -1.3);
  tyre(front(15.4), -1.3);
  ladder(front(6.3));
  for (const d of [-9, 1.5]) for (const s of [-1, 1]) cleat(at(d, s * (half(d) - 0.55)));
  bollard(at(-11.4, 2.6), 3);
  bollard(at(2.9, -3.3), 3);
  bollard(at(10.4, 3.2), 4);

  /* ---- Posts and ropes round the edge ---- */
  const fence = (spots: Frame[], cord = line) => {
    const tall = 1;
    let last: Frame | null = null;
    for (const f of spots) {
      solid.box(f, 0, tall / 2, 0, 0.17, tall, 0.17, dark);
      solid.box(f, 0, tall + 0.03, 0, 0.25, 0.07, 0.25, worn);
      solid.box(f, 0, tall + 0.09, 0, 0.15, 0.06, 0.15, dark);
      solid.box(f, 0, 0.28, 0, 0.23, 0.12, 0.23, wet);
      for (const y of [0.45, 0.84]) solid.box(f, 0, y * tall, 0, 0.2, 0.09, 0.2, line, FLAT);
      if (last) for (const y of [0.45, 0.84]) rope(solid, point(last, 0, y * tall, 0), point(f, 0, y * tall, 0), 0.07, 5, 0.045, cord);
      last = f;
    }
  };
  /* Round the stairhead the ropes are old and brown. Pale ones cross each other there and tangle the view from the rail. */
  const old = mix(timber, dark, 0.35);
  const row2 = (s: number, ds: number[]) => fence(ds.map((d) => at(d, s * (half(d) - 0.36))));
  row2(1, [-14.7, -11.2, -8.8, -6.7]);
  row2(1, [-5.2, -2.8, -0.4, 2, 4.6]);
  row2(1, [9.2, 11.6]);
  row2(-1, [-14.7, -11.2, -8.8, -6.2, -3]);
  row2(-1, [-1, 1.6, 4.2, 6.8, 9.4, NECK]);
  fence([0, 2.9, 5.8, 8.7, 11.6, 14.5, 17.4, 21.6].map((z) => sub(H, LEFT + 0.36, 0, z)));
  fence([-3.7, -1.1, 1.5, 4.1, 6.7, 9.3, 11.9, 14.5, 16.6].map((x) => sub(H, x, 0, deep - 0.36)));
  fence([21.6, 18.6, 15.6, 12.6, 9.6, 6.6, 3.5, 0.4].map((z) => sub(H, RIGHT - 0.36, 0, z)));
  fence([4.4, 5.9].map((x) => sub(H, x, 0, 0.4)), old);
  fence([9, 11.2, 13.4, 15.2, 16.6].map((x) => sub(H, x, 0, 0.4)), old);

  /* ---- Lamps ---- */
  /* On the side toward the sun the lamps are knee high, so they light the edge and hide nothing. */
  const low = (f: Frame) => {
    solid.box(f, 0, 0.05, 0, 0.3, 0.1, 0.3, iron);
    solid.box(f, 0, 0.3, 0, 0.15, 0.46, 0.15, dark);
    glow.box(f, 0, 0.62, 0, 0.17, 0.2, 0.17, WARM, FLAT);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(f, a * 0.1, 0.62, b * 0.1, 0.03, 0.22, 0.03, iron, FLAT);
    solid.box(f, 0, 0.76, 0, 0.3, 0.07, 0.3, iron);
  };
  for (const d of [-7.4, 0.4, 5.6, 10.8]) low(at(d, -half(d) + 0.75));
  for (const d of [-13.2, -8.4, -3.9, 0.6, 3.6]) low(at(d, half(d) - 0.75));
  for (const z of [4.4, 10.2, 16]) low(sub(H, LEFT + 0.75, 0, z));
  for (const x of [-2.4, 2.8, 8]) low(sub(H, x, 0, deep - 0.75));
  /* The only tall lamp stands at the far right of the head, so nothing crosses the view on the way in. */
  streetlamp(solid, glow, sub(H, RIGHT - 0.9, 0, 11.6), iron);

  /* The rail stands on a post here whose head comes up through the boards. A sleeper with iron plates caps it. */
  const cap = at(-9.71);
  solid.box(cap, 0, 0.08, 0, 2, 0.16, 0.42, dark);
  for (const s of [-1, 1]) {
    solid.box(cap, s * 0.82, 0.17, 0, 0.26, 0.03, 0.3, iron, FLAT);
    for (const e of [-1, 1]) solid.box(cap, s * 0.82, 0.19, e * 0.09, 0.06, 0.04, 0.06, line, FLAT);
  }

  buffers();
  shelter();
  landing();

  /* ---- The buffer stop ---- */
  function buffers() {
    const S = frame(along(7, 1.7));
    const post = mix(timber, CREAM, 0.1);
    /* Timber sleepers underfoot. The two in front of the posts carry the end of the track. */
    for (const z of [-1.08, -0.5, 0.3, 1.1, 1.8]) solid.box(S, 0, G + 0.06, z, z < -1 ? 2 : 3, 0.12, 0.26, dark);
    track();
    for (const s of [-1, 1]) {
      solid.box(S, s * 1.05, -0.16, 0, 0.34, 1.38, 0.34, post);
      /* The raker behind each post, its foot let into a block. */
      beam(solid, point(S, s * 1.05, 0.38, 0.12), point(S, s * 1.05, G + 0.2, 1.75), 0.24, 0.24, post);
      beam(solid, point(S, s * 1.05, -0.2, 0.1), point(S, s * 1.05, G + 0.25, 0.85), 0.16, 0.16, post);
      solid.box(S, s * 1.05, G + 0.16, 1.86, 0.5, 0.3, 0.34, dark);
      /* Iron straps, with their bolts. */
      for (const y of [-0.28, 0.49]) {
        solid.box(S, s * 1.05, y, 0, 0.4, 0.09, 0.4, iron, FLAT);
        for (const e of [-1, 1]) solid.box(S, s * 1.05 + e * 0.1, y, -0.215, 0.05, 0.05, 0.04, line, FLAT);
      }
      solid.box(S, s * 1.05, G + 0.19, 0, 0.5, 0.1, 0.5, iron);
      /* A sprung buffer: a socket, a ram and a round plate. */
      drum(solid, lying(S, s * 0.62, 0.12, 0), -0.24, 0.17, 0.16, iron);
      drum(solid, lying(S, s * 0.62, 0.12, 0), -0.42, 0.1, 0.26, line);
      drum(solid, lying(S, s * 0.62, 0.12, 0), -0.56, 0.25, 0.07, iron);
      /* The face of the plate is worn bright, with a dark hub. */
      drum(solid, lying(S, s * 0.62, 0.12, 0), -0.605, 0.215, 0.03, line);
      drum(solid, lying(S, s * 0.62, 0.12, 0), -0.63, 0.08, 0.03, iron);
      for (let k = 0; k < 3; k++) drum(solid, lying(S, s * 0.62, 0.12, 0), -0.36 - k * 0.06, 0.14, 0.025, iron);
      /* The lamp on top: a square iron case with a round eye that looks up the line. */
      const L = sub(S, s * 1.05, 0.53, 0);
      solid.box(L, 0, 0.03, 0, 0.3, 0.06, 0.3, iron);
      solid.box(L, 0, 0.22, 0.03, 0.28, 0.32, 0.24, iron);
      solid.box(L, 0, 0.41, 0, 0.34, 0.06, 0.34, iron);
      solid.box(L, 0, 0.47, 0, 0.18, 0.07, 0.18, iron);
      drum(solid, lying(L, 0, 0.22, 0), -0.11, 0.14, 0.05, line);
      drum(glow, lying(L, 0, 0.22, 0), -0.14, 0.105, 0.04, c.accent);
      for (const e of [-1, 1]) glow.box(L, e * 0.145, 0.22, 0.03, 0.02, 0.14, 0.12, c.accent, FLAT);
      rod(solid, point(L, -0.09, 0.5, 0), point(L, -0.05, 0.62, 0), 0.025, iron);
      rod(solid, point(L, 0.09, 0.5, 0), point(L, 0.05, 0.62, 0), 0.025, iron);
      rod(solid, point(L, -0.06, 0.62, 0), point(L, 0.06, 0.62, 0), 0.025, iron);
    }
    /* The beam across: a heavy timber behind, and the striped board on its face, painted on the slant. */
    solid.box(S, 0, 0.12, 0.01, 3, 0.52, 0.28, post, PLANK);
    /* The board stands clear of the posts behind it, or the two faces flicker. */
    solid.box(S, 0, 0.12, -0.21, 2.92, 0.48, 0.04, c.accent, FLAT);
    for (let k = -3; k <= 3; k++) {
      /* A stripe is one leaning bar. The iron strips along the top and bottom cover its ends. */
      solid.box(tilt(S, k * 0.42, 0.12, -0.245, -0.62), 0, 0, 0, 0.19, 0.56, 0.02, INK, FLAT);
    }
    for (const y of [-0.15, 0.39]) solid.box(S, 0, y, -0.21, 3.04, 0.11, 0.13, iron, FLAT);
    for (const s of [-1, 1]) solid.box(S, s * 1.5, 0.12, -0.05, 0.08, 0.6, 0.52, iron);
    solid.box(S, 0, -0.52, 0.02, 2.4, 0.2, 0.18, post);

    /** The last length of track. The ridden rails stop where the marble does, so these carry on from their ends, on the same line and lean, to an iron shoe under the beam. */
    function track() {
      const t = curve.getTangentAt(1);
      const lean = bank(1);
      const flat = new THREE.Vector3().crossVectors(t, UP).normalize();
      const up = new THREE.Vector3().crossVectors(flat, t).normalize();
      const x = flat.clone().multiplyScalar(Math.cos(lean)).addScaledVector(up, -Math.sin(lean));
      const y = up.clone().multiplyScalar(Math.cos(lean)).addScaledVector(flat, Math.sin(lean));
      const gauge = 0.3;
      const drop = Math.sqrt((BALL + 0.08) ** 2 - gauge ** 2);
      const T: Frame = { o: curve.getPointAt(1).addScaledVector(y, -drop), x, y, z: t };
      const [from, to] = [0.004, 1.5];
      for (const s of [-1, 1]) {
        const rail = lying(T, s * gauge, 0, 0);
        drum(solid, rail, (from + to) / 2, 0.088, to - from, CREAM);
        /* Two plates bolted across the joint. They stand clear of the rails on both sides. */
        for (const e of [-1, 1]) {
          solid.box(T, s * gauge + e * 0.135, -0.005, 0.02, 0.035, 0.11, 0.56, iron, FLAT);
          for (const z of [-0.16, 0.2]) solid.box(T, s * gauge + e * 0.16, 0, z, 0.025, 0.045, 0.045, line, FLAT);
        }
        /* An iron chair on each sleeper, and the shoe that holds the rail's end, with a wedge on the rail in front of it. */
        for (const z of [0.62, 1.2]) solid.box(T, s * gauge, -0.075, z, 0.3, 0.07, 0.19, iron, FLAT);
        solid.box(T, s * gauge, 0.02, 1.52, 0.27, 0.32, 0.18, iron);
        solid.box(ramp(T, s * gauge, 0.1, 1.33, 0.55), 0, 0, 0, 0.15, 0.08, 0.32, iron, FLAT);
        for (const e of [-1, 1]) solid.box(T, s * gauge + e * 0.085, 0.13, 1.425, 0.045, 0.045, 0.03, line, FLAT);
      }
    }
  }

  /* ---- The head of the pier: the shelter and what stands round it ---- */
  function shelter() {
    /* It stands at the far end. On a wide screen the sign board hides everything right of about out 5 here, and on a phone everything left of about out 3.5.
       So the house ends at out 4.7, its clock gable stands at 3.4 where both see it, and a low canopy runs on to the right to finish the picture on a phone.
       P is a mirrored patch: its x runs to the left, which puts the lit office on the left and the open bay on the right. */
    const spot = sub(H, 1.1, 0.2, 18.2);
    const P: Frame = { ...spot, x: spot.x.clone().negate() };
    const [W, D, T] = [6.4, 4.4, 3];
    const trim = mix(CREAM, c.horizon, 0.12);
    const board = (f: Frame, cx: number, cy: number, w: number, h: number, seed: number) => {
      /* A wall of upright boards with a thin batten over every joint. */
      const n = Math.max(1, Math.round(w / 0.3));
      const r = dice(seed);
      for (let k = 0; k < n; k++) {
        const x = cx - w / 2 + ((k + 0.5) * w) / n;
        solid.box(f, x, cy, 0, w / n, h, 0.1, mix(wall, timber, r() * 0.22), FLAT);
        if (k) solid.box(f, x - w / n / 2, cy, -0.065, 0.05, h, 0.04, mix(wall, CREAM, 0.2), FLAT);
      }
    };
    /* A plank floor on a low stone footing, with one step along the front. */
    solid.box(P, 0, -0.11, 0, W + 0.5, 0.18, D + 0.5, mix(timber, CREAM, 0.3), STONE);
    solid.box(P, 0, -0.01, 0, W + 0.3, 0.06, D + 0.3, worn, PLANK);
    solid.box(P, -1.3, -0.15, -D / 2 - 0.45, 3.4, 0.1, 0.42, mix(timber, CREAM, 0.3), STONE);

    /* Posts, each on a block, with a curved bracket to each side under the front beam. */
    const posts = [-W / 2 + 0.1, -1.5, 0.5, W / 2 - 0.1];
    for (const z of [-D / 2 + 0.1, D / 2 - 0.1])
      for (const x of posts) {
        solid.box(P, x, T / 2, z, 0.17, T, 0.17, trim);
        solid.box(P, x, 0.22, z, 0.27, 0.42, 0.27, paint);
        solid.box(P, x, 0.46, z, 0.23, 0.06, 0.23, trim);
        solid.box(P, x, T - 0.62, z, 0.24, 0.07, 0.24, paint);
        if (z > 0) continue;
        for (const s of [-1, 1]) {
          if (Math.abs(x + s) > W / 2) continue;
          let a = point(P, x + s * 0.08, T - 0.8, z);
          for (let k = 1; k <= 5; k++) {
            const t = (k / 5) * HALF;
            const b = point(P, x + s * (0.08 + 0.62 * (1 - Math.cos(t))), T - 0.8 + 0.66 * Math.sin(t), z);
            rod(solid, a, b, 0.07, paint);
            a = b;
          }
        }
      }
    for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) solid.box(P, 0, T + 0.02, z, W + 0.3, 0.22, 0.2, trim);
    for (const x of posts) solid.box(P, x, T + 0.02, 0, 0.18, 0.2, D, trim);

    /* The back of the waiting room is boarded to the waist and open above it in small panes, so the city shows through. */
    const back = sub(P, 0, 0, D / 2 - 0.1);
    board(back, -1.3, 0.55, 3.6, 1.06, 3);
    solid.box(back, -1.3, 1.12, 0, 3.7, 0.09, 0.24, trim);
    for (let x = -3.1; x < 0.5; x += 0.6) solid.box(back, x, 2.02, 0, 0.05, 1.8, 0.06, trim, FLAT);
    for (const y of [1.72, 2.32]) solid.box(back, -1.3, y, 0, 3.7, 0.05, 0.06, trim, FLAT);
    const side = sub(P, -W / 2 + 0.1, 0, 0, HALF);
    board(side, 0, 0.55, D - 0.3, 1.06, 5);
    solid.box(side, 0, 1.12, 0, D - 0.2, 0.09, 0.24, trim);
    for (let x = -1.7; x < 1.8; x += 0.566) solid.box(side, x, 2.02, 0, 0.05, 1.8, 0.06, trim, FLAT);
    for (const y of [1.72, 2.32]) solid.box(side, 0, y, 0, D - 0.2, 0.05, 0.06, trim, FLAT);

    /* The ticket office fills the end toward the sun. Its light is on. */
    const face = sub(P, 1.8, 0, -D / 2 + 0.3);
    board(face, 0, 0.5, 2.6, 1, 7);
    board(face, 0, 2.7, 2.6, 0.5, 7);
    for (const s of [-1, 1]) board(face, s * 1.12, 1.72, 0.36, 1.46, 9 + s);
    glow.box(face, 0, 1.72, 0.03, 1.88, 1.46, 0.04, WARM, GLASS, 40);
    for (const s of [-1, 1]) solid.box(face, s * 0.95, 1.72, -0.06, 0.1, 1.56, 0.18, trim);
    solid.box(face, 0, 2.5, -0.07, 2.16, 0.12, 0.22, trim);
    solid.box(face, 0, 2.6, -0.11, 2.36, 0.07, 0.32, paint);
    solid.box(face, 0, 0.96, -0.2, 2.2, 0.09, 0.52, trim);
    for (const s of [-1, 1]) {
      beam(solid, point(face, s * 0.8, 0.9, -0.42), point(face, s * 0.8, 0.55, -0.08), 0.06, 0.08, paint);
      solid.box(face, s * 0.31, 1.72, -0.03, 0.05, 1.46, 0.07, trim, FLAT);
    }
    solid.box(face, 0, 2.08, -0.03, 1.88, 0.05, 0.07, trim, FLAT);
    /* Brass bars over the middle of the window, and a hatch to pass a ticket through. */
    for (let k = -2; k <= 2; k++) solid.box(face, k * 0.1, 1.62, -0.06, 0.02, 0.86, 0.02, c.accent, FLAT);
    solid.box(face, 0, 1.1, -0.05, 0.6, 0.18, 0.05, INK, FLAT);
    /* Someone left a bell and a cup on the counter. */
    drum(solid, sub(face, 0.62, 0, -0.3), 1.05, 0.07, 0.08, c.accent);
    solid.box(face, -0.6, 1.07, -0.3, 0.1, 0.13, 0.1, CREAM, FLAT);
    const far = sub(P, W / 2 - 0.1, 0, 0.1, -HALF);
    board(far, 0, 1.47, D - 0.5, 2.9, 11);
    /* The office's end wall has a lit window with a flower box, a printed notice and a seat under them. */
    glow.box(far, 0.75, 1.85, -0.075, 1.2, 1, 0.03, WARM, GLASS, 60);
    for (const s of [-1, 1]) solid.box(far, 0.75 + s * 0.63, 1.85, -0.11, 0.09, 1.12, 0.12, trim);
    for (const y of [1.33, 2.37]) solid.box(far, 0.75, y, -0.12, 1.42, 0.09, 0.16, trim);
    solid.box(far, 0.75, 2.46, -0.15, 1.56, 0.06, 0.26, paint);
    solid.box(far, 0.75, 1.85, -0.11, 0.05, 0.98, 0.05, trim, FLAT);
    solid.box(far, 0.75, 2.02, -0.11, 1.18, 0.05, 0.04, trim, FLAT);
    solid.box(far, -0.9, 1.65, -0.11, 0.86, 1.14, 0.06, dark);
    solid.box(far, -0.9, 1.65, -0.15, 0.72, 1, 0.03, CREAM, FLAT);
    solid.box(far, -0.9, 1.87, -0.175, 0.58, 0.42, 0.02, c.horizon, FLAT);
    drum(solid, lying(far, -0.9, 1.84, -0.2), 0, 0.13, 0.02, c.accent);
    for (let k = 0; k < 4; k++) solid.box(far, -0.9 - (k % 2) * 0.05, 1.52 - k * 0.09, -0.175, k % 2 ? 0.44 : 0.54, 0.03, 0.02, INK, FLAT);
    bench(sub(far, 0.95, -0.2, -0.82), 1.7);
    const rear = sub(P, 1.8, 0, D / 2 - 0.1, Math.PI);
    board(rear, 0, 1.47, 2.6, 2.9, 13);
    glow.box(rear, 0, 1.8, -0.07, 0.9, 1, 0.03, WARM, GLASS, 90);
    for (const s of [-1, 1]) solid.box(rear, s * 0.48, 1.8, -0.1, 0.08, 1.1, 0.1, trim);
    for (const y of [1.27, 1.8, 2.33]) solid.box(rear, 0, y, -0.1, 1.04, 0.07, 0.1, trim);
    /* The wall between the office and the waiting room, with a paneled door in it. */
    const inner = sub(P, 0.5, 0, 0.1, HALF);
    board(inner, 0, 1.47, D - 0.5, 2.9, 15);
    solid.box(inner, -0.3, 1.05, -0.08, 0.86, 2.06, 0.08, paint);
    for (const y of [0.55, 1.45]) solid.box(inner, -0.3, y, -0.13, 0.56, 0.62, 0.03, mix(paint, INK, 0.25), FLAT);
    drum(solid, lying(inner, 0.02, 1.02, -0.15), 0, 0.045, 0.06, c.accent);

    /* The bench along the back, with slats and iron ends, and a bag someone put down. */
    const seat = sub(P, -1.3, 0, D / 2 - 0.62);
    bench(seat, 3.2);
    const bag = sub(P, -0.3, 0, 0.1, 0.3);
    solid.box(bag, 0, 0.27, 0, 0.62, 0.46, 0.24, paint);
    for (const x of [-0.18, 0.18]) solid.box(bag, x, 0.27, 0, 0.06, 0.48, 0.26, dark, FLAT);
    solid.box(bag, 0, 0.55, 0, 0.2, 0.05, 0.05, dark, FLAT);
    /* A timetable in a frame on the inner wall: rows of printed lines. */
    const table = sub(P, 0.43, 1.7, -1.2, HALF);
    solid.box(table, 0, 0, -0.03, 0.8, 1, 0.06, dark);
    solid.box(table, 0, 0, -0.07, 0.68, 0.88, 0.03, CREAM, FLAT);
    for (let k = 0; k < 8; k++) solid.box(table, k % 3 ? -0.05 : 0, 0.34 - k * 0.095, -0.09, k % 3 ? 0.44 : 0.56, 0.03, 0.01, INK, FLAT);
    /* Two lamps on rods from the ceiling. */
    for (const x of [-2.2, -0.5]) {
      solid.box(P, x, 2.72, -0.3, 0.03, 0.6, 0.03, iron, FLAT);
      solid.box(P, x, 2.42, -0.3, 0.46, 0.07, 0.46, iron);
      solid.box(P, x, 2.49, -0.3, 0.24, 0.08, 0.24, iron);
      glow.box(P, x, 2.33, -0.3, 0.2, 0.12, 0.2, WARM, FLAT);
    }
    solid.box(P, 0, T + 0.15, 0, W + 0.1, 0.06, D + 0.1, mix(wall, CREAM, 0.2), PLANK);

    /* The roof: rows of shingles from each eave up to the ridge, every row lapping the one below. */
    const over = 0.75;
    const rise = 1.75;
    const run = D / 2 + over;
    const ang = Math.atan2(rise, run);
    const slope = Math.hypot(rise, run);
    const rows = 9;
    const L = W + 0.9;
    const tone = dice(31);
    for (const s of [-1, 1]) {
      const R = ramp(P, 0, T + 0.12 + rise / 2, (s * run) / 2, s * ang);
      solid.box(R, 0, 0, 0, L, 0.08, slope, dark, PLANK);
      for (let k = 0; k < rows; k++) {
        const zc = s * (slope / 2 - ((k + 0.5) * slope) / rows);
        const lap = ramp(R, 0, 0.09, zc, -s * 0.09);
        const n = 14;
        const off = k % 2 ? 0.5 : 0;
        for (let i = 0; i < n + (off ? 1 : 0); i++) {
          const a = Math.max(-L / 2, -L / 2 + ((i - off) * L) / n);
          const b = Math.min(L / 2, -L / 2 + ((i + 1 - off) * L) / n);
          solid.box(lap, (a + b) / 2, 0, 0, b - a - 0.012, 0.055, slope / rows + 0.07, mix(slate, paint, tone() * 0.22), FLAT);
        }
      }
      /* Rafter ends, the gutter, and the cut boards that hang from the eave. */
      for (let x = -L / 2 + 0.3; x < L / 2; x += 0.62) solid.box(R, x, -0.09, s * (slope / 2 - 0.45), 0.08, 0.12, 0.9, trim);
      const y = T + 0.12;
      solid.box(P, 0, y - 0.02, s * (run + 0.05), L, 0.12, 0.13, paint);
      const cut = Math.round(L / 0.15);
      for (let k = 0; k < cut; k++) {
        const h = [0.2, 0.3, 0.36, 0.3][k % 4]!;
        solid.box(P, -L / 2 + ((k + 0.5) * L) / cut, y - 0.08 - h / 2, s * run, L / cut - 0.012, h, 0.04, trim, FLAT);
      }
    }
    solid.box(P, 0, T + 0.12 + rise + 0.14, 0, L + 0.1, 0.12, 0.3, paint);
    for (let x = -L / 2 + 0.2; x <= L / 2; x += 0.42) solid.box(P, x, T + 0.12 + rise + 0.25, 0, 0.1, 0.13, 0.06, paint, FLAT);
    for (const e of [-1, 1]) {
      /* The end walls of the roof, boarded, and a carved board along each slope. */
      for (let k = 0; k < 7; k++) solid.box(P, e * (W / 2 - 0.05), T + 0.16 + ((k + 0.5) * rise) / 7, 0, 0.12, rise / 7, (D + 0.5) * (1 - (k + 0.5) / 7), mix(wall, timber, k % 2 ? 0.1 : 0.24), FLAT);
      for (const s of [-1, 1]) beam(solid, point(P, e * (L / 2 + 0.03), T + 0.08, s * run), point(P, e * (L / 2 + 0.03), T + 0.16 + rise, 0), 0.07, 0.24, trim);
      solid.box(P, e * (L / 2 + 0.03), T + rise + 0.36, 0, 0.13, 0.9, 0.13, trim);
      solid.box(P, e * (L / 2 + 0.03), T + rise + 0.88, 0, 0.2, 0.18, 0.2, c.accent);
      /* The round window, with the light on behind it. */
      const E: Frame = { o: point(P, e * (W / 2), T + 0.78, 0), x: P.z, y: P.x, z: P.y };
      drum(solid, E, e * 0.03, 0.36, 0.04, paint);
      drum(glow, E, e * 0.06, 0.27, 0.04, WARM);
      for (const a of [0, HALF]) solid.box(tilt({ ...E, y: E.z, z: E.y }, 0, 0, e * 0.095, a), 0, 0, 0, 0.54, 0.04, 0.02, trim, FLAT);
      /* A pipe from the gutter to the deck. */
      solid.box(P, e * (W / 2 + 0.16), T / 2 - 0.05, D / 2 + 0.12, 0.09, T + 0.1, 0.09, paint);
    }
    /* A stovepipe over the office. */
    solid.box(P, 2.3, T + 1.75, 0.9, 0.2, 1.7, 0.2, iron);
    solid.box(P, 2.3, T + 2.66, 0.9, 0.34, 0.06, 0.34, iron);
    solid.box(P, 2.3, T + 2.8, 0.9, 0.22, 0.05, 0.22, iron);
    lantern(solid, glow, sub(P, -2.3, 0, -D / 2 - 0.35), 2.45, 1.2);
    solid.box(P, -2.3, 2.87, -D / 2 - 0.15, 0.05, 0.05, 0.5, iron, FLAT);
    gable();
    canopy();

    /* A small gable over the way in, with the station clock in it and a pennant on top. */
    function gable() {
      const gx = -2.3;
      const zf = -run - 0.16;
      const y0 = T;
      const wide = 2.1;
      const up = 1.05;
      const G0 = sub(P, gx, 0, zf);
      board(G0, 0, y0 + 0.28, wide, 0.5, 21);
      for (let k = 0; k < 7; k++) solid.box(G0, 0, y0 + 0.53 + ((k + 0.5) * up) / 7, 0, wide * (1 - (k + 0.4) / 7), up / 7, 0.1, mix(wall, timber, k % 2 ? 0.06 : 0.18), FLAT);
      solid.box(G0, 0, y0 - 0.02, 0, wide + 0.2, 0.16, 0.2, trim);
      for (const s of [-1, 1]) {
        solid.box(P, gx + s * (wide / 2 - 0.05), y0 + 0.28, zf + 0.55, 0.1, 0.56, 1, mix(wall, timber, 0.15));
        beam(solid, point(P, gx + s * 0.8, T - 0.62, -D / 2 + 0.05), point(P, gx + s * 0.8, y0 - 0.08, zf + 0.04), 0.09, 0.12, paint);
        /* Each slope of its roof runs back until the main roof swallows it. */
        const a = Math.atan2(1.25, 1.3);
        const zc = -1.7;
        const R = tilt(P, gx + s * 0.65, y0 + 0.985, zc, -s * a);
        solid.box(R, 0, 0, 0, 1.8, 0.07, 3.2, dark, PLANK);
        for (let q = 0; q < 6; q++) {
          const lap = tilt(R, s * (-0.75 + q * 0.3), 0.075, 0, s * 0.08);
          for (let k = 0; k < 7; k++) solid.box(lap, 0, 0, -1.4 + k * 0.4 - (q % 2) * 0.12, 0.35, 0.05, 0.388, mix(slate, paint, tone() * 0.22), FLAT);
        }
        beam(solid, point(P, gx + s * 1.33, y0 + 0.32, zf - 0.21), point(P, gx, y0 + 1.6, zf - 0.21), 0.07, 0.2, trim);
      }
      solid.box(P, gx, y0 + 1.66, -1.72, 0.22, 0.1, 3.24, paint);
      /* The clock is built on a patch that is not mirrored, so it reads the right way round. */
      dial(sub(spot, -gx, y0 + 0.64, zf + 0.07), 0.76);
      const S = sub(spot, -gx, y0 + 1.7, zf - 0.1);
      solid.box(S, 0, 0.08, 0, 0.18, 0.16, 0.18, c.accent);
      solid.box(S, 0, 0.8, 0, 0.05, 1.5, 0.05, trim, FLAT);
      solid.box(S, 0, 1.58, 0, 0.1, 0.1, 0.1, c.accent, FLAT);
      for (let k = 0; k < 6; k++) solid.box(S, 0.09 + k * 0.13, 1.32 - k * 0.02, Math.sin(k * 0.9) * 0.04, 0.135, 0.4 * (1 - k / 7), 0.025, k % 2 ? CREAM : c.horizon, FLAT);
    }

    /** A low canopy on one row of posts, running on from the open end of the house: a seat, a stack of cases and three lamps under a seamed roof. */
    function canopy() {
      const [a, b] = [4.4, 10.7];
      const C = sub(H, 0, 0, 18.3);
      const long = b - a;
      const m = (a + b) / 2;
      const [ridge, eave, out] = [3.1, 2.76, 1.4];
      const lean = Math.atan2(ridge - eave, out);
      const width = Math.hypot(ridge - eave, out);
      solid.box(C, m, 2.68, 0, long - 0.1, 0.16, 0.14, trim);
      for (const x of [5.2, 7.65, 10.1]) {
        solid.box(C, x, 0.04, 0, 0.42, 0.08, 0.42, iron);
        solid.box(C, x, 0.24, 0, 0.27, 0.36, 0.27, paint);
        solid.box(C, x, 1.4, 0, 0.13, 2.4, 0.13, trim);
        for (const y of [0.46, 1.86]) solid.box(C, x, y, 0, 0.21, 0.07, 0.21, y > 1 ? paint : trim);
        solid.box(C, x, 2.67, 0, 0.1, 0.1, 2.5, trim);
        /* Curved iron brackets, out to each eave and along the beam. */
        for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const reach = ex ? 0.55 : 0.9;
          let p = point(C, x + ex * 0.07, 1.9, ez * 0.07);
          for (let k = 1; k <= 4; k++) {
            const t = (k / 4) * HALF;
            const w = 0.07 + reach * (1 - Math.cos(t));
            const q = point(C, x + ex * w, 1.9 + 0.7 * Math.sin(t), ez * w);
            rod(solid, p, q, 0.055, paint);
            p = q;
          }
        }
      }
      const n = 14;
      for (const s of [-1, 1]) {
        const R = ramp(C, m, (ridge + eave) / 2, (s * out) / 2, s * lean);
        for (let k = 0; k < n; k++) {
          const x = -long / 2 + ((k + 0.5) * long) / n;
          solid.box(R, x, 0, 0, long / n - 0.01, 0.05, width, mix(slate, paint, tone() * 0.2), FLAT);
          if (k) solid.box(R, x - long / n / 2, 0.04, 0, 0.04, 0.05, width, slate, FLAT);
        }
        solid.box(C, m, eave - 0.03, s * (out + 0.03), long + 0.04, 0.09, 0.09, paint);
        const cut = Math.round(long / 0.17);
        for (let k = 0; k < cut; k++) {
          const h = [0.14, 0.2, 0.25, 0.2][k % 4]!;
          solid.box(C, a + ((k + 0.5) * long) / cut, eave - 0.06 - h / 2, s * (out - 0.02), long / cut - 0.012, h, 0.035, trim, FLAT);
        }
      }
      solid.box(C, m, ridge + 0.05, 0, long + 0.06, 0.09, 0.2, paint);
      for (const x of [6.65, 8.95]) {
        solid.box(C, x, 2.52, 0, 0.03, 0.18, 0.03, iron, FLAT);
        solid.box(C, x, 2.42, 0, 0.42, 0.06, 0.42, iron);
        glow.box(C, x, 2.33, 0, 0.2, 0.12, 0.2, WARM, FLAT);
      }
      bench(sub(C, 6.65, 0, -0.35), 1.7);
      /* Three cases waiting for their owner. */
      const S = sub(C, 8.95, 0, -0.2, 0.15);
      for (const [y, w, h, d, tint] of [[0.18, 0.95, 0.32, 0.6, timber], [0.47, 0.8, 0.24, 0.52, paint], [0.69, 0.56, 0.18, 0.4, dark]] as const) {
        solid.box(S, 0, y, 0, w, h, d, tint);
        for (const e of [-1, 1]) solid.box(S, e * w * 0.3, y, 0, 0.05, h + 0.02, d + 0.03, line, FLAT);
        solid.box(S, 0, y + 0.02, -d / 2 - 0.02, 0.18, 0.04, 0.04, iron, FLAT);
      }
    }

    /* Tubs of flowers at the front corners. */
    for (const x of [-W / 2 - 0.1, W / 2 - 0.15]) {
      const tub = sub(P, x, -0.2, -D / 2 - 0.75);
      drum(solid, tub, 0.26, 0.34, 0.5, timber, PLANK);
      for (const y of [0.12, 0.42]) drum(solid, tub, y, 0.355, 0.05, iron);
      const leaf = dice(Math.round(x * 10) + 90);
      for (let k = 0; k < 16; k++) solid.box(sub(tub, 0, 0, 0, leaf() * 3), (leaf() - 0.5) * 0.46, 0.56 + leaf() * 0.34, (leaf() - 0.5) * 0.46, 0.15, 0.13, 0.15, k % 3 ? mix(c.top, c.horizon, 0.3) : k % 2 ? c.accent : c.horizon, FLAT);
    }

    clock(sub(H, 9.9, 0, 5));
    /* A telephone box at each front corner of the shelter: a wide screen shows the left one, a phone the right one. */
    telephone(sub(H, -2.9, 0, 14, 0.06));
    telephone(sub(H, 7.6, 0, 15.2, 0.2));
    postbox(sub(H, 4.95, 0, 13.4, 0.05));
    flag(sub(H, 15.7, 0, 19));
    telescope(sub(H, -2.9, 0, 6.4, -0.2));
    /* Gulls: on the ridge, on two posts of the fence, and on a pile by the boat. */
    gull(sub(P, -0.7, T + 0.12 + rise + 0.32, 0, 0.6));
    gull(sub(P, 1.5, T + 0.12 + rise + 0.32, 0, -0.9));
    gull(sub(H, 6.7, 1.12, deep - 0.36, 1.2));
    gull(sub(H, 11.2, 1.12, 0.4, -0.7));
    gull(sub(H, 5.4, sea + 3.61, -8.29, 0.4));
    /* Two seats out in the open, facing the city. */
    for (const [x, z] of [[7.8, 20.5], [12.4, 20.5]] as const) bench(sub(H, x, 0, z, Math.PI), 2.1);
    yard();
    lifebuoy(sub(H, RIGHT - 1.7, 0, 14.6));
    lifebuoy(at(-7.6, half(-7.6) - 0.45, 0, -0.5));

    /* A post at each front corner of the head, with a string of bulbs from one to the other, then on to the shelter and the flag mast. */
    const tops = [7, 15.6].map((x) => {
      const f = sub(H, x, 0, 1.1);
      solid.box(f, 0, 0.3, 0, 0.32, 0.6, 0.32, iron);
      solid.box(f, 0, 0.64, 0, 0.24, 0.1, 0.24, iron);
      solid.box(f, 0, 2.85, 0, 0.12, 4.5, 0.12, iron);
      for (const y of [1.1, 4.1]) solid.box(f, 0, y, 0, 0.19, 0.08, 0.19, iron);
      lantern(solid, glow, f, 5.33, 1.5);
      return point(f, 0, 5, 0);
    });
    bulbs(solid, glow, tops[0]!, tops[1]!, 0.6, 16, iron);
    bulbs(solid, glow, tops[0]!, point(P, -L / 2, T + 0.2, -run), 0.7, 18, iron);
    bulbs(solid, glow, tops[1]!, point(H, 15.7, 5, 19), 0.8, 22, iron);

    /* What was unloaded and not yet taken away. */
    const pallet = sub(H, 14.3, 0, 4.8, 0.2);
    for (let k = 0; k < 5; k++) solid.box(pallet, 0, 0.13, -0.8 + k * 0.4, 1.9, 0.06, 0.28, worn, FLAT);
    for (const x of [-0.8, 0, 0.8]) solid.box(pallet, x, 0.05, 0, 0.12, 0.1, 1.9, dark);
    crate(solid, pallet, -0.42, 0.16, 0.1, 0.8, timber, dark);
    crate(solid, pallet, 0.45, 0.16, -0.1, 0.7, worn, dark);
    crate(solid, pallet, -0.3, 0.96, 0.1, 0.56, mix(timber, CREAM, 0.3), dark);
    barrel(sub(H, 12.5, 0, 3.6), 0.32, 0.84);
    barrel(sub(H, 12.9, 0, 2.8), 0.32, 0.84);
    coil(sub(H, 5.4, 0, 2.2), 0.46);
  }

  /** A slatted seat with a back. The patch faces the way the sitter looks away from, so its back is on +z. */
  function bench(f: Frame, w: number) {
    for (let k = 0; k < 4; k++) solid.box(f, 0, 0.45, -0.21 + k * 0.14, w, 0.05, 0.11, k % 2 ? worn : timber, FLAT);
    const R = ramp(f, 0, 0.8, 0.31, -1.4);
    for (let k = 0; k < 4; k++) solid.box(R, 0, 0, -0.24 + k * 0.15, w, 0.05, 0.11, k % 2 ? worn : timber, FLAT);
    const n = w > 3 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = -(w / 2 - 0.12) + (i * (w - 0.24)) / (n - 1);
      for (const z of [-0.2, 0.24]) solid.box(f, x, 0.21, z, 0.06, 0.42, 0.06, iron);
      solid.box(f, x, 0.4, 0.02, 0.06, 0.06, 0.52, iron);
      rod(solid, point(f, x, 0.4, 0.3), point(f, x, 1.1, 0.42), 0.055, iron);
      solid.box(f, x, 0.66, 0, 0.06, 0.05, 0.56, iron);
      solid.box(f, x, 0.55, -0.24, 0.05, 0.2, 0.05, iron);
    }
  }

  function barrel(f: Frame, r: number, h: number) {
    drum(solid, f, h / 2, r, h, timber, PLANK);
    drum(solid, f, h / 2, r + 0.035, h * 0.5, mix(timber, CREAM, 0.08), PLANK);
    for (const y of [0.12, 0.3, 0.7, 0.88]) drum(solid, f, y * h, r + 0.05, 0.05, iron);
    drum(solid, f, h + 0.005, r - 0.05, 0.02, worn);
  }

  /** A clock on an iron column, with a lit face on both sides. */
  function clock(f: Frame) {
    drum(solid, f, 0.08, 0.42, 0.16, iron);
    drum(solid, f, 0.3, 0.3, 0.3, iron);
    drum(solid, f, 0.52, 0.22, 0.14, paint);
    drum(solid, f, 1.9, 0.09, 2.7, iron);
    for (const y of [1.15, 2.6]) drum(solid, f, y, 0.15, 0.1, paint);
    drum(solid, f, 3.2, 0.17, 0.16, iron);
    for (const s of [-1, 1]) {
      rope(solid, point(f, s * 0.08, 2.75, 0), point(f, s * 0.42, 3.3, 0), 0.05, 4, 0.05, paint);
    }
    const y = 3.86;
    drum(solid, lying(f, 0, y, 0), 0, 0.62, 0.26, iron);
    for (const s of [-1, 1]) {
      dial(sub(f, 0, y, 0, s < 0 ? 0 : Math.PI), 1);
    }
    solid.box(f, 0, y + 0.68, 0, 0.34, 0.1, 0.34, iron);
    solid.box(f, 0, y + 0.8, 0, 0.18, 0.16, 0.18, paint);
    solid.box(f, 0, y + 0.98, 0, 0.06, 0.24, 0.06, c.accent, FLAT);
  }

  /** A lit clock face, `s` times 0.6 in radius. It stands 0.12 to 0.21 in front of its patch. */
  function dial(F: Frame, s: number) {
    ring(solid, sub(F, 0, 0, -0.16), 0.55 * s, 0.09 * s, 0.08, 16, () => c.accent);
    drum(glow, lying(F, 0, 0, 0), -0.145, 0.5 * s, 0.03, WARM);
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      solid.box(tilt(F, Math.sin(a) * 0.41 * s, Math.cos(a) * 0.41 * s, -0.17, -a), 0, 0, 0, (k % 3 ? 0.025 : 0.045) * s, (k % 3 ? 0.06 : 0.1) * s, 0.02, INK, FLAT);
    }
    /* Ten to six, about when the sun goes down. */
    for (const [a, len, w] of [[-Math.PI / 3, 0.34, 0.035], [Math.PI - 0.09, 0.24, 0.05]] as const) solid.box(tilt(F, (Math.sin(a) * len * s) / 2, (Math.cos(a) * len * s) / 2, -0.19, -a), 0, 0, 0, w * s, (len + 0.06) * s, 0.02, INK, FLAT);
    drum(solid, lying(F, 0, 0, 0), -0.205, 0.04 * s, 0.02, INK);
  }

  /** What stands on the open right half of the head: a boat keel up on trestles for the winter, a net hung to dry, and a stack of pots. */
  function yard() {
    const B = sub(H, 11.3, 1.42, 11.4, 0.1);
    rowboat({ o: B.o, x: B.x.clone().negate(), y: B.y.clone().negate(), z: B.z }, 4.6, 1, 1, false, true);
    for (const [z, top] of [[-1.25, 0.76], [1.15, 0.72]] as const) {
      const T = sub(B, 0, -1.42, z);
      solid.box(T, 0, top - 0.06, 0, 1.9, 0.12, 0.14, dark);
      for (const x of [-0.75, 0.75]) for (const e of [-1, 1]) rod(solid, point(T, x, top - 0.1, 0), point(T, x + Math.sign(x) * 0.1, 0.02, e * 0.3), 0.08, timber);
      for (const x of [-0.8, 0.8]) solid.box(T, x, 0.3, 0, 0.06, 0.06, 0.42, timber, FLAT);
    }
    /* The net: a rail on three posts, and a mesh of thin cord that sags between them, with corks along its top. */
    const N = sub(H, 15.7, 0, 8.3, HALF);
    for (const x of [-2.2, 0, 2.2]) {
      solid.box(N, x, 1.15, 0, 0.13, 2.3, 0.13, dark);
      for (const e of [-1, 1]) rod(solid, point(N, x, 1.1, 0), point(N, x, 0.04, e * 0.55), 0.07, dark);
      solid.box(N, x, 2.33, 0, 0.2, 0.06, 0.2, worn);
    }
    solid.box(N, 0, 2.2, -0.1, 4.7, 0.08, 0.08, timber);
    const sag = (x: number, k: number) => point(N, x, 2.14 - k * 0.29 - (k / 6) * 0.22 * Math.abs(Math.sin((x * Math.PI) / 2.2)), -0.17 - 0.05 * Math.sin(x * 3 + k) * (k / 6));
    for (let k = 0; k <= 6; k++) for (let i = 0; i < 12; i++) rod(solid, sag(-2.1 + i * 0.35, k), sag(-2.1 + (i + 1) * 0.35, k), 0.022, line);
    for (let i = 0; i <= 12; i++) for (let k = 0; k < 6; k++) rod(solid, sag(-2.1 + i * 0.35, k), sag(-2.1 + i * 0.35, k + 1), 0.022, line);
    for (let i = 0; i < 12; i++) solid.box(N, -1.92 + i * 0.35, 2.17, -0.2, 0.13, 0.11, 0.1, i % 3 ? CREAM : c.horizon, FLAT);
    pot(sub(H, 15.4, 0, 16.3, 0.3));
    pot(sub(H, 15.5, 0, 17.05, -0.1));
    pot(sub(H, 15.45, 0.56, 16.65, 0.15));
    coil(sub(H, 12.6, 0, 17.4), 0.38);
  }

  /** A telephone box: three sides of small panes with the light on inside, and a domed roof. */
  function telephone(f: Frame) {
    const w = 0.96;
    solid.box(f, 0, 0.07, 0, w + 0.16, 0.14, w + 0.16, iron);
    solid.box(f, 0, 0.25, 0, w, 0.24, w, paint);
    glow.box(f, 0, 1.28, 0, w - 0.26, 1.84, w - 0.26, WARM, FLAT);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(f, a * (w / 2 - 0.055), 1.32, b * (w / 2 - 0.055), 0.12, 1.94, 0.12, paint);
    for (let k = 0; k < 4; k++) {
      const F = sub(f, 0, 0, 0, k * HALF);
      const z = -w / 2 + 0.05;
      if (k === 2) {
        solid.box(F, 0, 1.3, z, w - 0.2, 1.9, 0.05, paint);
        continue;
      }
      solid.box(F, 0, 0.46, z, w - 0.2, 0.2, 0.06, paint);
      for (const x of [-0.24, 0.24]) solid.box(F, x, 1.38, z, 0.03, 1.66, 0.045, paint, FLAT);
      for (let r = 1; r < 8; r++) {
        /* On the door one tall pane is left clear, so the telephone shows through it whole. */
        if (k === 0 && r > 2 && r < 6) for (const s of [-1, 1]) solid.box(F, s * 0.31, 0.56 + r * 0.205, z, 0.12, 0.03, 0.045, paint, FLAT);
        else solid.box(F, 0, 0.56 + r * 0.205, z, w - 0.22, 0.03, 0.045, paint, FLAT);
      }
      if (k === 0) {
        /* The telephone against the light: a case that widens to its foot, a pale dial, a cradle with the handset across it, and a cord that loops back. */
        const t = -w / 2 + 0.112;
        [0.15, 0.19, 0.23, 0.27].forEach((wide, i) => solid.box(F, 0.02, 1.48 - i * 0.065, t, wide, 0.066, 0.02, INK, FLAT));
        drum(solid, lying(F, 0.02, 1.38, t - 0.02), 0, 0.065, 0.012, CREAM);
        drum(solid, lying(F, 0.02, 1.38, t - 0.035), 0, 0.028, 0.012, INK);
        for (const s of [-1, 1]) {
          solid.box(F, 0.02 + s * 0.05, 1.535, t, 0.025, 0.06, 0.02, INK, FLAT);
          solid.box(tilt(F, 0.02 + s * 0.155, 1.555, t, -s * 0.3), 0, 0, 0, 0.08, 0.1, 0.03, INK, FLAT);
        }
        solid.box(F, 0.02, 1.595, t, 0.3, 0.045, 0.03, INK, FLAT);
        const cord = [[-0.14, 1.51], [-0.17, 1.4], [-0.175, 1.27], [-0.14, 1.18], [-0.08, 1.17], [-0.05, 1.26]] as const;
        for (let i = 0; i + 1 < cord.length; i++) rod(solid, point(F, cord[i]![0], cord[i]![1], t), point(F, cord[i + 1]![0], cord[i + 1]![1], t), 0.018, INK);
        solid.box(F, 0.02, 1.225, t, 0.4, 0.03, 0.03, dark, FLAT);
        solid.box(F, w / 2 - 0.13, 1.25, z - 0.045, 0.03, 0.2, 0.04, c.accent, FLAT);
      }
    }
    solid.box(f, 0, 2.36, 0, w + 0.06, 0.26, w + 0.06, paint);
    for (let k = 0; k < 4; k++) glow.box(sub(f, 0, 0, 0, k * HALF), 0, 2.36, -w / 2 - 0.035, 0.66, 0.13, 0.02, CREAM, FLAT);
    solid.box(f, 0, 2.52, 0, w + 0.14, 0.07, w + 0.14, paint);
    [0.88, 0.7, 0.46].forEach((s, i) => solid.box(f, 0, 2.59 + i * 0.07, 0, w * s, 0.08, w * s, paint));
  }

  /** A pillar box for letters. */
  function postbox(f: Frame) {
    drum(solid, f, 0.09, 0.36, 0.18, INK);
    drum(solid, f, 0.72, 0.3, 1.1, paint);
    drum(solid, f, 1.3, 0.36, 0.08, paint);
    drum(solid, f, 1.38, 0.3, 0.1, paint);
    drum(solid, f, 1.45, 0.18, 0.06, paint);
    solid.box(f, 0, 1.12, -0.29, 0.36, 0.13, 0.06, paint);
    solid.box(f, 0, 1.11, -0.325, 0.28, 0.045, 0.02, INK, FLAT);
    solid.box(f, 0, 0.84, -0.295, 0.22, 0.26, 0.03, CREAM, FLAT);
    for (let k = 0; k < 3; k++) solid.box(f, 0, 0.91 - k * 0.07, -0.315, 0.14, 0.02, 0.01, INK, FLAT);
    solid.box(f, 0.14, 0.5, -0.29, 0.04, 0.1, 0.03, c.accent, FLAT);
  }

  /** A mast with a yard, four stays, two halyards and a flag in the evening's three colors. */
  function flag(f: Frame) {
    const top = 10.6;
    solid.box(f, 0, 0.12, 0, 0.8, 0.24, 0.8, dark);
    for (const s of [-1, 1]) solid.box(f, s * 0.17, 0.75, 0, 0.1, 1.1, 0.3, iron);
    solid.box(f, 0, 2.7, 0, 0.2, 5, 0.2, trimmed());
    solid.box(f, 0, 7.4, 0, 0.14, 4.6, 0.14, trimmed());
    solid.box(f, 0, top - 0.5, 0, 0.09, 1.8, 0.09, trimmed());
    drum(solid, f, top + 0.45, 0.12, 0.12, c.accent);
    for (const y of [5.1, 5.35]) solid.box(f, 0, y, 0, 0.26, 0.08, 0.26, iron);
    solid.box(f, 0, 7.6, 0, 2.6, 0.09, 0.09, trimmed());
    solid.box(f, 0, 7.6, 0, 0.24, 0.16, 0.24, iron);
    for (const [x, z] of [[-0.95, -2], [0.95, -2], [-0.95, 2], [0.95, 2]] as const) {
      rod(solid, point(f, x, 0.1, z), point(f, 0, 7.75, 0), 0.03, iron);
      solid.box(f, x, 0.1, z, 0.16, 0.2, 0.16, iron);
    }
    for (const s of [-1, 1]) {
      rod(solid, point(f, s * 1.25, 7.6, 0), point(f, s * 0.12, 1.1, -0.1), 0.02, line);
      rod(solid, point(f, s * 1.25, 7.62, 0), point(f, 0, 9.1, 0), 0.025, iron);
    }
    rod(solid, point(f, -0.12, 1.1, -0.1), point(f, -0.1, top + 0.3, 0), 0.02, line);
    solid.box(f, 0, 1.12, -0.16, 0.36, 0.06, 0.08, iron);
    /* The flag is cut in upright strips, each a little further round, so it hangs in folds. */
    let p = point(f, 0.08, top - 0.35, 0);
    for (let k = 0; k < 12; k++) {
      const turn = Math.sin(k * 0.85) * 0.55;
      const q = p.clone().addScaledVector(f.x, 0.17 * Math.cos(turn)).addScaledVector(f.z, 0.17 * Math.sin(turn));
      q.y -= 0.012 * k;
      const F: Frame = { o: p.clone().add(q).multiplyScalar(0.5), ...sideways(p, q) };
      [c.horizon, CREAM, c.accent].forEach((tint, i) => solid.box(F, 0, 0.36 - i * 0.36, 0, 0.182, 0.36, 0.03, tint, FLAT));
      p = q;
    }
  }
  function trimmed() {
    return mix(CREAM, c.horizon, 0.18);
  }
  function sideways(p: THREE.Vector3, q: THREE.Vector3) {
    const x = q.clone().sub(p);
    x.y = 0;
    x.normalize();
    return { x, y: UP, z: new THREE.Vector3().crossVectors(x, UP).normalize() };
  }

  /** A telescope on an iron stand, aimed down the avenue at the sun. */
  function telescope(f: Frame) {
    drum(solid, f, 0.05, 0.42, 0.1, iron);
    drum(solid, f, 0.14, 0.28, 0.1, iron);
    drum(solid, f, 0.62, 0.09, 0.9, paint);
    drum(solid, f, 1.08, 0.14, 0.1, iron);
    for (const s of [-1, 1]) solid.box(f, s * 0.17, 1.27, 0, 0.05, 0.36, 0.12, iron);
    solid.box(f, 0, 1.13, 0, 0.38, 0.06, 0.14, iron);
    solid.box(f, 0.2, 0.86, -0.1, 0.16, 0.24, 0.16, paint);
    solid.box(f, 0.2, 0.9, -0.185, 0.02, 0.08, 0.02, INK, FLAT);
    const T = ramp(f, 0, 1.4, 0, -0.12);
    const tube = lying(T, 0, 0, 0);
    drum(solid, tube, 0.1, 0.13, 1, c.accent);
    drum(solid, tube, 0.72, 0.17, 0.34, iron);
    drum(solid, tube, 0.9, 0.185, 0.06, c.accent);
    drum(solid, tube, -0.48, 0.09, 0.24, iron);
    drum(solid, tube, -0.62, 0.11, 0.06, INK);
    for (const z of [-0.3, 0.3]) drum(solid, tube, z, 0.145, 0.05, iron);
    solid.box(T, 0, 0.18, -0.1, 0.05, 0.05, 0.46, iron, FLAT);
    solid.box(T, 0, 0.14, -0.28, 0.04, 0.08, 0.04, iron, FLAT);
    solid.box(T, 0, 0.14, 0.08, 0.04, 0.08, 0.04, iron, FLAT);
    /* A step for whoever is not tall enough. */
    solid.box(f, 0, 0.17, -0.85, 0.62, 0.05, 0.34, worn);
    for (const s of [-1, 1]) solid.box(f, s * 0.26, 0.07, -0.85, 0.05, 0.16, 0.3, dark);
  }

  /** A gull standing with its wings folded. */
  function gull(f: Frame) {
    for (const s of [-1, 1]) solid.box(f, s * 0.05, 0.07, 0, 0.02, 0.14, 0.02, c.accent, FLAT);
    const B = ramp(f, 0, 0.24, 0, -0.18);
    solid.box(B, 0, 0, 0, 0.17, 0.17, 0.36, CREAM, FLAT);
    solid.box(B, 0, 0.02, -0.25, 0.11, 0.09, 0.18, CREAM, FLAT);
    for (const s of [-1, 1]) {
      solid.box(B, s * 0.095, 0.03, -0.05, 0.03, 0.13, 0.4, slate, FLAT);
      solid.box(B, s * 0.05, 0.05, -0.33, 0.04, 0.04, 0.2, INK, FLAT);
    }
    solid.box(f, 0, 0.36, 0.15, 0.1, 0.18, 0.11, CREAM, FLAT);
    solid.box(f, 0, 0.47, 0.18, 0.13, 0.12, 0.15, CREAM, FLAT);
    solid.box(f, 0, 0.455, 0.3, 0.04, 0.04, 0.12, c.accent, FLAT);
    for (const s of [-1, 1]) solid.box(f, s * 0.067, 0.49, 0.2, 0.01, 0.03, 0.03, INK, FLAT);
  }

  /** A lifebuoy on a post. */
  function lifebuoy(f: Frame) {
    solid.box(f, 0, 0.78, 0, 0.13, 1.56, 0.13, dark);
    solid.box(f, 0, 1.59, 0, 0.2, 0.06, 0.2, worn);
    solid.box(f, 0, 1.37, -0.15, 0.09, 0.05, 0.24, iron, FLAT);
    ring(solid, sub(f, 0, 1.12, -0.18), 0.27, 0.13, 0.12, 16, (k) => (k % 4 < 2 ? c.horizon : CREAM));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.39;
      rod(solid, point(f, Math.cos(a) * 0.36, 1.12 + Math.sin(a) * 0.36, -0.18), point(f, Math.cos(a + HALF) * 0.36, 1.12 + Math.sin(a + HALF) * 0.36, -0.18), 0.02, line);
    }
  }

  /* ---- Down to the water ---- */
  function landing() {
    const treads = worn;
    /* The stair leaves the front of the head and runs down along its face to a landing halfway. */
    const mid = sea / 2;
    solid.box(H, 8.05, -0.06, -0.72, 1.7, 0.1, 1.42, worn, PLANK);
    solid.box(H, 8.05, -0.2, -0.72, 1.6, 0.18, 1.3, dark);
    for (const x of [7.35, 8.75]) beam(solid, point(H, x, -0.3, -1.3), point(H, x, -1.4, -0.1), 0.14, 0.14, dark);
    const [x0, x1] = [8.9, 12.6];
    const n = 13;
    for (const z of [-1.36, -0.24]) {
      beam(solid, point(H, x0, -0.22, z), point(H, x1, mid - 0.22, z), 0.09, 0.3, dark);
      beam(solid, point(H, x0, 0.92, z), point(H, x1, mid + 0.92, z), 0.07, 0.08, worn);
      for (let k = 0; k <= 4; k++) solid.box(H, x0 + ((x1 - x0) * k) / 4, 0.38 + (mid * k) / 4, z, 0.08, 1.1, 0.08, dark);
      beam(solid, point(H, x0, 0.45, z), point(H, x1, mid + 0.45, z), 0.04, 0.05, dark);
    }
    for (let k = 0; k < n; k++) solid.box(H, x0 + ((x1 - x0) * (k + 0.5)) / n, (mid * (k + 0.5)) / n, -0.8, 0.32, 0.06, 1.06, treads);
    fence([sub(H, 7.3, 0, 0.3), sub(H, 7.3, 0, -1.36), sub(H, 8.8, 0, -1.36)], old);

    const M = sub(H, 13.8, mid, -2);
    solid.box(M, 0, -0.06, 0, 2.5, 0.1, 3.8, worn, PLANK);
    for (const x of [-1.1, 0, 1.1]) solid.box(M, x, -0.24, 0, 0.18, 0.26, 3.7, dark);
    for (const z of [-1.6, 1.6]) {
      solid.box(M, 0, -0.46, z, 2.6, 0.22, 0.26, dark);
      for (const x of [-1, 1]) {
        pile(M, x, z, 0.3);
      }
      beam(solid, point(M, -1, -0.7, z - 0.2), point(M, 1, sea - mid + 0.9, z - 0.2), 0.09, 0.15, dark);
      beam(solid, point(M, 1, -0.7, z + 0.2), point(M, -1, sea - mid + 0.9, z + 0.2), 0.09, 0.15, dark);
    }
    fence([sub(M, -1.12, 0, -1.78), sub(M, 1.12, 0, -1.78), sub(M, 1.12, 0, 0), sub(M, 1.12, 0, 1.78)]);
    low(sub(M, 0.75, 0, -1.4));

    /* The gangway hinges on the landing and rolls on the float, so it can ride the tide. */
    const top = 0.5;
    const F = sub(H, 8.6, sea + top, -5.1);
    const g0 = point(H, 12.62, mid + 0.02, -2.9);
    const g1 = point(H, 5.6, sea + top + 0.14, -2.9);
    const cross = H.z;
    const lay = (k: number, z: number, y: number) => g0.clone().lerp(g1, k).addScaledVector(cross, z).addScaledVector(UP, y);
    for (const z of [-0.55, 0.55]) {
      beam(solid, lay(0, z, -0.1), lay(1, z, -0.1), 0.09, 0.22, iron);
      beam(solid, lay(0, z, 0.95), lay(1, z, 0.95), 0.06, 0.06, line);
      for (let k = 0; k <= 8; k++) rod(solid, lay(k / 8, z, -0.1), lay(k / 8, z, 0.95), 0.05, iron);
      for (let k = 0; k < 8; k++) rod(solid, lay(k / 8, z, k % 2 ? 0.95 : 0), lay((k + 1) / 8, z, k % 2 ? 0 : 0.95), 0.035, iron);
    }
    beam(solid, lay(0, 0, 0), lay(1, 0, 0), 1.02, 0.05, worn, FLAT);
    for (let k = 1; k < 22; k++) rod(solid, lay(k / 22, -0.5, 0.045), lay(k / 22, 0.5, 0.045), 0.05, dark);
    drum(solid, { o: lay(1, 0, -0.06), x: H.x, y: H.z, z: UP }, 0, 0.09, 1.2, iron);

    /* The float: boards on beams on tanks, with a rubbing strip and two tall piles it slides up and down on. */
    const [fw, fd] = [7.4, 5.7];
    for (let k = 0; k < 14; k++) solid.box(F, 0, -0.05 - roll() * 0.01, -fd / 2 + ((k + 0.5) * fd) / 14, fw, 0.1, fd / 14 - 0.02, mix(timber, worn, roll()));
    for (const s of [-1, 1]) {
      solid.box(F, 0, -0.22, s * (fd / 2 - 0.06), fw + 0.06, 0.26, 0.16, dark);
      solid.box(F, s * (fw / 2 - 0.06), -0.22, 0, 0.16, 0.26, fd - 0.2, dark);
      solid.box(F, 0, 0.06, s * (fd / 2 - 0.14), fw - 0.4, 0.12, 0.16, dark);
    }
    for (const x of [-2.6, -0.9, 0.9, 2.6]) solid.box(F, x, -0.6, 0, 1.1, 0.52, fd - 0.5, wet);
    for (const s of [-1, 1]) {
      const g = sub(F, s * (fw / 2 - 0.5), 0, -fd / 2 - 0.34);
      solid.pile(g, 0, 0, 0.32, 0.32, 2.9, dark);
      solid.box(g, 0, -0.1, 0, 0.38, 1.4, 0.38, wet);
      solid.box(g, 0, 0.72, 0, 0.41, 0.14, 0.41, line, FLAT);
      drum(solid, g, 2.96, 0.24, 0.12, CREAM);
      drum(solid, g, 3.06, 0.14, 0.1, CREAM);
      for (const e of [-1, 1]) solid.box(g, e * 0.25, 0.05, 0.1, 0.07, 0.1, 0.62, iron);
      solid.box(g, 0, 0.05, -0.24, 0.57, 0.1, 0.07, iron);
    }
    for (const x of [-1.9, 1.9]) cleat(sub(F, x, 0.12, -fd / 2 + 0.16, HALF));
    low(sub(F, -3.2, 0, -2.3));
    low(sub(F, 3.2, 0, -2.3));
    pot(sub(F, 2.1, 0, -1.2, 0.3));
    pot(sub(F, 2.9, 0, -0.5, -0.2));
    pot(sub(F, 2.45, 0.56, -0.85, 0.1));
    coil(sub(F, 0.7, 0, -1.4), 0.4);
    barrel(sub(F, -0.6, 0, -0.1), 0.27, 0.7);
    /* Two painted buoys left on their line. */
    for (const [x, z, tint] of [[1.3, -0.6, c.horizon], [1.05, -0.2, CREAM]] as const) {
      const B = sub(F, x, 0, z);
      drum(solid, B, 0.2, 0.17, 0.4, tint);
      drum(solid, B, 0.22, 0.18, 0.12, tint === CREAM ? c.horizon : CREAM);
      drum(solid, B, 0.44, 0.1, 0.1, tint);
      solid.box(B, 0, 0.62, 0, 0.04, 0.3, 0.04, dark, FLAT);
    }
    /* A small sailing boat lies outside the rowing boat. Its mast stands above the deck, so from the rail you can tell there is a landing down there. */
    const Y = sub(H, 8.9, sea + 0.16, -11.3, HALF);
    const sail = rowboat(Y, 6.6, 1.45, 1.35, false);
    rig(Y);
    rope(solid, point(rightSide(1), 0, -0.55, -0.02), sail.stern, 0.3, 7, 0.045, line);
    rope(solid, point(F, fw / 2 - 0.5, 0.4, -fd / 2 - 0.56), sail.bow, 0.12, 5, 0.045, line);
    const boat = rowboat(sub(H, 8.7, sea + 0.1, -5.1 - fd / 2 - 0.95, HALF));
    rope(solid, point(F, -1.9, 0.24, -fd / 2 + 0.16), boat.stern, 0.12, 5, 0.04, line);
    rope(solid, point(F, 1.9, 0.24, -fd / 2 + 0.16), boat.bow, 0.12, 5, 0.04, line);
  }

  /** One mast with its boom, a sail rolled up along it, stays to the bow and the sides, and a pennant. The bow is at +z. */
  function rig(f: Frame) {
    const z = 0.7;
    const top = 11.2;
    solid.box(f, 0, 3.2, z, 0.17, 6.2, 0.17, trimmed());
    solid.box(f, 0, 8.7, z, 0.12, 5, 0.12, trimmed());
    solid.box(f, 0, 6.2, z, 0.22, 0.16, 0.22, iron);
    solid.box(f, 0, 9.4, z, 1.5, 0.07, 0.07, iron);
    beam(solid, point(f, 0, 1.55, z - 0.1), point(f, 0, 1.75, -2.9), 0.1, 0.1, trimmed());
    /* The sail, rolled along the top of the boom. It is one long roll of eight-sided lengths, thick at the mast and thin at the end, pinched where each tie goes round it. */
    const boom = (w: number) => point(f, 0, 1.55 + (0.6 - w) * 0.057, w);
    const way = boom(-2.9).sub(boom(0.6)).normalize();
    const B: Frame = { o: boom(0.36), x: f.x, y: way, z: new THREE.Vector3().crossVectors(f.x, way) };
    const lift = Math.sign(B.z.y);
    const rolls = 15;
    const span = 3.08;
    for (let k = 0; k < rolls; k++) {
      const u = (k + 0.5) / rolls;
      const thick = (0.19 - 0.1 * u) * (k % 3 === 1 ? 1.1 : 0.98);
      /* Between the ties the cloth sinks a little onto the boom. */
      drum(solid, sub(B, 0, 0, lift * (0.045 + thick * (k % 3 === 1 ? 0.84 : 0.92))), u * span, thick, span / rolls + 0.03, k % 3 === 1 ? CREAM : mix(CREAM, timber, 0.08));
      if (k % 3 === 0) drum(solid, sub(B, 0, 0, lift * thick * 0.72), (k / rolls) * span + 0.02, thick * 1.14 + 0.012, 0.028, iron);
    }
    for (const s of [-1, 1]) {
      rod(solid, point(f, s * 0.75, 9.4, z), point(f, 0, top - 0.3, z), 0.025, iron);
      rod(solid, point(f, s * 1.02, 0.9, z - 0.25), point(f, s * 0.75, 9.4, z), 0.025, iron);
    }
    rod(solid, point(f, 0, 1.2, 3.2), point(f, 0, top - 0.6, z), 0.025, iron);
    rod(solid, point(f, 0, 1.75, -2.85), point(f, 0, top - 0.2, z), 0.02, line);
    solid.box(f, 0, top + 0.05, z, 0.12, 0.1, 0.12, c.accent, FLAT);
    for (let k = 0; k < 6; k++) solid.box(f, Math.sin(k * 0.8) * 0.05, top - 0.2 - k * 0.015, z - 0.14 - k * 0.15, 0.025, 0.3 * (1 - k / 7), 0.155, k % 2 ? CREAM : c.horizon, FLAT);
  }

  /** A lobster pot: a flat base, three hoops, and thin bars all round for the net. */
  function pot(f: Frame) {
    const [l, r] = [0.9, 0.28];
    /* A floor inside a heavy frame, so the pot stands as one thing. */
    solid.box(f, 0, 0.045, 0, l - 0.06, 0.03, r * 2 - 0.06, timber, FLAT);
    for (const e of [-1, 1]) {
      solid.box(f, 0, 0.055, e * r, l + 0.04, 0.11, 0.07, dark, FLAT);
      solid.box(f, e * (l / 2 - 0.02), 0.055, 0, 0.07, 0.1, r * 2 - 0.07, dark, FLAT);
    }
    const n = 7;
    const arc = (x: number, k: number) => point(f, x, 0.06 + Math.sin((k / n) * Math.PI) * (r + 0.18), -Math.cos((k / n) * Math.PI) * r);
    for (const x of [-l / 2 + 0.03, 0, l / 2 - 0.03]) for (let k = 0; k < n; k++) rod(solid, arc(x, k), arc(x, k + 1), 0.055, dark);
    for (let k = 1; k < n; k++) rod(solid, arc(-l / 2, k), arc(l / 2, k), 0.035, mix(dark, timber, 0.35));
    for (const s of [-1, 1]) for (const z of [-0.12, 0, 0.12]) solid.box(f, s * (l / 2 - 0.03), 0.26, z, 0.014, 0.34, 0.014, line, FLAT);
    for (const x of [-0.22, 0.22]) for (let k = 0; k < n; k++) rod(solid, arc(x, k), arc(x, k + 1), 0.014, line);
  }

  /** A rowing boat, planked in overlapping boards from a pointed bow to a flat stern. Its bow is at +z. It returns where its two ropes are tied. `kit` puts the oars and the loose things in it. `over` is for a boat lying keel up, where the bottom shows: it is painted dark below the waterline, with a line under every lap. */
  function rowboat(f: Frame, len = 4.6, wide = 1, high = 1, kit = true, over = false) {
    const long = len / 4.6;
    const N = 14;
    /* The lengths get shorter toward the bow, where the boards bend the most. */
    const cut = (k: number) => 1 - (1 - k / N) ** 1.8;
    const bottom = mix(c.top, c.horizon, 0.42);
    const hull = CREAM;
    const beamAt = (t: number) => 0.8 * wide * (t < 0.45 ? 0.72 + 0.28 * Math.sin((t / 0.45) * HALF) : Math.cos(((t - 0.45) / 0.55) * HALF) ** 0.92);
    /* The edges of four boards a side, from the keel up: how high each edge is, and how far out. Each board leans from one edge to the next and laps the one below, so the hull is closed. */
    const edges = [[-0.16, 0.02], [-0.08, 0.5], [0.1, 0.8], [0.31, 0.94], [0.555, 1]] as const;
    const spotY = (t: number, i: number) => (edges[i]![0] + 0.26 * (2 * t - 0.8) ** 2 * (0.4 + i * 0.15)) * high + 0.04;
    const spot = (t: number, s: number, i: number, inside = 1) => point(f, s * Math.max(0.03, beamAt(t) * edges[i]![1] * inside), spotY(t, i), (t - 0.5) * len);
    for (let k = 0; k < N; k++)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const low = spot(cut(k), s, i).add(spot(cut(k + 1), s, i)).multiplyScalar(0.5);
          const up = spot(cut(k), s, i + 1).add(spot(cut(k + 1), s, i + 1)).multiplyScalar(0.5);
          /* A board runs true along its lower edge, which is the one that shows. Its upper edge is under the next board, or under the rail at the top. */
          const x = spot(cut(k + 1), s, i).sub(spot(cut(k), s, i));
          const long = Math.max(x.length(), spot(cut(k + 1), s, i + 1).distanceTo(spot(cut(k), s, i + 1)));
          x.normalize();
          const y = up.clone().sub(low);
          y.addScaledVector(x, -y.dot(x));
          const tall = y.length();
          y.normalize();
          const z = new THREE.Vector3().crossVectors(x, y);
          const F: Frame = { o: low.add(up).multiplyScalar(0.5), x, y, z };
          const tint = i === 3 ? c.horizon : over && i < 2 ? mix(bottom, dark, i ? 0 : 0.2) : i % 2 ? hull : mix(hull, timber, 0.12);
          const side = Math.sign(z.dot(f.x) * s);
          solid.box(F, 0, -0.008, side * i * 0.008, long + 0.006, tall + 0.02, 0.045, tint, FLAT);
          if (over && i) solid.box(F, 0, -tall / 2, side * (0.022 + i * 0.008), long + 0.004, 0.026, 0.03, dark, FLAT);
        }
        const a = spot(cut(k), s, 4);
        const b = spot(cut(k + 1), s, 4);
        beam(solid, a, b, 0.11, 0.06, timber);
        if (k % 2 && k < 7) for (let i = 1; i < 4; i++) rod(solid, spot(cut(k + 0.5), s, i, 0.87), spot(cut(k + 0.5), s, i + 1, 0.9), 0.045, timber);
      }
    /* The floor, the keel, the stem and the stern board. */
    for (const x of [-0.22, 0, 0.22]) solid.box(f, x * wide, 0.03, -0.55 * long, 0.2 * wide, 0.05, 2.4 * long, timber, FLAT);
    /* The keel is one dark timber that follows the bottom from the stern to the stem. */
    for (let k = 0; k < N; k += 2) beam(solid, point(f, 0, spotY(cut(k), 0) - 0.045 * high, (cut(k) - 0.5) * len), point(f, 0, spotY(cut(k + 2), 0) - 0.045 * high, (cut(k + 2) - 0.5) * len), 0.1, 0.15 * high, dark, FLAT);
    solid.box(f, 0, 0.3 * high, len / 2 + 0.02, 0.09, high, 0.12, timber);
    /* The stern is stacked boards, each cut to the width of the hull at its own height, so it ends where the planks end. */
    for (let i = 0; i < 4; i++)
      for (let q = 0; q < 2; q++) {
        const [y0, y1] = [spotY(0, i), spotY(0, i + 1)];
        const out = beamAt(0) * THREE.MathUtils.lerp(edges[i]![1], edges[i + 1]![1], (q + 0.5) / 2) + 0.012;
        solid.box(f, 0, y0 + ((y1 - y0) * (q + 0.5)) / 2, -len / 2 + 0.035, 2 * out, (y1 - y0) / 2 - 0.006, 0.08, mix(timber, i % 2 ? worn : dark, 0.3), FLAT);
      }
    solid.box(f, 0, spotY(0, 4) + 0.02, -len / 2 + 0.03, 2 * beamAt(0) + 0.1, 0.06, 0.13, dark);
    /* Three seats, the locks, and a pair of oars laid across them. */
    for (const [z, w] of [[-1.75, 1.06], [-0.3, 1.38], [1.1, 0.96]] as const) solid.box(f, 0, 0.37 * high, z * long, w * wide, 0.06, 0.3, worn);
    if (kit) for (const s of [-1, 1]) {
      for (const e of [-0.06, 0.06]) solid.box(f, s * 0.8, 0.7, 0.2 + e, 0.05, 0.16, 0.03, iron, FLAT);
      const a = point(f, s * 0.3, 0.46, -2.2);
      const b = point(f, s * 0.22, 0.52, 1.2);
      rod(solid, a, b, 0.06, line);
      beam(solid, b, point(f, s * 0.2, 0.54, 1.85), 0.17, 0.035, c.horizon, FLAT);
      rod(solid, point(f, s * 0.3, 0.46, -2.42), a, 0.045, dark);
    }
    /* A bucket for bailing, and a folded coat of sailcloth in the bow. */
    if (kit) {
      drum(solid, sub(f, 0.05, 0, -1.2), 0.15, 0.13, 0.24, iron);
      solid.box(f, 0, 0.2, 1.28, 0.42, 0.2, 0.36, paint);
    }
    const stern = point(f, 0.5 * wide, 0.7 * high, -len / 2 + 0.1);
    const bow = point(f, 0, 0.8 * high, len / 2);
    /* The patch's z runs to the right of the pier, so the stern is the end nearer the rail. */
    return { stern, bow };
  }
}
