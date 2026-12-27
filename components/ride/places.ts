import { type BufferGeometry, Matrix4, Vector3 } from "three";
import { center, LEN, RINGS, rng, stops } from "@/lib/ride";
import { FX, Kit, tint, type V3 } from "./kit";
import { boards, DECK, dumbo, lamp, LAMPS, railPosts, railSite, site, socket, SOCKET } from "./layout";

/**
 * The places the rail goes through, one per stop. Each is built from boxes, here,
 * in code, and merged into one mesh. Nothing is downloaded.
 *
 * Every place follows the same three rules. Its parts start folded flat and stand
 * up on a hinge as the marble comes near. It has exactly one lit thing to watch.
 * And its count is real: 28 lamps, 4 desks, 3 robots, 15 cables.
 */

const CREAM = "#e9dcc0";
const INK = "#0b0a1c";
const FOLD = -Math.PI / 2;
const c = center;

/** A thick card that stands on its back edge. Inside, x runs across it, y up and z out of its face. */
function card(k: Kit, x: number, y: number, z: number, yaw: number, u0: number, u1: number, fn: () => void, angle = FOLD * 0.985) {
  k.move(x, y, z, yaw).hinge([0, 0, 0], [1, 0, 0], angle, u0, u1);
  fn();
  k.still().fx().pop();
}
/** A post that stands in the water, with foam around its foot. */
function pile(k: Kit, x: number, z: number, top: number, yw: number, w: number, col: string) {
  k.box([x, (top + yw) / 2 - 0.3, z], [w, top - yw + 0.6, w], col);
  k.foam(x, z, w + 0.9, w + 0.9, yw);
}
/** A small boat that rides the swell. */
function boat(k: Kit, x: number, z: number, yw: number, yaw: number, hull: string, cabin: string, phase: number) {
  k.move(x, yw, z, yaw).fx(FX.bob, phase);
  k.box([0, 0.25, 0], [3.4, 0.7, 1.3], hull);
  k.box([1.9, 0.4, 0], [0.6, 0.5, 0.9], hull);
  k.box([-0.5, 0.95, 0], [1.2, 0.8, 0.95], cabin);
  k.box([0.6, 1.5, 0], [0.1, 1.9, 0.1], cabin);
  k.fx().pop();
  k.foam(x, z, 4.2, 2.2, yw, yaw);
}
/** A sign on two legs: an ink frame around a cream face. The logo itself is a page element that sits on the face. */
function signboard(k: Kit, b: (typeof boards)[keyof typeof boards], reveal: number, leg: string, extra?: () => void) {
  const [x, y, z] = b.local;
  const h = b.size / 2;
  k.move(x, b.foot, z, b.yaw).hinge([0, 0, 0], [1, 0, 0], b.hinge.angle, b.hinge.u0, b.hinge.u1);
  const up = y - b.foot;
  k.box([-h * 0.62, (up - h) / 2, -0.3], [0.34, up - h, 0.34], leg);
  k.box([h * 0.62, (up - h) / 2, -0.3], [0.34, up - h, 0.34], leg);
  k.box([0, up, -0.3], [b.size + 0.7, b.size + 0.7, 0.36], INK, { front: { kind: FX.sign, param: reveal, color: CREAM } });
  extra?.();
  k.still().fx().pop();
}

/* ---------- Start: open water at dusk ---------- */

function intro(k: Kit) {
  const S = site(0);
  const P = stops[0]!;
  const wood = tint(P.deep, P.horizon, 0.42);
  const dark = tint(P.deep, P.horizon, 0.2);
  k.to(S.m);
  /* A short starting pier under the marble. */
  k.fx(FX.planks, 7).box([0, DECK - 0.2, 3.5], [4.6, 0.4, 9], wood).fx();
  for (const [x, z] of [[-2, 7.4], [2, 7.4], [-2, 2.5], [2, 2.5], [-2, -0.6], [2, -0.6]] as const) pile(k, x, z, DECK - 0.3, S.yw, 0.34, dark);
  k.box([0, DECK + 0.5, 7.6], [4.6, 1, 0.3], dark);
  /* Two starting lamps. The one lit thing here. */
  for (const x of [-2.1, 2.1]) {
    k.box([x, DECK + 1.5, -0.6], [0.2, 3, 0.2], dark);
    k.fx(FX.lamp, -1).box([x, DECK + 3.2, -0.6], [0.5, 0.5, 0.5], P.accent).fx();
  }
  /* Marker buoys out along the line. */
  [[7, -16, 0.1], [-9, -34, 0.5], [12, -46, 0.8]].forEach(([x, z, ph]) => {
    k.fx(FX.bob, ph!);
    k.box([x!, S.yw + 0.45, z!], [0.9, 0.9, 0.9], P.horizon);
    k.box([x!, S.yw + 1.4, z!], [0.18, 1.1, 0.18], dark);
    k.box([x!, S.yw + 2.1, z!], [0.36, 0.36, 0.36], CREAM);
    k.fx();
    k.foam(x!, z!, 1.8, 1.8, S.yw);
  });
  boat(k, 13, -26, S.yw, 0.5, wood, CREAM, 0.3);
}

/* ---------- Cinch: a billboard, two giant screens of code, and a phone you ride through ---------- */

