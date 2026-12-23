import * as THREE from "three";
import { along, bank, center, curve, LEN, R as BALL, ringAt, RINGS, stops, WATER } from "@/lib/ride";
import { BRICK, COBBLE, FLAT, frame, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { cornice, CREAM, drum, HALF, INK, pane, rod, WARM, type Look, type Site } from "../parts";

/** The height of the steel deck in the world. The rail above it falls half a unit from end to end. The deck is level, as a real one is. */
const DECK = -0.35;
/** The gap between two hoops, and so the length of one bay of the deck. */
const BAY = 0.0062 * LEN;
/** How far past the stop the first hoop stands. */
const FIRST = (ringAt(0) - center(5)) * LEN;
/** How far out the gantries stand, and how high their beams are over the deck. */
const GANTRY = 10.4;
const BEAM = 7.6;
/** Where the bridge to the relay house leaves the deck, counted from the middle of its last bay. */
const GATE = 0.3;

/**
 * Integrations: the switchyard the fifteen hoops are wired into. One cabinet
 * stands under each hoop, and one line leaves each cabinet. Eight lines go right
 * and seven go left. Each crosses the yard, climbs to a gantry, hangs from there
 * to a pylon, and comes down at a small platform where it goes under the water.
 */
export function wired(site: Site) {
  const { solid, glow } = site;
  const c = stops[5]!;
  const dark = mix(c.deep, c.horizon, 0.05);
  const plate = mix(c.deep, c.horizon, 0.07);
  const steel = mix(c.deep, c.horizon, 0.2);
  const zinc = mix(c.top, c.accent, 0.3);
  /* The gantries are painted dark and the pylons behind them light, so one can be told from the other. */
  const girder = mix(c.deep, c.horizon, 0.1);
  const mast = mix(c.top, c.accent, 0.74);
  const pale = mix(c.horizon, c.accent, 0.6);
  const stone = mix(c.deep, c.accent, 0.17);
  const gravel = mix(c.deep, c.accent, 0.07);
  const glaze = mix(c.accent, CREAM, 0.5);
  const cable = mix(INK, c.horizon, 0.08);
  const timber = mix(c.deep, CREAM, 0.42);

  /* A patch at a height over the deck, whatever the rail does above it. */
  const at = (d: number, out = 0, y = 0, turn = 0) => {
    const f = frame(along(5, d), out, 0, turn);
    f.o.y = DECK + y;
    return f;
  };
  const ringD = (i: number) => FIRST + i * BAY;
  /* The rail curves, so a bay is shorter on the inside of the bend. This is its true length at a distance out. */
  const span = (d: number, out: number, l = BAY) => at(d - l / 2, out).o.distanceTo(at(d + l / 2, out).o);

  /* A stack of porcelain discs, which keeps a live wire off the steel that holds it. */
  /* Each disc has six sides, made of three slabs through one middle, and every second one is turned by half a side, so a stack looks round. `slabs` is 1 for the stacks nobody comes near. */
  const stack = (f: Frame, x: number, y: number, z: number, h: number, r: number, n: number, slabs = 3) => {
    solid.box(f, x, y + h / 2, z, r * 0.95, h, r * 0.95, pale, FLAT);
    const side = slabs > 1 ? 2 * r * Math.tan(Math.PI / 6) : r * 1.85;
    for (let k = 0; k < n; k++) for (let j = 0; j < slabs; j++) {
      solid.box(sub(f, x, 0, z, (j * Math.PI) / 3 + (k % 2) * (slabs > 1 ? Math.PI / 6 : HALF / 2)), 0, y + ((k + 0.5) * h) / n, 0, slabs > 1 ? r * 2 : side, (h / n) * 0.4, side, glaze, FLAT);
    }
  };
  /* The same discs strung on a line between two points. */
  const string = (p: THREE.Vector3, q: THREE.Vector3, r: number, n: number) => {
    rod(solid, p, q, 0.05, dark);
    const dir = q.clone().sub(p);
    const step = dir.length() / n;
    dir.normalize();
    for (let k = 0; k < n; k++) {
      const m = p.clone().lerp(q, (k + 0.5) / n);
      rod(solid, m.clone().addScaledVector(dir, -step * 0.24), m.clone().addScaledVector(dir, step * 0.24), r * 1.7, glaze);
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
  /* A run of straight bars through a list of points. */
  const run = (pts: THREE.Vector3[], t: number, color: string) => {
    for (let k = 1; k < pts.length; k++) rod(solid, pts[k - 1]!, pts[k]!, t, color);
  };
  /* A square steel lattice column: four legs, a ring of bars at each level, and a brace across each face. `half` gives its half width at each level. The lowest `cross` levels are braced both ways. The legs are single bars from one of the `knots` to the next. */
  const lattice = (f: Frame, ys: number[], half: number[], leg: number, bar: number, color: string, cross = 0, knots = [0, ys.length - 1]) => {
    const corner = (k: number, j: number) => {
      const h = half[k]!;
      return point(f, [-1, 1, 1, -1][j % 4]! * h, ys[k]!, [-1, -1, 1, 1][j % 4]! * h);
    };
    for (let n = 1; n < knots.length; n++) for (let j = 0; j < 4; j++) rod(solid, corner(knots[n - 1]!, j), corner(knots[n]!, j), leg, color);
    for (let k = 0; k + 1 < ys.length; k++) for (let j = 0; j < 4; j++) {
      /* At a point there is no room for a ring. */
      if (half[k + 1]! > 0.11) rod(solid, corner(k + 1, j), corner(k + 1, j + 1), bar, color);
      if (k < cross || (k + j) % 2) rod(solid, corner(k, j), corner(k + 1, j + 1), bar, color);
      if (k < cross || !((k + j) % 2)) rod(solid, corner(k, j + 1), corner(k + 1, j), bar, color);
    }
  };
  /* A railing along the outer edge of the yard: posts, two bars and a kick board. */
  const railing = (f: Frame, x: number, l: number, n: number) => {
    for (const y of [0.55, 1.05]) solid.box(f, x, y, 0, 0.05, 0.05, l, zinc, FLAT);
    solid.box(f, x, 0.09, 0, 0.03, 0.18, l, steel, FLAT);
    for (let k = 0; k < n; k++) solid.box(f, x, 0.54, ((k + 0.5) / n - 0.5) * l, 0.055, 1.06, 0.055, zinc, FLAT);
  };

  /* The main deck, one bay at a time. */
  for (let k = -1; k <= 15; k++) {
    const d = ringD(k);
    const S = at(d);
    const l = BAY - 0.05;
    if (k % 2) for (const x of [-2.03, -0.68, 0.68, 2.03]) solid.box(k < 15 ? at(d + BAY / 2) : S, x, -0.05, 0, 1.32, 0.1, k < 15 ? 2 * BAY - 0.05 : l, plate);
    for (const s of [-1, 1]) {
      const e = span(d, s * 4.2);
      solid.box(S, s * 3.45, -0.045, 0, 1.32, 0.08, e - 0.03, steel, PLANK);
      /* The last bay on the right has a way through its railing, to the bridge. */
      const gate = k === 15 && s > 0;
      if (!gate) glow.box(S, s * 4.1, 0.08, 0, 0.06, 0.07, 0.34, c.horizon, FLAT);
      for (let b = 0; b < 3; b++) solid.box(S, s * 2.97, 0.58, -e / 2 + ((b + 0.5) * e) / 3, 0.46, 0.03, 0.06, zinc, FLAT);
      if (k % 2) for (const x of [2.74, 3.2]) solid.box(S, s * x, 0.28, e / 2 - 0.3, 0.05, 0.56, 0.05, zinc, FLAT);
      for (const z of [-1, 1]) solid.box(S, s * 4.24, 0.54, gate ? GATE + z * 0.62 : (z * e) / 4, 0.055, 1.06, 0.055, zinc, FLAT);
      if (k % 2 === 0) continue;
      /* The long parts run two bays at a time. */
      const two = k < 15;
      const R = two ? at(d + BAY / 2) : S;
      const r = two ? span(d + BAY / 2, s * 4.2, BAY * 2) : e;
      for (const x of [2.76, 4.14]) solid.box(R, s * x, -0.05, 0, 0.05, 0.11, r, zinc, FLAT);
      /* The edge beam: a web between two flanges. */
      solid.box(R, s * 4.24, -0.3, 0, 0.07, 0.5, r, steel);
      for (const y of [-0.06, -0.55]) solid.box(R, s * 4.24, y, 0, 0.28, 0.07, r, steel);
      solid.box(R, s * 1.35, -0.32, 0, 0.16, 0.42, r - 0.05, dark);
      for (const [a, b] of gate ? [[-r / 2, GATE - 0.6], [GATE + 0.6, r / 2]] as const : [[-r / 2, r / 2]] as const) {
        for (const y of [0.55, 1.05]) solid.box(R, s * 4.24, y, (a + b) / 2, 0.05, 0.05, b - a, zinc, FLAT);
        solid.box(R, s * 4.24, 0.09, (a + b) / 2, 0.03, 0.18, b - a, steel, FLAT);
      }
      /* A raised ladder tray, with four cables lying in it. */
      for (const x of [2.72, 3.22]) solid.box(R, s * x, 0.62, 0, 0.04, 0.13, r, zinc, FLAT);
      for (let b = 0; b < 4; b++) solid.box(R, s * (2.8 + b * 0.115), 0.645, 0, 0.09, 0.09, r, b === 1 ? c.horizon : b === 3 ? pale : cable, FLAT);
    }
    /* A girder under every joint, and under every second one a braced pair of piles. */
    const J = at(d - BAY / 2);
    solid.box(J, 0, -0.46, 0, 8.3, 0.5, 0.2, dark);
    if (k % 2 === 0) {
      for (const s of [-1, 1]) {
        solid.pile(J, s * 3.3, 0, 0.42, 0.42, -0.72, steel);
        solid.box(J, s * 3.3, -0.78, 0, 0.62, 0.12, 0.62, steel);
        solid.box(J, s * 3.3, WATER - DECK + 0.25, 0, 0.6, 0.9, 0.6, dark);
        rod(solid, point(J, s * 3.2, -1, 0), point(J, -s * 3.2, -5.6, 0), 0.14, steel);
        if (k < 15) rod(solid, point(J, s * 3.3, -5.4, 0), point(at(d + BAY * 1.5), s * 3.3, -1, 0), 0.12, steel);
      }
      solid.box(J, 0, -5.7, 0, 6.4, 0.18, 0.18, steel);
    }
  }

  /* One cabinet under each hoop. */
  for (let i = 0; i < RINGS; i++) {
    const s = i % 2 ? -1 : 1;
    const C = at(ringD(i), 0, 0);
    const [W, H, Z] = [2.2, 0.98, 1];
    const zc = -0.1;
    const face = zc - Z / 2;
    solid.box(C, 0, 0.05, zc, W + 0.16, 0.1, Z + 0.16, stone);
    /* One of the rail's own stilts comes down where the third cabinet from the near end stands. That cabinet is built round it: an open bay in the middle, with the post in it and the middle door set back behind. */
    const post = i === 3;
    const inner = post ? -0.22 : face;
    if (post) {
      for (const x of [-0.735, 0.735]) solid.box(C, x, 0.1 + H / 2 - 0.05, zc, 0.73, H - 0.1, Z, steel);
      solid.box(C, 0, 0.1 + H / 2 - 0.05, (inner + zc + Z / 2) / 2, 0.74, H - 0.1, zc + Z / 2 - inner, steel);
      for (const x of [-0.77, 0.77]) solid.box(C, x, H + 0.04, zc, 0.8, 0.08, Z + 0.16, zinc);
      solid.box(C, 0, H + 0.04, 0.11, 0.74, 0.08, 0.74, zinc);
      solid.box(C, 0, H + 0.04, face - 0.005, 0.74, 0.08, 0.15, zinc);
    } else {
      solid.box(C, 0, 0.1 + H / 2 - 0.05, zc, W, H - 0.1, Z, steel);
      solid.box(C, 0, H + 0.04, zc, W + 0.14, 0.08, Z + 0.16, zinc);
    }
    /* Three doors, each with a handle, hinges and slats to let the heat out. The middle one has a lit dial. */
    for (const x of [-0.72, 0, 0.72]) {
      const front = x ? face : inner;
      /* The dial sits clear of the post, and the handle goes to the other side. */
      const m = post && !x ? -1 : 1;
      solid.box(C, x, 0.52, front - 0.02, 0.66, 0.74, 0.04, zinc);
      solid.box(C, x + m * 0.26, 0.5, front - 0.06, 0.04, 0.2, 0.05, INK, FLAT);
      for (let k = 0; k < 2; k++) solid.box(C, x - 0.03, 0.25 + k * 0.08, front - 0.05, 0.4, 0.03, 0.03, dark, FLAT);
      if (!x) {
        const dx = post ? 0.11 : -0.03;
        solid.box(C, dx, 0.66, front - 0.05, 0.42, 0.28, 0.03, INK, FLAT);
        glow.box(C, dx, 0.66, front - 0.07, 0.34, 0.2, 0.02, c.accent, FLAT);
        solid.box(tilt(C, dx, 0.62, front - 0.085, -0.9 + (i / 14) * 1.8), 0, 0.05, 0, 0.025, 0.13, 0.015, INK, FLAT);
      } else for (let k = 0; k < 2; k++) glow.box(C, x - 0.12 + k * 0.16, 0.72, front - 0.05, 0.08, 0.08, 0.03, k ? c.horizon : c.accent, FLAT);
    }
    /* Fifteen lamps along the lid, and as many lit as this cabinet's place in the row. */
    const strip = post ? face - 0.005 : face + 0.07;
    solid.box(C, 0, H + 0.1, strip, 2.1, 0.05, 0.13, INK, FLAT);
    for (let k = 0; k < RINGS; k++) (k <= i ? glow : solid).box(C, (k - 7) * 0.135, H + 0.13, strip, 0.055, 0.03, 0.055, k <= i ? c.accent : steel, FLAT);
    for (const x of [-0.7, 0.7]) {
      solid.box(C, x, H + 0.13, zc + 0.12, 0.5, 0.1, 0.42, steel);
      for (let k = 0; k < 2; k++) solid.box(C, x, H + 0.19, zc + 0.04 + k * 0.16, 0.42, 0.02, 0.05, INK, FLAT);
    }
    /* A porcelain foot holds the bottom of the hoop. */
    const low = frame(ringAt(i)).o.y - DECK - 1.25;
    solid.box(C, 0, H + 0.12, 0, 0.44, 0.08, 0.36, zinc);
    if (low - 0.12 > H + 0.2) stack(C, 0, H + 0.16, 0, low - 0.1 - H - 0.16, 0.12, 3);
    solid.box(C, 0, low - 0.09, 0, 0.36, 0.06, 0.26, zinc);
    for (const z of [-1, 1]) solid.box(C, 0, low, z * 0.1, 0.3, 0.2, 0.05, zinc);
    /* The box the sign post stands in, wired back to the cabinet. It is wide enough for the post on a phone and on a wide screen. */
    solid.box(C, s * 2.11, 0.24, 0.3, 1.1, 0.48, 0.44, steel);
    solid.box(C, s * 2.11, 0.5, 0.3, 1.18, 0.05, 0.52, zinc);
    glow.box(C, s * 2.11, 0.3, 0.07, 0.6, 0.06, 0.03, c.horizon, FLAT);
    for (const y of [0.18, 0.36]) solid.box(C, s * 1.3, y, 0.25, 0.5, 0.1, 0.1, cable, FLAT);
    /* Conduits along the middle join each cabinet to the next. */
    if (i + 1 < RINGS) for (const x of [-0.45, 0.45]) solid.box(at(ringD(i) + BAY / 2), x, 0.08, 0.05, 0.1, 0.1, BAY - 1, x > 0 ? cable : zinc, FLAT);
  }

  /* Where a stilt of the rail goes down through the deck, a steel collar closes the hole round it. */
  for (let n = 18; n < 900; n += 36) {
    const d = (n / 900 - center(5)) * LEN;
    if (d < 0 || d > ringD(15)) continue;
    /* The track leans into a turn, so its stilts stand a little to one side of the line the marble takes. */
    const lean = bank(n / 900);
    const o = frame(n / 900, -Math.sin(lean) * BALL).o;
    const K: Frame = { o: new THREE.Vector3(o.x, DECK, o.z), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
    solid.box(K, 0, d < 20 ? 0.13 : 0.04, 0, 0.34, 0.08, 0.34, zinc);
  }

  /* The yard on each side: beds of crushed stone in concrete curbs, on piles. */
  for (const s of [-1, 1]) for (let k = -1; k <= (s > 0 ? 18 : 15); k++) {
    const d = ringD(k);
    const S = at(d, s * 8.3);
    for (const e of [-1, 1]) {
      if (k % 2 === 0) continue;
      /* The long parts run two bays at a time here too. */
      const two = k < 15 || s > 0;
      const T = two ? at(d + BAY / 2, s * 8.3) : S;
      if (e > 0) solid.box(T, 0, -0.22, 0, 5.5, 0.4, Math.min(span(d, s * 5.4), span(d, s * 11.2)) * (two ? 2 : 1) - 0.04, gravel, COBBLE);
      const le = span(two ? d + BAY / 2 : d, s * 8.3 + e * 2.85, two ? BAY * 2 : BAY) - 0.03;
      solid.box(T, e * 2.85, -0.18, 0, 0.24, 0.56, le, stone, STONE);
      if (e === s) {
        railing(sub(T, 0, 0.08, 0), e * 2.85, two ? span(d + BAY / 2, s * 11.15, BAY * 2) : le, two ? 4 : 2);
      }
    }
    const J = at(d - BAY / 2, s * 8.3);
    solid.box(J, 0, -0.62, 0, 5.7, 0.42, 0.4, dark);
    if (k % 2 === 0) for (const e of [-1, 1]) {
      solid.pile(J, e * 2.3, 0, 0.5, 0.5, -0.8, steel);
      solid.box(J, e * 2.3, WATER - DECK + 0.25, 0, 0.68, 0.9, 0.68, dark);
      rod(solid, point(J, e * 2.3, -1.1, 0), point(J, -e * 2.3, -5.4, 0), 0.13, steel);
    }
  }

  /* One line out of each cabinet, across the yard and up to the gantry. `ends` is where each one leaves the gantry. */
  const ends: THREE.Vector3[] = [];
  for (let i = 0; i < RINGS; i++) {
    const s = i % 2 ? -1 : 1;
    /* x runs outward on both sides. */
    const B = at(ringD(i) - 0.38, 0, 0, s > 0 ? 0 : Math.PI);
    for (const z of [-0.3, 0.3]) solid.box(B, 3.55, 0.12, z, 4.9, 0.14, 0.05, zinc, FLAT);
    for (const z of [-0.17, 0, 0.17]) {
      solid.box(B, 3.5, 0.16, z, 4.9, 0.13, 0.13, z ? cable : c.horizon, FLAT);
      rod(solid, point(B, 5.9, 0.16, z), point(B, 6.2, 1.25, z * 0.7), 0.12, z ? cable : c.horizon);
    }
    for (let k = 0; k < 2; k++) solid.box(B, 1.7 + k * 3, 0.24, 0, 0.09, 0.05, 0.62, zinc, FLAT);
    solid.box(B, 4.8, -0.02, 0, 1.2, 0.1, 0.8, plate);
    /* The sealing end, where the cable turns into bare metal. */
    const leg = (x: number, top: number, hw: number) => {
      solid.box(B, x, 0.08, 0, hw * 2 + 0.5, 0.2, 1, stone, STONE);
      for (const a of [-1, 1]) for (const z of [-0.32, 0.32]) solid.box(B, x + a * hw, top / 2 + 0.1, z, 0.08, top, 0.08, zinc, FLAT);
      if (top > 1) for (const z of [-0.32, 0.32]) rod(solid, point(B, x - hw, 0.25, z), point(B, x + hw, top, z), 0.05, zinc);
      solid.box(B, x, top + 0.12, 0, hw * 2 + 0.24, 0.1, 0.84, zinc);
    };
    leg(6.2, 1.15, 0.24);
    stack(B, 6.2, 1.32, 0, 1.5, 0.18, 6);
    solid.box(B, 6.2, 2.9, 0, 0.24, 0.16, 0.24, zinc);
    /* The switch: two posts and the blade between them. Every one is closed, because every one is live. */
    leg(7.55, 1.35, 0.55);
    for (const x of [7.05, 8.05]) {
      stack(B, x, 1.52, 0, 1.15, 0.13, 5);
      solid.box(B, x, 2.74, 0, 0.26, 0.14, 0.2, zinc);
    }
    solid.box(B, 7.55, 2.84, 0, 1.1, 0.07, 0.1, pale, FLAT);
    solid.box(B, 7.05, 0.9, -0.4, 0.05, 1.3, 0.05, dark, FLAT);
    /* The breaker: a tank lying on its side with two bushings standing out of it. */
    leg(9.1, 0.7, 0.3);
    for (let k = 0; k < 4; k++) solid.box(tilt(B, 9.1, 1.25, 0, (k * Math.PI) / 4), 0, 0, 0, 0.8, 0.33, 1.15, steel, FLAT);
    for (const z of [-0.6, 0.6]) for (let k = 0; k < 4; k++) solid.box(tilt(B, 9.1, 1.25, z, (k * Math.PI) / 4), 0, 0, 0, 0.92, 0.38, 0.07, zinc, FLAT);
    solid.box(B, 9.1, 0.62, -0.62, 0.42, 0.6, 0.3, zinc);
    glow.box(B, 9.1, 0.72, -0.785, 0.1, 0.1, 0.03, c.accent, FLAT);
    for (const a of [-1, 1]) {
      const T = tilt(B, 9.1 + a * 0.2, 1.55, 0, -a * 0.3);
      stack(T, 0, 0, 0, 1.25, 0.13, 5);
      solid.box(T, 0, 1.33, 0, 0.12, 0.16, 0.12, zinc);
    }
    const tip = (a: number) => point(B, 9.1 + a * 0.62, 2.95, 0);
    run([point(B, 6.2, 3.0, 0), point(B, 6.6, 3.05, 0), point(B, 7.05, 2.84, 0)], 0.07, pale);
    run([point(B, 8.05, 2.84, 0), tip(-1)], 0.07, pale);
    /* Up to the gantry, held clear of its beam by a string of discs. */
    const end = point(B, GANTRY + 1.75, BEAM - 0.25, 0);
    string(point(B, GANTRY + 0.45, BEAM + 0.1, 0), end, 0.17, 5);
    const [p, q] = [tip(1), point(B, GANTRY + 1.5, BEAM - 3.4, 0)];
    let last = p;
    for (let k = 1; k <= 5; k++) {
      const u = k / 5;
      const m = p.clone().multiplyScalar((1 - u) ** 2).addScaledVector(q, 2 * u * (1 - u)).addScaledVector(end, u * u);
      rod(solid, last, m, 0.055, pale);
      last = m;
    }
    ends.push(end);
  }

  /* The gantries: lattice columns between every second pair of lines, and a lattice beam from each to the next. */
  for (const s of [-1, 1]) {
    const marks = s > 0 ? [-1, 3, 7, 11, 15] : [0, 4, 8, 12, 14];
    const tops = marks.map((m) => at(ringD(m) - 0.38, s * GANTRY));
    tops.forEach((f, n) => {
      const ys = Array.from({ length: 6 }, (_, k) => 0.35 + (k * (BEAM + 0.05)) / 5);
      solid.box(f, 0, 0.14, 0, 1.4, 0.42, 1.4, stone, STONE);
      for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(f, a * 0.42, 0.38, b * 0.42, 0.26, 0.08, 0.26, zinc);
      lattice(f, ys, ys.map((_, k) => 0.42 - k * 0.01), 0.1, 0.05, girder);
      /* The spike that takes the lightning, and a lamp over the yard. */
      lattice(f, [BEAM + 0.4, BEAM + 2.4], [0.36, 0.04], 0.06, 0.04, girder);
      solid.box(f, 0, BEAM + 3.1, 0, 0.05, 1.5, 0.05, girder, FLAT);
      glow.box(f, 0, BEAM + 3.9, 0, 0.14, 0.14, 0.14, c.accent, FLAT);
      rod(solid, point(f, -s * 0.4, 5.1, 0), point(f, -s * 1.5, 5.3, 0), 0.06, girder);
      solid.box(f, -s * 1.5, 5.22, 0, 0.5, 0.12, 0.8, dark);
      glow.box(f, -s * 1.5, 5.13, 0, 0.4, 0.06, 0.68, WARM, FLAT);
      const g = tops[n + 1];
      if (!g) return;
      const a = f.o.clone().setY(DECK + BEAM);
      const b = g.o.clone().setY(DECK + BEAM);
      const len = a.distanceTo(b);
      const z = b.clone().sub(a).normalize();
      const x = new THREE.Vector3(-z.z, 0, z.x);
      const T: Frame = { o: a, x, y: f.y, z };
      const cells = Math.round(len / 1.25);
      for (const p of [-1, 1]) for (const q of [-1, 1]) solid.box(T, p * 0.34, q * 0.34, len / 2, 0.09, 0.09, len, girder, FLAT);
      for (let k = 0; k < cells; k++) {
        const z0 = (k * len) / cells;
        const z1 = ((k + 1) * len) / cells;
        const e = k % 2 ? 1 : -1;
        for (const p of [-1, 1]) rod(solid, point(T, p * 0.34, -e * 0.34, z0), point(T, p * 0.34, e * 0.34, z1), 0.05, girder);
        rod(solid, point(T, -e * 0.34, 0.34, z0), point(T, e * 0.34, 0.34, z1), 0.05, girder);
      }
    });
  }

  /* The pylons. Four, two to a side, standing in the water. They carry 4, 4, 4 and 3 lines, which is fifteen. */
  const carry = (s: number, d: number, lines: number[]) => {
    const P = at(d, s * 17.4);
    const foot = WATER - DECK;
    const ys = [foot + 1.2, foot + 5.2, foot + 8.8, foot + 11.8, foot + 14, foot + 15.8, foot + 17.4, foot + 19, foot + 20.6];
    const half = [2.3, 1.84, 1.42, 1.08, 0.83, 0.62, 0.56, 0.5, 0.44];
    lattice(P, ys, half, 0.17, 0.08, mast, 5, [0, 5, 8]);
    lattice(P, [foot + 20.6, foot + 22.6], [0.44, 0.06], 0.1, 0.05, mast);
    glow.box(P, 0, foot + 22.8, 0, 0.26, 0.3, 0.26, c.accent, FLAT);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      solid.pile(P, a * 2.3, b * 2.3, 1.3, 1.3, foot + 1, stone, STONE);
      solid.box(P, a * 2.3, foot + 1.1, b * 2.3, 0.6, 0.24, 0.6, mast);
    }
    /* A climbing ladder up one leg face. */
    for (const z of [-0.18, 0.18]) rod(solid, point(P, -s * 2.3, foot + 1.2, z), point(P, -s * 0.66, foot + 15.8, z), 0.04, pale);
    for (let k = 1; k < 14; k++) {
      const u = k / 14;
      solid.box(P, -s * (2.3 - 1.64 * u), foot + 1.2 + 14.6 * u, 0, 0.04, 0.04, 0.36, pale, FLAT);
    }
    /* Two pairs of arms, each a pair of bars to a point and a stay from above. */
    const arms = [[-1, foot + 15.8, 4.2], [-1, foot + 19, 3.3], [1, foot + 19, 3.3], [1, foot + 15.8, 4.2]] as const;
    const slots = lines.length === 3 ? [0, 1, 3] : [0, 1, 2, 3];
    arms.forEach(([e, y, r]) => {
      const tip = point(P, 0, y, e * r);
      const h = y > foot + 17 ? 0.5 : 0.62;
      for (const a of [-1, 1]) {
        rod(solid, point(P, a * h, y, e * h), tip, 0.09, mast);
        rod(solid, point(P, a * h * 0.9, y + 1.6, e * h * 0.9), tip, 0.07, mast);
        for (const u of [0.3, 0.6]) rod(solid, point(P, a * h * (1 - u), y, e * (h + (r - h) * u)), point(P, a * h * 0.9 * (1 - u), y + 1.6 * (1 - u), e * (h * 0.9 + (r - h * 0.9) * u)), 0.05, mast);
      }
      for (const u of [0.3, 0.6]) solid.box(P, 0, y, e * (h + (r - h) * u), h * 2 * (1 - u), 0.05, 0.05, mast, FLAT);
    });
    /* The platform where the lines come down and go under. */
    const D = at(d, s * 24);
    const low = foot + 3.4;
    solid.box(D, 0, low - 0.15, 0, 2.6, 0.3, 7.4, plate);
    solid.box(D, 0, low - 0.42, 0, 2.2, 0.26, 7, dark);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      solid.pile(D, a * 0.9, b * 2.9, 0.5, 0.5, low - 0.5, steel);
      rod(solid, point(D, a * 0.9, low - 0.6, b * 2.9), point(D, -a * 0.9, foot + 0.4, b * 2.9), 0.12, steel);
    }
    for (const b of [-1, 1]) {
      for (const y of [0.55, 1.05]) solid.box(D, 0, low + y, b * 3.65, 2.5, 0.05, 0.05, zinc, FLAT);
      for (const x of [-1.2, 0, 1.2]) solid.box(D, x, low + 0.53, b * 3.65, 0.06, 1.06, 0.06, zinc, FLAT);
    }
    /* A buoy to seaward, so nobody drops an anchor on the cables. */
    const Y = at(d + 4.4, s * 26.2);
    drum(solid, Y, foot + 0.2, 0.5, 0.7, c.horizon);
    drum(solid, Y, foot + 0.6, 0.34, 0.12, CREAM);
    lattice(Y, [foot + 0.6, foot + 1.9], [0.28, 0.1], 0.06, 0.04, zinc);
    glow.box(Y, 0, foot + 2.05, 0, 0.2, 0.24, 0.2, c.accent, FLAT);
    lines.forEach((i, n) => {
      const [e, y, r] = arms[slots[n]!]!;
      const tip = point(P, 0, y, e * r);
      const hold = tip.clone().setY(tip.y - 1.35);
      string(tip, hold, 0.17, 5);
      const from = ends[i]!;
      /* A pair of wires, with a spacer now and then to hold them apart. */
      for (const o of [-0.09, 0.09]) {
        const off = P.z.clone().multiplyScalar(o);
        hang(from.clone().add(off), hold.clone().add(off), 1.1, 5, 0.055, pale);
      }
      const z = (n - (lines.length - 1) / 2) * 1.8;
      stack(D, 0, low, z, 1.5, 0.18, 5, 1);
      solid.box(D, 0, low + 0.06, z, 0.6, 0.12, 0.6, stone);
      const cap = point(D, 0, low + 1.6, z);
      solid.box(D, 0, low + 1.56, z, 0.2, 0.14, 0.2, zinc);
      hang(hold, cap, 0.5, 4, 0.07, pale);
      /* Down the outside in a steel sleeve and into the water. */
      run([point(D, 0, low + 0.15, z), point(D, s * 1.45, low + 0.12, z)], 0.16, cable);
      solid.pile(D, s * 1.45, z, 0.26, 0.26, low + 0.2, zinc);
      glow.box(D, s * -1.32, low - 0.12, z, 0.04, 0.12, 0.3, c.accent, FLAT);
    });
  };
  carry(1, 13, [0, 2, 4, 6]);
  carry(1, 37, [8, 10, 12, 14]);
  carry(-1, 15.5, [1, 3, 5, 7]);
  carry(-1, 36.5, [9, 11, 13]);

  /* What stands between the lines. A transformer: a ribbed tank with banks of cooling fins, an oil drum on top and three bushings. */
  const transformer = (d: number, s: number) => {
    const T = at(d, s * 7.7, 0, s > 0 ? 0 : Math.PI);
    solid.box(T, 0, 0.12, 0, 3.4, 0.28, 2.7, stone, STONE);
    for (const z of [-0.6, 0.6]) solid.box(T, 0, 0.34, z, 2.6, 0.16, 0.2, dark);
    solid.box(T, 0, 1.3, 0, 2.1, 1.76, 1.4, steel);
    solid.box(T, 0, 2.23, 0, 2.3, 0.1, 1.6, zinc);
    for (const z of [-1, 1]) {
      for (let k = 0; k < 9; k++) solid.box(T, -0.88 + k * 0.22, 1.3, z * 0.94, 0.07, 1.4, 0.36, zinc, FLAT);
      for (const y of [0.68, 1.92]) solid.box(T, 0, y, z * 0.8, 1.9, 0.1, 0.12, steel, FLAT);
    }
    for (const x of [-0.7, 0, 0.7]) {
      const S = ramp(T, x, 2.28, -0.3, 0.25);
      stack(S, 0, 0, 0, 1, 0.13, 5);
      solid.box(S, 0, 1.08, 0, 0.1, 0.18, 0.1, pale, FLAT);
    }
    for (let k = 0; k < 4; k++) solid.box(ramp(T, 0, 2.95, 0.55, (k * Math.PI) / 4), 0, 0, 0, 1.7, 0.6, 0.25, zinc, FLAT);
    for (const x of [-0.6, 0.6]) solid.box(T, x, 2.5, 0.55, 0.1, 0.5, 0.3, dark);
    solid.box(T, -1.16, 1.2, 0, 0.24, 0.8, 0.6, zinc);
    glow.box(T, -1.29, 1.4, 0, 0.03, 0.14, 0.34, c.accent, FLAT);
  };
  transformer(ringD(1) - 0.38, 1);
  transformer(ringD(9) - 0.38, 1);
  transformer(ringD(6) - 0.38, -1);
  /* A drum of spare cable: two round wooden ends with the cable wound between them. */
  const reel = (d: number, out: number, turn: number, r: number) => {
    const R = at(d, out, r, turn);
    for (const x of [-0.55, 0.55]) for (let k = 0; k < 4; k++) solid.box(ramp(R, x, 0, 0, (k * Math.PI) / 4), 0, 0, 0, 0.1, r * 2, r * 0.83, timber, PLANK);
    for (let k = 0; k < 4; k++) solid.box(ramp(R, 0, 0, 0, (k * Math.PI) / 4), 0, 0, 0, 1, r * 1.5, r * 0.62, k % 2 ? cable : steel, FLAT);
    for (const x of [-0.62, 0.62]) solid.box(R, x, 0, 0, 0.06, 0.26, 0.26, dark);
    for (const z of [-1, 1]) solid.box(R, 0, -r + 0.07, z * r * 0.62, 1.3, 0.14, 0.18, timber);
  };
  reel(ringD(5) - 1, 7.2, 0.25, 0.95);
  reel(ringD(5) + 0.9, 8.4, -0.4, 0.75);
  reel(ringD(2) - 0.4, -7.4, 0.3, 0.95);
  reel(ringD(10) - 0.4, -7.6, -0.2, 0.85);
  reel(ringD(13) - 0.4, 7.4, 0.15, 0.95);

  /* The relay house, where the yard is watched from: brick, with the lights on. */
  const L: Look = { wall: mix(c.top, c.horizon, 0.3), pier: steel, stone, dark, metal: zinc };
  const house = at(ringD(17) - 0.2, 8.3, 0);
  const [hw, hh, hd] = [4.8, 3.3, 4.2];
  solid.box(house, 0, 0.12, 0, hw + 0.3, 0.3, hd + 0.3, stone, STONE);
  solid.box(house, 0, hh / 2, 0, hw, hh, hd, L.wall, BRICK);
  const walls: [Frame, number, number[]][] = [[sub(house, 0, 0, -hd / 2), hw, [-1.5, 1.5]], [sub(house, -hw / 2, 0, 0, HALF), hd, [-1.2, 0, 1.2]], [sub(house, hw / 2, 0, 0, -HALF), hd, [0]]];
  walls.forEach(([F, w, xs], n) => {
    xs.forEach((x, k) => pane(solid, glow, sub(F, x, 1.15, 0), 0.85, 1.25, true, 40 + n * 9 + k, L, false));
    cornice(solid, F, w, hh - 0.35, L);
  });
  const front = walls[0]![0];
  solid.box(front, 0, 1.3, -0.04, 0.95, 2.1, 0.1, dark);
  for (const x of [-0.55, 0.55]) solid.box(front, x, 1.35, -0.07, 0.14, 2.25, 0.16, stone);
  solid.box(front, 0, 2.5, -0.3, 1.5, 0.1, 0.7, zinc);
  glow.box(front, 0, 2.38, -0.3, 0.3, 0.1, 0.2, WARM, FLAT);
  solid.box(front, 0, 0.16, -0.5, 1.4, 0.16, 0.8, stone);
  /* On its roof: a vent, a box of fans, and a mast to talk to the shore. */
  solid.box(house, 1.2, hh + 0.55, 0.6, 1.3, 0.7, 1, zinc);
  for (const x of [-0.3, 0.3]) solid.box(house, 1.2 + x, hh + 0.93, 0.6, 0.4, 0.05, 0.6, INK, FLAT);
  const M = sub(house, -1.4, hh, 0.8);
  const tall = Array.from({ length: 9 }, (_, k) => 0.1 + k * 1.3);
  lattice(M, tall, tall.map((_, k) => 0.34 - k * 0.035), 0.07, 0.04, mast);
  solid.box(M, 0, 11.2, 0, 0.05, 1.6, 0.05, mast, FLAT);
  glow.box(M, 0, 12.1, 0, 0.2, 0.24, 0.2, c.accent, FLAT);
  for (const y of [7.4, 8.3, 9.2]) solid.box(M, 0, y, -0.22, 1.7 - (y - 7.4) * 0.4, 0.05, 0.05, pale, FLAT);

  /* A rail across each end of the deck and of the yards. */
  const across = (d: number, x: number, w: number, y: number) => {
    const E = at(d, x, y);
    for (const h of [0.55, 1.05]) solid.box(E, 0, h, 0, w, 0.05, 0.05, zinc, FLAT);
    for (const e of [-0.5, 0, 0.5]) solid.box(E, e * (w - 0.06), 0.54, 0, 0.06, 1.06, 0.06, zinc, FLAT);
  };
  const head = ringD(-1) - BAY / 2 + 0.06;
  const tail = ringD(15) + BAY / 2 - 0.06;
  for (const s of [-1, 1]) {
    across(head, s * 2.75, 2.9, 0);
    across(tail, s * 2.75, 2.9, 0);
    across(head, s * 8.3, 5.6, 0.08);
    across(s > 0 ? tail + 3 * BAY : tail, s * 8.3, 5.6, 0.08);
    /* Both trays end in a steel box. */
    for (const d of [head + 0.4, tail - 0.4]) {
      solid.box(at(d), s * 2.97, 0.45, 0, 0.8, 0.9, 0.5, steel);
      solid.box(at(d), s * 2.97, 0.93, 0, 0.88, 0.06, 0.58, zinc);
      glow.box(at(d), s * 2.97, 0.66, -0.265, 0.3, 0.08, 0.03, c.accent, FLAT);
    }
  }
  /* A bridge from the end of the deck to the yard, with a rail on each side, and a paved way from there to the door of the relay house. */
  const way = at(ringD(15) + GATE);
  solid.box(way, 4.92, 0.11, 0, 1.44, 0.07, 1.1, steel, PLANK);
  for (const z of [-0.62, 0.62]) {
    for (const y of [0.55, 1.05]) solid.box(way, 4.86, y, z, 1.24, 0.05, 0.05, zinc, FLAT);
    solid.box(way, 5.45, 0.57, z, 0.055, 1, 0.055, zinc, FLAT);
    solid.box(way, 4.92, 0.05, z * 0.8, 1.3, 0.05, 0.08, dark, FLAT);
  }
  const door = point(house, 0, 0, -hd / 2 - 0.9).sub(way.o);
  const [doorX, doorZ] = [door.dot(way.x), door.dot(way.z)];
  solid.box(way, (5.6 + doorX + 0.6) / 2, -0.01, 0, doorX + 0.6 - 5.6, 0.1, 1.1, stone, STONE);
  solid.box(way, doorX, -0.01, (doorZ + 0.55) / 2 + 0.02, 1.2, 0.1, doorZ - 0.55, stone, STONE);
  for (const [x, z] of [[doorX + 0.75, -0.65], [doorX + 0.75, doorZ - 0.5]] as const) {
    solid.box(way, x, 0.2, z, 0.1, 0.5, 0.1, dark, FLAT);
    glow.box(way, x, 0.49, z, 0.14, 0.1, 0.14, WARM, FLAT);
  }
  /* At the near end, a ladder down to the water and a landing for a boat. */
  const E = at(head - 0.01);
  for (const x of [2.2, 2.7]) solid.box(E, x, -2.7, -0.2, 0.06, 5.8, 0.06, zinc, FLAT);
  for (let k = 0; k < 14; k++) solid.box(E, 2.45, -0.1 - k * 0.4, -0.2, 0.5, 0.04, 0.05, zinc, FLAT);
  solid.box(E, 2.45, -5.7, -0.9, 2.4, 0.14, 1.6, timber, PLANK);
  for (const x of [1.45, 3.45]) solid.pile(E, x, -1.5, 0.24, 0.24, -5, timber);
}
