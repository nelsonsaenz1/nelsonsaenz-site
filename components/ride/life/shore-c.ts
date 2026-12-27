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
   * One peak of ice: facets laid like the sides of a tent, each in two lengths. The
   * lower one runs from under the water to a knee, and a narrower, steeper one goes on
   * toward a summit that leans to one side. They stop at different heights, so the crest
   * is broken. `flat` cuts the summit off at that width, so something can stand on it.
   */
  const peak = (f: Frame, x: number, z: number, wide: number, h: number, n: number, r: () => number, flat = 0) => {
    const spin = r() * 6;
    const tip = flat ? 0 : wide * 0.24;
    const [tx, tz] = [Math.cos(spin * 1.7) * tip, Math.sin(spin * 1.7) * tip];
    for (let k = 0; k < n; k++) {
      const a = spin + ((k + (r() - 0.5) * 0.4) / n) * Math.PI * 2;
      const way = f.x.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.z, Math.sin(a));
      const side = new THREE.Vector3(-way.z, 0, way.x);
      const spot = (reach: number, y: number) => point(f, x, y, z).addScaledVector(way, reach);
      const foot = wide * (0.84 + r() * 0.3);
      const bend = 0.36 + r() * 0.26;
      const knee = flat + (foot - flat) * (0.5 + r() * 0.16);
      const top = flat ? h : h * (k ? 0.94 - (k % 3) * 0.13 - r() * 0.1 : 0.88);
      const facet = (p: THREE.Vector3, q: THREE.Vector3, w: number, t: number, tone: string) => {
        const y = q.clone().sub(p);
        const len = y.length();
        y.normalize();
        const out = new THREE.Vector3().crossVectors(side, y);
        if (out.dot(way) < 0) out.negate();
        solid.box({ o: p.clone().add(q).multiplyScalar(0.5).addScaledVector(out, -t / 2), x: side, y, z: out }, 0, 0, 0, w, len, t, tone, ICE);
      };
      const step = Math.sin(Math.PI / n) * 2;
      facet(spot(foot, -0.9), spot(knee, h * bend), foot * step * 0.84, wide * 0.34, mix(r() < 0.3 ? cold : blue, white, 0.08 + r() * 0.5));
      facet(spot(knee * 0.98, h * bend - h * 0.08), spot(flat + knee * (1 - top / h) * (flat ? 0.9 : 0.72) + wide * 0.02, top).addScaledVector(f.x, (tx * top) / h).addScaledVector(f.z, (tz * top) / h), knee * step * (k ? 0.92 : 0.6), wide * 0.2, mix(blue, white, 0.3 + r() * 0.65));
    }
    /* Two pieces crossed at the summit, each a long diamond standing on its corner, so the peak ends in a point and not a square stick. */
    if (!flat) for (const [j, top] of [[0, 1.06], [1, 0.98]] as const) {
      const mid = point(f, x + tx * 0.72, h * 0.72, z + tz * 0.72);
      const up = point(f, x + tx * top, h * top, z + tz * top).sub(mid);
      const side = f.x.clone().multiplyScalar(Math.cos(spin + j * HALF)).addScaledVector(f.z, Math.sin(spin + j * HALF));
      const face = new THREE.Vector3().crossVectors(side, up).normalize();
      const [a, b] = [up.clone().addScaledVector(side, wide * 0.19), up.clone().addScaledVector(side, wide * -0.19)];
      solid.box({ o: mid, x: a.clone().normalize(), y: b.clone().normalize(), z: face }, 0, 0, 0, a.length(), b.length(), wide * 0.17, mix(blue, white, 0.6 + j * 0.3), ICE);
    }
  };

  /**
   * An iceberg: one high peak off to one side, lower ones run together with it, and
   * broken ice at the waterline. `n` is how many facets the high peak has, and
   * `peaks` how many peaks there are.
   */
  const berg = (d: number, out: number, w: number, h: number, seed: number, n = 7, peaks = 3, flat = 0) => {
    const r = dice(seed);
    const f = at(d, out, WATER, r() * 3);
    const [px, pz] = [w * 0.1, -w * 0.05];
    peak(f, px, pz, w * 0.42, h, n, r, flat);
    const lean = r() * 6;
    for (let k = 1; k < peaks; k++) {
      const a = lean + k * 2.3;
      peak(f, px + Math.cos(a) * w * 0.25, pz + Math.sin(a) * w * 0.25, w * (0.37 - k * 0.05), h * (0.86 - k * 0.2) * (0.92 + r() * 0.16), n - k, r);
    }
    for (let k = 0; k < n - 3; k++) {
      const a = r() * Math.PI * 2;
      const S = sub(f, Math.cos(a) * w * 0.5, 0, Math.sin(a) * w * 0.5, r() * 3);
      const s = w * (0.05 + r() * 0.09);
      shard(S, 0, s * 0.12, 0, s, s * 0.7, s * 1.2, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, mix(blue, white, r()));
    }
    return sub(f, px, h, pz);
  };

  /** Broken ice along the edge of a plate, so no edge is one straight cut. */
  const rough = (f: Frame, w: number, l: number, top: number, n: number, r: () => number, big = 1) => {
    for (let k = 0; k < n; k++) {
      const e = (((k + r() * 0.8) / n) * 4) % 4;
      const u = (e % 1) - 0.5;
      const [x, z] = [[u * w, -l / 2], [w / 2, u * l], [-u * w, l / 2], [-w / 2, -u * l]][Math.floor(e)]!;
      const s = big * (0.5 + r() * r() * 1.1);
      shard(sub(f, x!, 0, z!, r() * 3), 0, top * (0.35 + r() * 0.45), 0, s, s * (0.35 + r() * 0.35), s * (0.7 + r() * 0.8), (r() - 0.5) * 0.9, (r() - 0.5) * 0.9, mix(blue, white, r()));
    }
  };
  /** A pressure ridge: slabs pushed up on end in a crooked line where two plates met. */
  const ridge = (f: Frame, top: number, long: number, n: number, r: () => number) => {
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n - 0.5;
      const swell = 1 - Math.abs(u) * 1.3;
      const S = sub(f, u * long, top, Math.sin(k * 1.9) * 0.35, (r() - 0.5) * 0.9);
      shard(S, 0, 0.1 * swell, 0, (long / n) * (1.1 + r() * 0.5), 0.45 + 0.6 * swell * r(), 0.5 + r() * 0.5, (r() - 0.5) * 0.5, (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), mix(blue, white, 0.25 + r() * 0.75));
    }
  };
  /** Snow the wind has laid on a plate: two long low wedges, sunk in at one end. */
  const drift = (f: Frame, top: number, s: number) => {
    solid.box(ramp(f, 0, top - 0.02, 0, 0.11), 0, 0, 0, s * 0.5, 0.2, s, white, FLAT);
    solid.box(ramp(sub(f, s * 0.22, 0, s * 0.12, 0.5), 0, top - 0.04, 0, 0.13), 0, 0, 0, s * 0.36, 0.2, s * 0.8, white, FLAT);
  };

  /**
   * A plate of pack ice: a blue foot at the waterline, and on it two or three plates
   * turned across each other, so its outline has many corners. Some are thin new ice with no
   * foot. The big ones carry a ridge or a drift. No two tops lie at one height.
   */
  let laid = 0;
  const floe = (d: number, out: number, w: number, l: number, turn: number, r: () => number) => {
    const f = at(d, out, WATER, turn);
    const k = laid++;
    const big = w * l > 30;
    const thin = !big && k % 5 < 2;
    const top = thin ? 0.13 + (k % 7) * 0.019 : 0.4 + (k % 11) * 0.047;
    const tone = thin ? mix(blue, pale, 0.4 + r() * 0.5) : k % 4 ? white : mix(pale, white, 0.5);
    const cross = 0.45 + r() * 0.4;
    if (!thin) solid.box(sub(f, 0, 0, 0, cross * 0.5), 0, -0.36 + (k % 7) * 0.011, 0, w * 0.96 + 0.5, 0.9, l * 0.96 + 0.5, blue, ICE);
    solid.box(f, 0, top / 2 - 0.3, 0, w, top + 0.6, l * 0.8, tone, ICE);
    solid.box(sub(f, w * 0.06, 0, -l * 0.05, cross), 0, top / 2 - 0.31, 0, w * 0.76, top + 0.578, l * 0.94, tone, ICE);
    if (big) solid.box(sub(f, -w * 0.1, 0, l * 0.08, -cross * 0.8), 0, top / 2 - 0.32, 0, w * 0.82, top + 0.556, l * 0.74, tone, ICE);
    rough(f, w * 0.98, l * 0.9, top, thin ? 2 : big ? 5 : 3, r);
    if (big && k % 2) ridge(sub(f, 0, 0, 0, r() * 3), top, Math.min(w, l) * 0.9, 5, r);
    else if (big) drift(sub(f, -w * 0.1, 0, 0, 0.6 + r()), top, l * 0.5);
  };

  /* The pack: broken plates over the water on both sides, big ones between small ones, with leads of open water left dark. None is laid where a berg, a camp, the ship or the arch already stands. */
  const taken = [[67, -51.6, 5], [52, -81.5, 6], [22, -78, 6], [9, -58, 4], [40, -55, 4], [53.6, -53, 8.5], [52.4, -65.6, 6], [79, -48, 9], [79, -62, 9.5], [79, -75, 9], [88, -60, 9], [38, 81, 5.5], [12, 83, 6], [64, 53, 4], [6, 53, 4], [15, 63, 8], [19, 74, 6], [40, 60, 9]];
  const lay = dice(404);
  for (const s of [-1, 1]) for (let row = 0; row < (s < 0 ? 9 : 7); row++) for (let k = 0; k < 8; k++) {
    const d = 7 + row * 9.6 + (lay() - 0.5) * 4;
    const w = 2.6 + lay() * 5.8;
    const l = 3 + lay() * 6;
    const out = s * Math.max(46 + w * 0.3, Math.min(85, 45 + k * 6 + (lay() - 0.5) * 3));
    const skip = lay() < 0.48 || taken.some(([a, b, far]) => Math.hypot(d - a!, out - b!) < far! + Math.min(w, l) * 0.3);
    const turn = (lay() - 0.5) * 1.6;
    if (!skip) floe(d, out, w, l, turn, lay);
  }

  /* Bergs. The tallest stands on the left between the ship and the shop, close enough to show over the shop's yard as the marble rolls in. */
  const crown = berg(67, -51.6, 12, 18, 9, 8, 2, 1.1);
  /* Its top is worn flat, and a beacon stands there, so ships see it in the dark. */
  {
    const B = crown;
    for (const a of [0, 0.8]) solid.box(sub(B, 0, 0, 0, a), 0, -0.1 - a * 0.05, 0, 2.7, 0.5, 2.7, white, ICE);
    lattice(B, [0, 2.4, 4.8, 7.2], [0.7, 0.55, 0.4, 0.25], 0.2, 0.11, house);
    solid.box(B, 0, 7.3, 0, 1.5, 0.16, 1.5, steel);
    glow.box(B, 0, 7.9, 0, 0.9, 1.1, 0.9, WARM, FLAT);
    solid.box(B, 0, 8.55, 0, 1.3, 0.2, 1.3, paint);
  }
  berg(95, -82, 14, 20, 13, 7);
  berg(52, -81.5, 15, 16, 31, 7);
  berg(22, -78, 15, 13, 17, 6);
  berg(9, -58, 9, 8, 23, 6, 2);
  berg(40, -55, 10, 9, 29, 6, 2);
  berg(98, -46.5, 6, 6, 37, 6, 2);
  berg(38, 81, 13, 18, 41, 7);
  berg(12, 83, 14, 15, 43, 6);
  berg(64, 53, 9, 9, 47, 6, 2);
  berg(6, 53, 8, 6, 53, 6, 2);

  /*
   * On the right, an arch the sea has cut through a berg: one worn mass, high over the
   * left leg and thin where it comes down to the right one, with both legs spreading at the
   * waterline. It is a skin of long facets laid along the curve. Every facet runs between points it
   * shares with the ones next to it, so the outline has no steps. It is turned so the water
   * shows through it from the rail.
   */
  {
    const A = at(40, 60, WATER, 0.85);
    const r = dice(61);
    /* The outside and the hole, from the left foot over to the right one, and half the depth at each place. */
    const worn = [
      [-17, -3.2, -6.8, -3.2, 5.6], [-14.6, 2.2, -7.4, 2.4, 4.3], [-13, 7, -7.2, 5.8, 3.6], [-10.6, 12.2, -5.7, 8.7, 3.1], [-6.8, 16.6, -3.4, 10.5, 2.8], [-2, 16.2, -0.8, 11.1, 2.5],
      [2.8, 14.3, 2, 10.4, 2.3], [7.2, 11.4, 4.6, 8.4, 2.4], [10.6, 7.4, 6.4, 5.4, 2.8], [12.8, 2.6, 7.1, 2.2, 3.6], [15.9, -3.2, 6.3, -3.2, 5],
    ] as const;
    /* The section: how far from the hole to the outside, and how far to the front or the back. */
    const ring = [[1, 0.3], [0.96, -0.36], [0.66, -1], [0.26, -0.94], [0, -0.4], [0.02, 0.36], [0.3, 0.96], [0.7, 1]] as const;
    const skin = worn.map(([ox, oy, ix, iy, deep]) => ring.map(([u, v]) => {
      const j = () => (r() - 0.5) * 0.9;
      return point(A, ix + (ox - ix) * u + j(), iy + (oy - iy) * u + j(), v * deep + j());
    }));
    for (let k = 0; k + 1 < skin.length; k++) for (let i = 0; i < 8; i++) {
      const n = (i + 1) % 8;
      const [a, b, c1, d1] = [skin[k]![i]!, skin[k]![n]!, skin[k + 1]![i]!, skin[k + 1]![n]!];
      const y = c1.clone().add(d1).sub(a).sub(b).multiplyScalar(0.5);
      const x = b.clone().add(d1).sub(a).sub(c1).multiplyScalar(0.5);
      const [len, w] = [y.length(), x.length()];
      y.normalize();
      x.normalize();
      const z = new THREE.Vector3().crossVectors(x, y).normalize();
      const o = a.clone().add(b).add(c1).add(d1).multiplyScalar(0.25);
      const [ox, oy, ix, iy] = worn[k]!;
      if (z.dot(o.clone().sub(point(A, (ox + ix) / 2, (oy + iy) / 2, 0))) < 0) z.negate();
      /* Lighter on top where snow lies, bluer under the roof. */
      const light = 0.42 + z.y * 0.4 + r() * 0.22;
      solid.box({ o: o.addScaledVector(z, -0.5), x, y, z }, 0, 0, 0, w * 1.03, len * 1.05, 1, mix(blue, white, Math.max(0.04, Math.min(1, light))), ICE);
    }
    /* A few icicles under the roof, each a thick root and a thin tip. */
    for (const [x, y, z, long] of [[-3.1, 10.9, 0.5, 1.7], [-1.9, 11.4, -0.7, 1.1], [0.3, 11.2, 0.6, 2.1], [2.5, 10.3, -0.4, 1.3]] as const) {
      const I = sub(A, x, y, z, x);
      solid.box(I, 0, -long * 0.22, 0, 0.3, long * 0.6, 0.26, pale, FLAT);
      solid.box(I, 0, -long * 0.72, 0, 0.13, long * 0.6, 0.12, white, FLAT);
    }
    /* Ice that has fallen from it, lying round both feet. */
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + r();
      const size = 0.9 + r() * 1.3;
      shard(sub(A, s * 11.4 + Math.cos(a) * 5.6, 0, Math.sin(a) * 6, r() * 3), 0, size * 0.1, 0, size * 1.2, size * 0.7, size * 1.6, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8, mix(blue, white, r()));
    }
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
        /* One long sill under the whole row. */
        solid.box(S, s * (w / 2 + 0.05), y + h * 0.56 - 0.52, z, 0.14, 0.09, l - 0.3, steel, FLAT);
        for (let k = 0; k < n; k++) {
          const wz = z - l / 2 + ((k + 0.5) * l) / n;
          (k % 4 === 1 ? solid : glow).box(S, s * (w / 2 + 0.02), y + h * 0.56, wz, 0.08, 0.9, 0.78, k % 4 === 1 ? dark : WARM, GLASS, k * 31 + w);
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
    for (const [y, h, w, tone] of [[0.4, 5, 3, paint], [3.5, 1.2, 3.12, c.accent], [4.5, 0.7, 2.8, metal], [4.16, 0.14, 3.4, steel], [2.84, 0.1, 3.24, steel], [1.7, 0.1, 3.14, steel], [0.5, 0.1, 3.14, steel]] as const) {
      /* Two boxes, one longer and one wider, so its corners are cut like a rounded casing. The thin ones are the rim and the ribs. */
      solid.box(F, 0, y, 0, w, h, w - 0.3, tone);
      solid.box(F, 0, y - 0.03, 0, w - 0.8, h, w + 0.6, tone);
    }
    for (const [x, z, h] of [[-0.6, 0.5, 1.5], [0.6, 0.5, 1.5], [-0.55, -0.6, 1.1], [0.55, -0.6, 1.1]] as const) {
      solid.box(F, x, 4.8 + h / 2, z, 0.3, h, 0.3, steel);
      solid.box(F, x, 4.8 + h, z, 0.42, 0.1, 0.42, metal, FLAT);
    }
    /* A ladder up the side to the rim, and louvres in the casing beside it. */
    for (const z of [-0.26, 0.26]) solid.box(F, 1.72, 1.2, z, 0.07, 6.2, 0.07, house, FLAT);
    for (let k = 0; k < 10; k++) solid.box(F, 1.72, -1.4 + k * 0.6, 0, 0.06, 0.06, 0.52, house, FLAT);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) solid.box(F, s * 1.52, 0.85 + k * 0.24, -0.86, 0.1, 0.1, 0.7, dark, FLAT);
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
    for (const x of [-1.2, 1.2]) {
      for (const e of [-1, 1]) solid.box(S, x + e * 0.5, 5.62, 12.3, 0.12, 1, 1.1, metal);
      for (const a of [0, HALF / 2]) solid.box(ramp(S, x, 5.75, 12.3, a), 0, 0, 0, 0.86, 0.6, 0.6, a ? steel : house, FLAT);
    }
    rod(solid, point(S, 0, 5, 14), point(S, 0, 12.2, 14), 0.26, house);
    solid.box(S, 0, 10.8, 14, 2, 0.13, 0.13, house, FLAT);
    glow.box(S, 0, 12.4, 14, 0.34, 0.34, 0.34, WARM, FLAT);
    /* The stay from the foremast to the mast carries a string of lights. */
    {
      const [p, q] = [point(S, 0, 12, 14), point(S, 0, by + 8, -0.4)];
      hang(p, q, 0.5, 6, 0.05, metal);
      for (let k = 1; k < 9; k++) {
        const u = k / 9;
        const o = p.clone().lerp(q, u);
        glow.box({ ...S, o }, 0, -2 * u * (1 - u) - 0.17, 0, 0.2, 0.26, 0.2, WARM, FLAT);
      }
    }
    /* Four floodlights on the front of the bridge roof light the foredeck. */
    for (const x of [-4, -1.4, 1.4, 4]) {
      solid.box(S, x, by + 2.5, 3.1, 0.5, 0.4, 0.4, metal, FLAT);
      glow.box(S, x, by + 2.5, 3.32, 0.38, 0.28, 0.06, WARM, FLAT);
    }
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
    /* The helicopter, tied down on the ring with its nose to the bridge. */
    {
      const C = sub(S, 0, 7.46, -11.9);
      for (const e of [-1, 1]) {
        solid.box(C, e * 0.8, 0.12, 0.1, 0.12, 0.12, 3.2, metal, FLAT);
        for (const z of [-0.7, 0.8]) rod(solid, point(C, e * 0.8, 0.12, z), point(C, e * 0.45, 0.75, z), 0.09, metal);
        solid.box(C, e * 0.66, 1.4, 0.35, 0.08, 0.62, 1.1, dark, GLASS, 5);
      }
      solid.box(C, 0, 1.25, 0, 1.3, 1.2, 2.3, c.accent);
      solid.box(ramp(C, 0, 1.3, 1.25, 0.3), 0, 0, 0, 1.12, 0.8, 0.7, dark, GLASS, 9);
      solid.box(C, 0, 0.9, 1.3, 1.1, 0.42, 0.9, c.accent);
      solid.box(C, 0, 2.02, -0.25, 0.8, 0.4, 1.5, paint);
      rod(solid, point(C, 0, 1.6, -1), point(C, 0, 1.8, -3.7), 0.34, c.accent);
      solid.box(ramp(C, 0, 2.2, -3.75, -0.3), 0, 0, 0, 0.12, 1.2, 0.5, paint);
      solid.box(C, 0.16, 2.3, -3.75, 0.05, 1.3, 0.13, metal, FLAT);
      solid.box(C, 0, 2.4, 0, 0.16, 0.5, 0.16, metal, FLAT);
      for (const a of [0.5, 0.5 + HALF]) solid.box(sub(C, 0, 0, 0, a), 0, 2.62 + a * 0.02, 0, 6, 0.05, 0.24, metal, FLAT);
      glow.box(C, 0, 1.98, -3.98, 0.16, 0.16, 0.16, WARM, FLAT);
    }
    /* The way down to the ice, on the side the sledges are on, away from the huts. */
    solid.box(S, 10.4, 0.08, -2.2, 6.4, 1.2, 5.6, pale, ICE);
    solid.box(sub(S, 10.8, 0, -2.4, 0.6), 0, 0.03, 0, 5.8, 1.2, 5.6, white, ICE);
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
  const chips = dice(97);
  [[86.5, -52.4, 16, 12, 0.15], [89.6, -64, 14, 11, -0.2], [81, -47.4, 5, 10, 0.1], [92, -72, 8, 8, 0.4], [98, -57, 10, 10, 0.3]].forEach(([d, out, w, l, turn], i) => {
    const f = at(d!, out!, WATER, turn);
    solid.box(f, 0, 0.1 - i * 0.02, 0, w!, 1.9, l!, i % 2 ? pale : white, ICE);
    solid.box(f, 0, -0.1, 0, w! + 1.2, 1.2 + i * 0.04, l! + 1, blue, ICE);
    rough(f, w! + 0.7, l! + 0.6, 0.8, i === 2 ? 4 : 7, chips, 1.3);
    if (i !== 4) return;
    /* The plate under the weather mast is three plates turned across each other, with a ridge along its far side. */
    solid.box(sub(f, 0.5, 0, 0.3, 0.62), 0, 0.075, 0, 9.6, 1.9, 8.6, white, ICE);
    solid.box(sub(f, -0.6, 0, -0.4, -0.42), 0, 0.055, 0, 8.4, 1.9, 10.8, pale, ICE);
    solid.box(sub(f, 0.4, 0, 0.2, 0.7), 0, -0.13, 0, 10.8, 1.2, 9.8, blue, ICE);
    ridge(sub(f, 2.2, 0, 4.2, 0.35), 1, 6, 6, chips);
    drift(sub(f, -3.6, 0, 0.6, 0.4), 1.03, 3.4);
  });

  /* Survey huts, in a row, on stilts so the snow blows under them. */
  const hut = (d: number, out: number, turn: number, k: number, y = CAMP) => {
    const H = at(d, out, y - 0.04, turn);
    const [w, h, l] = [5.6, 2.7, 3.7];
    const up = 1.6;
    const wall = [paint, steel, house, timber][k % 4]!;
    const trim = k % 4 === 2 ? paint : house;
    for (const x of [-2.3, 2.3]) for (const z of [-1.4, 1.4]) {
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
    /* The steps hang on a board down each side, from the porch to the ice, with a rail above it on a post at the foot. */
    for (const s of [-1, 1]) {
      const [z0, z1] = [-l / 2 - 1.16, -l / 2 - 2.76];
      rod(solid, point(H, s * 0.69, up - 0.03, z0), point(H, s * 0.69, -0.12, z1), 0.2, dark);
      rod(solid, point(H, s * 0.78, up + 1.12, -l / 2 - 1.24), point(H, s * 0.78, 1.02, -l / 2 - 2.6), 0.09, trim);
      solid.box(H, s * 0.78, 0.46, -l / 2 - 2.6, 0.09, 1.16, 0.09, trim, FLAT);
    }
    /* A lit window in each end wall, and a cap along the ridge. */
    for (const s of [-1, 1]) {
      solid.box(H, s * (w / 2 + 0.04), up + 1.85, 0, 0.1, 1.24, 1.14, trim);
      glow.box(H, s * (w / 2 + 0.08), up + 1.85, 0, 0.08, 0.98, 0.88, WARM, GLASS, 90 + k * 20 + s);
      solid.box(H, s * (w / 2 + 0.13), up + 1.85, 0, 0.06, 0.98, 0.08, trim, FLAT);
    }
    solid.box(H, 0, up + 0.2 + h + Math.tan(a) * half + 0.12, 0, w + 0.96, 0.16, 0.42, dark, FLAT);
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
    const n = Math.round(h / 4.6);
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
      /* A strap over the front crate. */
      solid.box(B, 0.3, 1.46, 0.85, 1.6, 1.56, 0.12, metal, FLAT);
    }
  };
  /* The train runs past the foot of the tall berg, on a road of ice of its own, with flags beside it. */
  [[53.6, -53, 17, 7, 0.06], [52.4, -65.6, 10, 7.6, -0.1]].forEach(([d, out, w, l, turn], i) => {
    const f = at(d!, out!, WATER, turn);
    solid.box(f, 0, 0.1 - i * 0.025, 0, w!, 1.9, l!, i ? pale : white, ICE);
    solid.box(f, 0, -0.1, 0, w! + 1, 1.22 + i * 0.04, l! + 0.8, blue, ICE);
    rough(f, w! + 0.6, l! + 0.4, 0.8, 8, chips, 1.2);
  });
  sledges(at(53.8, -62, CAMP - 0.02, -1.6));
  flags([[51.2, -46], [51, -51], [50.6, -56], [50.4, -61], [50.4, -65.4], [50.6, -69.4]], CAMP - 0.04);

  /* The right side has a depot of its own: one hut, a mast, and flags toward the arch. It keeps out of the line through the arch. */
  [[15, 63, 15, 12, 0.2], [19, 74, 9, 9, -0.3]].forEach(([d, out, w, l, turn], i) => {
    const f = at(d!, out!, WATER, turn);
    solid.box(f, 0, 0.1 - i * 0.03, 0, w!, 1.9, l!, i ? pale : white, ICE);
    solid.box(f, 0, -0.1, 0, w! + 1.2, 1.2 + i * 0.04, l! + 1, blue, ICE);
    rough(f, w! + 0.7, l! + 0.6, 0.8, 10, chips, 1.3);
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
  const platform = (f: Frame, w: number, l: number, nx: number, nz: number, floor = plate, open = "", braced = true) => {
    solid.box(f, 0, -0.14, 0, w, 0.28, l, floor, floor === gravel ? COBBLE : PLANK);
    for (const s of [-1, 1]) {
      solid.box(f, 0, -0.33, (s * (l + 0.2)) / 2, w + 0.5, 0.72, 0.3, steel);
      solid.box(f, (s * (w + 0.2)) / 2, -0.35, 0, 0.3, 0.72, l + 0.1, steel);
    }
    const foot = WATER - f.o.y;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const x = nx > 1 ? (i / (nx - 1) - 0.5) * (w - 1) : 0;
      const z = (k / (nz - 1) - 0.5) * (l - 1);
      solid.pile(f, x, z, 0.62, 0.62, -0.3, steel);
      solid.box(f, x, foot + 0.3, z, 1, 1.2, 1, dark);
      const step = (w - 1) / (nx - 1);
      if (i + 1 < nx && (k === 0 || (braced && k === nz - 1))) {
        rod(solid, point(f, x, foot + 0.6, z), point(f, x + step, -0.8, z), 0.2, zinc);
        rod(solid, point(f, x, -0.8, z), point(f, x + step, foot + 0.6, z), 0.2, zinc);
      }
    }
    const [a, b] = [w / 2 - 0.1, l / 2 - 0.1];
    if (!open.includes("front")) rail(point(f, -a, 0, -b), point(f, a, 0, -b), zinc, 3);
    rail(point(f, -a, 0, b), point(f, a, 0, b), zinc, 3);
    if (!open.includes("left")) rail(point(f, -a, 0, -b), point(f, -a, 0, b), zinc, 3);
    if (!open.includes("right")) rail(point(f, a, 0, -b), point(f, a, 0, b), zinc, 3);
  };

  /** One dish: a drum to stand on, a fork that turns, a bowl of petals, and a horn held out in front of it on three struts. It faces back down the patch and up. */
  const R = 3.15;
  const dish = (f: Frame, up: number) => {
    solid.box(f, 0, 0.16, 0, 2.6, 0.34, 2.6, stone, STONE);
    drum(solid, f, 1.2, 0.72, 1.9, zinc);
    for (const a of [0, HALF / 2]) solid.box(sub(f, 0, 0, 0, a), 0, 2.2 - a * 0.03, 0, 1.8, 0.24, 1.8, steel, FLAT);
    solid.box(f, 0, 2.6, 0.5, 2.3, 0.6, 1, steel);
    for (const s of [-1, 1]) solid.box(f, s * 1, 3.4, 0.55, 0.3, 1.7, 0.8, steel);
    const D = ramp(f, 0, 4.05, 0.1, up);
    /* Behind the bowl: the gear box between the forks, and a counterweight on two arms with a brace under them. */
    solid.box(D, 0, 0, 0.55, 1.5, 0.9, 0.9, zinc);
    for (const s of [-1, 1]) rod(solid, point(D, s * 0.55, 0.2, 0.9), point(D, s * 0.55, -0.1, 2.2), 0.16, steel);
    rod(solid, point(D, 0, -0.4, 0.8), point(D, 0, -0.3, 2.2), 0.16, zinc);
    solid.box(D, 0, -0.15, 2.25, 1.5, 0.66, 0.36, dark);
    const outer = 14;
    for (let k = 0; k < outer; k++) {
      const P = tilt(D, 0, 0, 0, (k / outer) * Math.PI * 2);
      solid.box(sub(P, 2.5, 0, -0.62, 0.52), 0, 0, 0, 1.5, 1.38, 0.12, k % 2 ? glaze : mix(pale, glaze, 0.55), FLAT);
    }
    /* The inner ring has half as many, so each of its seams meets one of the outer ones. */
    for (let k = 0; k < outer; k++) {
      const P = tilt(D, 0, 0, 0, (k / outer) * Math.PI * 2);
      if (k % 2) solid.box(sub(P, 1.22, 0, -0.1, 0.26), 0, 0, 0, 1.5, 1.9, 0.12, mix(pale, steel, k % 4 === 1 ? 0.3 : 0.4), FLAT);
      /* Ribs down the back of every other petal. */
      if (k % 2) rod(solid, point(P, 0.6, 0, 0.5), point(P, 2.95, 0, -0.76), 0.13, steel);
    }
    /* The struts that hold the horn. */
    for (let k = 0; k < 3; k++) {
      const P = tilt(D, 0, 0, 0, HALF + (k / 3) * Math.PI * 2);
      rod(solid, point(P, 2.9, 0, -0.93), point(P, 0.12, 0, -2.9), 0.07, zinc);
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

  /* Fifteen dishes, one for each service, in three rows of five. Each row stands higher than the one in front, like seats in a stadium, so all fifteen show from the rail. They stand as far along and as near the rail as the shore allows, so they clear the scoreboard and the edge of the picture as the marble rolls up. */
  {
    const F = at(124.6, -59.3, 0, -0.1);
    const PITCH = 6.1;
    for (let row = 0; row < 3; row++) {
      const y = -1.8 + row * 6.4;
      const T = sub(F, 0, y, (row - 1) * 7.1);
      /* The braces are on the front legs only. The back ones stand behind the next row. */
      platform(T, 31.4, 7, 5, 2, plate, row ? "left" : "front left", false);
      if (!row) {
        /* A step in front of the lowest row, where the seven cables come up. */
        const Q = sub(T, 1, -0.04, -6.4);
        platform(Q, 17, 5.2, 3, 2, gravel, "front");
        landing(sub(Q, 0, 0, -2.6, HALF), 7, 2.2);
      }
      for (let k = 0; k < 5; k++) {
        dish(sub(T, (k - 2) * PITCH, 0, 0.5, 0.4), 0.56);
        /* A box of radio gear beside each, with a lamp to say it hears something. */
        const B = sub(T, (k - 2) * PITCH + 2.5, 0, -2.3);
        solid.box(B, 0, 0.85, 0, 1.2, 1.7, 0.9, steel);
        solid.box(B, 0, 1.75, 0, 1.36, 0.14, 1.06, zinc);
        glow.box(B, 0, 1.25, -0.47, 0.7, 0.24, 0.05, c.accent, FLAT);
      }
      /* Lamps on the front railing, one between each two dishes. */
      for (let k = 0; k < 4; k++) {
        const x = (k - 2) * PITCH + 3.05;
        solid.box(T, x, 1.05, -3.4, 0.12, 2.1, 0.12, zinc, FLAT);
        glow.box(T, x, 2.36, -3.4, 0.5, 0.56, 0.5, WARM, FLAT);
        solid.box(T, x, 2.7, -3.4, 0.74, 0.12, 0.74, dark, FLAT);
      }
      /* The tray along the front edge that all five feed. */
      solid.box(T, 0, 0.2, -3, 30, 0.24, 0.5, zinc);
      glow.box(T, 0, 0.2, -3.27, 29.6, 0.1, 0.04, c.horizon, FLAT);
      if (row < 2) stair(point(T, -17.8, 0, 0), point(T, -17.8, 6.3, 5.34), 1.4, zinc);
      /* A landing at the end of each row for the stair to stand on. */
      solid.box(T, -17.5, -0.16, 0, 3.4, 0.28, 3.4, plate, PLANK);
      solid.pile(T, -18.9, 0, 0.4, 0.4, -0.3, steel);
      rail(point(T, -19.1, 0, -1.6), point(T, -19.1, 0, 1.6), zinc, 3);
      if (row === 2) rail(point(T, -19.1, 0, 1.6), point(T, -15.8, 0, 1.6), zinc, 3);
    }
  }

  /** A pylon: a tapering lattice on four feet, with three pairs of arms and a string of discs under each. It hands back where its wires hang. */
  const pylon = (d: number, out: number, h: number, turn: number) => {
    const P = at(d, out, WATER, turn);
    const ys = [1.2, h * 0.26, h * 0.48, h * 0.67, h * 0.77, h * 0.87];
    lattice(P, ys, [2.7, 1.95, 1.27, 0.72, 0.62, 0.5], 0.27, 0.13, zinc);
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
  const string = (line: THREE.Vector3[][]) => line.forEach((b, i) => i && b.forEach((q, k) => hang(line[i - 1]![k]!, q, 1.7, 3, 0.09, pale)));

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
    const sides: [Frame, number, number][] = [[sub(H, 0, 0, -l / 2), w, 4], [sub(H, -w / 2, 0, 0, HALF), l, 3], [sub(H, w / 2, 0, 0, -HALF), l, 2], [sub(H, 0, 0, l / 2, Math.PI), w, 2]];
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
    /* On the roof: gravel, a skylight with the light on under it, fans, and a small lattice mast. */
    solid.box(H, 0, h + 0.05, 0, w - 0.2, 0.14, l - 0.2, gravel, COBBLE);
    solid.box(H, -1.6, h + 0.3, -2.4, 3.6, 0.5, 2.2, zinc);
    for (const e of [-1, 1]) {
      const K = ramp(H, -1.6, h + 0.82, -2.4 + e * 0.5, e * 0.5);
      glow.box(K, 0, 0, 0, 3.3, 0.08, 1.14, WARM, FLAT);
      for (let k = 0; k < 5; k++) solid.box(K, -1.65 + k * 0.825, 0.03, 0, 0.09, 0.12, 1.2, dark, FLAT);
    }
    solid.box(H, -1.6, h + 1.12, -2.4, 3.6, 0.12, 0.2, dark, FLAT);
    for (const x of [-2.4, 0.2]) {
      solid.box(H, x, h + 0.8, 1.6, 1.9, 1.1, 1.9, zinc);
      drum(solid, sub(H, x, 0, 1.6), h + 1.42, 0.7, 0.2, dark);
    }
    lattice(sub(H, 3, 0, -2.6), [h + 0.2, h + 2.4, h + 4.6, h + 6.8], [0.5, 0.4, 0.28, 0.1], 0.13, 0.08, zinc);
    glow.box(H, 3, h + 7, -2.6, 0.34, 0.36, 0.34, c.accent, FLAT);
    for (const z of [-7.4, -2.6]) transformer(sub(S, 1.2, 0, z, 0.2));
    /* Lamps round the yard. Each arm reaches in over the gravel. */
    for (const [x, z, way] of [[-7.9, -11.3, 1], [-7.9, 9.6, 1], [7.9, -6, -1], [3.4, -11.3, -1]] as const) {
      solid.box(S, x, 2.2, z, 0.16, 4.4, 0.16, zinc, FLAT);
      solid.box(S, x + way * 0.6, 4.36, z, 1.4, 0.1, 0.1, zinc, FLAT);
      solid.box(S, x + way * 1.2, 4.26, z, 0.7, 0.1, 0.5, dark, FLAT);
      glow.box(S, x + way * 1.2, 4.14, z, 0.54, 0.16, 0.36, WARM, FLAT);
    }
    const from = gantry(sub(S, 7, 0, -6, HALF), 10.4, 9, 6);
    string([from, pylon(93, 70, 26, 0.7), pylon(107, 77, 28, 0.35), pylon(121, 75, 27, 0)]);
  }

  /** A relay mast: a tall thin lattice held by wires, with drums that throw the signal on, and lamps the whole way up. */
  const mast = (d: number, out: number, h: number) => {
    const M = at(d, out);
    drum(solid, M, 0.4, 2.6, 2.6, stone, STONE);
    drum(solid, M, 1.8, 2.8, 0.24, zinc);
    const n = 5;
    lattice(M, Array.from({ length: n + 1 }, (_, k) => 1.8 + ((h - 1.8) * k) / n), Array.from({ length: n + 1 }, (_, k) => 0.95 - (0.6 * k) / n), 0.22, 0.12, zinc);
    solid.box(M, 0, h + 1.8, 0, 0.2, 3.6, 0.2, pale, FLAT);
    glow.box(M, 0, h + 3.8, 0, 0.6, 0.6, 0.6, c.accent, FLAT);
    for (const u of [0.35, 0.68, 0.98]) {
      for (const [x, z] of [[-1, 0], [1, 0], [0, -1]] as const) glow.box(M, x * (1.2 - 0.6 * u), h * u, z * (1.2 - 0.6 * u), 0.42, 0.5, 0.42, c.accent, FLAT);
    }
    for (const [u, a] of [[0.62, 0.3], [0.76, -0.7], [0.76, 1.2], [0.9, 0.1]] as const) {
      const D = sub(M, 0, h * u, 0, a);
      for (let k = 0; k < 4; k++) solid.box(tilt(D, 0, 0, -1.35, (k * Math.PI) / 4), 0, 0, 0, 2.5, 1.04, 0.6, pale, FLAT);
      solid.box(D, 0, 0, -1.68, 0.7, 0.7, 0.1, steel, FLAT);
      solid.box(D, 0, 0, -0.8, 0.4, 0.4, 0.8, steel);
    }
    solid.box(M, 0, h * 0.7, 0, 3, 0.16, 3, zinc);
    for (const [x, z] of [[-1, -1], [1, -1], [0, 1.3]] as const) {
      const f = sub(M, x * h * 0.17, 0, z * h * 0.17);
      solid.pile(f, 0, 0, 1.4, 1.4, 0.9, stone, STONE);
      for (const u of [0.55, 0.92]) rod(solid, point(M, 0, h * u, 0), point(f, 0, 0.9, 0), 0.09, zinc);
    }
  };
  mast(123.6, 54, 36);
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
  for (const [d, out, lean] of [[105.5, -43.2, -0.05], [90, 43.6, 0.05], [118, 43.6, -0.06]] as const) buoy(d, out, lean);
}