function cinch(k: Kit) {
  const S = site(1);
  const P = stops[1]!;
  const burgundy = tint(P.top, P.horizon, 0.12);
  const tan = P.horizon;
  const black = tint(P.deep, P.top, 0.25);
  k.to(S.m);
  /* The billboard. Its row of lamps comes on as the marble gets close. */
  const b = boards.cinch;
  signboard(k, b, c(1) - 0.03, black, () => {
    const up = b.local[1] - b.foot;
    k.box([0, up + b.size / 2 + 0.75, -0.3], [b.size + 0.7, 0.2, 0.8], black);
    for (const x of [-1.4, 0, 1.4]) k.fx(FX.lamp, c(1) - 0.07 + (x + 1.4) * 0.006).box([x, up + b.size / 2 + 0.6, 0.25], [0.5, 0.3, 0.5], P.accent).fx();
    k.box([0, up - b.size / 2 - 0.9, -0.3], [b.size + 0.7, 0.5, 0.5], burgundy);
  });
  k.foam(b.local[0], b.local[2], 3.4, 1.6, S.yw, b.yaw);
  /* Two giant screens stand in the water like gates, with code running up them. */
  [-19, -25].forEach((z, i) => {
    const u0 = c(1) - 0.082 + i * 0.006;
    card(k, 0, S.yw + 0.2, z, 0, u0, S.uz(z) + 0.05, () => {
      const base = -(S.yw + 0.2);
      for (const x of [-4.7, 4.7]) k.box([x, (base + 3.1) / 2, 0.3], [0.6, base + 3.1, 0.6], black);
      k.box([0, base + 5.9, 0.3], [10.6, 5.6, 0.7], black, { front: { kind: FX.code, param: c(1) - 0.035 + i * 0.01, color: tan } });
      k.box([0, base + 8.85, 0.3], [11, 0.3, 0.9], burgundy);
    }, FOLD * (0.985 - i * 0.02));
    for (const x of [-4.7, 4.7]) k.foam(x, z, 1.6, 1.6, S.yw);
  });
  /* The phone. A plain slab with a wall of app tiles on its glass, one of them lit. The rail goes in through the glass and out the back. */
  const z = -31;
  card(k, 0, S.yw + 0.2, z, 0, c(1) - 0.068, S.uz(z) + 0.06, () => {
    const base = -(S.yw + 0.2);
    const top = base + 10.4;
    const door = base + 3.7;
    const glass = { kind: FX.code, param: c(1) + 0.02, color: tint(tan, black, 0.5) };
    for (const x of [-3.15, 3.15]) k.box([x, door / 2 - 0.2, 0.4], [1.3, door + 0.4, 0.8], black, { front: glass });
    k.box([0, (base - 1.15) / 2 - 0.2, 0.4], [5, base - 1.15 + 0.4, 0.8], black, { front: glass });
    k.box([0, (door + top) / 2, 0.4], [7.6, top - door, 0.8], black, { front: { kind: FX.apps, param: c(1) + 0.02, color: tan } });
    k.box([0, top + 0.15, 0.4], [7.9, 0.3, 1], burgundy);
  }, FOLD * 0.94);
  k.foam(0, z + 0.4, 8.4, 1.8, S.yw);
}

/* ---------- MetaOrtho: a pier with 28 lamps and a dial ---------- */

function metaortho(k: Kit) {
  const S = site(2);
  const P = stops[2]!;
  const wood = tint(P.top, P.horizon, 0.42);
  const dark = tint(P.deep, P.horizon, 0.22);
  const post = tint(P.top, P.horizon, 0.2);
  /* The pier follows the rail, a plank section at a time. */
  for (let z = 10; z >= -28; z -= 2) {
    const F = railSite(S.uz(z));
    k.to(F.m);
    k.fx(FX.planks, 2).box([2.6, DECK - 0.2, 0], [10.4, 0.4, 2.2], wood).fx();
    if (z % 6 === 4) for (const x of [-2.2, 7.4]) pile(k, x, 0, DECK - 0.3, F.yw, 0.4, dark);
  }
  /* 28 lamps, one for each biomarker. Each stands up in turn and lights just ahead of the marble. */
  for (let i = 0; i < LAMPS; i++) {
    const l = lamp(i);
    k.to(railSite(l.u).m);
    card(k, 1.45, DECK, 0, 0, c(2) - 0.105 + i * 0.0022, 9, () => {
      k.box([0, 0.55, 0.06], [0.12, 1.1, 0.12], post);
      k.fx(FX.lamp, l.on).box([0, 1.25, 0.06], [0.3, 0.3, 0.3], P.accent).fx();
    });
  }
  k.to(S.m);
  /* The sign carries the dial and the mark side by side. The dial fills as the lamps light. */
  const b = boards.metaortho;
  signboard(k, b, c(2) - 0.03, dark, () => {
    const up = b.local[1] - b.foot;
    k.box([-3.95, up, -0.3], [3.9, 3.9, 0.36], INK, { front: { kind: FX.dial, param: c(2) - 0.045, color: P.horizon } });
    k.box([-3.95, (up - 1.95) / 2, -0.3], [0.34, up - 1.95, 0.34], dark);
    k.box([-1.95, up + 2.1, -0.3], [8.2, 0.3, 0.7], post);
  });
  /* A hut at the far end and a boat tied up beside it. */
  card(k, 5.4, DECK, -23.5, -0.2, c(2) - 0.05, 9, () => {
    k.box([0, 1.3, 1], [3.2, 2.6, 2], post);
    k.box([0, 2.75, 1], [3.6, 0.3, 2.4], dark);
    k.box([-0.5, 0.9, 2.02], [0.8, 1.8, 0.06], dark);
  });
  boat(k, -6.5, -9, S.yw, 1.2, wood, CREAM, 0.6);
}

