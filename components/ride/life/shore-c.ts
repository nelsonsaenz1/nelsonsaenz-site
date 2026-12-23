import * as THREE from "three";
import { along, stops, WATER } from "@/lib/ride";
import { BRICK, COBBLE, dice, FLAT, frame, GLASS, ICE, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { cornice, crate, CREAM, drum, HALF, INK, pane, rod, WARM, type Look, type Site } from "../parts";

/**
 * The shore between the rail and the city, from Glacwell to King & Company.
 * Round Glacwell the water is frozen: pack ice, icebergs, an icebreaker held
 * fast, and the huts of the people who measure the ice. Past it is where the
 * wires of the integrations go. Fifteen cables come up out of the water, eight on
 * the right and seven on the left, and fifteen dishes listen for the fifteen
 * services. The left side is built up most, because the camera looks that way.
 */
export function shoreC(site: Site) {
  ice(site);
  wires(site);
}

/** A patch `d` units past Glacwell with its middle at a height in the world, whatever the rail does. */
const at = (d: number, out: number, y = WATER, turn = 0): Frame => {
  const f = frame(along(4, d), out, 0, turn);
  f.o.y = y;
  return f;
};

/** What both halves of the shore are made with. */
function tools({ solid }: Site) {
  /* A square steel lattice column: four legs, a ring of bars at each level, and a brace across each face. */
  const lattice = (f: Frame, ys: number[], half: number[], leg: number, bar: number, color: string) => {
    const corner = (k: number, j: number) => point(f, [-1, 1, 1, -1][j % 4]! * half[k]!, ys[k]!, [-1, -1, 1, 1][j % 4]! * half[k]!);
    for (let k = 0; k + 1 < ys.length; k++) for (let j = 0; j < 4; j++) {
      rod(solid, corner(k, j), corner(k + 1, j), leg, color);
      rod(solid, corner(k + 1, j), corner(k + 1, j + 1), bar, color);
      const up = (k + j) % 2;
      rod(solid, corner(k, j + (up ? 0 : 1)), corner(k + 1, j + (up ? 1 : 0)), bar, color);
    }
  };
  /* A wire that hangs between two points. */
  const hang = (p: THREE.Vector3, q: THREE.Vector3, sag: number, n: number, t: number, color: string) => {
    let last = p;
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const m = p.clone().lerp(q, u);
      m.y -= sag * 4 * u * (1 - u);
      rod(solid, last, m, t, color);
      last = m;
    }
  };
  /* A railing between two points on a floor: posts and two bars. */
  const rail = (p: THREE.Vector3, q: THREE.Vector3, color: string, step = 1.6, h = 1.05) => {
    const n = Math.max(1, Math.round(p.distanceTo(q) / step));
    const up = (v: THREE.Vector3, y: number) => v.clone().setY(v.y + y);
    for (const y of [h * 0.55, h]) rod(solid, up(p, y), up(q, y), 0.07, color);
    for (let k = 0; k <= n; k++) {
      const m = p.clone().lerp(q, k / n);
      rod(solid, m, up(m, h), 0.08, color);
    }
  };
  /* A stair between two points, one lower than the other, with a rail on each side. */
  const stair = (p: THREE.Vector3, q: THREE.Vector3, wide: number, color: string) => {
    const way = q.clone().sub(p).setY(0).normalize();
    const side = new THREE.Vector3(-way.z, 0, way.x);
    const n = Math.max(2, Math.round(Math.abs(q.y - p.y) / 0.42));
    for (const s of [-1, 1]) {
      const o = side.clone().multiplyScalar((s * wide) / 2);
      rod(solid, p.clone().add(o), q.clone().add(o), 0.14, color);
      rod(solid, p.clone().add(o).setY(p.y + 0.95), q.clone().add(o).setY(q.y + 0.95), 0.06, color);
    }
    for (let k = 1; k < n; k++) solid.box({ o: p.clone().lerp(q, k / n), x: side, y: new THREE.Vector3(0, 1, 0), z: way }, 0, 0, 0, wide, 0.07, 0.34, color, FLAT);
  };
  return { lattice, hang, rail, stair };
}

