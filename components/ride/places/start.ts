import * as THREE from "three";
import { along, bank, LEN, stops, WATER } from "@/lib/ride";
import { BRICK, dice, FLAT, frame, GLASS, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { crate, CREAM, drum, G, HALF, INK, lantern, pane, rod, WARM, type Look, type Site } from "../parts";

/**
 * The start of the line: a small elevated station on a tall timber trestle, with
 * a stair down to a landing stage on the water. The rail leaves from between its
 * two platforms. The opening view of the whole site looks out from here, so the
 * city, the sun and the rail are its subject and the station frames them: a clock,
 * a ticket hut and a signal stand at the far end of the right platform, and two rows of small lamps in the track bed lead out to the water.
 *
 * Everything in the station is measured from one level patch, F, whose floor is
 * the top of the platforms at the place the rail begins. x is right, z is ahead.
 */
export function start({ solid, glow }: Site) {
  const c = stops[0]!;
  const F = frame(0, 0, G);
  /** The water, seen from the platform. */
  const SEA = WATER - F.o.y;

  /* Old timber gone violet in the dusk. The yellow and the lamps are the only bright things here. */
  const timber = mix(mix(c.top, c.horizon, 0.29), c.deep, 0.24);
  const plank = mix(mix(c.top, c.horizon, 0.25), CREAM, 0.13);
  const beam = mix(c.deep, c.horizon, 0.18);
  const dark = mix(c.deep, c.horizon, 0.08);
  const steel = mix(c.top, CREAM, 0.22);
  const stone = mix(c.top, CREAM, 0.38);
  const paint = mix(c.top, c.horizon, 0.68);
  const wall = mix(c.top, CREAM, 0.3);
  const trim = mix(c.top, CREAM, 0.7);
  const slate = mix(c.top, c.deep, 0.35);
  const rail = mix(CREAM, INK, 0.12);
  const L: Look = { wall, pier: mix(wall, CREAM, 0.2), stone: trim, dark, metal: dark };

  /* The two platforms, the head of the station that joins them, and how far each runs. */
  const RIGHT = { a: 2.05, b: 7.8, from: -23, to: 18.4 };
  const LEFT = { a: -6.2, b: -2.4, from: -23, to: 8 };
  const BACK = -29.9;
  /** The right edge of the head, where the station house stands. */
  const WIDE = 10.6;

  /** Floor boards laid across a stretch of platform, no two quite the same shade. */
  const boards = (a: number, b: number, from: number, to: number, seed: number) => {
    const roll = dice(seed);
    const n = Math.round((to - from) / 0.3);
    const s = (to - from) / n;
    for (let k = 0; k < n; k++) solid.box(F, (a + b) / 2, -0.06, from + (k + 0.5) * s, b - a, 0.12, s - 0.02, mix(plank, beam, roll() * 0.3), PLANK);
    /* The joists under the boards, which show in the gaps and along the edge. */
    for (const x of [a + 0.16, b - 0.16]) solid.box(F, x, -0.3, (from + to) / 2, 0.22, 0.34, to - from, beam);
    /* The inner ones are darker than the boards, so from below they read as timbers and not as one plate. */
    const inner = Math.round((b - a) / 0.75);
    for (let k = 1; k < inner; k++) solid.box(F, a + ((b - a) * k) / inner, -0.3, (from + to) / 2, 0.16, 0.34, to - from, mix(beam, c.deep, 0.6), FLAT);
    /* Short blocks between the joists stop them from twisting. */
    for (let z = from + 1.4; z < to - 0.4; z += 2.8) solid.box(F, (a + b) / 2, -0.27, z, b - a - 0.4, 0.24, 0.12, mix(beam, c.deep, 0.35), FLAT);
  };
  boards(RIGHT.a, RIGHT.b, RIGHT.from, RIGHT.to, 11);
  boards(LEFT.a, LEFT.b, LEFT.from, LEFT.to, 23);
  boards(LEFT.a, WIDE, BACK, RIGHT.from - 0.02, 31);
  /* The yellow line along each platform edge, in short painted plates. */
  for (const [x, p] of [[RIGHT.a + 0.36, RIGHT], [LEFT.b - 0.36, LEFT]] as const) {
    for (let z = p.from + 0.3; z < p.to - 0.6; z += 0.92) solid.box(F, x, 0.015, z + 0.42, 0.2, 0.05, 0.86, c.accent, FLAT);
  }
  /* A steel nosing along the edges beside the track and across the ends. */
  for (const [x, p] of [[RIGHT.a - 0.05, RIGHT], [LEFT.b + 0.05, LEFT]] as const) solid.box(F, x, -0.1, (p.from + p.to) / 2, 0.1, 0.24, p.to - p.from, steel);
  for (const p of [RIGHT, LEFT]) solid.box(F, (p.a + p.b) / 2, -0.2, p.to + 0.06, p.b - p.a, 0.44, 0.12, beam);

  /*
   * The track bed between the platforms: old boards hung under the caps, so the
   * eye runs along the rails and not down into the trestle. Each row is two boards
   * that meet over a different bearer, with a bolt at each side of the joint. A
   * lined face drops to it on each side, with a row of small hooded lamps let into it.
   */
  const bed = { a: LEFT.b, b: RIGHT.a, from: -20.6, to: 7.9 };
  const grime = dice(47);
  for (let k = 0; k < 64; k++) {
    const e = bed.from + (k + 0.5) * 0.446;
    const j = [-1.05, 0.75, -0.55, 1.05][k % 4]!;
    for (const [a, b] of [[bed.a + 0.02, j - 0.012], [j + 0.012, bed.b - 0.02]] as const) solid.box(F, (a + b) / 2, -0.88, e, b - a, 0.08, 0.4, mix(dark, plank, 0.1 + grime() * 0.24), PLANK);
    for (const o of [-0.1, 0.1]) solid.box(F, j + o, -0.833, e, 0.055, 0.03, 0.055, steel, FLAT);
  }
  solid.box(F, (bed.a + bed.b) / 2, -0.97, bed.to, bed.b - bed.a + 0.3, 0.2, 0.16, beam);
  /* Three long timbers carry the boards from below, held up to each cap by a steel stirrup. */
  for (const x of [-1.9, -0.17, 1.55]) {
    solid.box(F, x, -1.02, (bed.from + bed.to) / 2, 0.18, 0.2, bed.to - bed.from - 0.2, mix(beam, timber, 0.45));
    for (const z of [-17, -11.2, -5.4, 0.8, 6.4]) {
      solid.box(F, x, -1.135, z, 0.34, 0.03, 0.14, steel, FLAT);
      for (const s of [-1, 1]) solid.box(F, x + s * 0.13, -0.85, z, 0.035, 0.58, 0.14, steel, FLAT);
    }
  }
  /* Bearers lie across under the track's two long timbers, a bolt through each crossing and a steel shoe at each end. */
  for (const c0 of [-17, -11.2, -5.4, 0.8]) for (const e of [1.4, 2.8, 4.2]) {
    const z = c0 + e;
    if (z > 5) continue;
    solid.box(F, (bed.a + bed.b) / 2, -0.54, z, bed.b - bed.a - 0.1, 0.14, 0.2, mix(timber, beam, 0.35), PLANK);
    for (const x of [bed.a + 0.12, bed.b - 0.12]) solid.box(F, x, -0.545, z, 0.14, 0.19, 0.27, steel, FLAT);
    for (const s of [-1, 1]) solid.box(F, s * 0.64, -0.45, z, 0.09, 0.05, 0.09, trim, FLAT);
  }
  /* A drain runs down the left side: two steel lips with a dark run between them and a grating over it. */
  for (const s of [-1, 1]) solid.box(F, -1.72 + s * 0.17, -0.81, (bed.from + bed.to) / 2, 0.05, 0.07, bed.to - bed.from, mix(steel, dark, 0.35), FLAT);
  solid.box(F, -1.72, -0.83, (bed.from + bed.to) / 2, 0.29, 0.03, bed.to - bed.from, c.deep, FLAT);
  for (let z = bed.from + 0.3; z < bed.to; z += 0.2) solid.box(F, -1.72, -0.79, z, 0.29, 0.03, 0.09, mix(steel, dark, 0.55), FLAT);
  /* The cables for the lamps run down the right side in two pipes, clamped to the boards, through a box at each bent. */
  for (const [x, t, k] of [[1.42, 0.07, mix(paint, dark, 0.45)], [1.55, 0.05, steel]] as const) solid.box(F, x, -0.79, (bed.from + bed.to) / 2, t, t, bed.to - bed.from - 0.1, k, FLAT);
  for (let z = bed.from + 0.9; z < bed.to; z += 1.4) solid.box(F, 1.485, -0.785, z, 0.3, 0.1, 0.07, dark, FLAT);
  for (const z of [-14.6, -8.6, -2.6, 3.2]) {
    solid.box(F, 1.5, -0.73, z, 0.44, 0.22, 0.56, steel);
    solid.box(F, 1.5, -0.605, z, 0.36, 0.03, 0.48, mix(steel, trim, 0.5), FLAT);
    solid.box(F, 1.5, -0.585, z, 0.12, 0.02, 0.2, c.accent, FLAT);
    solid.box(F, 1.85, -0.73, z, 0.3, 0.05, 0.05, mix(paint, dark, 0.45), FLAT);
  }
  for (const [x, s, p] of [[RIGHT.a, -1, RIGHT], [LEFT.b, 1, LEFT]] as const) {
    solid.box(F, x - s * 0.02, -0.54, (p.from + p.to) / 2, 0.08, 0.62, p.to - p.from - 0.04, mix(c.top, dark, 0.5), PLANK);
    for (let z = p.from + 1.2; z < p.to - 0.3; z += 1.6) {
      glow.box(F, x + s * 0.045, -0.46, z, 0.05, 0.1, 0.24, WARM, FLAT);
      solid.box(F, x + s * 0.07, -0.385, z, 0.1, 0.03, 0.32, steel, FLAT);
      solid.box(F, x + s * 0.05, -0.535, z, 0.06, 0.03, 0.3, steel, FLAT);
      /* An upright strap between each pair of lamps. */
      solid.box(F, x + s * 0.035, -0.54, z + 0.8, 0.05, 0.6, 0.12, beam, FLAT);
    }
  }

  /** Two timbers crossed between two uprights, with a plate and bolts where they meet. */
  const cross = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3, t: number, color: string) => {
    rod(solid, a, e, t, color);
    rod(solid, b, d, t * 0.94, color);
  };
  /** One bent of the trestle: legs standing on footings in the water, tied across at every tier and crossed between. */
  const bent = (P: Frame, top: number, tops: number[], feet: number[], tiers: number, t: number, sea: number, ch = 0.36, over = 2.6, wood = timber, tie = beam) => {
    const w0 = tops[0]!;
    const w1 = tops[tops.length - 1]!;
    /* The cap: two timbers clamped side by side, with a steel strap over each leg. */
    const cap = w1 - w0 + t * over;
    for (const s of [-1, 1]) solid.box(P, (w0 + w1) / 2, top - ch / 2, s * t * 0.4, cap, ch, t * 0.68, s < 0 ? tie : mix(tie, wood, 0.4), PLANK);
    for (const x of tops) solid.box(P, x, top - ch / 2 - 0.02, 0, 0.12 * (ch / 0.36), ch - 0.02, t * 1.6, steel, FLAT);
    const at = (i: number, k: number) => {
      const q = k / tiers;
      return point(P, tops[i]! + (feet[i]! - tops[i]!) * q, top - ch + 0.03 + (sea + 0.67 - top + ch) * q, 0);
    };
    for (let i = 0; i < tops.length; i++) {
      rod(solid, at(i, 0), at(i, tiers).add(new THREE.Vector3(0, -1.6, 0)), t, wood);
      /* The footing: a stone block with a wider one under it at the waterline. */
      solid.box(P, feet[i]!, sea + 0.35, 0, t * 2.3, 0.7, t * 2.3, stone, STONE);
      solid.box(P, feet[i]!, sea - 0.2, 0, t * 3.4, 0.7, t * 3.4, mix(stone, dark, 0.35), STONE);
    }
    for (let k = 1; k <= tiers; k++) {
      const a = at(0, k);
      const b = at(tops.length - 1, k);
      if (k < tiers) for (const s of [-1, 1]) rod(solid, a.clone().addScaledVector(P.x, -0.35).addScaledVector(P.z, s * t * 0.62), b.clone().addScaledVector(P.x, 0.35).addScaledVector(P.z, s * t * 0.62), t * 0.62, tie);
      for (let i = 0; i + 1 < tops.length; i++) {
        const o = P.z.clone().multiplyScalar((i % 2 ? 1 : -1) * t * 0.3);
        cross(at(i, k - 1).add(o), at(i + 1, k - 1).add(o), at(i, k).add(o), at(i + 1, k).add(o), t * 0.42, mix(wood, tie, 0.5));
      }
    }
    /* Steel plates bolted over the joints. */
    for (let k = 1; k < tiers; k++) for (let i = 0; i < tops.length; i++) solid.box({ ...P, o: at(i, k) }, 0, 0, 0, t * 1.25, t * 1.5, t * 2.2, steel, FLAT);
    return at;
  };

  /* The station's own trestle: nine bents, the outer legs leaning out. Two wide ones carry the head and the last two only the end of the right platform. */
  const line = [-28.6, -22.8, -17, -11.2, -5.4, 0.8, 6.4, 11.4, 17.2].map((z, i) => {
    const P = sub(F, 0, 0, z);
    if (i > 6) return { left: 0, right: 1, at: bent(P, -0.47, [2.9, 7.1], [3.5, 8.7], 4, 0.34, SEA, 0.36, 4.7) };
    const wide = i < 2;
    return { left: 0, right: wide ? 5 : 4, at: bent(P, -0.47, wide ? [-5.7, -2.7, 0, 3, 6.6, 10.1] : [-5.7, -2.7, 0, 3, 7.2], wide ? [-7.6, -3.4, 0, 3.6, 7.8, 12.2] : [-7.6, -3.4, 0, 3.6, 8.8], 4, 0.34, SEA, 0.36, 2.6, timber, mix(beam, c.deep, 0.35)) };
  });
  for (let b = 0; b + 1 < line.length; b++) {
    const [p, q] = [line[b]!, line[b + 1]!];
    /* Tied along the outer legs and down the middle. Past the left platform only the right side goes on. */
    const runs = b === 6 ? [[3, 0], [p.right, q.right]] : b === 7 ? [[0, 0], [1, 1]] : [[p.left, q.left], [2, 2], [p.right, q.right]];
    runs.forEach(([i, j], n) => {
      for (let k = 1; k <= 4; k++) {
        if (k < 4) rod(solid, p.at(i!, k), q.at(j!, k), 0.2, beam);
        if ((b + k) % 2 || n !== 1) cross(p.at(i!, k - 1), q.at(j!, k - 1), p.at(i!, k), q.at(j!, k), 0.14, mix(timber, beam, 0.5));
      }
    });
  }

  /* The track behind the marble: two rails on ties, carried on two long timbers, run back level to the buffers. */
  const END = -20.6;
  for (const s of [-1, 1]) {
    /* Each rail is a round bar like the one the marble rides, made of two square ones turned against each other. */
    for (const a of [0, Math.PI / 4]) solid.box(tilt(F, s * 0.3, 0.24, END / 2, a), 0, 0, 0, 0.13, 0.13, -END, rail, FLAT);
    solid.box(F, s * 0.3, 0.13, END / 2 - 0.02, 0.1, 0.1, -END, steel, FLAT);
    solid.box(F, s * 0.42, -0.24, END / 2 + 0.1, 0.24, 0.42, -END, beam);
    /* A bolted plate over each joint. */
    for (let z = -0.1; z > END; z -= 5) {
      solid.box(F, s * 0.4, 0.2, z, 0.05, 0.12, 0.7, steel, FLAT);
      for (const e of [-0.22, 0, 0.22]) solid.box(F, s * 0.44, 0.2, z + e, 0.05, 0.05, 0.05, trim, FLAT);
    }
  }
  for (let z = -0.55; z > END; z -= 0.62) {
    solid.box(F, 0, 0.03, z, 1.16, 0.12, 0.17, mix(plank, beam, 0.3), FLAT);
    for (const s of [-1, 1]) solid.box(F, s * 0.3, 0.1, z, 0.24, 0.03, 0.13, steel, FLAT);
  }

  /* Past the station the rail runs out on a narrow trestle of its own, all the way to the next place. */
  /* Its timber is darker than the station's, so the pale rails stand clear of it. */
  const pitch = mix(timber, c.deep, 0.42);
  const tar = mix(beam, c.deep, 0.42);
  const next = (d: number) => frame(along(0, d), 0, -0.82);
  let last: ReturnType<typeof bent> | null = null;
  for (let d = 12; d < 57; d += 4.8) {
    const P = next(d);
    const at = bent(P, -0.13, [-0.6, 0.6], [-2, 2], 4, 0.18, WATER - P.o.y, 0.2, 1.4, pitch, tar);
    if (last) for (const i of [0, 1]) for (let k = 1; k <= 3; k++) {
      rod(solid, last(i, k), at(i, k), 0.13, tar);
      if (k > 1) rod(solid, last(i, k - 1), at(i, k), 0.1, tar);
    }
    last = at;
    /* A small lamp on each end of the cap, below the rail, so the line can be followed in the dark. */
    for (const s of [-1, 1]) {
      solid.box(P, s * 0.67, -0.115, 0, 0.1, 0.04, 0.1, dark, FLAT);
      glow.box(P, s * 0.67, -0.06, 0, 0.07, 0.07, 0.07, WARM, FLAT);
      solid.box(P, s * 0.67, -0.015, 0, 0.11, 0.025, 0.11, dark, FLAT);
    }
  }
  /* Two long timbers under the rail, ending where the next place begins, and three more ties between each pair of the rail's own. They are the same size as the rail's ties and one quiet tone, and lean into the turn as it does. */
  for (let k = 0; k < 25; k++) for (const s of [-1, 1]) rod(solid, point(next(k * 2.4), s * 0.33, -0.055, 0), point(next((k + 1) * 2.4), s * 0.33, -0.055, 0), 0.15, tar);
  /* The last stretch reaches past the last bent, so a strut runs up to it from each leg, tied across at the top. */
  if (last) for (const i of [0, 1]) rod(solid, last(i, 1), point(next(59.5), (i ? 1 : -1) * 0.33, -0.16, 0), 0.13, tar);
  solid.box(next(59.5), 0, -0.17, 0, 0.94, 0.1, 0.14, tar, FLAT);
  const sleeper = mix(mix(CREAM, INK, 0.6), plank, 0.3);
  const gap = (LEN * 4) / 900;
  for (let k = 0; k * gap < 60; k++) for (const e of [0.25, 0.5, 0.75]) {
    const u = along(0, (k + e) * gap);
    solid.box(tilt(frame(u), 0, 0, 0, -bank(u)), 0, -0.755, 0, 0.88, 0.08, 0.14, sleeper, FLAT);
  }

  /* The stair down to the water: four flights off the end of the right platform, with a landing between each. */
  const SX = 6.7;
  const SW = 1.7;
  const RUN = 6.2;
  const REST = 1.7;
  const STAGE = SEA + 0.9;
  const fall = STAGE / 4;
  const handrail = (a: THREE.Vector3, b: THREE.Vector3, n: number) => {
    const up = new THREE.Vector3(0, 1, 0);
    rod(solid, a.clone().addScaledVector(up, 1), b.clone().addScaledVector(up, 1), 0.08, paint);
    rod(solid, a.clone().addScaledVector(up, 0.52), b.clone().addScaledVector(up, 0.52), 0.045, steel);
    for (let k = 0; k <= n; k++) {
      const o = a.clone().lerp(b, k / n);
      solid.box({ ...F, o }, 0, 0.48, 0, 0.07, 1.02, 0.07, k % 3 ? steel : paint, FLAT);
    }
  };
  let z = RIGHT.to + 0.12;
  for (let k = 0; k < 4; k++) {
    const y = fall * k;
    const steps = 18;
    for (let i = 0; i < steps; i++) solid.box(F, SX, y + (fall * (i + 1)) / steps - 0.03, z + ((i + 0.5) * RUN) / steps, SW, 0.07, RUN / steps + 0.06, mix(plank, beam, (i % 3) * 0.12), PLANK);
    for (const s of [-1, 1]) {
      const x = SX + s * (SW / 2 + 0.05);
      rod(solid, point(F, x, y - 0.18, z - 0.1), point(F, x, y + fall - 0.18, z + RUN), 0.26, beam);
      handrail(point(F, x, y, z), point(F, x, y + fall, z + RUN), 9);
    }
    z += RUN;
    if (k === 3) break;
    const y1 = fall * (k + 1);
    solid.box(F, SX, y1 - 0.07, z + REST / 2, SW + 0.3, 0.14, REST, plank, PLANK);
    for (const s of [-1, 1]) handrail(point(F, SX + s * (SW / 2 + 0.05), y1, z + 0.1), point(F, SX + s * (SW / 2 + 0.05), y1, z + REST - 0.1), 2);
    bent(sub(F, SX, 0, z + REST / 2), y1 - 0.16, [-0.8, 0.8], [-1.1 - (3 - k) * 0.3, 1.1 + (3 - k) * 0.3], 3 - k, 0.22, SEA);
    /* A lantern on a bent post lights each landing. */
    const p = sub(F, SX + SW / 2 + 0.05, y1, z + REST / 2);
    solid.box(p, 0, 1.15, 0, 0.09, 2.3, 0.09, dark);
    solid.box(p, -0.2, 2.3, 0, 0.5, 0.05, 0.05, dark, FLAT);
    rod(solid, point(p, 0, 2, 0), point(p, -0.28, 2.29, 0), 0.04, dark);
    lantern(solid, glow, sub(p, -0.4, 0, 0), 2.05, 0.95);
    z += REST;
  }

  /* The landing stage at the foot of the stair, floating between its piles. */
  const S = sub(F, SX + 3.2, STAGE, z + 3.6);
  for (let k = 0; k < 18; k++) solid.box(S, 0, -0.07, -3.6 + (k + 0.5) * 0.42, 8, 0.14, 0.395, mix(plank, beam, (k % 4) * 0.1), PLANK);
  for (const x of [-3.8, -1.3, 1.3, 3.8]) solid.box(S, x, -0.4, 0.18, 0.4, 0.5, 7.7, beam);
  for (const s of [-1, 1]) for (const e of [-3.3, 0.2, 3.7]) {
    solid.pile(S, s * 4.25, e, 0.36, 0.36, 1.5, timber);
    solid.box(S, s * 4.25, 1.55, e, 0.46, 0.12, 0.46, steel);
    solid.box(S, s * 4.25, 0.3, e, 0.5, 0.16, 0.5, dark);
  }
  /* Two lamps, two cleats, and a coil of rope beside each. */
  for (const s of [-1, 1]) {
    const p = sub(S, s * 3.4, 0, 3.4);
    solid.box(p, 0, 1.3, 0, 0.12, 2.6, 0.12, dark);
    solid.box(p, 0, 0.12, 0, 0.3, 0.24, 0.3, dark);
    solid.box(p, 0, 2.62, -0.2, 0.08, 0.08, 0.6, dark);
    lantern(solid, glow, sub(p, 0, 0, -0.42), 2.25, 1.2);
    const q = sub(S, 3.5, 0, s * 1.5);
    solid.box(q, 0, 0.1, 0, 0.16, 0.2, 0.2, steel);
    solid.box(q, 0, 0.24, 0, 0.14, 0.1, 0.66, steel);
    drum(solid, sub(q, -0.7, 0, 0.3), 0.05, 0.32, 0.1, trim);
    drum(solid, sub(q, -0.7, 0, 0.3), 0.14, 0.26, 0.1, trim);
  }
  crate(solid, S, -2.7, 0, 2, 0.8, wall, dark);
  crate(solid, sub(S, -1.6, 0, 2.5, 0.4), 0, 0, 0, 0.6, plank, dark);

  /* A rowing boat tied up beside it: a keel, five strakes a side flaring out, ribs, three seats and two oars. */
  const B = sub(S, 5.9, -0.9, 0.2);
  const half = (t: number, k: number) => (0.34 + k * 0.115) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.6);
  for (let k = 0; k < 5; k++) for (let i = 0; i < 12; i++) {
    const t0 = -0.99 + (i / 12) * 1.9;
    const t1 = -0.99 + ((i + 1) / 12) * 1.9;
    const sheer = (t: number) => k * 0.15 + t * t * 0.05 * k;
    for (const s of [-1, 1]) {
      const a = point(B, s * half(t0, k), sheer(t0), t0 * 2.6);
      const b = point(B, s * half(t1, k), sheer(t1), t1 * 2.6);
      rod(solid, a, b, k === 4 ? 0.13 : 0.16, k === 4 ? c.accent : k % 2 ? trim : mix(trim, wall, 0.25));
    }
  }
  solid.box(B, 0, 0.02, -0.1, 0.72, 0.08, 4.3, beam, PLANK);
  solid.box(B, 0, 0.3, 2.36, 0.72, 0.62, 0.1, trim);
  for (const e of [-1.4, 0, 1.3]) solid.box(B, 0, 0.42, e, 1.36, 0.07, 0.36, plank, PLANK);
  for (const s of [-1, 1]) rod(solid, point(B, s * 0.25, 0.5, -1.7), point(B, s * 0.4, 0.52, 1.9), 0.07, plank);
  rod(solid, point(B, 0.1, 0.7, -2.4), point(S, 3.5, 0.24, -1.5), 0.04, trim);
  rod(solid, point(B, 0.3, 0.6, 2.3), point(S, 3.5, 0.24, 1.5), 0.04, trim);

  /* ---- On the platforms ---- */

  /** A railing of posts, a rounded top rail and two thin ones, between two spots on the floor. */
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 1.5));
    for (const [y, t, k] of [[1.05, 0.09, trim], [0.72, 0.04, steel], [0.4, 0.04, steel]] as const) rod(solid, point(F, x0, y, z0), point(F, x1, y, z1), t, k);
    for (let k = 0; k <= n; k++) {
      const p = sub(F, x0 + ((x1 - x0) * k) / n, 0, z0 + ((z1 - z0) * k) / n);
      solid.box(p, 0, 0.5, 0, 0.1, 1, 0.1, steel);
      solid.box(p, 0, 0.04, 0, 0.22, 0.08, 0.22, dark);
      solid.box(p, 0, 1.14, 0, 0.13, 0.1, 0.13, trim, FLAT);
    }
  };
  fence(WIDE - 0.14, BACK + 0.2, WIDE - 0.14, RIGHT.from - 0.16);
  fence(RIGHT.b - 0.14, RIGHT.from - 0.16, WIDE - 0.3, RIGHT.from - 0.16);
  fence(RIGHT.b - 0.14, RIGHT.from + 0.1, RIGHT.b - 0.14, RIGHT.to - 0.1);
  fence(LEFT.a + 0.14, BACK + 0.2, LEFT.a + 0.14, 3.6);
  fence(LEFT.a + 0.14, BACK + 0.14, WIDE - 0.14, BACK + 0.14);
  /* Past the marble the ends have only a low curb with small lamps in it, so nothing hides the water. */
  const curb = (x0: number, x1: number, e: number) => {
    solid.box(F, (x0 + x1) / 2, 0.09, e, x1 - x0, 0.18, 0.2, beam);
    const n = Math.round((x1 - x0) / 1.1);
    for (let k = 0; k <= n; k++) {
      const x = x0 + 0.15 + ((x1 - x0 - 0.3) * k) / n;
      solid.box(F, x, 0.23, e, 0.16, 0.1, 0.2, dark);
      glow.box(F, x, 0.33, e, 0.1, 0.1, 0.12, WARM, FLAT);
      solid.box(F, x, 0.4, e, 0.16, 0.03, 0.2, dark, FLAT);
    }
  };
  curb(RIGHT.a + 0.1, SX - SW / 2 - 0.25, RIGHT.to - 0.14);
  curb(LEFT.a, LEFT.b - 0.1, LEFT.to - 0.14);
  solid.box(F, LEFT.a + 0.1, 0.09, 5.8, 0.2, 0.18, 3.9, beam);

  /** A platform lamp: a cast foot, a slim post with a ladder bar, and a lantern on each side. */
  const lamp = (x: number, zz: number, h = 3, turn = 0) => {
    const p = sub(F, x, 0, zz, turn);
    drum(solid, p, 0.12, 0.24, 0.24, dark);
    drum(solid, p, 0.42, 0.15, 0.4, dark);
    drum(solid, p, h / 2 + 0.3, 0.065, h - 0.5, dark);
    drum(solid, p, 1.1, 0.1, 0.08, trim);
    drum(solid, p, h - 0.16, 0.12, 0.1, trim);
    solid.box(p, 0, h - 0.36, 0, 0.62, 0.05, 0.05, dark, FLAT);
    solid.box(p, 0, h, 0, 1.5, 0.07, 0.07, dark);
    solid.box(p, 0, h + 0.14, 0, 0.12, 0.26, 0.12, trim, FLAT);
    for (const s of [-1, 1]) {
      rod(solid, point(p, 0, h - 0.4, 0), point(p, s * 0.5, h - 0.02, 0), 0.045, dark);
      lantern(solid, glow, sub(p, s * 0.68, 0, 0), h - 0.36, 1.15);
    }
  };
  for (const e of [-20, -14.4]) lamp(-4.9, e);
  /* The one ahead of the cart stands close in and turned, at the end of its platform, so a phone sees all of it. */
  lamp(-3.55, 7, 2.9, 0.78);

  /* One on the open part of the right platform, on the right of the opening view. */
  lamp(6.5, 5.2, 3.1, 0.5);

  /** A wheel standing up in a patch, turning about the patch's z: a rim of ten pieces, six spokes and a hub. */
  const wheel = (P: Frame, r: number, color: string) => {
    for (let k = 0; k < 10; k++) solid.box(tilt(P, 0, 0, 0, (k * Math.PI) / 5), 0, r - 0.03, 0, r * 0.68, 0.06, 0.07, dark, FLAT);
    for (let k = 0; k < 3; k++) solid.box(tilt(P, 0, 0, 0, (k * Math.PI) / 3), 0, 0, 0, 0.045, r * 1.9, 0.04, color, FLAT);
    solid.box(P, 0, 0, 0, 0.12, 0.12, 0.14, trim, FLAT);
  };
  /** A suitcase: its body, two straps with buckles, corner pieces and a handle. */
  const suitcase = (P: Frame, w: number, h: number, d: number, color: string, strap: string) => {
    solid.box(P, 0, h / 2, 0, w, h, d, color);
    solid.box(P, 0, h * 0.62, 0, w + 0.02, 0.025, d + 0.02, dark, FLAT);
    for (const s of [-1, 1]) {
      solid.box(P, s * w * 0.28, h / 2, 0, 0.07, h + 0.03, d + 0.03, strap, FLAT);
      solid.box(P, s * w * 0.28, h * 0.62, -d / 2 - 0.025, 0.1, 0.09, 0.02, c.accent, FLAT);
      solid.box(P, s * 0.09, h + 0.03, 0, 0.03, 0.08, 0.04, dark, FLAT);
      for (const u of [-1, 1]) for (const v of [0, 1]) solid.box(P, s * (w / 2 - 0.03), v ? h - 0.03 : 0.04, u * (d / 2 - 0.03), 0.08, 0.08, 0.08, trim, FLAT);
    }
    solid.box(P, 0, h + 0.08, 0, 0.22, 0.035, 0.05, dark, FLAT);
  };
  /* A small pile of luggage waiting behind the yellow line. */
  const bags = sub(F, 3.2, 0, 0.2, -0.2);
  suitcase(bags, 1.05, 0.66, 0.4, paint, trim);
  suitcase(sub(bags, 0.05, 0.68, 0.02, 0.2), 0.8, 0.44, 0.34, mix(c.accent, paint, 0.35), dark);
  suitcase(sub(bags, 0.66, 0, 0.5, 0.35), 0.62, 0.86, 0.36, wall, trim);
  suitcase(sub(bags, -0.2, 0, 0.75, -0.3), 0.7, 0.5, 0.3, trim, paint);
  /* A round hat box on top. */
  drum(solid, sub(bags, 0.66, 0.95, 0.5), 0.12, 0.2, 0.24, trim);
  drum(solid, sub(bags, 0.66, 0.95, 0.5), 0.25, 0.225, 0.06, paint);

  /** A luggage cart: a slatted bed on two spoked wheels, with legs at one end and two long handles at the other. */
  const cart = (P: Frame) => {
    for (let k = 0; k < 6; k++) solid.box(P, -0.8 + k * 0.32, 0.62, 0, 0.29, 0.06, 1.1, mix(plank, trim, 0.2), PLANK);
    for (const s of [-1, 1]) {
      solid.box(P, 0.35, 0.54, s * 0.46, 3, 0.1, 0.09, paint);
      solid.box(P, 1.8, 0.56, s * 0.46, 0.3, 0.12, 0.12, dark);
      wheel(sub(P, -0.25, 0.42, s * 0.64), 0.42, paint);
      solid.box(P, 0.85, 0.27, s * 0.42, 0.08, 0.54, 0.08, dark);
      solid.box(P, -0.94, 0.95, s * 0.46, 0.07, 0.7, 0.07, paint);
    }
    solid.box(P, -0.25, 0.42, 0, 0.08, 0.08, 1.24, dark);
    for (const y of [0.85, 1.08, 1.28]) solid.box(P, -0.94, y, 0, 0.05, 0.07, 1.02, paint);
  };
  const c1 = sub(F, -3.65, 0, 4.1, HALF + 0.08);
  cart(c1);
  suitcase(sub(c1, -0.35, 0.65, -0.1, 0.1), 0.95, 0.55, 0.5, trim, paint);
  suitcase(sub(c1, 0.5, 0.65, 0.05, HALF), 0.7, 0.4, 0.36, mix(c.accent, paint, 0.35), dark);
  suitcase(sub(c1, -0.4, 1.22, 0, -0.15), 0.7, 0.34, 0.4, wall, trim);
  const c2 = sub(F, -4.4, 0, -11.6, HALF);
  cart(c2);
  crate(solid, c2, -0.4, 0.65, 0, 0.8, wall, dark);
  crate(solid, c2, 0.4, 0.65, 0.1, 0.55, plank, dark);

  /** A platform bench: iron ends with feet and arms, five slats to sit on and four to lean on. The patch looks toward -z. */
  const bench = (P: Frame, w = 2.3) => {
    for (const x of [-w / 2 + 0.15, 0, w / 2 - 0.15]) {
      for (const e of [-0.22, 0.24]) solid.box(P, x, 0.22, e, 0.07, 0.44, 0.07, dark);
      solid.box(P, x, 0.42, 0, 0.07, 0.06, 0.6, dark, FLAT);
      rod(solid, point(P, x, 0.4, 0.26), point(P, x, 1.02, 0.42), 0.07, dark);
      solid.box(P, x, 0.68, -0.02, 0.08, 0.05, 0.56, dark, FLAT);
      solid.box(P, x, 0.56, -0.26, 0.05, 0.24, 0.05, dark, FLAT);
    }
    for (let k = 0; k < 5; k++) solid.box(P, 0, 0.47, -0.25 + k * 0.12, w, 0.045, 0.1, plank, PLANK);
    for (let k = 0; k < 4; k++) solid.box(P, 0, 0.6 + k * 0.13, 0.28 + k * 0.033, w, 0.1, 0.045, plank, PLANK);
  };
  /* Benches face the track. */
  for (const e of [-3.9, -8.5, -13.1, -17.8]) bench(sub(F, 6.2, 0, e, HALF));
  bench(sub(F, 6.6, 0, 8, HALF));
  bench(sub(F, -5.6, 0, -1.4, -HALF));
  bench(sub(F, -5.6, 0, -17.2, -HALF));

  /**
   * A clock face looking back along -z: a round case, a lit dial, a raised ring
   * round it, twelve marks and two tapered hands with a tail. It says 1:42.
   * `fine` adds the minute marks, for a face the ride passes close to.
   */
  const dial = (P: Frame, r: number, fine = false) => {
    const flat = 2 * Math.tan(Math.PI / 16);
    for (let k = 0; k < 8; k++) {
      const T = tilt(P, 0, 0, 0, (k * Math.PI) / 8);
      solid.box(T, 0, 0, 0.06, r * 2.3, r * 1.15 * flat, 0.16, dark, FLAT);
      glow.box(T, 0, 0, -0.03 - k * 0.0006, r * 2.02, r * 1.01 * flat, 0.04, WARM, FLAT);
    }
    for (let k = 0; k < 16; k++) solid.box(tilt(P, 0, 0, 0, (k * Math.PI) / 8), 0, r * 1.03, -0.05, r * 1.07 * flat, r * 0.08, 0.09, trim, FLAT);
    for (let k = 0; k < 60; k++) {
      const hour = k % 5 === 0;
      if (!hour && !fine) continue;
      const h = hour ? (k % 15 ? 0.14 : 0.2) : 0.06;
      solid.box(tilt(P, 0, 0, 0, (k * Math.PI) / 30), 0, r * (0.94 - h / 2), -0.06, r * (hour ? (k % 15 ? 0.045 : 0.075) : 0.018), r * h, 0.02, INK, FLAT);
    }
    const hand = (turn: number, z: number, len: number, w: number) => {
      const T = tilt(P, 0, 0, 0, turn);
      const step = (r * len) / 3;
      for (let i = 0; i < 3; i++) solid.box(T, 0, (i + 0.5) * step, z, r * w * (1 - i * 0.28), step + 0.002, 0.02, INK, FLAT);
      solid.box(T, 0, -r * 0.13, z, r * w * 0.6, r * 0.26, 0.02, INK, FLAT);
      solid.box(T, 0, -r * 0.24, z, r * w * 1.2, r * 0.07, 0.02, INK, FLAT);
    };
    hand(-0.89, -0.085, 0.58, 0.1);
    hand(1.885, -0.11, 0.82, 0.08);
    for (const t of [0, Math.PI / 4]) solid.box(tilt(P, 0, 0, 0, t), 0, 0, -0.13, r * 0.13, r * 0.13, 0.03, c.accent, FLAT);
  };
  /* The platform clock, with a face each way. It stands past the hut on the track side, so its face is clear of the roof and passes out of view whole. */
  const K = sub(F, 2.95, 0, 17, -0.12);
  const KY = 3.95;
  drum(solid, K, 0.09, 0.36, 0.18, stone);
  drum(solid, K, 0.3, 0.26, 0.24, dark);
  drum(solid, K, 0.6, 0.16, 0.4, dark);
  drum(solid, K, 0.83, 0.2, 0.06, c.accent);
  drum(solid, K, 1.95, 0.075, 2.3, dark);
  drum(solid, K, 1.5, 0.12, 0.07, c.accent);
  /* The head: a collar in three steps, two scrolled brackets that hold the case, and a stepped cap with a finial. */
  for (const [y, t, k] of [[2.86, 0.12, c.accent], [2.95, 0.17, dark], [3.03, 0.22, dark]] as const) drum(solid, K, y, t, 0.08, k);
  for (const s of [-1, 1]) {
    let q = point(K, s * 0.08, 2.5, 0);
    for (let i = 1; i <= 4; i++) {
      const a = (i / 4) * HALF;
      const n = point(K, s * (0.08 + 0.36 * (1 - Math.cos(a))), 2.5 + 0.78 * Math.sin(a), 0);
      rod(solid, q, n, 0.05, dark);
      q = n;
    }
  }
  solid.box(K, 0, 3.2, 0, 0.5, 0.26, 0.24, dark, FLAT);
  dial(sub(K, 0, KY, -0.13), 0.62, true);
  dial(sub(K, 0, KY, 0.13, Math.PI), 0.62);
  solid.box(K, 0, KY + 0.73, 0, 0.5, 0.08, 0.36, dark, FLAT);
  solid.box(K, 0, KY + 0.8, 0, 0.32, 0.08, 0.26, dark, FLAT);
  solid.box(K, 0, KY + 0.87, 0, 0.14, 0.07, 0.14, c.accent, FLAT);
  solid.box(K, 0, KY + 0.98, 0, 0.06, 0.18, 0.06, c.accent, FLAT);

  /** A pitched roof with its ridge along z: rows of slates that step down each side, bargeboards, and a capped ridge. */
  const pitched = (P: Frame, w: number, d: number, rise: number, rows: number, tile = 0.62) => {
    const run = w / 2;
    const ang = Math.atan2(rise, run);
    const len = Math.hypot(rise, run);
    const roll = dice(Math.round(w * 97 + d * 31) + rows);
    for (const s of [-1, 1]) {
      const T = tilt(P, 0, rise, 0, -s * ang);
      solid.box(T, (s * len) / 2, -0.09, 0, len, 0.1, d - 0.1, dark);
      for (let k = 0; k < rows; k++) {
        const n = Math.max(3, Math.round(d / tile));
        /* Every second row starts with half a slate and ends with one. Rows meet without overlapping, or they would flicker. */
        for (let i = 0; i < n + (k % 2); i++) {
          const cut = k % 2 ? 0.5 : 0;
          const a = Math.max(-d / 2, -d / 2 + ((i - cut) * d) / n);
          const b = Math.min(d / 2, -d / 2 + ((i + 1 - cut) * d) / n);
          /* One quiet tone for every slate. The dark line under each row is a real gap, with the lower edge standing a little proud of it. */
          solid.box(tilt(T, s * ((k + 0.5) * len) / rows, 0.02, (a + b) / 2, s * 0.09), 0, 0, 0, len / rows - 0.035, 0.05, b - a - 0.014, mix(slate, steel, 0.16 + roll() * 0.07), FLAT);
        }
      }
      for (const e of [-1, 1]) solid.box(T, (s * len) / 2, -0.01, e * (d / 2 + 0.04), len + 0.06, 0.26, 0.07, trim);
    }
    solid.box(P, 0, rise + 0.07, 0, 0.26, 0.1, d + 0.12, trim);
  };

  /* The ticket hut. Its barred window looks back at the opening view and its door opens toward the track. It stands far enough ahead that a phone sees the whole gable. */
  const H = sub(F, 5.05, 0, 15.4, -0.15);
  const [hw, hd, hh] = [2.5, 2.5, 2.5];
  solid.box(H, 0, 0.12, 0, hw + 0.2, 0.24, hd + 0.2, stone, STONE);
  solid.box(H, 0, hh / 2 + 0.1, 0, hw, hh, hd, wall, FLAT);
  /* Boards run round the walls, each with a shadow under it, between painted corner posts. */
  for (let k = 0; k < 15; k++) solid.box(H, 0, 0.33 + k * 0.16, 0, hw + 0.06, 0.135, hd + 0.06, mix(wall, trim, (k % 3) * 0.06), FLAT);
  for (const s of [-1, 1]) for (const e of [-1, 1]) solid.box(H, s * (hw / 2), hh / 2 + 0.2, e * (hd / 2), 0.2, hh - 0.05, 0.2, trim);
  solid.box(H, 0, hh + 0.12, 0, hw + 0.24, 0.16, hd + 0.24, trim);
  /* The gable boards stop just under the slope of the roof. */
  for (const e of [-1, 1]) for (let k = 0; k < 15; k++) solid.box(H, 0, hh + 0.235 + k * 0.07, e * (hd / 2 - 0.1), (2 * (1.1 - 0.07 * (k + 1))) / 0.8125, 0.072, 0.2, mix(wall, trim, 0.1), FLAT);
  pitched(sub(H, 0, hh + 0.14, 0), hw + 0.7, hd + 0.6, 1.3, 9, 0.34);
  /* A round light in the back gable, a big brass ticket on the front one, and a finial at each end of the ridge. */
  for (const e of [-1, 1]) {
    const T = sub(H, 0, hh + 0.62, e * (hd / 2 + 0.02), e < 0 ? 0 : Math.PI);
    if (e > 0) for (let k = 0; k < 4; k++) {
      solid.box(tilt(T, 0, 0, 0, (k * Math.PI) / 4), 0, 0, -0.03, 0.62, 0.26, 0.06, trim, FLAT);
      glow.box(tilt(T, 0, 0, 0, (k * Math.PI) / 4), 0, 0, -0.05 - k * 0.001, 0.46, 0.19, 0.04, WARM, FLAT);
    }
    if (e > 0) for (const t of [0, HALF]) solid.box(tilt(T, 0, 0, 0, t), 0, 0, -0.08, 0.46, 0.03, 0.03, trim, FLAT);
    solid.box(H, 0, hh + 1.76, e * (hd / 2 + 0.34), 0.09, 0.5, 0.09, trim, FLAT);
    solid.box(H, 0, hh + 2.03, e * (hd / 2 + 0.34), 0.14, 0.06, 0.14, c.accent, FLAT);
  }
  /* The ticket: a bite out of each end, a line of holes near one side, and a dark board behind it. */
  const TK = tilt(H, 0, hh + 0.56, -hd / 2 - 0.05, 0.1);
  solid.box(TK, 0, 0, 0, 1.22, 0.58, 0.06, dark, FLAT);
  solid.box(TK, 0, 0, -0.05, 0.9, 0.46, 0.05, c.accent, FLAT);
  for (const s of [-1, 1]) for (const v of [-1, 1]) solid.box(TK, s * 0.5, v * 0.16, -0.05, 0.1, 0.14, 0.05, c.accent, FLAT);
  for (let k = 0; k < 5; k++) solid.box(TK, 0.24, -0.18 + k * 0.09, -0.08, 0.035, 0.045, 0.02, dark, FLAT);
  /* A stovepipe with a cap. */
  drum(solid, sub(H, 0.7, 0, 0.6), hh + 1.45, 0.1, 1.5, dark);
  drum(solid, sub(H, 0.7, 0, 0.6), hh + 2.24, 0.18, 0.07, dark);
  /* The ticket window: a lit pane behind brass bars, a counter on brackets, and a striped awning over it. */
  const W = sub(H, 0, 0, -hd / 2 - 0.03);
  glow.box(W, 0, 1.42, -0.03, 1.5, 0.9, 0.05, WARM, GLASS, 90);
  for (const s of [-1, 1]) solid.box(W, s * 0.81, 1.42, -0.06, 0.12, 1.1, 0.14, trim);
  solid.box(W, 0, 1.93, -0.06, 1.74, 0.12, 0.14, trim);
  for (let k = -3; k <= 3; k++) solid.box(W, k * 0.21, 1.5, -0.09, 0.03, 0.74, 0.03, c.accent, FLAT);
  solid.box(W, 0, 1.24, -0.09, 1.5, 0.04, 0.04, c.accent, FLAT);
  solid.box(W, 0, 0.95, -0.22, 2, 0.09, 0.5, trim);
  for (const s of [-1, 1]) rod(solid, point(W, s * 0.75, 0.92, -0.4), point(W, s * 0.75, 0.55, -0.05), 0.06, trim);
  for (let k = 0; k < 9; k++) solid.box(ramp(W, -1 + (k + 0.5) * (2 / 9), 2.06, -0.4, -0.42), 0, 0, 0, 2 / 9, 0.05, 0.86, k % 2 ? CREAM : c.accent, FLAT);
  for (let k = 0; k < 9; k++) solid.box(W, -1 + (k + 0.5) * (2 / 9), 1.82 + (k % 2) * 0.02, -0.8, 2 / 9, 0.18, 0.04, k % 2 ? CREAM : c.accent, FLAT);
  /* A panelled front under the counter, a lamp each side of the window, and two brass rails that keep the line in order. */
  for (const x of [-0.6, 0, 0.6]) solid.box(W, x, 0.56, -0.03, 0.5, 0.5, 0.05, paint, FLAT);
  for (const s of [-1, 1]) {
    lantern(solid, glow, sub(W, s * 1.06, 0, -0.2), 1.62, 0.7);
    for (const e of [-0.95, -1.75]) {
      solid.box(W, s * 0.62, 0.03, e, 0.2, 0.06, 0.2, dark, FLAT);
      solid.box(W, s * 0.62, 0.44, e, 0.05, 0.86, 0.05, c.accent, FLAT);
      solid.box(W, s * 0.62, 0.9, e, 0.09, 0.07, 0.09, c.accent, FLAT);
    }
    solid.box(W, s * 0.62, 0.8, -1.35, 0.04, 0.04, 0.8, c.accent, FLAT);
  }
  /* The side toward the track: a door with a lit pane over it, a small window and a lamp. */
  const V = sub(H, -hw / 2 - 0.03, 0, 0, HALF);
  pane(solid, glow, sub(V, -0.62, 0.95, 0), 0.6, 0.95, true, 90, L, false);
  solid.box(V, 0.5, 1.1, -0.03, 0.8, 1.86, 0.06, paint);
  for (const y of [0.62, 1.24]) solid.box(V, 0.5, y, -0.07, 0.54, 0.46, 0.03, mix(paint, dark, 0.3), FLAT);
  glow.box(V, 0.5, 1.78, -0.065, 0.54, 0.3, 0.03, WARM, GLASS, 90);
  solid.box(V, 0.78, 1.1, -0.1, 0.07, 0.07, 0.07, c.accent, FLAT);
  for (const s of [-1, 1]) solid.box(V, 0.5 + s * 0.47, 1.15, -0.05, 0.12, 2, 0.12, trim);
  solid.box(V, 0.5, 2.12, -0.06, 1.1, 0.12, 0.14, trim);
  solid.box(V, 0.5, 0.12, -0.32, 1, 0.14, 0.5, stone, STONE);
  lantern(solid, glow, sub(V, -0.12, 0, -0.18), 1.85, 0.7);

  /* A window in each of the other two walls, so the hut has no blank side. */
  pane(solid, glow, sub(H, 0, 0.95, hd / 2 + 0.03, Math.PI), 1, 0.95, true, 90, L, false);
  pane(solid, glow, sub(H, hw / 2 + 0.03, 0.95, 0, -HALF), 1, 0.95, false, 40, L, false);

  /* The starting signal, at the far corner behind the hut, where its arm stands up over the roof against the sky: a tall thin post with an arm, a lamp behind it and a ladder. */
  const Q = sub(F, 6.95, 0, 17.7);
  solid.box(Q, 0, 0.15, 0, 0.4, 0.3, 0.4, stone);
  solid.box(Q, 0, 2.95, 0, 0.12, 5.7, 0.12, trim);
  solid.box(Q, 0, 5.83, 0, 0.22, 0.1, 0.22, dark);
  solid.box(Q, 0, 6, 0, 0.09, 0.28, 0.09, c.accent, FLAT);
  const arm = tilt(Q, 0, 5.4, -0.11, Math.PI - 0.6);
  solid.box(arm, 0.7, 0, 0, 1.3, 0.24, 0.05, c.accent, FLAT);
  solid.box(arm, 1.1, 0, -0.005, 0.14, 0.25, 0.055, INK, FLAT);
  solid.box(arm, -0.2, 0, 0, 0.34, 0.3, 0.06, dark, FLAT);
  glow.box(Q, 0.24, 5.28, 0.04, 0.16, 0.2, 0.16, WARM, FLAT);
  solid.box(Q, 0.24, 5.42, 0.04, 0.24, 0.06, 0.24, dark, FLAT);
  /* The lamp is bolted to the post by a plate, and sits on a small arm with a strut under it. */
  solid.box(Q, 0.11, 5.28, 0.04, 0.12, 0.12, 0.06, dark, FLAT);
  solid.box(Q, 0.18, 5.16, 0.04, 0.3, 0.04, 0.1, dark, FLAT);
  rod(solid, point(Q, 0.05, 4.92, 0.04), point(Q, 0.28, 5.15, 0.04), 0.035, dark);
  for (const s of [-1, 1]) solid.box(Q, s * 0.15, 2.55, 0.3, 0.035, 5.1, 0.035, dark, FLAT);
  for (let k = 0; k < 17; k++) solid.box(Q, 0, 0.3 + k * 0.28, 0.3, 0.3, 0.03, 0.03, dark, FLAT);
  for (const y of [1.2, 2.6, 4, 5]) solid.box(Q, 0, y, 0.18, 0.06, 0.05, 0.26, dark, FLAT);

  /* A small ground signal by the platform edge: a dark hooded box with two lamps, one lit, low enough to keep the view and near enough that a phone sees it. */
  const J = sub(F, 2.92, 0, 3, 0.12);
  solid.box(J, 0, 0.06, 0, 0.5, 0.12, 0.4, stone);
  solid.box(J, 0, 0.18, 0, 0.14, 0.14, 0.14, steel, FLAT);
  solid.box(J, 0, 0.53, 0, 0.4, 0.62, 0.22, INK);
  solid.box(J, 0, 0.53, -0.115, 0.46, 0.68, 0.03, trim, FLAT);
  solid.box(J, 0, 0.53, -0.125, 0.38, 0.6, 0.03, INK, FLAT);
  for (const [y, on] of [[0.67, true], [0.39, false]] as const) {
    for (let k = 0; k < 4; k++) (on ? glow : solid).box(tilt(J, 0, y, -0.15 - k * 0.001, (k * Math.PI) / 4), 0, 0, 0, 0.19, 0.079, 0.04, on ? c.accent : dark, FLAT);
    solid.box(J, 0, y + 0.12, -0.17, 0.26, 0.025, 0.1, steel, FLAT);
    for (const s of [-1, 1]) solid.box(J, s * 0.12, y + 0.07, -0.17, 0.025, 0.1, 0.08, steel, FLAT);
  }
  /* Its cable runs back across the boards in a pipe. */
  solid.box(J, 0.3, 0.05, 0.1, 0.3, 0.05, 0.05, steel, FLAT);

  /* The buffers at the very back of the line: a braced frame, a striped beam and two sprung heads. */
  const U = sub(F, 0, 0, END + 0.5);
  for (const s of [-1, 1]) {
    solid.box(U, s * 0.62, 0.6, 0, 0.26, 1.5, 0.3, steel);
    rod(solid, point(U, s * 0.62, 1.2, -0.1), point(U, s * 0.62, 0.05, -1.5), 0.2, steel);
    solid.box(U, s * 0.62, 0.02, -0.8, 0.3, 0.14, 1.9, dark);
    for (let k = 0; k < 4; k++) {
      const T = tilt(U, s * 0.62, 1.05, 0, (k * Math.PI) / 4);
      solid.box(T, 0, 0, 0.42, 0.28, 0.12, 0.5, dark, FLAT);
      solid.box(T, 0, 0, 0.7, 0.56, 0.23, 0.08, trim, FLAT);
    }
    lantern(solid, glow, sub(U, s * 0.95, 0, 0), 1.62, 0.9);
  }
  for (let k = 0; k < 10; k++) solid.box(U, -1.13 + k * 0.25, 1.05, 0.02, 0.25, 0.42, 0.34, k % 2 ? c.accent : INK, FLAT);

  /* The signal bridge over the track, behind the opening view and far enough back that its shadow stays out of it too. It stands a little left, so its right legs clear the canopy. */
  const Y = sub(F, -0.28, 0, -16.6);
  const TOP = 6.9;
  for (const s of [-1, 1]) {
    for (const e of [-0.42, 0.42]) {
      solid.box(Y, s * 3.3, 0.14, e, 0.46, 0.28, 0.46, stone);
      solid.box(Y, s * 3.3, TOP / 2 + 0.5, e, 0.16, TOP + 1, 0.16, steel);
      solid.box(Y, 0, TOP + (e < 0 ? 0 : 0.02), e, 7.6, 0.14, 0.14, steel);
      solid.box(Y, 0, TOP + 0.9, e, 7.6, 0.12, 0.12, steel);
      rod(solid, point(Y, s * 3.3, TOP - 1.3, e), point(Y, s * 2.1, TOP, e), 0.1, steel);
    }
    for (let k = 0; k < 8; k++) {
      solid.box(Y, s * 3.3, 0.5 + k * 0.86, 0, 0.09, 0.07, 0.84, steel, FLAT);
      rod(solid, point(Y, s * 3.3, 0.5 + k * 0.86, k % 2 ? 0.42 : -0.42), point(Y, s * 3.3, 0.5 + (k + 1) * 0.86, k % 2 ? -0.42 : 0.42), 0.055, steel);
    }
  }
  for (let k = 0; k < 12; k++) for (const e of [-0.42, 0.42]) {
    const x = -3.6 + k * 0.6;
    rod(solid, point(Y, x, TOP + (k % 2 ? 0.9 : 0), e), point(Y, x + 0.6, TOP + (k % 2 ? 0 : 0.9), e), 0.07, steel);
  }
  for (let k = 0; k < 25; k++) solid.box(Y, -3.72 + k * 0.31, TOP + 1, 0, 0.27, 0.05, 0.96, plank, FLAT);
  for (const e of [-0.46, 0.46]) {
    for (const y of [1.5, 2]) solid.box(Y, 0, TOP + y, e, 7.6, 0.045, 0.045, trim, FLAT);
    for (let k = 0; k <= 8; k++) solid.box(Y, -3.78 + k * 0.945, TOP + 1.5, e, 0.05, 1, 0.05, trim, FLAT);
  }
  /* Two signal heads stand on it, each a dark plate with three hooded lamps. One lamp of each is lit. */
  for (const s of [-1, 1]) {
    const h = sub(Y, s * 1.3, TOP + 2.7, -0.62);
    solid.box(h, 0, -0.9, 0.2, 0.12, 1.9, 0.12, steel);
    solid.box(h, 0, 0.35, 0.02, 0.72, 1.9, 0.1, INK);
    solid.box(h, 0, 0.35, 0.09, 0.8, 1.98, 0.05, steel, FLAT);
    for (let k = 0; k < 3; k++) solid.box(h, 0, 0.92 - k * 0.56, 0.22, 0.34, 0.36, 0.2, dark, FLAT);
    for (let k = 0; k < 3; k++) {
      const lit = k === (s < 0 ? 0 : 1);
      (lit ? glow : solid).box(h, 0, 0.92 - k * 0.56, -0.05, 0.3, 0.3, 0.08, lit ? (s < 0 ? c.accent : c.horizon) : dark, FLAT);
      solid.box(h, 0, 1.11 - k * 0.56, -0.18, 0.42, 0.05, 0.34, dark, FLAT);
      for (const e of [-1, 1]) solid.box(h, e * 0.2, 1 - k * 0.56, -0.14, 0.04, 0.24, 0.24, dark, FLAT);
    }
  }
  /* The ladder up to it. */
  for (const s of [-1, 1]) solid.box(Y, -3.62, TOP / 2 + 0.5, s * 0.19, 0.045, TOP + 1, 0.045, dark, FLAT);
  for (let k = 0; k < 26; k++) solid.box(Y, -3.62, 0.3 + k * 0.29, 0, 0.035, 0.035, 0.38, dark, FLAT);

  /*
   * The canopy down the middle of the right platform: iron columns with curved
   * brackets, and two roof slopes falling to a gutter between them. It stops short of
   * the opening view, which would only catch a scrap of its edge.
   */
  const CX = 5.35;
  const [cz0, cz1] = [-21.4, -7.2];
  const CH = 4.35;
  const REACH = 1.9;
  const LEAN = 0.2;
  const RISE = REACH * Math.tan(LEAN);
  const cols = 4;
  for (let k = 0; k < cols; k++) {
    const p = sub(F, CX, 0, cz0 + 1 + (k * (cz1 - cz0 - 2)) / (cols - 1));
    drum(solid, p, 0.18, 0.26, 0.36, dark);
    drum(solid, p, 0.42, 0.17, 0.12, trim);
    drum(solid, p, CH / 2, 0.085, CH, steel);
    drum(solid, p, 1.1, 0.12, 0.08, c.accent);
    drum(solid, p, CH - 0.95, 0.14, 0.1, trim);
    for (const s of [-1, 1]) {
      rod(solid, point(p, 0, CH - 0.04, 0), point(p, s * (REACH - 0.08), CH - 0.04 + RISE, 0), 0.1, steel);
      /* A curved bracket in six pieces, with a small ring let into the corner. */
      let q = point(p, s * 0.06, CH - 0.95, 0);
      for (let i = 1; i <= 6; i++) {
        const a = (i / 6) * HALF;
        const n = point(p, s * (0.06 + 1.3 * (1 - Math.cos(a))), CH - 0.95 + 1.14 * Math.sin(a), 0);
        rod(solid, q, n, 0.055, steel);
        q = n;
      }
      for (let i = 0; i < 8; i++) solid.box(tilt(p, s * 0.32, CH - 0.24, 0, (i * Math.PI) / 4), 0, 0.12, 0, 0.11, 0.03, 0.04, steel, FLAT);
      /* A lamp on a rod: a wide shade with the light under it. */
      const h = sub(p, s * 1.45, 0, 0);
      solid.box(h, 0, CH - 0.04, 0, 0.03, 0.5, 0.03, dark, FLAT);
      drum(solid, h, CH - 0.27, 0.09, 0.12, dark);
      drum(solid, h, CH - 0.35, 0.24, 0.05, dark);
      drum(glow, h, CH - 0.43, 0.13, 0.11, WARM);
    }
  }
  const mid = (cz0 + cz1) / 2;
  const clen = cz1 - cz0;
  solid.box(F, CX, CH + 0.05, mid, 0.26, 0.12, clen, dark);
  for (const s of [-1, 1]) {
    const T = tilt(F, CX, CH + 0.12, mid, s * LEAN);
    const w = REACH / Math.cos(LEAN);
    const n = Math.round(clen / 0.5);
    for (let k = 0; k < n; k++) {
      solid.box(T, (s * w) / 2, 0.04, -clen / 2 + ((k + 0.5) * clen) / n, w, 0.05, clen / n - 0.02, mix(slate, steel, 0.2 + (k % 3) * 0.035), FLAT);
      solid.box(T, (s * w) / 2, 0.08, -clen / 2 + (k * clen) / n, w, 0.06, 0.05, dark, FLAT);
    }
    /* Three long purlins under the sheets, sitting on the arms. */
    for (const u of [0.3, 0.62, 0.92]) solid.box(T, s * w * u, -0.03, 0, 0.07, 0.09, clen, dark, FLAT);
    /* The boards that hang along the edge, every second one longer. */
    const m = Math.round(clen / 0.18);
    const top = CH + 0.12 + RISE;
    for (let k = 0; k < m; k++) solid.box(F, CX + s * (REACH + 0.02), top - 0.1 - (k % 2) * 0.03, cz0 + ((k + 0.5) * clen) / m, 0.04, 0.26 + (k % 2) * 0.06, clen / m - 0.015, k % 2 ? trim : mix(trim, wall, 0.3), FLAT);
    solid.box(F, CX + s * (REACH + 0.02), top + 0.08, mid, 0.12, 0.08, clen + 0.1, trim);
    /* The same boards across each end, following the slope, with a trim over them. */
    for (const e of [-1, 1]) {
      const E = sub(T, 0, 0, e * (clen / 2 + 0.03));
      for (let k = 0; k < 11; k++) solid.box(E, s * w * ((k + 0.5) / 11), -0.04 - (k % 2) * 0.03, 0, w / 11 - 0.015, 0.2 + (k % 2) * 0.06, 0.04, k % 2 ? trim : mix(trim, wall, 0.3), FLAT);
      solid.box(E, (s * w) / 2, 0.1, 0, w, 0.07, 0.1, trim, FLAT);
    }
  }

  /* The house stands far enough forward to leave a walk behind it, so the back doors open onto boards. */
  /* The station house across the back: a long low hall with lit windows, two pairs of doors, and a clock in its gable. */
  const N = sub(F, 2.2, 0, -26);
  const [nw, nd, nh] = [14.6, 4.4, 3.7];
  solid.box(N, 0, 0.18, 0, nw + 0.24, 0.36, nd + 0.24, stone, STONE);
  solid.box(N, 0, nh / 2 + 0.1, 0, nw, nh, nd, wall, PLANK);
  for (const s of [-1, 1]) for (const e of [-1, 1]) solid.box(N, (s * nw) / 2, nh / 2 + 0.2, (e * nd) / 2, 0.3, nh, 0.3, trim);
  solid.box(N, 0, nh + 0.1, 0, nw + 0.36, 0.2, nd + 0.36, trim);
  /* The long roof, its ridge running across the line. */
  pitched(sub(N, 0, nh + 0.2, 0, HALF), nd + 1.4, nw + 1.2, 1.7, 9, 0.44);
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) solid.box(N, s * (nw / 2 - 0.15), nh + 0.3 + k * 0.17, 0, 0.3, 0.18, nd * (1 - (k + 0.5) / 9.4), wall, FLAT);
  for (const [P, back] of [[sub(N, 0, 0, nd / 2, Math.PI), false], [sub(N, 0, 0, -nd / 2), true]] as const) {
    for (const x of [-6.1, -4.3, -2.5, 2.5, 4.3, 6.1]) {
      pane(solid, glow, sub(P, x, 1.05, 0), 1, 1.7, !(back && Math.abs(x) > 6), 90, L, true);
      solid.box(P, x, 0.62, -0.05, 1.3, 0.4, 0.08, mix(wall, dark, 0.25));
    }
    /* A pair of doors with glass in the top half and a lit fanlight over them. */
    for (const s of [-1, 1]) {
      solid.box(P, s * 0.56, 1.36, -0.05, 1.08, 2.1, 0.08, paint);
      glow.box(P, s * 0.56, 1.75, -0.1, 0.74, 1, 0.03, WARM, GLASS, 90);
      solid.box(P, s * 0.56, 1.75, -0.13, 0.04, 1, 0.03, paint, FLAT);
      solid.box(P, s * 0.56, 1.75, -0.13, 0.74, 0.04, 0.03, paint, FLAT);
      solid.box(P, s * 0.12, 1.2, -0.14, 0.05, 0.34, 0.06, c.accent, FLAT);
      solid.box(P, s * 1.22, 1.6, -0.1, 0.22, 2.9, 0.2, trim);
      lantern(solid, glow, sub(P, s * 1.65, 0, -0.24), 2.3, 1.1);
    }
    glow.box(P, 0, 2.72, -0.06, 2.1, 0.44, 0.04, WARM, GLASS, 90);
    for (const x of [-0.7, 0, 0.7]) solid.box(P, x, 2.72, -0.09, 0.05, 0.44, 0.04, trim, FLAT);
    solid.box(P, 0, 3.04, -0.14, 2.8, 0.18, 0.32, trim);
    solid.box(P, 0, 0.2, -0.45, 3, 0.36, 0.7, stone, STONE);
    /* The gable that breaks through the roof, with the big clock in it. */
    solid.box(P, 0, nh + 0.95, 0.35, 3, 1.7, 0.9, wall, PLANK);
    for (const s of [-1, 1]) solid.box(P, s * 1.5, nh + 0.95, 0.3, 0.2, 1.75, 1, trim);
    dial(sub(P, 0, nh + 1.1, -0.17), 0.68);
    pitched(sub(P, 0, nh + 1.78, 0.7), 3.7, 1.9, 0.9, 7, 0.38);
    for (let k = 0; k < 4; k++) solid.box(P, 0, nh + 1.88 + k * 0.17, 0.35, 2.9 * (1 - (k + 0.5) / 4.6), 0.18, 0.8, wall, FLAT);
  }
  for (const s of [-1, 1]) {
    const P = sub(N, (s * nw) / 2, 0, 0, -s * HALF);
    for (const x of [-1.1, 1.1]) pane(solid, glow, sub(P, x, 1.05, 0), 1, 1.7, true, 90, L, true);
    /* A brick chimney near each end. */
    solid.box(N, s * 5.2, nh + 1.9, -0.7, 0.7, 2.2, 0.7, mix(timber, CREAM, 0.12), BRICK);
    solid.box(N, s * 5.2, nh + 3.05, -0.7, 0.9, 0.16, 0.9, trim);
    for (const e of [-0.16, 0.16]) solid.box(N, s * 5.2 + e, nh + 3.25, -0.7, 0.2, 0.3, 0.2, paint, FLAT);
  }
}