/* ---------- Agent systems: Dumbo, Brooklyn ---------- */

/** A desk with a screen that is on. */
function desk(k: Kit, x: number, y: number, z: number, yaw: number, u0: number, wood: string, dark: string, light: string) {
  card(k, x, y, z, yaw, u0, 9, () => {
    k.box([0, 1.1, 0.7], [2.6, 0.16, 1.3], wood);
    for (const lx of [-1.1, 1.1]) k.box([lx, 0.55, 0.7], [0.16, 1.1, 1.1], dark);
    k.box([0, 1.3, 0.4], [0.18, 0.3, 0.18], dark);
    /* The screen faces back down the rail, so it is the bright thing as the marble rolls in. */
    k.box([0, 1.95, 0.4], [1.5, 1.0, 0.14], dark, { front: { kind: FX.lamp, param: -1, color: light } });
    k.box([0, 0.6, -0.5], [0.8, 1.2, 0.7], dark);
  });
}

function agents(k: Kit) {
  const S = site(3);
  const P = stops[3]!;
  const yw = S.yw;
  const brick = [tint(P.top, P.horizon, 0.3), tint(P.top, P.horizon, 0.44), tint(P.top, P.accent, 0.3)];
  const dark = tint(P.deep, P.top, 0.6);
  const cobble = tint(P.deep, P.horizon, 0.3);
  const trim = tint(P.horizon, P.accent, 0.5);
  const steel = tint(P.horizon, P.accent, 0.3);
  const lit = tint(P.horizon, P.accent, 0.9);
  const glow = tint(lit, P.top, 0.3);
  k.to(S.m);

  /* The quay: one block of stone with a cobbled top. */
  k.fx(FX.cobbles).box([0.5, (DECK + yw) / 2 - 0.3, -11], [28, DECK - yw + 0.6, 46], cobble).fx();
  k.foam(0.5, -11, 29.4, 47.4, yw);
  /* The office floor inside is a step lower and brighter. */
  k.box([0.5, DECK - 0.72, (dumbo.wallZ + dumbo.backZ) / 2], [20, 0.1, dumbo.wallZ - dumbo.backZ], tint(cobble, P.horizon, 0.3));

  /* Brick warehouses down both sides of the street. Each one is a thick card with rows of windows. */
  const rows: [number, number, number, number, number, (() => void)?][] = [
    /* side, middle z, width, height, brick, extras */
    [-1, 5, 12, 12.5, 0],
    [-1, -6, 9.6, 8.6, 1, () => {
      /* A fire escape. */
      for (const y of [3, 5.4]) k.box([0, y, 3.5], [3.6, 0.12, 0.9], dark);
      k.beam([-1.6, 3, 3.9], [1.6, 5.4, 3.9], 0.12, dark);
      k.beam([-1.6, 0.4, 3.9], [1.6, 3, 3.9], 0.12, dark);
    }],
    [-1, -15.6, 9, 13.5, 2, () => {
      /* A chimney. Smoke comes out of it. */
      k.box([2.5, 14.6, 1.2], [1, 2.2, 1], dark);
    }],
    [1, 5.5, 11, 10.5, 1],
    [1, -4.4, 8.4, 7.4, 2, () => {
      /* A rooftop water tank. */
      for (const [x, z] of [[-0.9, 0.7], [0.9, 0.7], [-0.9, 2.3], [0.9, 2.3]] as const) k.box([x, 8.5, z], [0.16, 2.2, 0.16], dark);
      k.box([0, 10.6, 1.5], [2.4, 2.4, 2.4], brick[0]!);
      k.box([0, 12, 1.5], [1.7, 0.5, 1.7], dark);
    }],
    [1, -14.4, 11.2, 12, 0, () => {
      k.box([0, 3.3, 3.5], [5, 0.2, 1.3], trim);
    }],
  ];
  rows.forEach(([side, z, w, h, b, extra], i) => {
    const d = 3;
    const x = side < 0 ? -5.6 - d : 6.2 + d;
    card(k, x, DECK, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, c(3) - 0.1 + i * 0.005, S.uz(z) + 0.06, () => {
      k.fx(FX.windows, 1.1 + (i % 3) * 0.04).box([0, h / 2, d / 2], [w, h, d], brick[b]!).fx();
      k.box([0, h + 0.2, d / 2], [w + 0.3, 0.4, d + 0.3], dark);
      k.box([0, 1, d + 0.05], [w, 2, 0.12], dark);
      extra?.();
    }, FOLD * (0.985 - i * 0.012));
  });

  /* The warehouse across the end of the street. Its loading door is lit, and the rail runs in through it. */
  const { wallZ, backZ, roof, rise } = dumbo;
  const x0 = -9.5;
  const x1 = 10.5;
  const mid = (x0 + x1) / 2;
  const wide = x1 - x0;
  const deep = wallZ - backZ;
  const floor = DECK - 0.7;
  const wall = brick[1]!;
  const door = 3.7;
  /* The front wall, with the roof and the sign fixed to it. */
  card(k, 0, DECK, wallZ - 0.7, 0, rise, 9, () => {
    const H = roof - DECK;
    k.box([(x0 - 2.7) / 2, H / 2, 0.35], [-2.7 - x0, H, 0.7], wall);
    k.box([(x1 + 2.7) / 2, H / 2, 0.35], [x1 - 2.7, H, 0.7], wall);
    k.box([0, (door - DECK + H) / 2, 0.35], [5.4, H - (door - DECK), 0.7], wall);
    k.box([mid, H + 0.25, 0.4], [wide + 0.4, 0.5, 1], dark);
    k.box([0, door - DECK + 0.2, 0.8], [6.4, 0.3, 0.5], trim);
    /* The roof hangs off the back of the wall, so it swings under the quay when the wall is down. */
    k.box([mid, H - 0.2, -deep / 2 + 0.7], [wide, 0.4, deep], dark);
    /* The rooftop sign. */
    const s = dumbo.sign;
    for (const lx of [-1, 1]) k.box([s.x + lx, H + (s.y - roof - s.size / 2) / 2, 0.6], [0.22, s.y - roof - s.size / 2 + 0.6, 0.22], dark);
    k.box([s.x, s.y - DECK, 0.6], [s.size + 0.6, s.size + 0.6, 0.3], INK, { front: { kind: FX.sign, param: c(3) - 0.03, color: CREAM } });
  });
  /* The back wall has one wide window out over the water. Its inside face is the light you see through the door. */
  card(k, 0, floor, backZ - 0.7, 0, rise + 0.004, 9, () => {
    const H = roof - floor;
    const wl = 0;
    const wr = 9.6;
    k.box([(x0 + wl) / 2, H / 2, 0.35], [wl - x0, H, 0.7], wall, { front: { kind: FX.lamp, param: -1, color: glow } });
    k.box([(x1 + wr) / 2, H / 2, 0.35], [x1 - wr, H, 0.7], wall, { front: { kind: FX.lamp, param: -1, color: glow } });
    k.box([(wl + wr) / 2, (4.3 + H) / 2, 0.35], [wr - wl, H - 4.3, 0.7], wall, { front: { kind: FX.lamp, param: -1, color: glow } });
  }, FOLD * 0.95);
  /* Side walls. */
  card(k, x0 - 0.7, DECK, (wallZ + backZ) / 2, Math.PI / 2, rise + 0.002, 9, () => {
    k.box([0, (roof - DECK) / 2, 0.35], [deep, roof - DECK, 0.7], wall, { front: { kind: FX.lamp, param: -1, color: tint(lit, P.top, 0.55) } });
  }, FOLD * 0.96);
  card(k, x1 + 0.7, DECK, (wallZ + backZ) / 2, -Math.PI / 2, rise + 0.003, 9, () => {
    k.box([0, (roof - DECK) / 2, 0.35], [deep, roof - DECK, 0.7], wall, { front: { kind: FX.lamp, param: -1, color: tint(lit, P.top, 0.55) } });
  }, FOLD * 0.96);
  /* Four desks at work, one for each skill in production. */
  const desks: [number, number, number][] = [[-4.2, -24.6, 0.25], [4.6, -23.6, -0.3], [-2.6, -30.6, 0.35], [7.4, -29, -0.2]];
  desks.forEach(([x, z, yaw], i) => desk(k, x, floor + 0.05, z, yaw, rise + 0.012 + i * 0.004, tint(P.top, P.horizon, 0.6), dark, P.accent));

  /* The Manhattan Bridge, blue steel, at the end of the street. A train crosses it. */
  const A: [number, number] = [-5, -88];
  /* The near end stops at a stone anchorage, well clear of the rail. */
  const near = -22;
  const d: [number, number] = [-0.915, -0.403];
  const n: [number, number] = [0.403, -0.915];
  const on = (s: number, y: number, off = 0): V3 => [A[0] + d[0] * s + n[0] * off, y, A[1] + d[1] * s + n[1] * off];
  const deck = 13;
  const top = 37;
  k.beam(on(-4, deck), on(175, deck), 1, steel, {});
  k.beam(on(-4, deck - 1.6), on(175, deck - 1.6), 0.5, dark);
  for (const off of [-2.6, 2.6]) k.beam(on(-4, deck, off), on(175, deck, off), 0.7, steel);
  for (let s = -2; s <= 170; s += 6) k.beam(on(s, deck - 1.6), on(s + 3, deck), 0.3, dark);
  const yaw = Math.atan2(n[0], n[1]);
  {
    const [x, , z] = on(near - 3, 0);
    k.box([x, yw + 1.4, z], [7, 3.6, 7], tint(P.top, P.accent, 0.22), { yaw });
    k.foam(x, z, 8.4, 8.4, yw, yaw);
  }
  const span = 96;
  [0, span].forEach((s) => {
    for (const off of [-3.4, 3.4]) {
      const [x, , z] = on(s, 0, off);
      k.box([x, (top + yw) / 2, z], [1.7, top - yw, 1.7], steel, { yaw });
      k.foam(x, z, 3.4, 3.4, yw, yaw);
    }
    for (const y of [deck - 2.4, 22, 30, top - 0.6]) k.beam(on(s, y, -3.4), on(s, y, 3.4), y > 30 ? 1.6 : 0.9, steel);
    k.beam(on(s, 22, -3.4), on(s, 30, 3.4), 0.4, dark);
    k.beam(on(s, 22, 3.4), on(s, 30, -3.4), 0.4, dark);
    k.box(on(s, top + 0.9), [2.4, 1.2, 2.4], steel, { yaw });
  });
  /* The main cables hang between the towers and run down to the deck at both ends. Thin hangers hold the deck. */
  const hang = (s: number) => {
    if (s < 0) return yw + 3 + (top - yw - 3) * (1 + s / -near) ** 1.4;
    if (s > span) return deck + 0.5 + (top - deck - 0.5) * (1 - (s - span) / 62) ** 2;
    return 17 + (top - 17) * ((s - span / 2) / (span / 2)) ** 2;
  };
  for (const off of [-3.1, 3.1]) {
    for (let s = near; s < span + 62; s += s < 0 ? 4 : 6.2) {
      const e = Math.min(span + 62, s + (s < 0 ? 4 : 6.2));
      k.beam(on(s, hang(s), off), on(e, hang(e), off), 0.34, steel);
      if (s > 4 && Math.abs(s - span) > 4 && hang(s) - deck > 1) k.box(on(s, (hang(s) + deck) / 2, off), [0.14, hang(s) - deck, 0.14], steel);
    }
  }
  /* The train: five cars, moving twelve times a second like a sprite. */
  k.mover([d[0] * 172, 0, d[1] * 172], 1 / 22).fx(FX.mover, 0);
  for (let i = 0; i < 5; i++) {
    const s = -3 + i * 3.7;
    k.box(on(s, deck + 1.35), [3.4, 1.5, 1.5], trim, { yaw: yaw + Math.PI / 2 });
    k.box(on(s, deck + 1.6), [2.8, 0.5, 1.56], dark, { yaw: yaw + Math.PI / 2 });
  }
  k.still().fx();

  /* Manhattan, far behind: about sixty boxes, with four shapes people know. */
  const far = [tint(P.top, P.horizon, 0.38), tint(P.top, P.horizon, 0.5), tint(P.top, P.horizon, 0.28)];
  const r = rng(7);
  k.box([-70, yw + 0.5, -252], [200, 1.2, 64], far[2]!);
  k.fx(FX.windows, 3.3);
  for (let i = 0; i < 52; i++) {
    /* Clustered, not on a grid, and no two alike. */
    const cluster = [-122, -70, -22][i % 3]!;
    const x = cluster + (r() - 0.5) * 62;
    const z = -230 - r() * 40;
    const w = 6 + r() * 7;
    const h = 14 + r() * r() * 46;
    k.box([x, yw + h / 2, z], [w, h, 5 + r() * 6], far[i % 3]!, { yaw: (r() - 0.5) * 0.3 });
    if (r() > 0.6) k.box([x, yw + h + 2, z], [w * 0.5, 4, 3], far[(i + 1) % 3]!);
  }
  /* The Empire State Building, set so it shows between the legs of the bridge tower. */
  const tower = (x: number, z: number, steps: [number, number][], col: string, spire: number) => {
    let y = yw;
    for (const [w, h] of steps) {
      k.box([x, y + h / 2, z], [w, h, w], col);
      y += h;
    }
    k.fx().box([x, y + spire / 2, z], [0.9, spire, 0.9], col).fx(FX.windows, 3.3);
  };
  tower(-10, -240, [[16, 16], [12, 30], [8.5, 14], [5, 7]], far[1]!, 14);
  /* One World Trade Center. */
  tower(-130, -246, [[13, 30], [11, 26], [8, 20]], far[0]!, 16);
  /* The Chrysler Building. */
  tower(9, -246, [[11, 34], [8, 12], [5.5, 6], [3, 5]], far[1]!, 12);
  /* A thin tall one. */
  tower(-60, -252, [[6, 78]], far[2]!, 0.01);
  k.fx();
  /* A ferry on the river. */
  k.mover([70, 0, 24], 1 / 60).fx(FX.mover, 0.4);
  k.box([-62, yw + 0.7, -150], [7, 1.4, 2.6], trim);
  k.box([-62, yw + 1.9, -150], [4.5, 1.1, 2.2], far[1]!);
  k.still().fx();
}