/** The ice field round Glacwell. */
function ice(site: Site) {
  const { solid, glow } = site;
  const { lattice, hang, rail, stair } = tools(site);
  const c = stops[4]!;
  const white = mix(c.accent, "#ffffff", 0.6);
  const pale = mix(c.horizon, c.accent, 0.75);
  const blue = mix(c.horizon, c.accent, 0.3);
  const cold = mix(c.horizon, c.top, 0.32);
  const dark = mix(c.deep, c.top, 0.5);
  const metal = mix(c.deep, INK, 0.4);
  const steel = mix(c.top, c.horizon, 0.55);
  const timber = mix(c.top, c.horizon, 0.34);
  const paint = mix(c.top, c.horizon, 0.2);
  const house = mix(c.accent, CREAM, 0.45);

  /** A block of ice leaning two ways, with snow on top if it is a ledge. */
  const shard = (f: Frame, x: number, y: number, z: number, w: number, h: number, l: number, a: number, b: number, tone: string, cap = false) => {
    const S = ramp(tilt(f, x, y, z, a), 0, 0, 0, b);
    solid.box(S, 0, 0, 0, w, h, l, tone, ICE);
    if (cap) solid.box(S, w * 0.02, h / 2 + 0.09, 0, w * 0.88, 0.2, l * 0.88, white, FLAT);
  };

  /**
   * An iceberg: one great splinter for a peak, off to one side, with shorter and
   * shorter ones leaning in against it, and a skirt of broken ice at the
   * waterline. `n` is how many splinters lean on the peak. It hands back a patch
   * inside the crown, for something to stand on.
   */
  const berg = (d: number, out: number, w: number, h: number, seed: number, n = 13) => {
    const r = dice(seed);
    const f = at(d, out, WATER, r() * 3);
    const [px, pz] = [w * 0.12, -w * 0.06];
    shard(f, px, h * 0.46, pz, w * 0.4, h * 1.02, w * 0.36, 0.1, -0.12, mix(blue, white, 0.55));
    /* The crown is broken: three thin splinters of different heights stand out of the top. */
    for (const [x, z, up, a, b] of [[-0.02, 0.03, 1.02, 0.34, 0.3], [0.1, -0.07, 0.94, -0.3, 0.24], [-0.08, -0.08, 0.9, 0.5, -0.4]] as const) shard(sub(f, px + x * w, 0, pz + z * w, a * 2), 0, h * (up - 0.08), 0, w * 0.21, h * 0.3, w * 0.19, a, b, mix(blue, white, 0.7 + x), up < 1);
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1);
      const a = k * 2.4 + r() * 0.5;
      const far = w * (0.2 + 0.24 * t);
      const tall = h * (0.84 - 0.6 * t) * (0.88 + r() * 0.24);
      const wide = w * (0.36 - 0.15 * t) * (0.8 + r() * 0.4);
      const S = sub(f, px * (1 - t) + Math.cos(a) * far, 0, pz * (1 - t) + Math.sin(a) * far, -a);
      shard(S, 0, tall * 0.43, 0, wide, tall, wide * (0.8 + r() * 0.6), 0.1 + r() * 0.24, (r() - 0.5) * 0.34, mix(r() < 0.3 ? cold : blue, white, 0.1 + r() * 0.65), r() < 0.55);
    }
    for (let k = 0; k < n * 0.8; k++) {
      const a = r() * Math.PI * 2;
      const S = sub(f, Math.cos(a) * w * 0.54, 0, Math.sin(a) * w * 0.54, r() * 3);
      const s = w * (0.07 + r() * 0.11);
      shard(S, 0, s * 0.12, 0, s, s * 0.7, s * 1.2, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, mix(blue, white, r()));
    }
    return sub(f, px - h * 0.04, h * 0.86, pz - h * 0.04);
  };

  /** A plate of pack ice lying on the water, with a snow crust. No two tops lie at one height. */
  let laid = 0;
  const floe = (d: number, out: number, w: number, l: number, turn: number, up = 0.5) => {
    const f = at(d, out, WATER, turn);
    const top = up + (laid++ % 17) * 0.031;
    solid.box(f, 0, top / 2 - 0.4, 0, w, top + 0.8, l, laid % 3 ? blue : pale, ICE);
    solid.box(f, 0.1, top + 0.03, -0.1, w - 0.5, 0.14, l - 0.5, laid % 4 ? white : pale, ICE);
    return f;
  };

  /* The pack: broken plates over the water on both sides, big ones between small ones, with leads of open water left dark. */
  const lay = dice(404);
  for (const s of [-1, 1]) for (let row = 0; row < (s < 0 ? 9 : 7); row++) for (let k = 0; k < 8; k++) {
    const d = 7 + row * 9.6 + (lay() - 0.5) * 4;
    const out = 45 + k * 6 + (lay() - 0.5) * 3;
    const w = 3 + lay() * 5.6;
    const l = 3 + lay() * 6;
    if (lay() < (s < 0 ? 0.2 : 0.36)) continue;
    floe(d, s * Math.max(46 + w * 0.3, Math.min(85, out)), w, l, (lay() - 0.5) * 1.6);
  }

  /* Bergs. The tallest stands on the left between the ship and the shop, close enough to show over the shop's yard as the marble rolls in. */
  const crown = berg(68, -51.4, 12, 23, 9, 17);
  /* A beacon stands in its crown, so ships see it in the dark. */
  {
    const B = crown;
    lattice(B, [0, 2.4, 4.8, 7.2], [0.7, 0.55, 0.4, 0.25], 0.2, 0.11, house);
    solid.box(B, 0, 7.3, 0, 1.5, 0.16, 1.5, steel);
    glow.box(B, 0, 7.9, 0, 0.9, 1.1, 0.9, WARM, FLAT);
    solid.box(B, 0, 8.55, 0, 1.3, 0.2, 1.3, paint);
  }
  berg(95, -82, 14, 26, 9, 15);
  berg(52, -81.5, 15, 19, 31, 16);
  berg(22, -78, 15, 13, 17, 11);
  berg(9, -58, 9, 8, 23, 10);
  berg(40, -55, 10, 9, 29, 11);
  berg(98, -46.5, 6, 6, 37, 9);
  berg(38, 81, 13, 21, 41, 13);
  berg(12, 83, 14, 15, 43);
  berg(64, 53, 9, 9, 47, 10);
  berg(6, 53, 8, 6, 53, 8);

  /* On the right, an arch the sea has cut through a berg: two leaning piers and a ring of blocks between them. It is turned so the water shows through it from the rail. */
  {
    const A = at(40, 60, WATER, 0.85);
    const r = dice(61);
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI;
      const thick = 3.2 + 1.7 * Math.abs(Math.cos(a)) + r();
      const S = tilt(A, Math.cos(a) * 9.6, 1 + Math.sin(a) * 12.4, (r() - 0.5) * 0.8, a - HALF);
      solid.box(ramp(S, 0, 0, 0, (r() - 0.5) * 0.24), 0, 0, 0, 3.9, thick, 5 + r() * 1.8, mix(blue, white, 0.15 + r() * 0.55), ICE);
      if (k > 2 && k < 8) solid.box(S, 0, thick / 2 + 0.12, 0, 3.5, 0.3, 4.6, white, FLAT);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) shard(A, s * (11 + r() * 3), 1.6 + r() * 2, (r() - 0.5) * 7, 2 + r() * 2.4, 4 + r() * 6, 2 + r() * 2.4, s * (0.1 + r() * 0.3), (r() - 0.5) * 0.5, mix(cold, white, 0.3 + r() * 0.6), r() < 0.5);
  }

  /* The icebreaker, held in the ice. x is its right side and z runs to the bow. */
  {
    const S = at(78, -62, WATER, 1.72);
    /* Half the width of the hull at stations along it, at the deck and at the ice. */
    const deck: [number, number][] = [[3.3, -17.5], [4.3, -14], [4.4, 5], [3.9, 10], [2.6, 14.5], [0.25, 18.6]];
    const low: [number, number][] = [[2.7, -16.4], [3.9, -13.4], [4, 4], [3.2, 8.4], [1.8, 11.6], [0.2, 14.4]];
    const top = (z: number) => 5.2 + (z > 5 ? ((z - 5) / 13.6) ** 1.6 * 1.7 : 0);
    /** A plate of the hull between two stations, from one height to another, leaning out as the hull flares. */
    const strake = (s: number, i: number, a: number, b: number, t: number, color: string, proud = 0) => {
      const P = (j: number, k: number) => {
        const [dx, dz] = deck[j]!;
        const [lx, lz] = low[j]!;
        return point(S, s * (lx + (dx - lx) * k + proud), -0.6 + (top(dz) + 0.6) * k, lz + (dz - lz) * k);
      };
      const [p0, p1, q0, q1] = [P(i, a), P(i + 1, a), P(i, b), P(i + 1, b)];
      const m0 = p0.clone().add(q0).multiplyScalar(0.5);
      const m1 = p1.clone().add(q1).multiplyScalar(0.5);
      const x = m1.clone().sub(m0);
      const len = x.length();
      x.normalize();
      const y = q0.clone().add(q1).sub(p0).sub(p1).multiplyScalar(0.5);
      y.addScaledVector(x, -y.dot(x));
      const tall = y.length();
      y.normalize();
      solid.box({ o: m0.add(m1).multiplyScalar(0.5), x, y, z: new THREE.Vector3().crossVectors(x, y) }, 0, 0, 0, len + 0.12, tall + 0.04, t, color);
    };
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      strake(s, i, 0, 0.36, 0.4, dark);
      strake(s, i, 0.36, 0.46, 0.44, c.accent);
      strake(s, i, 0.46, 1.0, 0.4, paint);
      strake(s, i, 0.965, 1.02, 0.6, house, 0.03);
      /* The belt of thick plate that meets the ice. */
      strake(s, i, 0.1, 0.22, 0.6, metal, 0.04);
    }
    /* The stern, the stem, and the decks laid between the sides. */
    solid.box(S, 0, 2.3, -17, 5.9, 5.6, 0.5, paint);
    solid.box(S, 0, 5.24, -17.4, 6.7, 0.26, 0.6, house);
    rod(solid, point(S, 0, -0.8, 14.2), point(S, 0, 7, 18.75), 0.6, dark);
    for (const [z, w, l] of [[-10.6, 8, 13.4], [0.5, 8.2, 9], [7.2, 7.4, 4.8], [11, 5.8, 3.2], [13.7, 3.8, 2.4], [15.6, 2, 1.8]] as const) solid.box(S, 0, 4.56 + (z > 5 ? (z - 5) * 0.07 : 0), z, w, 0.3, l, steel, PLANK);
    /* Two rows of lit portholes, and the anchor in its pocket. */
    for (const s of [-1, 1]) {
      for (let k = 0; k < 11; k++) {
        const z = -12.6 + k * 1.7;
        const x = s * 4.46;
        solid.box(S, x, 3.72, z, 0.12, 0.72, 0.72, house, FLAT);
        glow.box(S, x + s * 0.03, 3.72, z, 0.12, 0.46, 0.46, WARM, FLAT);
      }
      solid.box(S, s * 3.72, 4.1, 11.6, 0.3, 0.9, 0.9, metal);
      solid.box(S, s * 3.92, 3.5, 11.7, 0.16, 1.2, 0.24, house, FLAT);
      solid.box(S, s * 3.9, 2.95, 11.7, 0.18, 0.26, 1.1, house, FLAT);
      rail(point(S, s * 4.2, 5.2, -14), point(S, s * 4.2, 5.2, -7.4), house);
      rail(point(S, s * 4.2, 5.2, 4.4), point(S, s * 3.7, 5.7, 10), house);
      rail(point(S, s * 3.7, 5.7, 10), point(S, s * 2.4, 6.3, 14.5), house);
    }
    /* The house: four floors, each smaller than the one under it, with a walkway and a row of windows round each. */
    const floors: [number, number, number, number, number][] = [
      /* width, length, middle, floor, height */
      [7.4, 11.4, -1.4, 4.7, 2.7], [6.8, 9.6, -1, 7.4, 2.5], [6.2, 7.8, -0.4, 9.9, 2.4],
    ];
    for (const [w, l, z, y, h] of floors) {
      solid.box(S, 0, y + h / 2, z, w, h, l, house);
      solid.box(S, 0, y + h + 0.02, z, w + 0.9, 0.18, l + 0.9, steel);
      for (const s of [-1, 1]) {
        const n = Math.round(l / 1.5);
        for (let k = 0; k < n; k++) {
          const wz = z - l / 2 + ((k + 0.5) * l) / n;
          (k % 4 === 1 ? solid : glow).box(S, s * (w / 2 + 0.02), y + h * 0.56, wz, 0.08, 0.9, 0.78, k % 4 === 1 ? dark : WARM, GLASS, k * 31 + w);
          solid.box(S, s * (w / 2 + 0.05), y + h * 0.56 - 0.52, wz, 0.12, 0.09, 1, steel, FLAT);
        }
        rail(point(S, s * (w / 2 + 0.36), y + h + 0.1, z - l / 2 - 0.3), point(S, s * (w / 2 + 0.36), y + h + 0.1, z + l / 2 + 0.3), white, 1.9);
      }
      for (let k = 0; k < 4; k++) glow.box(S, -w / 2 + ((k + 0.5) * w) / 4, y + h * 0.56, z + l / 2 + 0.02, 0.9, 0.86, 0.08, WARM, GLASS, k * 47);
    }
    /* The bridge, wider than the ship, with glass all round it. */
    const by = 12.4;
    solid.box(S, 0, by + 0.45, 0.6, 10, 0.9, 4.6, house);
    glow.box(S, 0, by + 1.4, 0.6, 9.6, 1, 4.3, WARM, GLASS, 20);
    for (let k = 0; k <= 9; k++) for (const e of [-1, 1]) solid.box(S, -4.86 + k * 1.08, by + 1.4, 0.6 + e * 2.18, 0.14, 1.04, 0.12, dark, FLAT);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) solid.box(S, s * 4.84, by + 1.4, -1.1 + k * 1.14, 0.12, 1.04, 0.14, dark, FLAT);
    solid.box(S, 0, by + 2.06, 0.6, 10.5, 0.34, 5.2, paint);
    solid.box(S, 0, by + 2.3, 0.5, 9.8, 0.18, 4.6, white, FLAT);
    /* The mast on the bridge: a lattice, two radar bars, aerials and the lamp at its head. */
    const M = sub(S, 0, by + 2.2, -0.4);
    lattice(M, [0, 1.8, 3.6, 5.4, 7], [0.75, 0.6, 0.46, 0.32, 0.18], 0.17, 0.1, house);
    solid.box(M, 0, 3.7, 0.8, 1.6, 0.14, 1.4, steel);
    solid.box(sub(M, 0, 0, 1, 0.5), 0, 4.2, 0, 3.4, 0.4, 0.24, white);
    solid.box(M, 0, 3.95, 1, 0.24, 0.4, 0.24, metal);
    solid.box(M, 0, 5.5, 0, 4.6, 0.14, 0.14, house, FLAT);
    solid.box(sub(M, 0, 0, 0, -0.4), 0, 6.1, 0.4, 2.2, 0.3, 0.2, white);
    for (const s of [-1, 1]) {
      solid.box(M, s * 2.1, 6.4, 0, 0.09, 1.8, 0.09, house, FLAT);
      glow.box(M, s * 1.6, 5.3, 0, 0.3, 0.3, 0.3, WARM, FLAT);
      drum(solid, sub(M, s * 3.6, 0, -0.9), 0.85, 0.75, 1.3, white);
      solid.box(M, s * 3.6, 0.2, -0.9, 0.7, 0.5, 0.7, steel);
    }
    solid.box(M, 0, 8, 0, 0.13, 2.2, 0.13, house, FLAT);
    glow.box(M, 0, 9.2, 0, 0.36, 0.36, 0.36, WARM, FLAT);
    /* The funnel, with a band of the level's color and a black top. */
    const F = ramp(S, 0, 9.9, -6.3, -0.12);
    for (const [y, h, w, tone] of [[0.4, 5, 3, paint], [3.5, 1.2, 3.12, c.accent], [4.6, 1, 3.04, metal]] as const) solid.box(F, 0, y, 0, w, h, h === 5 ? 3.4 : 3.5, tone);
    for (const x of [-0.7, 0, 0.7]) solid.box(F, x, 5.4, 0, 0.44, 1, 0.44, metal);
    /* A lifeboat hangs on each side from two bent arms. */
    for (const s of [-1, 1]) {
      const B = sub(S, s * 4.5, 8.6, -4);
      solid.box(B, 0, 0, 0, 1.3, 0.9, 3.4, c.accent);
      for (const e of [-1, 1]) solid.box(sub(B, 0, 0, e * 1.9), 0, 0.05, 0, 0.9, 0.7, 0.8, c.accent);
      solid.box(B, 0, 0.6, 0, 1, 0.5, 2.8, white);
      for (const e of [-1.2, 1.2]) {
        rod(solid, point(B, -s * 1.1, -1, e), point(B, -s * 0.6, 1.5, e), 0.16, steel);
        rod(solid, point(B, -s * 0.6, 1.5, e), point(B, 0, 1.6, e), 0.16, steel);
        rod(solid, point(B, 0, 1.6, e), point(B, 0, 0.6, e), 0.06, metal);
      }
    }
    /* Forward: the hatch, two winches, a foremast, and a crane with its hook. */
    solid.box(S, 0, 5.25, 7.4, 3.8, 0.9, 3.4, house);
    solid.box(S, 0, 5.78, 7.4, 4, 0.16, 3.6, white, FLAT);
    for (const x of [-1.2, 1.2]) solid.box(S, x, 5.9, 12.3, 0.9, 0.9, 1, metal);
    rod(solid, point(S, 0, 5, 14), point(S, 0, 12.2, 14), 0.26, house);
    solid.box(S, 0, 10.8, 14, 2, 0.13, 0.13, house, FLAT);
    glow.box(S, 0, 12.4, 14, 0.34, 0.34, 0.34, WARM, FLAT);
    rod(solid, point(S, 0, 12, 14), point(S, 0, by + 8, -0.4), 0.05, metal);
    rod(solid, point(S, 0, 12, 14), point(S, 0, 7.1, 18.5), 0.05, metal);
    const K = sub(S, -2.7, 4.7, 5);
    drum(solid, K, 1.4, 0.6, 2.8, steel);
    rod(solid, point(K, 0, 2.7, 0), point(K, -3, 7.4, 5.2), 0.4, c.accent);
    rod(solid, point(K, 0, 4.2, -0.2), point(K, -3, 7.4, 5.2), 0.08, metal);
    rod(solid, point(K, 0, 2.7, -0.1), point(K, 0, 4.3, -0.2), 0.2, steel);
    rod(solid, point(K, -3, 7.4, 5.2), point(K, -3, 2.2, 5.2), 0.07, metal);
    crate(solid, K, -3, 0.9, 5.2, 1.3, timber, dark);
    /* Aft: a flat deck on posts for a helicopter, with its ring painted on. */
    solid.box(S, 0, 7.3, -12.6, 8.4, 0.3, 8.2, steel);
    for (const x of [-3.4, 3.4]) for (const z of [-15.6, -9.4]) solid.box(S, x, 5.9, z, 0.3, 2.7, 0.3, house);
    for (let k = 0; k < 12; k++) solid.box(sub(S, Math.sin(k * 0.5236) * 2.9, 0, -12.6 + Math.cos(k * 0.5236) * 2.9, k * 0.5236), 0, 7.48, 0, 1.45, 0.05, 0.3, white, FLAT);
    for (const x of [-0.7, 0.7]) solid.box(S, x, 7.48, -12.6, 0.3, 0.05, 2, white, FLAT);
    solid.box(S, 0, 7.48, -12.6, 1.1, 0.05, 0.3, white, FLAT);
    /* The way down to the ice, on the side the sledges are on, away from the huts. */
    stair(point(S, 9.6, 0.7, -2.5), point(S, 4.6, 5, -5.4), 1.2, house);
    /* Ice thrown up along the hull where the ship pushed in and stopped, and broken ice in the channel behind it. */
    const r = dice(71);
    for (const s of [-1, 1]) for (let k = 0; k < 13; k++) {
      const z = -15 + k * 2.4;
      const x = z < 4 ? 4.9 : 4.9 - (z - 4) * 0.34;
      shard(S, s * (x + r() * 0.6), 0.5 + r() * 0.4, z, 1.6 + r() * 1.8, 0.7 + r() * 0.6, 1.8 + r() * 1.6, s * (0.4 + r() * 0.6), (r() - 0.5) * 0.5, mix(blue, white, r()), r() < 0.35);
    }
  }

  /* Solid ice for the camp to stand on, from the ship's side to the huts. Every plate is a step apart in height. */
  const CAMP = WATER + 1.05;
  [[86.5, -52.4, 16, 12, 0.15], [89.6, -64, 14, 11, -0.2], [81, -47.4, 5, 10, 0.1], [92, -72, 8, 8, 0.4], [98, -57, 10, 10, 0.3]].forEach(([d, out, w, l, turn], i) => {
    const f = at(d!, out!, WATER, turn);
    solid.box(f, 0, 0.1 - i * 0.02, 0, w!, 1.9, l!, i % 2 ? pale : white, ICE);
    solid.box(f, 0, -0.1, 0, w! + 1.2, 1.2 + i * 0.04, l! + 1, blue, ICE);
  });

  /* Survey huts, in a row, on stilts so the snow blows under them. */
  const hut = (d: number, out: number, turn: number, k: number, y = CAMP) => {
    const H = at(d, out, y - 0.04, turn);
    const [w, h, l] = [5.6, 2.7, 3.7];
    const up = 1.6;
    const wall = [paint, steel, house, timber][k % 4]!;
    const trim = k % 4 === 2 ? paint : house;
    for (const x of [-2.3, 0, 2.3]) for (const z of [-1.4, 1.4]) {
      solid.box(H, x, up / 2, z, 0.26, up, 0.26, metal);
      solid.box(H, x, 0.08, z, 0.7, 0.2, 0.7, dark);
    }
    for (const z of [-1.4, 1.4]) for (const s of [-1, 1]) rod(solid, point(H, s * 2.3, 0.2, z), point(H, 0, up, z), 0.12, metal);
    solid.box(H, 0, up + 0.06, 0, w + 0.5, 0.26, l + 0.5, dark);
    solid.box(H, 0, up + 0.2 + h / 2, 0, w, h, l, wall, PLANK);
    for (const x of [-1, 1]) for (const z of [-1, 1]) solid.box(H, x * (w / 2), up + 0.2 + h / 2, z * (l / 2), 0.26, h, 0.26, trim);
    /* A pitched roof with a slab of snow on each side, and the wall filled in under it. */
    const a = 0.5;
    const half = l / 2 + 0.5;
    for (const s of [-1, 1]) {
      const R = ramp(H, 0, up + 0.2 + h + Math.tan(a) * half * 0.5 - 0.12, s * half * 0.5, s * a);
      solid.box(R, 0, 0, 0, w + 0.9, 0.16, half / Math.cos(a) + 0.1, dark);
      solid.box(R, 0, 0.2, 0, w + 0.7, 0.26, half / Math.cos(a), white, FLAT);
      for (let j = 0; j < 3; j++) solid.box(H, s * (w / 2 - 0.13), up + 0.2 + h + 0.16 + j * 0.3, 0, 0.24, 0.32, l * (0.8 - j * 0.28), wall);
    }
    /* Two windows, a door and a lamp on the side that faces back down the rail. */
    for (const x of [-1.8, 1.8]) {
      solid.box(H, x, up + 1.75, -l / 2 - 0.05, 1.36, 1.3, 0.1, trim);
      glow.box(H, x, up + 1.75, -l / 2 - 0.09, 1.08, 1.02, 0.08, WARM, GLASS, 30 + k * 40 + x);
      solid.box(H, x, up + 1.75, -l / 2 - 0.15, 0.09, 1.02, 0.06, trim, FLAT);
      solid.box(H, x, up + 1.02, -l / 2 - 0.16, 1.5, 0.14, 0.3, white, FLAT);
    }
    solid.box(H, 0, up + 1.3, -l / 2 - 0.06, 1.1, 2.1, 0.12, trim);
    solid.box(H, 0, up + 1.24, -l / 2 - 0.12, 0.86, 1.96, 0.08, dark);
    glow.box(H, 0, up + 2.56, -l / 2 - 0.2, 0.34, 0.24, 0.24, WARM, FLAT);
    solid.box(H, 0, up + 0.02, -l / 2 - 0.75, 1.7, 0.16, 1.1, timber, PLANK);
    for (let j = 0; j < 4; j++) solid.box(H, 0, up - 0.34 - j * 0.34, -l / 2 - 1.45 - j * 0.32, 1.3, 0.1, 0.36, timber, FLAT);
    for (const s of [-1, 1]) solid.box(H, s * 0.78, up + 0.62, -l / 2 - 1.24, 0.09, 1.1, 0.09, trim, FLAT);
    /* The stove pipe. */
    solid.box(H, 1.7, up + h + 1.7, 0.7, 0.32, 2, 0.32, metal);
    solid.box(H, 1.7, up + h + 2.76, 0.7, 0.56, 0.12, 0.56, steel);
    return H;
  };
  hut(88, -47.6, -0.35, 0);
  hut(88.6, -55.4, -0.42, 2);
  hut(91, -63.2, -0.5, 1);
  hut(92.4, -71.6, -0.6, 3);

  /** The weather mast: a lattice held by wires, with cups to measure the wind, a vane, and a screened box of instruments. */
  const weather = (d: number, out: number, y: number, h: number, wide = h * 0.24) => {
    const M = at(d, out, y);
    const n = Math.round(h / 2.6);
    solid.box(M, 0, 0.2, 0, 2, 0.5, 2, dark);
    lattice(M, Array.from({ length: n + 1 }, (_, k) => 0.4 + (k * h) / n), Array.from({ length: n + 1 }, (_, k) => 0.7 - (0.42 * k) / n), 0.17, 0.09, house);
    for (const e of [-1, 1]) {
      const A = sub(M, 0, h + 0.5, 0);
      rod(solid, point(A, 0, 0, 0), point(A, e * 1.9, 0, 0), 0.13, house);
      rod(solid, point(A, e * 1.9, 0, 0), point(A, e * 1.9, 1, 0), 0.1, house);
      if (e < 0) for (let k = 0; k < 3; k++) solid.box(sub(A, -1.9, 1.05, 0, k * 2.09), 0.55, 0, 0, 0.8, 0.34, 0.34, c.accent);
      else {
        solid.box(sub(A, 1.9, 1.1, 0, 0.6), 0, 0, 0, 0.1, 0.1, 1.9, house, FLAT);
        solid.box(sub(A, 1.9, 1.1, 0, 0.6), 0, 0.1, 0.9, 0.1, 0.7, 0.6, c.accent, FLAT);
      }
    }
    glow.box(M, 0, h + 0.75, 0, 0.4, 0.44, 0.4, WARM, FLAT);
    solid.box(M, 0, h * 0.62, -0.8, 1.2, 1.2, 0.8, white);
    for (let k = 0; k < 3; k++) solid.box(M, 0, h * 0.62 - 0.35 + k * 0.35, -1.23, 1.1, 0.08, 0.08, steel, FLAT);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const foot = point(M, x * wide, -0.3, z * wide);
      rod(solid, point(M, 0, h * 0.86, 0), foot, 0.07, steel);
      solid.box(sub(M, x * wide, 0, z * wide, 0.7), 0, -0.1, 0, 0.9, 0.9, 0.9, dark);
    }
  };
  /* It stands on a plate of its own behind the huts, so its wires come down on clear ice. */
  weather(98, -57, CAMP, 24, 3.4);

  /** Flags on poles that mark the safe way over the ice, with a line from each to the next. */
  const flags = (pts: [number, number][], y: number) => {
    const heads = pts.map(([d, out], k) => {
      const f = at(d, out, y, -0.5);
      solid.box(f, 0, 1.1, 0, 0.13, 3, 0.13, dark, FLAT);
      solid.box(sub(f, 0, 0, 0, (k % 3) * 0.2), 0.62, 2.2, 0, 1.15, 0.74, 0.06, k % 2 ? c.accent : CREAM, FLAT);
      return point(f, 0, 1.5, 0);
    });
    heads.forEach((h, k) => k && hang(heads[k - 1]!, h, 0.35, 2, 0.05, metal));
  };
  flags([[81.6, -45.4], [81.9, -49.4], [82.8, -53.4], [83.9, -57.2], [85.2, -61.2], [86.4, -65], [88, -68.6]], CAMP);

  /** A tractor on tracks pulling three sledges loaded with crates. */
  const sledges = (T: Frame) => {
    solid.box(T, 0, 1.15, 0, 1.7, 0.7, 4, paint);
    for (const s of [-1, 1]) {
      solid.box(T, s * 1.2, 0.62, 0, 0.74, 0.74, 4, metal);
      for (const y of [0.16, 1.08]) solid.box(T, s * 1.2, y, 0, 0.8, 0.18, y < 1 ? 3.6 : 4.3, dark);
      for (let k = 0; k < 5; k++) solid.box(T, s * 1.6, 0.6, -1.5 + k * 0.75, 0.1, 0.54, 0.54, steel, FLAT);
      for (let k = 0; k < 8; k++) solid.box(T, s * 1.2, 1.2, -1.9 + k * 0.54, 0.84, 0.08, 0.16, metal, FLAT);
    }
    solid.box(T, 0, 2.3, -0.2, 2.1, 1.7, 2, c.accent);
    for (const s of [-1, 1]) glow.box(T, s * 1.06, 2.5, -0.2, 0.06, 0.8, 1.4, WARM, GLASS, 70);
    glow.box(T, 0, 2.55, 0.82, 1.7, 0.8, 0.06, WARM, GLASS, 71);
    glow.box(T, 0, 2.55, -1.22, 1.5, 0.7, 0.06, WARM, GLASS, 72);
    solid.box(T, 0, 3.24, -0.2, 2.4, 0.2, 2.3, white);
    solid.box(T, 0, 1.75, 1.4, 1.5, 0.7, 1.2, paint);
    solid.box(T, 0.6, 2.6, 1.5, 0.16, 1.3, 0.16, metal);
    solid.box(T, 0, 0.8, 2.5, 3.2, 1.1, 0.16, steel);
    for (const s of [-1, 1]) glow.box(T, s * 0.55, 1.8, 2.03, 0.3, 0.3, 0.08, WARM, FLAT);
    for (let k = 0; k < 3; k++) {
      const B = sub(T, 0, 0, -5 - k * 4.4);
      rod(solid, point(B, 0, 0.6, 1.8), point(B, 0, 0.7, 2.9), 0.12, metal);
      for (const s of [-1, 1]) {
        solid.box(B, s * 0.95, 0.14, 0, 0.24, 0.16, 3.8, dark);
        rod(solid, point(B, s * 0.95, 0.14, 1.85), point(B, s * 0.95, 0.75, 2.3), 0.2, dark);
        for (const z of [-1.3, 0, 1.3]) solid.box(B, s * 0.95, 0.38, z, 0.14, 0.4, 0.14, timber);
      }
      solid.box(B, 0, 0.62, 0, 2.4, 0.14, 3.6, timber, PLANK);
      crate(solid, B, -0.45, 0.7, -0.85, 1.35, k % 2 ? steel : house, dark);
      crate(solid, B, 0.3, 0.7, 0.85, 1.5, k % 2 ? house : timber, dark);
      if (k !== 1) crate(solid, B, 0.1, 2.08, -0.8, 1, timber, metal);
      rod(solid, point(B, -1.15, 0.72, 0.85), point(B, 0, 2.35, 0.85), 0.07, metal);
    }
  };
  /* The train runs past the foot of the tall berg, on a road of ice of its own, with flags beside it. */
  [[53.6, -53, 17, 7, 0.06], [52.4, -65.6, 10, 7.6, -0.1]].forEach(([d, out, w, l, turn], i) => {
    const f = at(d!, out!, WATER, turn);
    solid.box(f, 0, 0.1 - i * 0.025, 0, w!, 1.9, l!, i ? pale : white, ICE);
    solid.box(f, 0, -0.1, 0, w! + 1, 1.22 + i * 0.04, l! + 0.8, blue, ICE);
  });
  sledges(at(53.8, -62, CAMP - 0.02, -1.6));
  flags([[51.2, -46], [51, -51], [50.6, -56], [50.4, -61], [50.4, -65.4], [50.6, -69.4]], CAMP - 0.04);

  /* The right side has a depot of its own: one hut, a mast, and flags toward the arch. It keeps out of the line through the arch. */
  [[15, 63, 15, 12, 0.2], [19, 74, 9, 9, -0.3]].forEach(([d, out, w, l, turn], i) => {
    const f = at(d!, out!, WATER, turn);
    solid.box(f, 0, 0.1 - i * 0.03, 0, w!, 1.9, l!, i ? pale : white, ICE);
    solid.box(f, 0, -0.1, 0, w! + 1.2, 1.2 + i * 0.04, l! + 1, blue, ICE);
  });
  hut(16, 65.6, 0.3, 0);
  weather(12.6, 58.6, CAMP, 12);
  for (const [x, z, y, s] of [[0, 0, 0, 1.5], [1.7, 0.2, 0, 1.4], [0.8, 0, 1.45, 1.2], [0.4, 1.9, 0, 1.3]] as const) crate(solid, at(12, 67, CAMP, 0.4), x, y - 0.03, z, s, s > 1.35 ? house : timber, dark);
  flags([[17, 59], [18.8, 61.6], [20, 65], [20.4, 69.6], [20.8, 74]], CAMP - 0.04);
}

/** The cables, lines and dishes round the integrations. */
function wires(site: Site) {
  const { solid, glow } = site;
  const { lattice, hang, rail, stair } = tools(site);
  const c = stops[5]!;
  const dark = mix(c.deep, c.horizon, 0.07);
  const plate = mix(c.deep, c.horizon, 0.12);
  const steel = mix(c.deep, c.horizon, 0.26);
  const zinc = mix(c.top, c.accent, 0.36);
  const pale = mix(c.horizon, c.accent, 0.65);
  const stone = mix(c.deep, c.accent, 0.2);
  const gravel = mix(c.deep, c.accent, 0.1);
  const glaze = mix(c.accent, CREAM, 0.5);
  const cable = mix(INK, c.horizon, 0.1);

  /** A stack of porcelain discs, which keeps a live wire off the steel. */
  const stack = (f: Frame, x: number, y: number, z: number, h: number, r: number, n: number) => {
    solid.box(f, x, y + h / 2, z, r * 0.95, h, r * 0.95, pale, FLAT);
    for (let k = 0; k < n; k++) solid.box(sub(f, x, 0, z, (k % 2) * (HALF / 2)), 0, y + ((k + 0.5) * h) / n, 0, r * 1.9, (h / n) * 0.45, r * 1.9, glaze, FLAT);
  };

  /** A steel platform in the water: a deck on beams, on braced piles, with a railing. Its patch is the top of the deck. */
  const platform = (f: Frame, w: number, l: number, nx: number, nz: number, floor = plate, open?: "left" | "right" | "front") => {
    solid.box(f, 0, -0.14, 0, w, 0.28, l, floor, floor === gravel ? COBBLE : PLANK);
    for (const s of [-1, 1]) {
      solid.box(f, 0, -0.36, (s * (l + 0.2)) / 2, w + 0.5, 0.72, 0.3, steel);
      solid.box(f, (s * (w + 0.2)) / 2, -0.36, 0, 0.3, 0.72, l + 0.1, steel);
    }
    const foot = WATER - f.o.y;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const x = nx > 1 ? (i / (nx - 1) - 0.5) * (w - 1) : 0;
      const z = (k / (nz - 1) - 0.5) * (l - 1);
      solid.pile(f, x, z, 0.62, 0.62, -0.3, steel);
      solid.box(f, x, foot + 0.3, z, 1, 1.2, 1, dark);
      const step = (w - 1) / (nx - 1);
      if (i + 1 < nx && (k === 0 || k === nz - 1)) {
        rod(solid, point(f, x, foot + 0.6, z), point(f, x + step, -0.8, z), 0.2, zinc);
        rod(solid, point(f, x, -0.8, z), point(f, x + step, foot + 0.6, z), 0.2, zinc);
      }
    }
    const [a, b] = [w / 2 - 0.1, l / 2 - 0.1];
    if (open !== "front") rail(point(f, -a, 0, -b), point(f, a, 0, -b), zinc, 2.4);
    rail(point(f, -a, 0, b), point(f, a, 0, b), zinc, 2.4);
    if (open !== "left") rail(point(f, -a, 0, -b), point(f, -a, 0, b), zinc, 2.4);
    if (open !== "right") rail(point(f, a, 0, -b), point(f, a, 0, b), zinc, 2.4);
  };

  /** One dish: a drum to stand on, a fork that turns, a bowl of petals, and a horn held out in front of it on three struts. It faces back down the patch and up. */
  const R = 3.15;
  const dish = (f: Frame, up: number) => {
    solid.box(f, 0, 0.16, 0, 2.6, 0.34, 2.6, stone, STONE);
    drum(solid, f, 1.2, 0.72, 1.9, zinc);
    drum(solid, f, 2.2, 0.95, 0.24, steel);
    solid.box(f, 0, 2.6, 0.5, 2.3, 0.6, 1, steel);
    for (const s of [-1, 1]) solid.box(f, s * 1, 3.4, 0.55, 0.3, 1.7, 0.8, steel);
    const D = ramp(f, 0, 4.05, 0.1, up);
    solid.box(D, 0, 0, 0.75, 1.6, 1.3, 1, zinc);
    solid.box(D, 0, -0.2, 1.7, 1.1, 0.9, 1, dark);
    const outer = 14;
    for (let k = 0; k < outer; k++) {
      const P = tilt(D, 0, 0, 0, (k / outer) * Math.PI * 2);
      solid.box(sub(P, 2.5, 0, -0.62, 0.52), 0, 0, 0, 1.5, 1.38, 0.12, k % 2 ? glaze : mix(pale, glaze, 0.55), FLAT);
    }
    for (let k = 0; k < 9; k++) {
      const P = tilt(D, 0, 0, 0, (k / 9) * Math.PI * 2);
      solid.box(sub(P, 1.22, 0, -0.1, 0.26), 0, 0, 0, 1.5, 1.32, 0.12, mix(pale, steel, k % 2 ? 0.26 : 0.36), FLAT);
      if (k % 3 === 0) rod(solid, point(P, 0.7, 0, 0.6), point(P, 2.4, 0, -0.42), 0.16, steel);
      /* The struts that hold the horn. */
      if (k % 3 === 1) rod(solid, point(P, 2.3, 0, -0.65), point(P, 0.12, 0, -2.9), 0.07, zinc);
    }
    solid.box(D, 0, 0, -0.06, 1.1, 1.1, 0.16, steel);
    solid.box(D, 0, 0, -2.9, 0.42, 0.42, 0.7, dark);
    glow.box(D, 0, 0, -3.3, 0.34, 0.34, 0.12, c.accent, FLAT);
  };

  /** Cables coming up out of the water into a platform: each a bent pipe in a steel sleeve, with a ring of light where it lands. The patch is on the edge, with x pointing out over the water. */
  const landing = (f: Frame, n: number, gap: number) => {
    const foot = WATER - f.o.y;
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * gap;
      const pts = [[4.4, foot - 0.7], [3.6, foot + 0.9], [2.4, foot + 2.6], [1.3, 0.2], [0.2, 1], [-1.3, 0.9]] as const;
      for (let j = 1; j < pts.length; j++) rod(solid, point(f, pts[j - 1]![0], pts[j - 1]![1], z), point(f, pts[j]![0], pts[j]![1], z), 0.46, k % 2 ? cable : c.horizon);
      solid.box(f, 0.35, 0.85, z, 0.4, 0.9, 0.9, zinc);
      glow.box(f, 0.62, 0.9, z, 0.1, 0.62, 0.62, c.accent, FLAT);
      solid.box(f, -1.6, 0.8, z, 0.9, 1.6, 1, steel);
      stack(f, -1.6, 1.6, z, 1.5, 0.24, 4);
    }
    solid.box(f, 2.7, foot + 2.2, 0, 0.3, 0.3, n * gap, zinc);
    for (const s of [-1, 1]) solid.pile(f, 2.7, (s * n * gap) / 2 - s * 0.3, 0.4, 0.4, foot + 2.4, steel);
  };

  /* Fifteen dishes, one for each service, in three rows of five. Each row stands higher than the one in front, like seats in a stadium, so all fifteen show from the rail. */
  {
    const F = at(117.5, -65, 0, -0.25);
    for (let row = 0; row < 3; row++) {
      const y = -3.6 + row * 6.4;
      const T = sub(F, 0, y, (row - 1) * 7.6);
      platform(T, 35, 7, 6, 2, plate, row ? undefined : "front");
      if (!row) {
        /* A step in front of the lowest row, where the seven cables come up. */
        const Q = sub(T, 1, -0.04, -6.4);
        platform(Q, 17, 5.2, 3, 2, gravel, "front");
        landing(sub(Q, 0, 0, -2.6, HALF), 7, 2.2);
      }
      for (let k = 0; k < 5; k++) {
        dish(sub(T, (k - 2) * 6.9, 0, 0.5, 0.25), 0.56);
        /* A box of radio gear beside each, with a lamp to say it hears something. */
        const B = sub(T, (k - 2) * 6.9 + 2.6, 0, -2.3);
        solid.box(B, 0, 0.85, 0, 1.2, 1.7, 0.9, steel);
        solid.box(B, 0, 1.75, 0, 1.36, 0.14, 1.06, zinc);
        glow.box(B, 0, 1.25, -0.47, 0.7, 0.24, 0.05, c.accent, FLAT);
      }
      /* The tray along the front edge that all five feed. */
      solid.box(T, 0, 0.2, -3, 33, 0.24, 0.5, zinc);
      glow.box(T, 0, 0.2, -3.27, 32.6, 0.1, 0.04, c.horizon, FLAT);
      if (row < 2) stair(point(T, 19.8, 0, 0.8), point(T, 19.8, 6.4, 7.6), 1.4, zinc);
      /* A landing at the end of each row for the stair to stand on. */
      solid.box(T, 19.35, -0.16, 0, 3.4, 0.28, 3.4, plate, PLANK);
      solid.pile(T, 20.7, 0, 0.4, 0.4, -0.3, steel);
    }
  }

  /** A pylon: a tapering lattice on four feet, with three pairs of arms and a string of discs under each. It hands back where its wires hang. */
  const pylon = (d: number, out: number, h: number, turn: number) => {
    const P = at(d, out, WATER, turn);
    const ys = [1.2, h * 0.24, h * 0.42, h * 0.56, h * 0.67, h * 0.77, h * 0.87];
    lattice(P, ys, [2.7, 2, 1.45, 1.02, 0.72, 0.62, 0.5], 0.27, 0.13, zinc);
    lattice(P, [h * 0.87, h], [0.5, 0.07], 0.2, 0.1, zinc);
    glow.box(P, 0, h + 0.3, 0, 0.5, 0.6, 0.5, c.accent, FLAT);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.pile(P, a * 2.7, b * 2.7, 1.5, 1.5, 1.2, stone, STONE);
    const ends: THREE.Vector3[] = [];
    for (const [y, r] of [[h * 0.67, 4.6], [h * 0.77, 5.6], [h * 0.87, 4]] as const) for (const s of [-1, 1]) {
      const tip = point(P, s * r, y, 0);
      for (const e of [-1, 1]) {
        rod(solid, point(P, s * 0.62, y, e * 0.6), tip, 0.16, zinc);
        rod(solid, point(P, s * 0.5, y + h * 0.07, e * 0.4), tip, 0.12, zinc);
      }
      rod(solid, point(P, s * r * 0.5, y, 0), point(P, s * r * 0.45, y + h * 0.045, 0), 0.1, zinc);
      stack(P, s * r, y - 1.9, 0, 1.8, 0.26, 4);
      ends.push(point(P, s * r, y - 2, 0));
    }
    return ends;
  };
  /** The six wires from each pylon to the next. */
  const string = (line: THREE.Vector3[][]) => line.forEach((b, i) => i && b.forEach((q, k) => hang(line[i - 1]![k]!, q, 1.7, 5, 0.09, pale)));

  /** A transformer: a ribbed tank with fins, an oil drum on top, and three bushings that lean apart. */
  const transformer = (T: Frame) => {
    solid.box(T, 0, 0.16, 0, 5.4, 0.36, 4, stone, STONE);
    solid.box(T, 0, 1.75, 0, 3.6, 2.8, 2.1, steel);
    solid.box(T, 0, 3.22, 0, 3.9, 0.16, 2.4, zinc);
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) solid.box(T, -1.5 + k * 0.5, 1.7, s * 1.4, 0.16, 2.3, 0.7, zinc, FLAT);
    for (const x of [-1.2, 0, 1.2]) {
      const S = tilt(T, x, 3.25, -0.45, -x * 0.2);
      stack(S, 0, 0, 0, 2, 0.26, 5);
      solid.box(S, 0, 2.1, 0, 0.2, 0.36, 0.2, pale, FLAT);
    }
    for (let k = 0; k < 4; k++) solid.box(ramp(T, 0, 4.25, 0.85, (k * Math.PI) / 4), 0, 0, 0, 2.8, 1, 0.42, zinc, FLAT);
    for (const x of [-0.9, 0.9]) solid.box(T, x, 3.6, 0.85, 0.2, 0.7, 0.5, dark);
    solid.box(T, -2.05, 1.6, 0, 0.5, 1.5, 1.1, zinc);
    glow.box(T, 0, 1.9, -1.8, 1.2, 0.3, 0.06, c.accent, FLAT);
  };

  /** A gantry over a yard: two lattice posts and a beam, with strings of discs hanging from it. */
  const gantry = (f: Frame, w: number, h: number, n: number) => {
    for (const s of [-1, 1]) {
      const G = sub(f, (s * w) / 2, 0, 0);
      lattice(G, [0, h * 0.33, h * 0.66, h + 0.5], [0.6, 0.56, 0.52, 0.48], 0.17, 0.1, zinc);
      lattice(G, [h + 0.5, h + 3.2], [0.48, 0.06], 0.12, 0.08, zinc);
      glow.box(G, 0, h + 3.4, 0, 0.32, 0.36, 0.32, c.accent, FLAT);
    }
    for (const y of [0, 0.9]) for (const z of [-0.45, 0.45]) solid.box(f, 0, h - 0.5 + y, z, w, 0.15, 0.15, zinc, FLAT);
    const cells = Math.round(w / 1.6);
    for (let k = 0; k < cells; k++) for (const z of [-0.45, 0.45]) rod(solid, point(f, -w / 2 + (k * w) / cells, h - 0.5 + (k % 2) * 0.9, z), point(f, -w / 2 + ((k + 1) * w) / cells, h + 0.4 - (k % 2) * 0.9, z), 0.09, zinc);
    return Array.from({ length: n }, (_, k) => {
      const x = ((k + 0.5) / n - 0.5) * (w - 2);
      stack(f, x, h - 2.4, 0, 1.8, 0.24, 4);
      return point(f, x, h - 2.5, 0);
    });
  };

  /* The right shore: the station where eight cables land, its yard, and three pylons that march away to the city. */
  {
    const S = at(103, 55.8, -3.2, 0.12);
    platform(S, 17, 24, 3, 4, gravel, "left");
    landing(sub(S, -8.4, 0, -1, Math.PI), 8, 2.1);
    /* The station house: two floors of brick with its lights on and a cornice. */
    const L: Look = { wall: mix(c.top, c.horizon, 0.3), pier: steel, stone, dark, metal: zinc };
    const H = sub(S, 2.6, 0, 5.4);
    const [w, h, l] = [9, 7.4, 9.6];
    solid.box(H, 0, 0.25, 0, w + 0.5, 0.6, l + 0.5, stone, STONE);
    solid.box(H, 0, h / 2, 0, w, h, l, L.wall, BRICK);
    const sides: [Frame, number, number][] = [[sub(H, 0, 0, -l / 2), w, 4], [sub(H, -w / 2, 0, 0, HALF), l, 4], [sub(H, w / 2, 0, 0, -HALF), l, 3], [sub(H, 0, 0, l / 2, Math.PI), w, 2]];
    sides.forEach(([F, span, n], i) => {
      for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) {
        if (!i && !r && k === 1) continue;
        pane(solid, glow, sub(F, ((k + 0.5) / n - 0.5) * span, 1.2 + r * 3.2, 0), 1.15, 1.7, (k + r + i) % 4 !== 3, 50 + i * 40 + r * 9 + k, L, false);
      }
      solid.box(F, 0, 3.72, -0.07, span + 0.1, 0.22, 0.2, stone);
      cornice(solid, F, span, h - 0.3, L);
    });
    const D = sub(sides[0]![0], -w / 8, 0, 0);
    solid.box(D, 0, 1.75, -0.06, 1.3, 2.4, 0.14, dark);
    solid.box(D, 0, 3.1, -0.5, 2.2, 0.16, 1.1, zinc);
    glow.box(D, 0, 2.96, -0.5, 0.5, 0.12, 0.3, WARM, FLAT);
    /* On the roof: fans, and a small lattice mast. */
    for (const x of [-2.4, 0.2]) {
      solid.box(H, x, h + 0.8, 1.6, 1.9, 1.1, 1.9, zinc);
      drum(solid, sub(H, x, 0, 1.6), h + 1.42, 0.7, 0.2, dark);
    }
    lattice(sub(H, 3, 0, -2.6), [h + 0.2, h + 2.4, h + 4.6, h + 6.8], [0.5, 0.4, 0.28, 0.1], 0.13, 0.08, zinc);
    glow.box(H, 3, h + 7, -2.6, 0.34, 0.36, 0.34, c.accent, FLAT);
    for (const z of [-7.4, -2.6]) transformer(sub(S, 1.2, 0, z, 0.2));
    const from = gantry(sub(S, 7, 0, -4.6, HALF), 13, 9, 6);
    string([from, pylon(93, 70, 26, 0.7), pylon(107, 77, 28, 0.35), pylon(121, 75, 27, 0)]);
  }

  /** A relay mast: a tall thin lattice held by wires, with drums that throw the signal on, and lamps the whole way up. */
  const mast = (d: number, out: number, h: number) => {
    const M = at(d, out);
    drum(solid, M, 0.4, 2.6, 2.6, stone, STONE);
    drum(solid, M, 1.8, 2.8, 0.24, zinc);
    const n = 10;
    lattice(M, Array.from({ length: n + 1 }, (_, k) => 1.8 + ((h - 1.8) * k) / n), Array.from({ length: n + 1 }, (_, k) => 0.95 - (0.6 * k) / n), 0.22, 0.12, zinc);
    solid.box(M, 0, h + 1.8, 0, 0.2, 3.6, 0.2, pale, FLAT);
    glow.box(M, 0, h + 3.8, 0, 0.6, 0.6, 0.6, c.accent, FLAT);
    for (const u of [0.35, 0.68, 0.98]) {
      for (const [x, z] of [[-1, 0], [1, 0], [0, -1]] as const) glow.box(M, x * (1.2 - 0.6 * u), h * u, z * (1.2 - 0.6 * u), 0.42, 0.5, 0.42, c.accent, FLAT);
    }
    for (const [u, a] of [[0.62, 0.3], [0.76, -0.7], [0.76, 1.2], [0.9, 0.1]] as const) {
      const D = sub(M, 0, h * u, 0, a);
      for (let k = 0; k < 4; k++) solid.box(tilt(D, 0, 0, -1.35, (k * Math.PI) / 4), 0, 0, 0, 2.5, 1.04, 0.6, k % 2 ? pale : glaze, FLAT);
      solid.box(D, 0, 0, -0.8, 0.4, 0.4, 0.8, steel);
    }
    solid.box(M, 0, h * 0.7, 0, 3, 0.16, 3, zinc);
    for (const [x, z] of [[-1, -1], [1, -1], [0, 1.3]] as const) {
      const f = sub(M, x * h * 0.17, 0, z * h * 0.17);
      solid.pile(f, 0, 0, 1.4, 1.4, 0.9, stone, STONE);
      for (const u of [0.55, 0.92]) rod(solid, point(M, 0, h * u, 0), point(f, 0, 0.9, 0), 0.09, zinc);
    }
  };
  mast(122, 54, 36);
  mast(110, -89.4, 28);
  mast(78, 60, 30);

  /** A buoy over the cables, so nobody drops an anchor on them. */
  const buoy = (d: number, out: number, lean: number) => {
    const B = tilt(at(d, out), 0, 0, 0, lean);
    drum(solid, B, 0.3, 1.15, 1.3, c.horizon);
    drum(solid, B, 1, 0.9, 0.2, CREAM);
    lattice(B, [1.1, 3.6], [0.62, 0.24], 0.13, 0.09, zinc);
    glow.box(B, 0, 3.95, 0, 0.5, 0.6, 0.5, c.accent, FLAT);
  };
  for (const [d, out, lean] of [[105.5, -43.2, -0.05], [90, 43.6, 0.05], [118, 43.6, -0.06], [111, -43.4, 0.05], [133, 58, -0.04], [76, 47, 0.04]] as const) buoy(d, out, lean);
}