/* ---------- Glacwell: a small shop on an ice floe, run by three robots ---------- */

function robot(k: Kit, x: number, y: number, z: number, yaw: number, phase: number, body: string, dark: string, eye: string, holds?: () => void) {
  k.move(x, y, z, yaw).fx(FX.hop, phase);
  for (const lx of [-0.2, 0.2]) k.box([lx, 0.22, 0], [0.2, 0.44, 0.24], dark);
  k.box([0, 0.82, 0], [0.8, 0.76, 0.56], body);
  k.box([0, 1.46, 0], [0.6, 0.5, 0.5], body);
  k.box([0, 1.48, 0.26], [0.46, 0.2, 0.04], dark);
  for (const ex of [-0.12, 0.12]) k.box([ex, 1.48, 0.29], [0.1, 0.1, 0.03], eye);
  k.box([0, 1.86, 0], [0.08, 0.3, 0.08], dark);
  for (const ax of [-0.5, 0.5]) k.box([ax, 0.9, 0.12], [0.16, 0.5, 0.2], dark);
  holds?.();
  k.fx().pop();
}

function glacwell(k: Kit) {
  const S = site(4);
  const P = stops[4]!;
  const yw = S.yw;
  const ice = tint(P.top, P.horizon, 0.74);
  const rim = tint(P.horizon, P.accent, 0.45);
  const shade = tint(P.top, P.horizon, 0.66);
  const wall = tint(P.top, P.horizon, 0.36);
  const dark = tint(P.deep, P.top, 0.7);
  const trim = tint(P.horizon, P.accent, 0.3);
  k.to(S.m);
  /* The floe: a few slabs of ice at odd angles, with a lower shelf around them. */
  const r = rng(4);
  k.fx(FX.cobbles, 2.4);
  k.box([0.8, (DECK + yw) / 2 - 0.4, -10], [17, DECK - yw + 0.8, 33], ice, { yaw: 0.06 });
  k.box([-6.5, (DECK + yw) / 2 - 0.9, -1], [9, DECK - yw - 0.2, 12], rim, { yaw: -0.35 });
  k.box([7.5, (DECK + yw) / 2 - 1, -18], [9, DECK - yw - 0.4, 13], rim, { yaw: 0.4 });
  k.fx();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r();
    const x = 0.8 + Math.cos(a) * (9.5 + r() * 3);
    const z = -10 + Math.sin(a) * (17 + r() * 3);
    const h = 0.7 + r() * 1.3;
    k.box([x, yw + h / 2 - 0.3, z], [4 + r() * 4, h + 0.6, 4 + r() * 4], i % 2 ? shade : rim, { yaw: r() * 3 });
  }
  /* Loose ice drifts nearby. */
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2;
    const x = Math.cos(a) * (19 + r() * 9);
    const z = -10 + Math.sin(a) * (24 + r() * 8);
    k.fx(FX.bob, r()).box([x, yw + 0.1, z], [1.2 + r() * 2, 0.7, 1 + r() * 2], i % 2 ? ice : shade, { yaw: r() * 3 }).fx();
    k.foam(x, z, 3.2, 3, yw);
  }
  k.foam(0.8, -10, 22, 37, yw, 0.06);

  /* The shop. The rail goes in the front door and out the back. */
  const front = -13;
  const back = -20;
  const x0 = -4.8;
  const x1 = 4.8;
  const top = 5.5;
  const door = 3.5;
  const rise = c(4) - 0.07;
  const H = top - DECK;
  card(k, 0, DECK, front - 0.6, 0, rise, 9, () => {
    k.box([(x0 - 2.5) / 2, H / 2, 0.3], [-2.5 - x0, H, 0.6], wall);
    k.box([(x1 + 2.5) / 2, H / 2, 0.3], [x1 - 2.5, H, 0.6], wall);
    k.box([0, (door - DECK + H) / 2, 0.3], [5, H - (door - DECK), 0.6], wall);
    /* One lit window upstairs: the one human in charge. */
    k.fx(FX.lamp, -1).box([3.3, 5.2, 0.62], [1.4, 1.2, 0.1], P.accent).fx();
    k.box([3.3, 5.2, 0.6], [1.8, 1.6, 0.08], dark);
    k.box([-3.3, 5.2, 0.62], [1.4, 1.2, 0.08], dark);
    /* The shop sign over the door, and an awning. */
    k.box([0, door - DECK + 1.0, 0.75], [3.6, 1.2, 0.2], INK, { front: { kind: FX.sign, param: c(4) - 0.03, color: CREAM } });
    k.box([0, door - DECK + 0.2, 1.1], [5.6, 0.2, 1.2], trim);
    /* The roof, with a chimney, hangs off the back of this wall. */
    k.box([0, H + 0.15, (back - front) / 2 + 0.6], [x1 - x0 + 1, 0.4, front - back + 1.4], dark);
    k.box([-3, H + 1.1, -4.6], [0.9, 1.8, 0.9], wall);
    /* Robot one keeps watch from the roof with a spyglass. */
    robot(k, 2.2, H + 0.35, -1.2, 0.5, 0.1, trim, dark, P.accent, () => k.box([0.3, 1.5, 0.6], [0.16, 0.16, 0.8], dark));
    /* Robot two is up a ladder, changing the sign. */
    k.beam([4.2, 0, 2.2], [3.2, door - DECK + 0.4, 0.95], 0.14, trim);
    k.beam([4.9, 0, 2.2], [3.9, door - DECK + 0.4, 0.95], 0.14, trim);
    robot(k, 3.6, 2.2, 1.6, -0.5, 0.55, trim, dark, P.accent);
  });
  card(k, 0, DECK, back - 0.6, 0, rise + 0.004, 9, () => {
    k.box([(x0 - 2.5) / 2, H / 2, 0.3], [-2.5 - x0, H, 0.6], wall);
    k.box([(x1 + 2.5) / 2, H / 2, 0.3], [x1 - 2.5, H, 0.6], wall);
    k.box([0, (door - DECK + H) / 2, 0.3], [5, H - (door - DECK), 0.6], wall);
  }, FOLD * 0.95);
  for (const [x, yaw] of [[x0 - 0.6, Math.PI / 2], [x1 + 0.6, -Math.PI / 2]] as const) {
    card(k, x, DECK, (front + back) / 2, yaw, rise + 0.002, 9, () => {
      k.box([0, H / 2, 0.3], [front - back, H, 0.6], wall);
    }, FOLD * 0.96);
  }
  /* Robot three moves boxes out front. */
  const crate = tint(P.horizon, CREAM, 0.6);
  for (const [x, y, z] of [[5.6, 0.5, -6], [6.8, 0.5, -6.4], [6.1, 1.5, -6.2], [5.8, 0.5, -7.6]] as const) k.box([x, DECK + y, z], [1, 1, 1], crate, { yaw: x });
  robot(k, 4.2, DECK, -5.4, 0.9, 0.8, trim, dark, P.accent, () => k.box([0, 1.0, 0.6], [0.8, 0.8, 0.6], crate));
}

/* ---------- Integrations: a patch bay with fifteen sockets ---------- */

function wired(k: Kit) {
  const S = site(5);
  const P = stops[5]!;
  const dark = tint(P.deep, P.horizon, 0.3);
  const metal = tint(P.top, P.horizon, 0.45);
  const live = tint(P.horizon, P.accent, 0.7);
  const { half, low, high, signOut, signUp, signSize } = SOCKET;
  for (let i = 0; i < RINGS; i++) {
    const s = socket(i);
    const F = railSite(s.u);
    k.to(F.m);
    pile(k, 0, 0, low - 0.1, F.yw, 0.3, dark);
    /* Two jaws close around the rail. They light when the cable is in. */
    for (const side of [-1, 1]) {
      k.hinge([0, low, 0], [0, 0, 1], -side * Math.PI * 0.5, s.rise + (side > 0 ? 0 : 0.002), 9).fx(FX.lamp, s.plug + 0.004);
      k.box([side * (half / 2 + 0.06), low, 0], [half + 0.12, 0.24, 0.24], live);
      k.box([side * half, (low + high) / 2, 0], [0.24, high - low + 0.24, 0.24], live);
      k.box([side * (half / 2 + 0.06), high, 0], [half + 0.12, 0.24, 0.24], live);
      k.fx();
      if (side === s.sign) {
        /* The service's sign is fixed to this jaw. */
        k.box([side * ((half + signOut) / 2), signUp, 0], [signOut - half, 0.14, 0.14], metal);
        k.box([side * signOut, signUp, 0.06], [signSize + 0.16, signSize + 0.16, 0.12], INK);
      }
    }
    k.still();
    /* The cable waits on its own post and snaps across as the marble passes. */
    const cx = -s.sign * 2.75;
    pile(k, cx, 0, 0.5, F.yw, 0.22, dark);
    k.hinge([cx, 0.5, 0], [0, 0, 1], s.sign * 1.9, s.plug, 9);
    k.box([cx + s.sign * 0.5, 0.5, 0], [1.0, 0.16, 0.16], P.accent);
    k.box([cx + s.sign * 1.0, 0.5, 0], [0.34, 0.4, 0.4], P.accent);
    k.still();
    k.beam([cx, 0.3, 0], [cx - s.sign * 1.6, F.yw, -0.6], 0.12, metal);
  }
  /* The rack the cables come from, with one light for each cable that is in. */
  k.to(S.m);
  const yaw = -0.5;
  card(k, 7.2, S.yw + 0.2, -9, yaw, c(5) - 0.08, S.uz(-9) + 0.05, () => {
    const base = -(S.yw + 0.2);
    for (const x of [-1, 1]) k.box([x, (base - 0.6) / 2, 0.5], [0.3, base - 0.6, 0.3], dark);
    k.box([0, base + 1.4, 0.5], [3.2, 4.2, 1], metal);
    k.box([0, base + 3.65, 0.5], [3.5, 0.3, 1.3], dark);
    for (let i = 0; i < RINGS; i++) {
      k.fx(FX.lamp, socket(i).plug + 0.004).box([-1 + (i % 5) * 0.5, base + 2.7 - Math.floor(i / 5) * 0.7, 1.02], [0.3, 0.36, 0.06], P.accent).fx();
    }
    k.box([0, base + 0.1, 1.02], [2.4, 0.9, 0.06], dark);
  });
  k.foam(7.2, -9, 3.6, 2, S.yw, yaw);
}

/* ---------- King & Company: the gate at the end of the level ---------- */

function kc(k: Kit) {
  const S = site(6);
  const P = stops[6]!;
  const navy = tint(P.top, P.horizon, 0.16);
  const stone = tint(P.top, P.horizon, 0.3);
  const gold = P.horizon;
  const dark = tint(P.deep, P.top, 0.5);
  k.to(S.m);
  const z = -18;
  /* A stone step out of the water. */
  k.box([0, (DECK + S.yw) / 2 - 0.3, z], [13, DECK - S.yw + 0.6, 7], stone);
  k.box([0, S.yw + 0.5, z], [16, 1.6, 10], navy);
  k.foam(0, z, 17.4, 11.4, S.yw);
  /* The gate: two pillars, a checkered beam, a banner, and one gold light on top. */
  card(k, 0, DECK, z - 0.8, 0, c(6) - 0.075, 9, () => {
    for (const x of [-4, 4]) {
      k.box([x, 3.6, 0.8], [1.3, 7.2, 1.3], navy);
      k.box([x, 0.4, 0.8], [1.9, 0.8, 1.9], gold);
      k.box([x, 7.4, 0.8], [1.7, 0.4, 1.7], gold);
    }
    for (let i = 0; i < 12; i++) k.box([-4.4 + i * 0.8, 8.1, 0.8], [0.8, 1, 1.4], i % 2 ? gold : navy);
    k.box([0, 8.8, 0.8], [10.4, 0.4, 1.7], gold);
    k.box([0, 9.3, 0.8], [4.4, 0.6, 1.3], navy);
    k.fx(FX.lamp, c(6) - 0.03).box([0, 10.5, 0.8], [1.2, 1.2, 1.2], P.accent, { rot: [0, 0, Math.PI / 4] }).fx();
    /* The banner hangs under the beam. */
    k.box([0, 6.1, 0.8], [4.6, 2.9, 0.16], navy);
    k.box([0, 6.1, 0.9], [3.9, 2.2, 0.06], gold);
    k.box([0, 6.1, 0.94], [3.2, 1.5, 0.06], navy);
  }, FOLD * 0.97);
  /* Pennants line the way in. They stay up, so the gate has something to rise behind. */
  [[-5.4, -5], [5.2, -8], [-5.4, -12], [5.2, -1]].forEach(([x, pz], i) => {
    k.still().fx();
    pile(k, x!, pz!, 4.6, S.yw, 0.16, dark);
    k.wave([0, 0, 1]);
    for (let j = 0; j < 5; j++) k.fx(FX.flag, i * 1.7).box([x! + 0.2 + j * 0.3, 4.1 - j * 0.07, pz!], [0.3, 0.9 - j * 0.14, 0.08], j % 2 ? gold : P.accent, { uv: [(j + 1) / 5, 0] });
    k.still().fx();
  });
}

/* ---------- Contact: the end of the line ---------- */

function end(k: Kit) {
  const S = site(7);
  const P = stops[7]!;
  const wood = tint(P.deep, P.horizon, 0.42);
  const dark = tint(P.deep, P.horizon, 0.2);
  k.to(S.m);
  k.fx(FX.planks, 13).box([1.5, DECK - 0.2, -3], [10, 0.4, 26], wood).fx();
  for (let z = 9; z >= -15; z -= 6) for (const x of [-3.1, 6.1]) pile(k, x, z, DECK - 0.3, S.yw, 0.4, dark);
  /* The buffer stop. */
  card(k, 0, DECK, -1.9, 0, c(7) - 0.06, 9, () => {
    for (const x of [-0.75, 0.75]) k.box([x, 0.8, 0.2], [0.3, 1.6, 0.4], dark);
    k.box([0, 1.25, 0.45], [2.4, 0.5, 0.3], P.horizon);
    for (const x of [-0.8, 0, 0.8]) k.box([x, 1.25, 0.47], [0.3, 0.5, 0.3], CREAM);
  });
  /* One lamp, lit. */
  card(k, 5.2, DECK, -4.6, 0, c(7) - 0.066, 9, () => {
    k.box([0, 2.9, 0.1], [0.22, 5.8, 0.22], dark);
    k.box([-0.6, 5.7, 0.1], [1.4, 0.18, 0.18], dark);
    k.fx(FX.lamp, c(7) - 0.04).box([-1.2, 5.3, 0.1], [0.6, 0.7, 0.6], P.accent).fx();
  });
  /* The sign. */
  signboard(k, boards.github, c(7) - 0.03, dark);
  /* A bench and a boat. */
  k.box([-2.2, DECK + 0.45, -8], [0.7, 0.14, 2.4], dark);
  for (const z of [-7.1, -8.9]) k.box([-2.2, DECK + 0.22, z], [0.6, 0.44, 0.14], dark);
  boat(k, 10.5, -6, S.yw, 1.4, wood, CREAM, 0.2);
}

/** Foam around every post that holds the rail up. */
function posts(k: Kit) {
  k.to(new Matrix4());
  for (const p of railPosts()) {
    k.foam(p.x, p.z, 1.1, 1.1, p.water - 0.05);
  }
}

export type Place = { name: string; geometry: BufferGeometry; boxes: number };

export function build(): { places: Place[]; lamp: Vector3; floe: Vector3 } {
  const make = (name: string, ...fns: ((k: Kit) => void)[]): Place => {
    const k = new Kit();
    for (const fn of fns) fn(k);
    return { name, geometry: k.build(), boxes: k.count };
  };
  const places = [make("start", intro, posts), make("cinch", cinch), make("metaortho", metaortho), make("agents", agents), make("glacwell", glacwell), make("integrations", wired), make("king-company", kc), make("contact", end)];
  const floe = site(4).at(0.8, 0, -10);
  return { places, lamp: new Vector3(lamp(0).on, lamp(1).on - lamp(0).on, 0), floe: new Vector3(floe.x, floe.z, 17) };
}
