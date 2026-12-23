import * as THREE from "three";
import { along, stops, WATER } from "@/lib/ride";
import { BRICK, Build, dice, FLAT, frame, GLASS, ICE, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { archwall, bulbs, crate, CREAM, deck, drum, G, HALF, INK, lantern, pane, plane, rod, WARM, type Look, type Plane } from "../parts";

/**
 * Glacwell: an online store on an ice floe that runs itself. Three robots do the
 * three jobs the agents do. One keeps watch over the market from a balcony, one
 * swaps the tiles on the ad board, one packs orders. One lit window is the one
 * human in charge, and every other window is dark or frosted.
 */
export function glacwell(solid: Build, glow: Build, planes: Record<string, Plane>) {
  const c = stops[4]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(4, d), out, lift, turn);
  const ice = mix(c.horizon, c.accent, 0.78);
  const blue = mix(c.horizon, c.accent, 0.35);
  const deepice = mix(c.horizon, c.top, 0.35);
  const dark = mix(c.deep, c.top, 0.5);
  const pale = mix(c.accent, CREAM, 0.45);
  const snow = mix(c.accent, "#ffffff", 0.6);
  const metal = mix(c.deep, INK, 0.4);
  const steel = mix(c.top, c.horizon, 0.55);
  const timber = mix(c.top, c.horizon, 0.3);
  const wall = mix(c.top, c.horizon, 0.42);
  const card = mix(c.top, c.horizon, 0.6);
  const frost = mix(c.top, c.horizon, 0.5);
  const L: Look = { wall, pier: mix(wall, CREAM, 0.15), stone: pale, dark, metal };
  const wares = [CREAM, blue, pale, card, mix(CREAM, c.horizon, 0.3)];

  /* The floe is broken across its length into plates. Each lies level, a little lower than the one before it, as the rail loses height. The shop stands on one long plate of its own. */
  const MID = 32;
  const plates: [number, number, number, number][] = [
    [3, 7, 7, 6], [7, 11, 12, 10], [11, 15.5, 16, 14], [15.5, 20.5, 18.5, 16.5], [20.5, 25.4, 19.5, 18], [25.4, 38.6, 19, 18.5],
    [38.6, 42.6, 18.5, 17], [42.6, 46.6, 17.5, 15], [46.6, 50.6, 15, 11.5], [50.6, 54.2, 12, 10.5], [54.2, 56.7, 9, 7],
  ];
  const middle = (p: [number, number, number, number]) => (p[0] === 25.4 ? MID + 2 : (p[0] + p[1]) / 2);
  const heights = plates.map((p) => at(middle(p), 0, G).o.y);
  /** A patch standing on the ice, d units past the stop. */
  const on = (d: number, out: number, turn = 0): Frame => {
    let i = plates.findIndex((p) => d < p[1]);
    if (i < 0) i = plates.length - 1;
    const f = at(d, out, 0, turn);
    f.o.y = heights[i]!;
    return f;
  };
  /** The same, measured from the middle of the shop. */
  const yard = (x: number, z: number, turn = 0) => on(MID + z, x, turn);
  /** A patch floating on the water. */
  const sea = (d: number, out: number, turn = 0): Frame => {
    const f = at(d, out, 0, turn);
    f.o.y = WATER;
    return f;
  };
  /** A block of ice thrown up at an angle. */
  const shard = (f: Frame, x: number, y: number, z: number, w: number, h: number, l: number, a: number, b: number, tone: string, cap = false) => {
    const S = ramp(tilt(f, x, y, z, a), 0, 0, 0, b);
    solid.box(S, 0, 0, 0, w, h, l, tone, ICE);
    if (cap) solid.box(S, 0, h / 2 + 0.05, 0, w * 0.9, 0.12, l * 0.9, snow, FLAT);
  };

  const cut = dice(77);
  plates.forEach((p, i) => {
    const [a, b, left, right] = p;
    const F = at((a + b) / 2);
    F.o.y = heights[i]!;
    /* The last plates are laid as several blocks side by side, so none of them reaches past this place's ground. */
    const n = i > 6 ? 4 : 1;
    for (let k = 0; k < n; k++) solid.pile(F, -left + ((k + 0.5) * (left + right)) / n, 0, (left + right) / n + (n > 1 ? 0.01 : 0), b - a + 0.02 - (k % 2) * 0.01, 0, mix(blue, ice, 0.72 + (i % 3) * 0.14), ICE);
    /* The sides are not cut straight. Blocks of every size have broken off and frozen on again, and slabs have split from their faces. */
    for (const s of [-1, 1]) {
      const e = s < 0 ? left : right;
      for (let z = a; z < b - 0.3; ) {
        const l = Math.min(0.8 + cut() ** 2 * 2.2, b - z);
        const w = 1.2 + cut() * 2.8;
        const drop = 0.2 + cut() ** 2 * 1.9;
        const E1 = on(Math.min(z + l / 2, 55.6), s * (e + cut() * 0.5), (cut() - 0.5) * 0.6);
        solid.pile(E1, 0, 0, w, l + 0.3 + cut() * 0.4, -drop, mix(blue, ice, cut()), ICE);
        const face = s * (w / 2);
        /* Slabs that lean on the face, each its own height, so no face is one flat wall. */
        for (let k = 0; k < 3; k++) {
          const h = 0.7 + cut() * 2.6;
          const y = -drop - 0.3 - h / 2 - cut() * 3.4;
          solid.box(tilt(E1, face + s * 0.08, y, (cut() - 0.5) * l, s * (cut() - 0.3) * 0.16), 0, 0, 0, 0.3 + cut() * 0.7, h, l * (0.3 + cut() * 0.5), mix(blue, cut() < 0.4 ? snow : deepice, cut() * 0.5), ICE);
        }
        /* A lower ledge, on some blocks only, with snow lying on it. */
        if (cut() < 0.75) {
          const E2 = on(Math.min(z + l / 2, 55.6), s * (e + 1.4 + cut() * 1.4), cut() * 1.4);
          const low = -drop - 1 - cut() * 5;
          const u = 0.9 + cut() * 1.9;
          solid.pile(E2, 0, 0, u, 0.9 + cut() * 1.9, low, mix(deepice, blue, 0.4 + cut() * 0.6), ICE);
          if (cut() < 0.5) solid.box(E2, 0.04, low + 0.05, -0.05, u * 0.8, 0.12, 0.8, snow, FLAT);
        }
        /* Icicles hang in a clump from part of the edge, long in the middle of it and short at its ends. Many blocks have none. */
        const many = cut() < 0.5 ? 0 : 2 + Math.floor(cut() * 6);
        let x = (cut() - 0.9) * l * 0.5;
        const long = 0.4 + cut() * 1.5;
        for (let k = 0; k < many && x < l * 0.55; k++) {
          const h = long * (0.25 + 0.75 * Math.sin(((k + 0.6) / many) * Math.PI)) * (0.6 + cut() * 0.5);
          const t = 0.06 + cut() * 0.09;
          solid.box(E1, face + s * 0.03, -drop - h / 2 - 0.02, x, t, h, t, snow, FLAT);
          if (h > 0.6) solid.box(E1, face + s * 0.03, -drop - h - 0.14, x, t * 0.5, 0.3, t * 0.5, snow, FLAT);
          x += 0.1 + cut() * 0.34;
        }
        z += l;
      }
    }
  });
  /* Cracks run over the ice. Each is a thin dark line that wanders. */
  const crack = (d: number, out: number, way: number, n: number, seed: number) => {
    const r = dice(seed);
    let x = out;
    let z = d;
    let dir = way;
    for (let k = 0; k < n; k++) {
      const l = 0.7 + r() * 1.1;
      dir += (r() - 0.5) * 1.1;
      const nx = x + Math.sin(dir) * l;
      const nz = z + Math.cos(dir) * l;
      const w = 0.1 * Math.sin(((k + 0.6) / n) * 3) + 0.02;
      solid.box(on((z + nz) / 2, (x + nx) / 2, dir), 0, 0.004, 0, w, 0.016 + (k % 2) * 0.004, l + 0.08, deepice, FLAT);
      x = nx;
      z = nz;
    }
  };
  crack(8, 3.2, 1, 9, 5);
  crack(12, -4, -1.2, 11, 6);
  crack(20, -9, -0.6, 8, 7);
  crack(13, 7.4, 2.7, 6, 8);
  crack(40, 4, 0.9, 10, 9);
  crack(41, -5, -0.7, 12, 10);
  crack(48, 2.9, 0.5, 6, 11);
  crack(48, -8, 2.2, 8, 12);

  /* Pressure ridges: where two plates were pushed together, slabs of ice stand on end in a line. */
  const ridge = (d0: number, o0: number, d1: number, o1: number, n: number, size: number, seed: number) => {
    const r = dice(seed);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const swell = 0.55 + 0.6 * Math.sin(t * Math.PI);
      const f = on(d0 + (d1 - d0) * t + (r() - 0.5) * size, o0 + (o1 - o0) * t + (r() - 0.5) * size, r() * 6.2);
      const w = size * (0.7 + r() * 0.8) * swell;
      const l = size * (0.7 + r()) * swell;
      shard(f, 0, l * 0.22, 0, w, 0.24 + r() * 0.3, l, (r() - 0.5) * 1.1, 0.4 + r() * 0.7, mix(blue, ice, r()), r() < 0.35);
      for (let j = 0; j < 2; j++) shard(f, (r() - 0.5) * size * 1.6, 0.1, (r() - 0.5) * size * 1.6, 0.4 + r() * 0.5, 0.3 + r() * 0.3, 0.4 + r() * 0.5, r(), r(), mix(blue, snow, r()));
    }
  };
  ridge(6.4, 9.8, 23, 18.6, 15, 1.5, 21);
  ridge(8, -10.5, 22, -17.4, 16, 1.7, 22);
  ridge(26, 17, 39, 16.4, 13, 1.6, 23);
  ridge(25, -18, 40, -17, 15, 1.8, 24);
  ridge(41, -17.6, 56, -10.8, 17, 1.4, 25);
  ridge(41.5, 13.8, 47, 12.6, 7, 1.2, 26);
  ridge(55.8, -4.6, 55.4, -8, 6, 1.1, 28);
  /* The far edge is broken too: blocks have split off it and settled a little lower. */
  for (let k = 0; k < 13; k++) {
    const x = -8.4 + k * 1.3;
    const E1 = on(55.8, x, (cut() - 0.5) * 0.9);
    solid.pile(E1, 0, 0.2 + cut() * 0.7, 1.3 + cut() * 1.4, 1.4 + cut() * 1.6, -0.12 - cut() * 0.7, mix(blue, ice, cut()), ICE);
    if (k % 2) solid.pile(on(55.8, x, cut() - 0.5), 0, 1 + cut() * 0.5, 1.4 + cut() * 1.6, 1.8 + cut(), -1.6 - cut() * 3, mix(deepice, blue, 0.4 + cut() * 0.6), ICE);
  }

  /* Icebergs: broken blocks piled on each other, each leaning its own way, with snow lying on the ledges. */
  const berg = (d: number, out: number, w: number, top: number, tone: string, seed: number) => {
    const r = dice(seed);
    const f = sea(d, out, r());
    const h = at(d).o.y + G + top - WATER;
    const n = 6;
    for (let k = 0; k < n; k++) {
      const s = w * (1 - k * 0.13);
      const S = sub(f, (r() - 0.5) * w * 0.12, 0, (r() - 0.5) * w * 0.12, r() * 3);
      shard(S, 0, h * 0.1 * (k + 0.3), 0, s, h * 0.2, s * (0.75 + r() * 0.4), (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, mix(tone, snow, 0.08 * k), k > 1);
    }
    /* Smaller pieces lie against the big ones all the way round, so the foot of it is rubble and not a few slabs. */
    for (let k = 0; k < 16; k++) {
      const S = sub(f, 0, 0, 0, k * 0.39 + r() * 0.3);
      const tall = h * (0.12 + r() * 0.3);
      const thick = w * (0.07 + r() * 0.11);
      shard(S, w * (0.46 + r() * 0.1), tall / 2 - 0.5, 0, thick, tall, thick * (0.8 + r()), (r() - 0.2) * 0.7, (r() - 0.5) * 0.5, mix(tone, r() < 0.5 ? snow : deepice, r() * 0.4), k % 3 === 0);
    }
    /* Tall splinters lean in on each other to make the peak, and shorter ones stand round the foot. */
    for (let k = 0; k < 24; k++) {
      const high = k < 11;
      const S = sub(f, 0, 0, 0, k * 2.4 + r() * 0.6);
      const off = high ? 0.03 + k * 0.024 : 0.36 + r() * 0.12;
      const tall = h * (high ? 1 - k * 0.045 - r() * 0.12 : 0.22 + r() * 0.36);
      const thick = w * (high ? 0.15 + r() * 0.1 : 0.16 + r() * 0.18);
      const [a, b] = [high ? 0.06 + r() * 0.24 : (r() - 0.3) * 0.6, (r() - 0.5) * 0.4];
      const tone2 = mix(tone, r() < 0.6 ? snow : deepice, r() * 0.35);
      if (!high) shard(S, w * off, tall / 2 - 0.8, 0, thick, tall, thick * (0.7 + r() * 0.8), a, b, tone2, r() < 0.6);
      /* A splinter narrows twice on its way up. */
      else for (const [t, u] of [[0.8, 1], [0.92, 0.72], [1, 0.46]] as const) shard(S, w * off - Math.sin(a) * tall * (t - 0.76) * 0.5, (tall * t) / 2 - 0.8, 0, thick * u, tall * t, thick * u * 1.1, a, b, tone2);
    }
  };
  berg(6, -21.6, 8.6, 7, blue, 9);
  berg(20, -22.3, 8.8, 9, mix(blue, c.accent, 0.4), 3);
  berg(38, -22.6, 8.6, 7.5, blue, 14);
  berg(13, 23.6, 7.6, 5, c.accent, 13);
  berg(32, 22.9, 8.2, 8.5, mix(blue, c.accent, 0.5), 11);
  berg(52, -18, 5.4, 3, c.accent, 15);

  /* Smaller floes that have broken off and are drifting away, each with a lip of snow. */
  const drift = dice(51);
  for (let k = 0; k < 46; k++) {
    const s = k % 2 ? 1 : -1;
    const d = -2 + drift() * 57;
    const out = s * (d > 50 || d < 6 ? 6 + drift() * 20 : 21.5 + drift() * 7);
    const w = 1 + drift() * 3;
    const f = sea(d, out, drift() * 3);
    const y = 0.06 + drift() * 0.2;
    solid.box(f, 0, y, 0, w, 0.8, w * (0.7 + drift() * 0.6), mix(blue, ice, drift()), ICE);
    solid.box(f, 0.05, y + 0.45, 0.05, w * 0.8, 0.12, w * 0.6, snow, FLAT);
  }

  /** Snow blown up against a wall. The patch is at the foot of the wall with z going into it. */
  const bank = (F: Frame, x0: number, x1: number, deep: number, seed: number) => {
    const r = dice(seed);
    for (let x = x0; x < x1; ) {
      const w = Math.min(0.7 + r() * 0.8, x1 - x + 0.1);
      const k = deep * (0.6 + r() * 0.7);
      solid.box(ramp(F, x + w / 2, k * 0.12, -k * 0.5, -0.42 - r() * 0.2), 0, 0, 0, w + 0.14, k * 0.4, k * 1.3, snow, FLAT);
      x += w;
    }
  };
  /** Icicles along an edge, each one a thick root and a thin tip. */
  const icicles = (F: Frame, x0: number, x1: number, y: number, z: number, long: number, seed: number) => {
    const r = dice(seed);
    for (let x = x0; x <= x1; x += 0.17 + r() * 0.13) {
      const l = (0.12 + r() ** 2) * long;
      solid.box(F, x, y - l / 2, z, 0.07, l, 0.07, snow, FLAT);
      if (l > 0.25) solid.box(F, x, y - l * 1.2, z, 0.035, l * 0.45, 0.035, ice, FLAT);
    }
  };
  /** Clapboards: long boards, each lapped over the one below. `from` says how far out from the middle a board has to start at a height, and `to` where it ends. */
  const clap = (F: Frame, y0: number, y1: number, from: (y: number) => number, to: (y: number) => number, seed: number) => {
    const r = dice(seed);
    const h = 0.32;
    for (let y = y0 + h / 2; y < y1; y += h) {
      const a = from(y);
      const b = to(y);
      if (b - a < 0.15) continue;
      for (const s of a > 0 ? [-1, 1] : [0]) {
        const [p, q] = s ? [s < 0 ? -b : a, s < 0 ? -a : b] : [-b, b];
        const joint = p + (q - p) * (0.25 + r() * 0.5);
        for (const [u, v] of [[p, joint], [joint, q]] as const) solid.box(ramp(F, (u + v) / 2, y, -0.045, 0.13), 0, 0, 0, v - u - 0.012, h + 0.02, 0.045, mix(wall, r() < 0.5 ? c.top : c.accent, r() * 0.13));
      }
    }
  };
  /** A window that sticks out from the wall, with the stock on its shelves showing against frosted light. */
  const stock = (P: Frame, w: number, h: number, seed: number) => {
    const r = dice(seed);
    glow.box(P, 0, h / 2, -0.08, w, h, 0.04, frost, FLAT);
    for (const s of [-1, 1]) solid.box(P, s * (w / 2 + 0.05), h / 2, -0.3, 0.1, h + 0.1, 0.56, timber);
    solid.box(P, 0, -0.07, -0.32, w + 0.36, 0.14, 0.68, L.pier);
    solid.box(P, 0, h + 0.08, -0.32, w + 0.36, 0.16, 0.68, timber);
    solid.box(P, 0, h + 0.22, -0.32, w + 0.3, 0.14, 0.64, snow, FLAT);
    for (const s of [-1, 1]) solid.box(P, s * (w / 2 - 0.2), -0.3, -0.2, 0.12, 0.34, 0.36, timber);
    const rows = Math.round(h / 0.62);
    for (let k = 0; k < rows; k++) {
      const y = (k * h) / rows;
      if (k) solid.box(P, 0, y, -0.26, w, 0.05, 0.3, timber);
      for (let x = -w / 2 + 0.05; x < w / 2 - 0.25; ) {
        const pw = 0.16 + r() * 0.26;
        const ph = 0.16 + r() * (h / rows - 0.3);
        if (r() < 0.84 && x + pw < w / 2) {
          const tone = wares[Math.floor(r() * 5)]!;
          solid.box(P, x + pw / 2, y + 0.03 + ph / 2, -0.27, pw, ph, 0.22, tone);
          if (r() < 0.6) solid.box(P, x + pw / 2, y + 0.03 + ph / 2, -0.385, 0.05, ph, 0.01, dark, FLAT);
        }
        x += pw + 0.05;
      }
    }
    /* The bars of the window, and frost grown in from its corners. */
    const n = Math.max(2, Math.round(w / 0.7));
    for (let k = 1; k < n; k++) solid.box(P, -w / 2 + (k * w) / n, h / 2, -0.55, 0.05, h, 0.05, metal, FLAT);
    for (const y of [0.33, 0.66]) solid.box(P, 0, h * y, -0.55, w, 0.05, 0.05, metal, FLAT);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) solid.box(P, s * (w / 2 - 0.1 - k * 0.13), 0.12 - k * 0.03, -0.52, 0.14, 0.24 - k * 0.07, 0.02, snow, FLAT);
  };
  /** A slatted shutter folded back against the wall. */
  const shutter = (P: Frame, x: number, w: number, h: number) => {
    solid.box(P, x, h / 2, -0.04, w, h, 0.06, timber);
    for (const s of [-1, 1]) solid.box(P, x + s * (w / 2 - 0.035), h / 2, -0.085, 0.07, h, 0.05, dark, FLAT);
    for (const y of [0.04, h / 2, h - 0.04]) solid.box(P, x, y, -0.085, w, 0.08, 0.05, dark, FLAT);
    for (let y = 0.17; y < h - 0.1; y += 0.13) if (Math.abs(y - h / 2) > 0.09) solid.box(ramp(P, x, y, -0.08, -0.5), 0, 0, 0, w - 0.14, 0.02, 0.08, card, FLAT);
  };

  /* The shop. The arch the rail comes in by is 7.8 wide and 6.6 tall, and the one it leaves by is 9.2 wide and 7 tall, so the camera has room all round. */
  const f = yard(0, 0);
  const [W, H, D, T, R, SP] = [15, 9.4, 12, 0.5, 3.9, 2.7];
  const rise = 3.3;
  const front = sub(f, 0, 0, -D / 2);
  const rear = sub(f, 0, 0, D / 2, Math.PI);
  const [R2, SP2] = [4.6, 2.4];
  const hole = (r: number, sp: number) => (y: number) => (y > sp + r + 0.4 ? 0 : y < sp ? r + 0.5 : Math.sqrt(Math.max(0, (r + 0.45) ** 2 - (y - sp) ** 2)));
  const gable = (y: number) => (y < H ? W / 2 - 0.14 : (W / 2) * (1 - (y - H) / rise) - 0.1);
  for (const z of [-1, 1]) {
    archwall(solid, f, z * (D / 2 - T / 2), W, H, T, z < 0 ? R : R2, z < 0 ? SP : SP2, wall, PLANK);
    for (let k = 0; k < 11; k++) solid.box(f, 0, H + ((k + 0.5) * rise) / 11, z * (D / 2 - T / 2), W * (1 - (k + 0.5) / 11), rise / 11 + 0.01, T, wall, PLANK);
  }
  /** The arch itself, in small cut stones: two rings of wedges with a keystone through both, on piers laid course by course. The camera passes close to these, so no stone is bigger than a hand can carry. */
  const stones = (F: Frame, r: number, sp: number, seed: number) => {
    const q = dice(seed);
    const shade = () => mix(snow, blue, 0.04 + q() ** 2 * 0.42);
    for (const [r0, t, n, z0, z1] of [[r - 0.02, 0.34, 25, -0.37, 0.63], [r + 0.31, 0.38, 21, -0.3, 0.56]] as const) {
      const rm = r0 + t / 2;
      for (let i = 0; i < n; i++) {
        if (i === (n - 1) / 2) continue;
        const phi = ((i + 0.5) / n) * Math.PI;
        const S = tilt(F, rm * Math.cos(phi), sp + rm * Math.sin(phi), 0, phi - HALF);
        /* Each wedge is two stones deep, and the joint between them steps back and forth. */
        const at = z0 + (z1 - z0) * (i % 2 ? 0.36 : 0.62);
        for (const [a, b] of [[z0 - q() * 0.05, at - 0.01], [at + 0.01, z1]] as const) solid.box(S, 0, 0, (a + b) / 2, (Math.PI * (rm + 0.1)) / n - 0.012, t - 0.015, b - a, shade());
      }
    }
    solid.box(F, 0, sp + r + 0.13, 0.1, 0.56, 0.42, 1.14, CREAM);
    solid.box(F, 0, sp + r + 0.54, 0.09, 0.7, 0.42, 1.2, CREAM);
    solid.box(F, 0, sp + r + 0.53, -0.53, 0.44, 0.26, 0.05, pale);
    const rows = Math.round(sp / 0.225);
    const h = sp / rows;
    for (const s of [-1, 1]) {
      /* The mortar, a little behind the faces of the stones. */
      solid.box(F, s * (r + 0.35), sp / 2, 0.13, 0.62, sp, 0.92, mix(dark, blue, 0.6), FLAT);
      for (let k = 0; k < rows; k++) {
        const y = (k + 0.5) * h;
        const wide = k % 2 ? 0.72 : 0.62;
        const at = -0.37 + (k % 2 ? 0.44 : 0.26) + (q() - 0.5) * 0.08;
        const next = k % 2 ? 0.4 : 0.24;
        for (const [z0, z1] of [[-0.37 - q() * 0.03, at], [at + 0.018, next], [next + 0.018, 0.63]] as const) solid.box(F, s * (r + wide / 2 - 0.02), y, (z0 + z1) / 2, wide + q() * 0.03, h - 0.02, z1 - z0, shade());
      }
      /* The molding the arch springs from is three thin steps, with snow on what sticks out. */
      for (const [y, d, l, tone] of [[-0.12, 0.05, 0.08, pale], [-0.03, 0.1, 0.09, CREAM], [0.055, 0.15, 0.06, pale]] as const) solid.box(F, s * (r + 0.36), sp + y, 0.13, 0.72 + d * 2, l, 1 + d * 2, tone);
      solid.box(F, s * (r + 0.78), sp + 0.12, -0.34, 0.22, 0.09, 0.3, snow, FLAT);
      /* And a footing in two steps. */
      solid.box(F, s * (r + 0.38), 0.17, 0.11, 0.94, 0.34, 1.16, mix(dark, blue, 0.45));
      solid.box(F, s * (r + 0.37), 0.39, 0.12, 0.84, 0.1, 1.08, mix(blue, pale, 0.4));
    }
  };
  for (const [F, seed, r, sp] of [[front, 61, R, SP], [rear, 67, R2, SP2]] as const) {
    clap(F, 0.5, H + rise - 0.3, hole(r, sp), gable, seed);
    stones(F, r, sp, seed);
    /* A stone footing, a corner post each side in two steps, and a beam under the gable. */
    for (const s of [-1, 1]) {
      solid.box(F, s * (W / 4 + r / 2 + 0.3), 0.2, -0.1, W / 2 - r - 0.6, 0.62, 0.3, mix(dark, blue, 0.3), STONE);
      solid.box(F, s * (W / 2 - 0.12), H / 2, -0.02, 0.42, H, 0.36, timber);
      solid.box(F, s * (W / 2 - 0.12), 0.75, -0.04, 0.56, 0.5, 0.44, dark);
      solid.box(F, s * (W / 2 - 0.12), H - 0.5, -0.04, 0.56, 0.3, 0.44, dark);
    }
    solid.box(F, 0, H + 0.02, -0.12, W + 0.1, 0.3, 0.22, timber);
    for (let x = -7.2; x < 7.3; x += 0.48) solid.box(F, x, H - 0.22, -0.16, 0.2, 0.2, 0.12, timber);
    icicles(F, -7.3, 7.3, H - 0.14, -0.27, 0.42, seed + 3);
  }
  for (const s of [-1, 1]) {
    solid.box(f, s * (W / 2 - T / 2), H / 2, 0, T, H, D - 0.02, wall, PLANK);
    const F = sub(f, (s * W) / 2, 0, 0, -s * HALF);
    clap(F, 0.5, H - 0.1, () => 0, () => D / 2 - 0.12, 70 + s);
    solid.box(F, 0, 0.2, -0.1, D, 0.62, 0.3, mix(dark, blue, 0.3), STONE);
    if (s < 0) {
      /* The long side away from the wing has two shop windows below and three dark ones above. */
      for (const x of [-3, 3]) stock(sub(F, x, 1.4, -0.09), 2.6, 2.2, 80 + x);
      for (const x of [-3.6, 0, 3.6]) {
        const P = sub(F, x, 5.7, -0.1);
        pane(solid, glow, P, 1.2, 1.7, false, 20 + x, L, false);
        for (const e of [-1, 1]) shutter(P, e * 0.96, 0.5, 1.7);
      }
      bank(F, -5.8, 5.8, 1.3, 33);
    }
  }
  bank(front, -7.4, -4.8, 0.8, 34);
  bank(rear, -7.4, -5.5, 1.2, 35);
  bank(rear, 5.5, 7.4, 1.2, 36);
  for (const s of [-1, 1]) {
    const P = sub(rear, s * 6.12, 5.2, -0.1);
    pane(solid, glow, P, 1.1, 1.7, false, 40 + s, L, false);
    for (const e of [-1, 1]) shutter(P, e * 0.82, 0.42, 1.7);
    lantern(solid, glow, sub(rear, s * 5.9, 0, -0.5), 3.5, 1.3);
    solid.box(rear, s * 5.9, 3.92, -0.25, 0.07, 0.07, 0.55, metal);
  }

  /* The roof: planks on rafters, thick snow in uneven slabs, and icicles down both eaves. */
  const ang = Math.atan2(rise, W / 2);
  const len = Math.hypot(rise, W / 2) + 0.75;
  const slope = [-1, 1].map((s) => tilt(f, s * (W / 4 + 0.32), H + rise / 2 + 0.02, 0, -s * ang));
  const powder = dice(29);
  slope.forEach((S, i) => {
    const s = i ? 1 : -1;
    solid.box(S, 0, 0, 0, len, 0.2, D + 1.5, dark, PLANK);
    for (let z = -D / 2 - 0.4; z <= D / 2 + 0.5; z += 0.9) solid.box(S, 0, -0.2, z, len - 0.1, 0.22, 0.14, timber);
    /* The boards along the edge of the gable, with a row of small cut blocks. */
    for (const e of [-1, 1]) {
      solid.box(S, 0, -0.06, e * (D / 2 + 0.79), len + 0.06, 0.42, 0.1, pale);
      for (let x = -len / 2 + 0.2; x < len / 2; x += 0.42) solid.box(S, x, -0.33, e * (D / 2 + 0.79), 0.22, 0.16, 0.08, pale, FLAT);
    }
    for (let k = 0; k < 9; k++) {
      const z = -D / 2 - 0.62 + ((k + 0.5) * (D + 1.24)) / 9;
      const l = len * (0.84 + powder() * 0.14);
      const h = 0.22 + powder() * 0.16;
      solid.box(S, (-s * (len - l)) / 2, 0.1 + h / 2, z, l, h, (D + 1.24) / 9 + 0.03, snow, FLAT);
      if (powder() < 0.6) solid.box(S, s * (len / 2 - 0.9), 0.14 + h, z, 1.2 + powder(), 0.2, 1, snow, FLAT);
    }
    icicles(sub(f, s * (W / 2 + 0.6), 0, 0, HALF), -D / 2 - 0.6, D / 2 + 0.6, H - 0.42, 0, 0.95, 90 + s);
  });
  for (let k = 0; k < 7; k++) solid.box(f, (powder() - 0.5) * 0.1, H + rise + 0.24, -D / 2 + 0.2 + (k * (D - 0.4)) / 6, 0.8 + powder() * 0.4, 0.3 + powder() * 0.14, 2.1, snow, FLAT);
  /* Solar panels bolted to the roof. The wind has swept part of the snow off them. */
  const panel = (S: Frame, x: number, y: number, z: number, w: number, d: number, bare: number) => {
    solid.box(S, x, y, z, w, 0.07, d, INK);
    solid.box(S, x, y + 0.045, z, w - 0.08, 0.02, d - 0.08, mix(c.top, c.horizon, 0.16), GLASS, 90);
    for (let k = 1; k < 4; k++) solid.box(S, x - w / 2 + (k * w) / 4, y + 0.06, z, 0.025, 0.012, d - 0.08, steel, FLAT);
    for (let k = 1; k < 3; k++) solid.box(S, x, y + 0.062, z - d / 2 + (k * d) / 3, w - 0.08, 0.012, 0.025, steel, FLAT);
    if (bare < 1) solid.box(S, x, y + 0.12, z + d * 0.5 * bare, w + 0.03, 0.13, d * (1 - bare), snow, FLAT);
  };
  slope.forEach((S, i) => {
    /* None where the stove pipe comes up on one side or the chimney on the other. */
    for (let k = 0; k < 6; k++) for (const x of [-1.1, 1]) if (i ? k < 4 : k || x > 0) panel(S, x + (i ? 0.2 : -0.2), 0.62, -4.4 + k * 1.75, 1.9, 1.55, powder());
  });
  /* The stove pipe, with a collar where it leaves the roof and a cap to keep the snow out. */
  const pipe = sub(f, -5.4, H + 0.9, -3.9);
  solid.box(pipe, 0, 0.42, 0, 0.74, 0.62, 0.74, metal);
  solid.box(pipe, 0, 0.75, 0, 0.84, 0.06, 0.84, steel);
  drum(solid, pipe, 1.4, 0.24, 2.6, steel);
  for (const y of [1.1, 1.65, 2.2]) drum(solid, pipe, y, 0.28, 0.08, metal);
  drum(solid, pipe, 2.95, 0.44, 0.08, metal);
  drum(solid, pipe, 3.05, 0.34, 0.12, snow);
  for (const a of [-1, 1]) solid.box(pipe, a * 0.2, 2.78, 0, 0.04, 0.3, 0.04, metal, FLAT);
  /* A brick chimney at the back. */
  solid.box(f, 4, H + 2.6, 3.6, 1.1, 3, 1.1, pale, BRICK);
  solid.box(f, 4, H + 4.16, 3.6, 1.34, 0.18, 1.34, dark);
  solid.box(f, 4, H + 4.34, 3.6, 1.2, 0.18, 1.2, snow, FLAT);
  /* The mast that keeps the store online: three legs laced together, held by wires, with aerials up its length. */
  const mast = sub(f, 0, H + rise, 1.4);
  const leg = [0, 1, 2].map((k) => [Math.cos(k * 2.094) * 0.42, Math.sin(k * 2.094) * 0.42] as const);
  for (let y = 0; y < 7; y++) {
    const k0 = 1 - y * 0.1;
    const k1 = 0.9 - y * 0.1;
    leg.forEach(([x, z], i) => {
      const [nx, nz] = leg[(i + 1) % 3]!;
      rod(solid, point(mast, x * k0, y, z * k0), point(mast, x * k1, y + 1, z * k1), 0.07, metal);
      rod(solid, point(mast, x * k0, y, z * k0), point(mast, nx * k1, y + 1, nz * k1), 0.04, metal);
      rod(solid, point(mast, x * k1, y + 1, z * k1), point(mast, nx * k1, y + 1, nz * k1), 0.04, metal);
    });
  }
  solid.box(mast, 0, 8, 0, 0.06, 2.2, 0.06, metal, FLAT);
  glow.box(mast, 0, 9.16, 0, 0.16, 0.16, 0.16, c.accent, FLAT);
  for (const [y, w] of [[4.2, 1.5], [5.4, 1.2], [7.6, 0.9]] as const) {
    solid.box(mast, 0, y, -0.4, 0.05, 0.05, 1.5, metal, FLAT);
    for (let k = 0; k < 5; k++) solid.box(mast, 0, y, -1.05 + k * 0.28, w - k * 0.12, 0.035, 0.035, steel, FLAT);
  }
  for (const [x, z] of [[-6.6, -4.4], [6.6, -4.4], [-6.6, 4.8], [6.6, 4.8]] as const) rod(solid, point(mast, 0, 6, 0), point(f, x, H + rise * (1 - Math.abs(x) / 7.5) + 0.3, z), 0.03, metal);

  /* The sign over the arch, in a dark frame with icicles under it and a lantern at each end. */
  const SY = 8.2;
  solid.box(front, 0, SY, -0.24, 5.9, 1.42, 0.26, dark);
  solid.box(front, 0, SY, -0.39, 5.5, 1.16, 0.06, CREAM, FLAT);
  for (const s of [-1, 1]) {
    solid.box(front, 0, SY + s * 0.76, -0.3, 6.1, 0.1, 0.42, timber);
    solid.box(front, s * 2.98, SY, -0.3, 0.1, 1.5, 0.42, timber);
  }
  solid.box(front, 0, SY + 0.88, -0.3, 5.9, 0.14, 0.44, snow, FLAT);
  planes.glacwell = plane(sub(front, 0, SY, -0.44), 5.2, 1.07, along(4, -40), along(4, 23));
  icicles(front, -2.9, 2.9, SY - 0.82, -0.42, 0.36, 41);
  for (const s of [-1, 1]) {
    solid.box(front, s * 3.7, SY + 0.42, -0.45, 0.08, 0.08, 0.8, metal);
    rod(solid, point(front, s * 3.7, SY - 0.1, -0.08), point(front, s * 3.7, SY + 0.4, -0.6), 0.05, metal);
    lantern(solid, glow, sub(front, s * 3.7, 0, -0.75), SY - 0.02, 1.25);
  }
  /* A round of dark glass in the gable. */
  pane(solid, glow, sub(front, 0, H + 0.55, -0.1), 1.2, 1.3, false, 3, L, true);

  /* The one lit window. Behind it is the one human in charge, at a desk with a lamp. */
  const office = sub(front, 5.85, 4.95, -0.1);
  pane(solid, glow, office, 1.6, 2.1, true, 17, L, false);
  for (const s of [-1, 1]) shutter(office, s * 1.18, 0.5, 2.1);
  solid.box(office, -0.22, 0.42, -0.05, 0.56, 0.5, 0.012, dark, FLAT);
  solid.box(office, -0.22, 0.69, -0.05, 0.4, 0.08, 0.012, dark, FLAT);
  solid.box(office, -0.22, 0.86, -0.05, 0.22, 0.28, 0.012, dark, FLAT);
  solid.box(office, -0.22, 0.88, -0.05, 0.28, 0.18, 0.014, dark, FLAT);
  solid.box(office, 0.48, 0.36, -0.05, 0.05, 0.42, 0.012, dark, FLAT);
  solid.box(tilt(office, 0.42, 0.62, -0.05, 0.6), 0, 0, 0, 0.26, 0.04, 0.012, dark, FLAT);
  solid.box(office, 0.3, 0.66, -0.05, 0.22, 0.12, 0.014, dark, FLAT);
  solid.box(office, 0, 0.1, -0.16, 1.7, 0.14, 0.24, snow, FLAT);
  icicles(office, -0.85, 0.85, -0.12, -0.2, 0.3, 43);
  solid.box(office, 0, 2.38, -0.2, 2, 0.1, 0.4, timber);
  solid.box(office, 0, 2.48, -0.2, 1.9, 0.12, 0.42, snow, FLAT);

  /* Low down, the stock window over the packing bench, and the other one across the arch. */
  stock(sub(front, 6, 1.2, -0.09), 1.7, 1.15, 85);
  stock(sub(front, -5.95, 1.2, -0.09), 2.15, 2, 87);

  /* The wing: the way in for people on the ground, the hatch where orders come out, and the lookout on its roof. */
  const [WX, WZ, WW, WD, WH] = [10.35, 0.6, 5.5, 8.2, 6.1];
  const wing = sub(f, WX, 0, WZ);
  solid.box(wing, 0, WH / 2, 0, WW, WH, WD, wall, FLAT);
  const wf = sub(wing, 0, 0, -WD / 2);
  const ws = sub(wing, WW / 2, 0, 0, -HALF);
  const wr = sub(wing, 0, 0, WD / 2, Math.PI);
  clap(wf, 0.5, WH, () => 0, () => WW / 2 - 0.1, 101);
  clap(ws, 0.5, WH, () => 0, () => WD / 2 - 0.1, 102);
  clap(wr, 0.5, WH, () => 0, () => WW / 2 - 0.1, 103);
  for (const [F, w] of [[wf, WW], [ws, WD], [wr, WW]] as const) {
    solid.box(F, 0, 0.2, -0.1, w + 0.1, 0.62, 0.3, mix(dark, blue, 0.3), STONE);
    for (const s of [-1, 1]) solid.box(F, s * (w / 2 - 0.1), WH / 2, -0.04, 0.32, WH, 0.24, timber);
    solid.box(F, 0, WH - 0.1, -0.12, w + 0.3, 0.3, 0.3, timber);
    solid.box(F, 0, WH + 0.1, -0.2, w + 0.5, 0.12, 0.5, dark);
    icicles(F, -w / 2, w / 2, WH + 0.04, -0.4, 0.5, 104 + w);
  }
  for (const x of [-1.35, 1.35]) {
    const P = sub(wf, x, 4.05, -0.1);
    pane(solid, glow, P, 1, 1.35, false, 50 + x, L, false);
    for (const e of [-1, 1]) shutter(P, e * 0.78, 0.38, 1.35);
  }
  stock(sub(ws, 1.8, 1.5, -0.09), 2.4, 2, 88);
  pane(solid, glow, sub(ws, -1.8, 3.9, -0.1), 1, 1.4, false, 53, L, false);
  bank(ws, -4, 4, 1.3, 37);
  bank(wr, -2.6, 2.6, 1.2, 38);

  /* The porch: a boarded step, two posts, a small roof under snow, and the front door. */
  const porch = sub(wf, -1.45, 0, 0);
  solid.box(porch, 0, 0.2, -0.75, 2.3, 0.14, 1.5, timber, PLANK);
  solid.box(porch, 0, 0.06, -0.75, 2.2, 0.16, 1.4, dark);
  solid.box(porch, 0, 0.09, -1.7, 1.5, 0.12, 0.4, timber, PLANK);
  solid.box(porch, 0, 1.4, -0.12, 1.06, 2.26, 0.08, dark);
  for (const y of [0.85, 1.85]) for (const x of [-0.24, 0.24]) solid.box(porch, x, y, -0.17, 0.36, 0.74, 0.04, timber);
  solid.box(porch, 0.4, 1.35, -0.21, 0.07, 0.16, 0.07, CREAM, FLAT);
  for (const s of [-1, 1]) {
    solid.box(porch, s * 0.6, 1.5, -0.16, 0.14, 2.5, 0.16, pale);
    solid.box(porch, s * 1.03, 1.65, -1.38, 0.13, 2.76, 0.13, pale);
    solid.box(porch, s * 1.03, 0.4, -1.38, 0.2, 0.28, 0.2, pale);
    rod(solid, point(porch, s * 1.03, 2.4, -1.38), point(porch, s * 0.6, 2.9, -1.38), 0.08, pale);
    solid.box(porch, s * 1.03, 1.05, -0.75, 0.07, 0.07, 1.2, pale);
    for (let k = 0; k < 6; k++) solid.box(porch, s * 1.03, 0.65, -0.3 - k * 0.19, 0.04, 0.78, 0.04, pale, FLAT);
  }
  solid.box(porch, 0, 2.78, -0.16, 1.4, 0.14, 0.2, pale);
  const awn = ramp(porch, 0, 3.22, -0.78, -0.34);
  solid.box(awn, 0, 0, 0, 2.6, 0.12, 1.75, dark, PLANK);
  solid.box(awn, 0, 0.17, 0.02, 2.5, 0.22, 1.66, snow, FLAT);
  solid.box(porch, 0, 2.93, -1.4, 2.4, 0.16, 0.12, pale);
  icicles(porch, -1.2, 1.2, 2.9, -1.6, 0.36, 44);
  lantern(solid, glow, sub(porch, 0.8, 0, -0.35), 2.35, 0.8);

  /* The hatch, and the roller conveyor that brings orders down from it to the sledge. */
  const hatch = sub(wf, 1.25, 1.55, -0.1);
  solid.box(hatch, 0, 0.75, -0.02, 1.5, 1.5, 0.05, INK, FLAT);
  for (const s of [-1, 1]) solid.box(hatch, s * 0.82, 0.75, -0.08, 0.16, 1.66, 0.18, pale);
  for (const y of [-0.06, 1.56]) solid.box(hatch, 0, y, -0.09, 1.8, 0.14, 0.2, pale);
  for (let k = 0; k < 7; k++) solid.box(hatch, -0.63 + k * 0.21, 1.2, -0.07, 0.17, 0.62, 0.03, k % 2 ? steel : frost, FLAT);
  const run = 5;
  const slant = -0.2;
  const con = ramp(sub(wf, 1.25, 0, 0), 0, 1.3, -run / 2 - 0.15, slant);
  for (const s of [-1, 1]) {
    solid.box(con, s * 0.6, 0.06, 0, 0.08, 0.22, run, steel);
    for (const z of [-2.2, -0.6, 1.2]) {
      const top = 1.3 - Math.sin(slant) * z - 0.04;
      const P = sub(wf, 1.25 + s * 0.6, 0, -run / 2 - 0.15 + z * Math.cos(slant));
      solid.box(P, 0, top / 2 - 0.1, 0, 0.09, top + 0.1, 0.09, metal);
      solid.box(P, 0, 0.03, 0, 0.24, 0.06, 0.24, metal);
      if (s > 0) solid.box(P, -0.6, top * 0.45, 0, 1.2, 0.06, 0.06, metal, FLAT);
    }
  }
  for (let z = -run / 2 + 0.1; z < run / 2; z += 0.2) solid.box(con, 0, 0.09, z, 1.12, 0.1, 0.1, pale, FLAT);
  /** One parcel: a box, the tape across it, and its label. */
  const parcel = (F: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: string) => {
    solid.box(F, x, y + h / 2, z, w, h, d, tone);
    solid.box(F, x, y + h / 2, z, w * 0.16, h + 0.014, d + 0.014, mix(tone, dark, 0.45), FLAT);
    solid.box(F, x + w * 0.27, y + h * 0.6, z - d / 2 - 0.006, w * 0.26, h * 0.3, 0.012, snow, FLAT);
  };
  parcel(con, 0, 0.15, -1.7, 0.7, 0.5, 0.6, CREAM);
  parcel(con, 0.08, 0.15, -0.35, 0.6, 0.4, 0.7, card);
  parcel(con, -0.06, 0.15, 1.1, 0.8, 0.55, 0.6, pale);

  /* The sledge at the foot of it, loaded and roped, hitched behind a snowmobile: orders going out. */
  const sled = sub(yard(WX + 1.25, -10.3), 0, 0.08, 0);
  for (const s of [-1, 1]) {
    solid.box(sled, s * 0.62, 0.05, 0.1, 0.1, 0.1, 3.2, dark);
    solid.box(ramp(sled, s * 0.62, 0.2, -1.66, 0.75), 0, 0, 0, 0.1, 0.1, 0.62, dark);
    for (const z of [-1.1, 0, 1.1]) solid.box(sled, s * 0.62, 0.22, z, 0.08, 0.28, 0.08, dark);
    solid.box(sled, s * 0.62, 0.38, 0, 0.1, 0.08, 3, dark);
  }
  for (let k = 0; k < 9; k++) solid.box(sled, 0, 0.45, -1.32 + k * 0.33, 1.5, 0.06, 0.28, timber, PLANK);
  parcel(sled, -0.34, 0.48, -0.95, 0.72, 0.6, 0.8, card);
  parcel(sled, 0.4, 0.48, -0.9, 0.66, 0.75, 0.7, CREAM);
  parcel(sled, -0.3, 0.48, 0, 0.78, 0.7, 0.8, pale);
  parcel(sled, 0.42, 0.48, 0, 0.62, 0.55, 0.9, blue);
  parcel(sled, -0.28, 1.08, -0.92, 0.6, 0.42, 0.6, CREAM);
  parcel(sled, 0.3, 1.2, -0.3, 0.7, 0.45, 0.6, card);
  parcel(sled, 0, 0.48, 0.98, 1.2, 0.5, 0.7, card);
  for (const z of [-0.6, 0.42]) {
    solid.box(sled, 0, 1.32, z, 0.9, 0.03, 0.05, INK, FLAT);
    for (const s of [-1, 1]) rod(solid, point(sled, s * 0.45, 1.32, z), point(sled, s * 0.74, 0.46, z), 0.035, INK);
  }
  const mobile = yard(WX + 1.15, -14.4);
  for (const s of [-1, 1]) {
    rod(solid, point(sled, s * 0.5, 0.36, -1.5), point(mobile, 0, 0.4, 1.3), 0.05, metal);
    solid.box(mobile, s * 0.55, 0.05, -1, 0.16, 0.07, 1.3, INK);
    solid.box(ramp(mobile, s * 0.55, 0.17, -1.72, 0.7), 0, 0, 0, 0.16, 0.07, 0.36, INK);
    rod(solid, point(mobile, s * 0.55, 0.08, -1), point(mobile, s * 0.25, 0.5, -0.8), 0.07, metal);
    solid.box(mobile, s * 0.36, 0.42, 0.35, 0.18, 0.08, 1.7, dark);
    rod(solid, point(mobile, 0, 0.9, -0.42), point(mobile, s * 0.4, 1.12, -0.3), 0.05, INK);
    solid.box(mobile, s * 0.45, 1.13, -0.27, 0.16, 0.07, 0.07, INK, FLAT);
  }
  solid.box(mobile, 0, 0.2, 0.55, 0.46, 0.34, 1.7, INK);
  for (let k = 0; k < 9; k++) solid.box(mobile, 0, 0.2, -0.25 + k * 0.2, 0.5, 0.38, 0.05, metal, FLAT);
  solid.box(mobile, 0, 0.55, 0.5, 0.56, 0.26, 1.6, blue);
  solid.box(mobile, 0, 0.76, 0.55, 0.42, 0.18, 1.25, INK);
  solid.box(mobile, 0, 0.92, 1.12, 0.42, 0.2, 0.14, INK);
  solid.box(mobile, 0, 0.55, -0.85, 0.74, 0.42, 1, blue);
  solid.box(ramp(mobile, 0, 0.78, -0.95, 0.3), 0, 0, 0, 0.62, 0.16, 0.86, c.accent);
  solid.box(ramp(mobile, 0, 1.08, -0.72, -0.6), 0, 0, 0, 0.6, 0.42, 0.04, steel, GLASS, 30);
  for (const s of [-1, 1]) solid.box(mobile, s * 0.2, 0.6, -1.37, 0.16, 0.12, 0.05, CREAM, FLAT);
  /* The tracks both leave behind, where they came round the end of the wing. */
  for (const s of [-0.62, 0.62]) for (let z = -8.4; z < 9; z += 0.95) solid.box(yard(14.7 + s, z, (z % 2) * 0.03), 0, 0.006, 0, 0.13, 0.02, 0.86, blue, FLAT);

  /* The roof of the wing: the store's weather station, with its instruments behind a rail. */
  const roof = sub(wing, 0, WH, 0);
  solid.box(roof, 0, 0.1, 0, WW, 0.2, WD, timber, PLANK);
  for (const [F, w] of [[wf, WW], [ws, WD], [wr, WW]] as const) {
    const n = Math.round(w / 1.1);
    for (let k = 0; k <= n; k++) {
      const x = -w / 2 + 0.06 + (k * (w - 0.12)) / n;
      solid.box(F, x, WH + 0.62, 0.02, 0.1, 1, 0.1, pale);
      solid.box(F, x, WH + 1.15, 0.02, 0.16, 0.07, 0.16, snow, FLAT);
      if (k < n) rod(solid, point(F, x, WH + 0.3, 0.02), point(F, x + (w - 0.12) / n, WH + 0.98, 0.02), 0.04, pale);
    }
    for (const y of [0.56, 1.02]) solid.box(F, 0, WH + y, 0.02, w, 0.07, 0.07, pale, FLAT);
  }
  /* A boarded stand with an aerial on it, turned toward the city. */
  const stage = sub(roof, -0.95, 0.75, -2.95);
  solid.box(stage, 0, -0.05, 0, 1.5, 0.1, 1.5, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(stage, a * 0.64, -0.33, b * 0.64, 0.1, 0.46, 0.1, dark);
  solid.box(stage, 0, 0.25, 0, 0.5, 0.5, 0.4, steel);
  solid.box(stage, 0, 1.2, 0, 0.09, 1.6, 0.09, metal);
  const yagi = sub(stage, 0, 1.85, 0, 0.5);
  solid.box(yagi, 0, 0, -0.1, 0.05, 0.05, 1.7, metal, FLAT);
  for (let k = 0; k < 6; k++) solid.box(yagi, 0, 0, -0.88 + k * 0.3, 0.6 + k * 0.09, 0.04, 0.04, steel, FLAT);
  /* A dish on a post, turned up at the sky. */
  const post = sub(roof, 1.95, 0.2, -0.6);
  solid.box(post, 0, 0.78, 0, 0.18, 1.56, 0.18, metal);
  solid.box(post, 0, 0.05, 0, 0.6, 0.1, 0.6, metal);
  const dish = ramp(sub(post, 0, 1.6, 0, 0.35), 0, 0, 0, -0.95);
  for (const [y, r] of [[0, 0.35], [0.09, 0.62], [0.2, 0.86], [0.33, 1.05]] as const) drum(solid, dish, y, r, 0.12, r > 1 ? steel : snow);
  drum(solid, dish, 0.385, 0.92, 0.03, frost);
  for (let k = 0; k < 3; k++) rod(solid, point(dish, Math.cos(k * 2.09) * 0.9, 0.38, Math.sin(k * 2.09) * 0.9), point(dish, 0, 1.25, 0), 0.04, metal);
  drum(solid, dish, 1.25, 0.12, 0.22, dark);
  /* A wind gauge and a vane, a slatted box of thermometers, and a table with charts. */
  const wind = sub(roof, 2.45, 0.2, -3.75);
  solid.box(wind, 0, 1.5, 0, 0.08, 3, 0.08, metal);
  for (let k = 0; k < 3; k++) {
    const P = sub(wind, 0, 3, 0, k * 2.094);
    solid.box(P, 0.24, 0, 0, 0.48, 0.03, 0.03, metal, FLAT);
    solid.box(P, 0.5, 0, 0, 0.14, 0.16, 0.16, CREAM, FLAT);
  }
  solid.box(sub(wind, 0, 2.5, 0, 0.5), 0, 0, 0, 0.9, 0.04, 0.04, metal, FLAT);
  solid.box(sub(wind, 0, 2.5, 0, 0.5), 0.42, 0, 0, 0.24, 0.26, 0.03, CREAM, FLAT);
  const screen = sub(roof, -1.9, 0.2, 1);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(screen, a * 0.32, 0.6, b * 0.32, 0.07, 1.2, 0.07, pale);
  solid.box(screen, 0, 1.5, 0, 0.66, 0.7, 0.66, steel);
  for (let k = 0; k < 6; k++) solid.box(screen, 0, 1.22 + k * 0.115, 0, 0.8, 0.05, 0.8, snow, FLAT);
  solid.box(screen, 0, 1.94, 0, 0.96, 0.1, 0.96, dark);
  solid.box(screen, 0, 2.02, 0, 0.9, 0.09, 0.9, snow, FLAT);
  const chart = sub(roof, 0.2, 0.2, -0.9);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(chart, a * 0.62, 0.45, b * 0.34, 0.07, 0.9, 0.07, dark);
  const top = ramp(chart, 0, 0.96, 0, -0.24);
  solid.box(top, 0, 0, 0, 1.5, 0.07, 0.95, timber, PLANK);
  solid.box(top, -0.1, 0.045, 0, 1.05, 0.02, 0.72, CREAM, FLAT);
  for (let k = 0; k < 7; k++) solid.box(top, -0.52 + k * 0.14, 0.06, -0.06 + Math.sin(k * 1.4) * 0.16, 0.13, 0.012, 0.035, k % 2 ? dark : steel, FLAT);
  for (const [x, z, w] of [[-1.7, -0.6, 1.2], [2, 1.6, 1.3], [0.4, 3, 3.6], [-1.2, 2.8, 2]] as const) solid.box(roof, x, 0.28, z, w, 0.16, 1.2, snow, FLAT);

  /* Job two, ad optimization: a tall board of ad tiles. Some are lit, one is missing, and the robot on the hoist beside it is swapping it. */
  const AZ = -7.7;
  const ad = yard(-6.95, AZ);
  const [AW, A0, A1] = [3.7, 3.1, 8.1];
  for (const s of [-1, 1]) {
    solid.box(ad, s * 1.45, A1 / 2, 0.24, 0.24, A1, 0.24, dark);
    solid.box(ad, s * 1.45, 0.15, 0.24, 0.6, 0.3, 0.6, mix(dark, blue, 0.4), STONE);
    rod(solid, point(ad, s * 1.45, 4.6, 0.3), point(ad, s * 1.45, 0.6, 1.3), 0.12, dark);
    solid.box(ad, s * (AW / 2 + 0.09), (A0 + A1) / 2, -0.02, 0.18, A1 - A0 + 0.36, 0.36, timber);
    solid.box(ad, 0, (A0 + A1) / 2 + s * ((A1 - A0) / 2 + 0.09), -0.02, AW, 0.18, 0.36, timber);
  }
  solid.box(ad, 0, 1.6, 0.24, 2.9, 0.14, 0.14, dark);
  rod(solid, point(ad, -1.4, 0.5, 0.24), point(ad, 1.4, 2.9, 0.24), 0.09, dark);
  rod(solid, point(ad, 1.4, 0.5, 0.24), point(ad, -1.4, 2.9, 0.24), 0.09, dark);
  solid.box(ad, 0, (A0 + A1) / 2, 0.04, AW, A1 - A0, 0.16, dark, FLAT);
  solid.box(ad, 0, A1 + 0.27, -0.02, AW + 0.5, 0.2, 0.5, snow, FLAT);
  icicles(ad, -1.8, 1.8, A0 - 0.17, -0.1, 0.4, 45);
  /** One ad: a picture of a parcel, a line or two under it, and a price block. */
  const tile = (x: number, y: number, w: number, h: number, kind: number) => {
    const P = sub(ad, x, y, -0.06);
    const tone = [CREAM, blue, pale, card][kind % 4]!;
    const ink = kind % 4 === 3 ? CREAM : dark;
    const lit = kind === 0;
    (lit ? glow : solid).box(P, 0, 0, 0, w, h, 0.05, lit ? CREAM : tone, FLAT);
    const p = h * 0.4;
    solid.box(P, -w * 0.18, h * 0.12, -0.05, p, p, 0.06, kind % 2 ? c.top : card);
    solid.box(P, -w * 0.18, h * 0.12, -0.085, p * 0.18, p, 0.012, CREAM, FLAT);
    solid.box(P, w * 0.27, h * 0.24, -0.035, w * 0.26, h * 0.1, 0.02, ink, FLAT);
    solid.box(P, w * 0.27, h * 0.08, -0.035, w * 0.26, h * 0.05, 0.02, ink, FLAT);
    solid.box(P, w * 0.27, -h * 0.02, -0.035, w * 0.2, h * 0.05, 0.02, ink, FLAT);
    solid.box(P, 0, -h * 0.34, -0.035, w * 0.8, h * 0.12, 0.02, kind % 2 ? CREAM : c.top, FLAT);
  };
  tile(0, 7.08, 3.4, 1.7, 0);
  tile(-0.87, 5.35, 1.6, 1.35, 1);
  tile(0.87, 5.35, 1.6, 1.35, 2);
  tile(-0.87, 3.88, 1.6, 1.3, 3);
  /* The empty place, with its four clips waiting for a tile. */
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(ad, 0.87 + a * 0.62, 3.88 + b * 0.5, -0.08, 0.18, 0.1, 0.08, steel, FLAT);
  /* Lamps on arms along the top, shining down on the board. */
  for (const x of [-1.2, 0, 1.2]) {
    rod(solid, point(ad, x, A1 + 0.2, -0.1), point(ad, x, A1 + 0.55, -0.7), 0.05, metal);
    solid.box(ramp(ad, x, A1 + 0.5, -0.78, 0.5), 0, 0, 0, 0.42, 0.12, 0.3, metal);
    glow.box(ramp(ad, x, A1 + 0.42, -0.74, 0.5), 0, 0, 0, 0.32, 0.05, 0.2, WARM, FLAT);
  }
  /* The hoist: a toothed mast standing on the ice, tied back to the shop. The robot's platform climbs it and carries the new tile up into the empty place. */
  const HX = -4.55;
  const lift = yard(HX, AZ);
  for (const s of [-1, 1]) solid.box(lift, s * 0.16, 3.4, 0.1, 0.09, 6.8, 0.12, steel);
  for (let y = 0.3; y < 6.7; y += 0.24) solid.box(lift, 0, y, 0.1, 0.24, 0.07, 0.07, metal, FLAT);
  solid.box(lift, 0, 0.15, 0.1, 0.9, 0.3, 0.8, dark);
  solid.box(lift, 0, 6.86, 0.1, 0.56, 0.16, 0.34, dark);
  drum(solid, ramp(lift, 0, 7.05, 0.1, HALF), 0, 0.18, 0.12, steel);
  for (const y of [3.2, 6.4]) solid.box(lift, 0, y, 0.85, 0.1, 0.1, 1.5, metal);

  /* Job one, product research: a balcony on the front of the shop, under the office window, where the one on watch has a telescope and a chart of what is selling. */
  const watch = sub(front, 0, 3.05, 0);
  const [BX0, BX1, BZ] = [4.74, 7.36, -1.75];
  const bm = (BX0 + BX1) / 2;
  const bw = BX1 - BX0;
  solid.box(watch, bm, -0.05, BZ / 2 - 0.05, bw, 0.1, -BZ - 0.1, timber, PLANK);
  solid.box(watch, bm, -0.15, BZ - 0.02, bw + 0.08, 0.24, 0.09, pale);
  for (const s of [-1, 1]) {
    const x = bm + s * (bw / 2 - 0.1);
    solid.box(watch, x, -0.2, BZ / 2 - 0.05, 0.12, 0.2, -BZ - 0.1, dark);
    /* A brace from the wall holds up each end. */
    solid.box(watch, x, -0.72, -0.16, 0.12, 1, 0.12, dark);
    rod(solid, point(watch, x, -1.12, -0.2), point(watch, x, -0.28, -1.4), 0.1, dark);
    solid.box(watch, bm + s * (bw / 2 - 0.05), 0.4, BZ + 0.06, 0.11, 0.86, 0.11, pale);
    solid.box(watch, bm + s * (bw / 2 - 0.05), 0.87, BZ + 0.06, 0.18, 0.08, 0.18, snow, FLAT);
    for (const y of [0.3, 0.72]) solid.box(watch, bm + s * (bw / 2 - 0.05), y, BZ / 2 - 0.02, 0.05, 0.05, -BZ - 0.16, pale, FLAT);
  }
  for (const y of [0.1, 0.72]) solid.box(watch, bm, y, BZ + 0.06, bw - 0.2, 0.06, 0.06, pale, FLAT);
  for (let k = 1; k < 12; k++) solid.box(watch, BX0 + (k * bw) / 12, 0.41, BZ + 0.06, 0.035, 0.58, 0.035, pale, FLAT);
  icicles(watch, BX0 + 0.1, BX1 - 0.1, -0.27, BZ - 0.03, 0.3, 47);
  /* The chart: one bar for each product they looked at, rising to the one worth selling, which is lit. */
  const trend = sub(watch, 6.28, 0.9, -0.16);
  solid.box(trend, 0, 0, 0, 1.24, 1.06, 0.08, timber);
  solid.box(trend, 0, 0, -0.05, 1.12, 0.94, 0.03, INK, FLAT);
  for (let k = 0; k < 6; k++) {
    const h = [0.16, 0.26, 0.2, 0.36, 0.48, 0.7][k]!;
    (k === 5 ? glow : solid).box(trend, -0.44 + k * 0.176, -0.4 + h / 2, -0.075, 0.12, h, 0.02, k === 5 ? CREAM : c.horizon, FLAT);
  }
  /* The telescope, on three legs. */
  const scope = sub(watch, 6.92, 0, -1.02);
  for (let k = 0; k < 3; k++) rod(solid, point(scope, 0, 0.95, 0), point(scope, Math.cos(k * 2.09 + 0.5) * 0.34, 0, Math.sin(k * 2.09 + 0.5) * 0.34), 0.055, dark);
  solid.box(scope, 0, 1, 0, 0.16, 0.16, 0.16, metal);
  const tube = ramp(ramp(sub(scope, 0, 1.17, 0, 0.75), 0, 0, 0, -0.3), 0, 0, 0, HALF);
  drum(solid, tube, 0, 0.12, 1.05, CREAM);
  for (const y of [-0.54, 0.1, 0.54]) drum(solid, tube, y, 0.15, 0.09, dark);
  solid.box(tube, 0, 0.68, 0, 0.12, 0.24, 0.12, metal, FLAT);

  /* Job three, daily operations: the packing bench under the stock window. */
  const bench = yard(5.75, -7.35);
  solid.box(bench, 0, 0.98, 0, 2.9, 0.1, 0.95, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(bench, a * 1.32, 0.47, b * 0.38, 0.11, 0.94, 0.11, dark);
  solid.box(bench, 0, 0.3, 0, 2.7, 0.06, 0.8, dark, PLANK);
  /* Flat boxes waiting under it, and on top: an open box, a scale, a roll of tape, a roll of paper, and labels. */
  for (let k = 0; k < 7; k++) solid.box(bench, -0.7 + (k % 2) * 0.04, 0.36 + k * 0.055, 0, 1.1, 0.045, 0.7, k % 2 ? card : CREAM, FLAT);
  parcel(bench, 0.65, 0.33, 0, 0.6, 0.45, 0.6, pale);
  const open = sub(bench, 0.15, 1.03, -0.02);
  for (const s of [-1, 1]) {
    solid.box(open, s * 0.33, 0.2, 0, 0.03, 0.4, 0.56, CREAM, FLAT);
    solid.box(open, 0, 0.2, s * 0.27, 0.64, 0.4, 0.03, CREAM, FLAT);
    solid.box(tilt(open, s * 0.46, 0.46, 0, s * 0.5), 0, 0, 0, 0.32, 0.025, 0.56, CREAM, FLAT);
  }
  solid.box(open, 0, 0.3, 0, 0.6, 0.06, 0.5, snow, FLAT);
  solid.box(open, 0.05, 0.4, 0, 0.26, 0.22, 0.24, blue);
  solid.box(bench, 1.02, 1.09, 0, 0.62, 0.1, 0.56, steel);
  solid.box(bench, 1.02, 1.17, 0, 0.54, 0.04, 0.48, metal, FLAT);
  solid.box(bench, 1.02, 1.34, 0.36, 0.44, 0.24, 0.07, INK);
  glow.box(bench, 1.02, 1.36, 0.32, 0.3, 0.1, 0.012, c.accent, FLAT);
  parcel(bench, 1.02, 1.19, -0.05, 0.4, 0.26, 0.32, card);
  drum(solid, tilt(bench, -0.62, 1.2, -0.2, HALF), 0, 0.15, 0.1, card);
  drum(solid, tilt(bench, -1.02, 1.32, 0.26, HALF), 0, 0.2, 0.7, CREAM);
  for (const s of [-1, 1]) solid.box(bench, -1.02 + s * 0.42, 1.2, 0.26, 0.05, 0.36, 0.1, metal);
  for (let k = 0; k < 4; k++) solid.box(bench, -1.05 + k * 0.03, 1.045 + k * 0.02, -0.22, 0.3, 0.015, 0.22, snow, FLAT);

  /* The handcart the packer loads, a few steps from the bench. */
  const cart = sub(yard(0, -8.9), 9.05, 0, 0);
  for (const s of [-1, 1]) {
    solid.box(cart, -0.2, 0.17, s * 0.5, 0.34, 0.24, 0.08, INK);
    solid.box(cart, -0.2, 0.17, s * 0.5, 0.24, 0.34, 0.08, INK);
    rod(solid, point(cart, 0.58, 0.36, s * 0.4), point(cart, 0.84, 1.15, s * 0.4), 0.06, metal);
  }
  solid.box(cart, 0, 0.38, 0, 1.24, 0.08, 1, timber, PLANK);
  solid.box(cart, 0.84, 1.15, 0, 0.07, 0.07, 0.94, metal, FLAT);
  solid.box(cart, 0.4, 0.17, 0, 0.08, 0.34, 0.08, metal);

  /* Orders stacked on pallets, waiting for the next sledge. */
  const pallet = (F: Frame, seed: number, high: number) => {
    const r = dice(seed);
    for (const z of [-0.75, 0, 0.75]) solid.box(F, 0, 0.07, z, 1.9, 0.12, 0.14, dark);
    for (let k = 0; k < 6; k++) solid.box(F, -0.8 + k * 0.32, 0.16, 0, 0.26, 0.05, 1.8, timber, PLANK);
    for (let y = 0; y < high; y++) for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) {
      if (y === high - 1 && r() < 0.35) continue;
      const h = y === high - 1 ? 0.45 + r() * 0.2 : 0.62;
      parcel(F, x + (r() - 0.5) * 0.05, 0.19 + y * 0.63, z + (r() - 0.5) * 0.05, 0.84, h, 0.84, wares[Math.floor(r() * 5)]!);
    }
  };
  parcel(cart, -0.24, 0.42, -0.2, 0.62, 0.46, 0.5, CREAM);
  parcel(cart, -0.2, 0.42, 0.28, 0.6, 0.36, 0.4, blue);
  parcel(cart, 0.33, 0.42, 0.02, 0.42, 0.62, 0.8, card);
  pallet(yard(-9.4, -10.4, 0.2), 201, 4);
  pallet(yard(-11.8, -10.9, -0.1), 202, 3);
  pallet(yard(-9.2, -13, 0.1), 203, 2);
  pallet(yard(14.9, -11.5, -0.3), 205, 3);
  pallet(yard(-9, 8.6, 0.15), 206, 3);
  pallet(yard(7.2, 9, -0.12), 207, 3);
  const big = yard(9.6, 9.4);
  crate(solid, big, 0, 0, 0, 1.3, card, dark);
  crate(solid, big, 0.1, 1.3, 0.05, 1, pale, dark);
  crate(solid, big, 1.5, 0, 0.2, 1, timber, dark);

  /* The generator hut: a boarded shed with a slatted side, an exhaust pipe, fuel drums, and a cable to the shop. */
  const hut = yard(-13.6, -5, 0.12);
  solid.box(hut, 0, 1.5, 0, 4.2, 3, 3.4, wall, FLAT);
  const hf = sub(hut, 0, 0, -1.7);
  clap(hf, 0.3, 2.9, () => 0, () => 2, 111);
  clap(sub(hut, 2.1, 0, 0, -HALF), 0.3, 2.9, () => 0, () => 1.6, 112);
  clap(sub(hut, -2.1, 0, 0, HALF), 0.3, 2.9, () => 0, () => 1.6, 113);
  clap(sub(hut, 0, 0, 1.7, Math.PI), 0.3, 2.9, () => 0, () => 2, 114);
  for (const s of [-1, 1]) solid.box(hf, s * 2, 1.5, -0.03, 0.26, 3, 0.22, timber);
  solid.box(hf, -0.95, 1.2, -0.13, 1.1, 2.2, 0.08, dark);
  for (const y of [0.45, 1.2, 1.95]) solid.box(hf, -0.95, y, -0.19, 1.1, 0.1, 0.05, timber);
  solid.box(hf, 0.95, 1.6, -0.12, 1.5, 1.4, 0.06, INK, FLAT);
  for (let k = 0; k < 9; k++) solid.box(ramp(hf, 0.95, 1 + k * 0.15, -0.17, -0.6), 0, 0, 0, 1.4, 0.03, 0.14, steel, FLAT);
  for (const s of [-1, 1]) solid.box(hf, 0.95 + s * 0.78, 1.6, -0.15, 0.1, 1.6, 0.14, pale);
  for (const y of [0.85, 2.35]) solid.box(hf, 0.95, y, -0.15, 1.66, 0.1, 0.14, pale);
  const hr = ramp(hut, 0, 3.35, 0, -0.2);
  solid.box(hr, 0, 0, 0, 5, 0.16, 4.4, dark, PLANK);
  solid.box(hr, 0, 0.22, 0.05, 4.8, 0.3, 4.2, snow, FLAT);
  for (const s of [-1, 1]) solid.box(hut, s * 1.9, 3.1, 1.2, 0.4, 0.5, 0.9, wall, FLAT);
  icicles(hf, -2.4, 2.4, 2.82, -0.42, 0.5, 46);
  bank(hf, -2.2, -1.6, 0.8, 39);
  bank(hf, 0.1, 2.1, 0.8, 40);
  drum(solid, sub(hut, 1.2, 0, 0.6), 4.2, 0.17, 1.8, metal);
  drum(solid, sub(hut, 1.2, 0, 0.6), 5.12, 0.26, 0.08, steel);
  drum(solid, sub(hut, 1.2, 0, 0.6), 4.5, 0.26, 0.5, steel);
  const barrel = (F: Frame, x: number, z: number, tone: string, y = 0) => {
    const P = sub(F, x, y, z, x * 3);
    drum(solid, P, 0.5, 0.33, 0.96, tone);
    for (const k of [0.06, 0.36, 0.66, 0.96]) drum(solid, P, k, 0.36, 0.05, metal);
    solid.box(P, 0.14, 1, 0.05, 0.1, 0.05, 0.1, CREAM, FLAT);
  };
  for (const [x, z, k] of [[-0.3, -2.5, 0], [0.45, -2.6, 1], [1.2, -2.5, 0], [0.1, -3.2, 1], [0.85, -3.3, 0]] as const) barrel(hut, x, z, k ? steel : pale);
  barrel(hut, 0.08, -2.6, card, 1.02);
  const line: Frame[] = [yard(-11, -6.4)];
  for (const P of line) {
    solid.box(P, 0, 2.8, 0, 0.16, 5.6, 0.16, timber);
    solid.box(P, 0, 5.2, 0, 1, 0.1, 0.1, timber);
    for (const s of [-1, 1]) solid.box(P, s * 0.4, 5.32, 0, 0.1, 0.16, 0.1, CREAM, FLAT);
    solid.box(P, 0, 5.66, 0, 0.3, 0.12, 0.3, snow, FLAT);
  }
  for (const s of [-1, 1]) {
    cord(solid, point(hut, 1.9, 2.95, s * 0.3), point(line[0]!, s * 0.4, 5.4, 0), 0.25, metal);
    cord(solid, point(line[0]!, s * 0.4, 5.4, 0), point(f, -W / 2, 8.4 + s * 0.15, -4.6), 0.4, metal);
  }

  /* Two lamp posts, a string of bulbs high over the rail between them, and one from each to the shop. */
  const poles = [-1, 1].map((s) => {
    const p = on(9.5, s * 7.5);
    solid.box(p, 0, 0.25, 0, 0.44, 0.5, 0.44, dark);
    solid.box(p, 0, 0.56, 0, 0.32, 0.12, 0.32, dark);
    solid.box(p, 0, 3.7, 0, 0.15, 7.2, 0.15, timber);
    solid.box(p, 0, 7.36, 0, 0.42, 0.14, 0.42, snow, FLAT);
    solid.box(p, 0, 4.86, -0.2, 0.07, 0.07, 0.6, dark);
    rod(solid, point(p, 0, 4.4, -0.05), point(p, 0, 4.84, -0.4), 0.05, dark);
    lantern(solid, glow, sub(p, 0, 0, -0.42), 4.5, 1.2);
    for (let k = 0; k < 3; k++) solid.box(sub(p, 0, 0, 0, k), 0, 0.07 + k * 0.05, 0, 1.2 - k * 0.25, 0.16, 1.1 - k * 0.25, snow, FLAT);
    return point(p, 0, 7.15, 0);
  });
  bulbs(solid, glow, poles[0]!, poles[1]!, 0.7, 15, dark);
  /* These two end on the boards of the gable, so they pass over the ad board and clear of its lamps. */
  for (const s of [-1, 1]) bulbs(solid, glow, poles[s < 0 ? 0 : 1]!, point(front, s * 4.9, 10.45, -0.88), 0.35, 17, dark);

  /* Stakes and a rope mark the safe way over the ice. */
  for (const s of [-1, 1]) {
    for (const [a, b] of [[7.4, 18.4], [40.5, 55]] as const) {
      let last: THREE.Vector3 | null = null;
      for (let d = a; d <= b; d += 2.2) {
        const p = on(d, s * (d < 20 ? 6.4 : 4.6));
        solid.box(p, 0, 0.48, 0, 0.12, 1, 0.12, timber);
        solid.box(p, 0, 0.78, 0, 0.15, 0.12, 0.15, CREAM, FLAT);
        solid.box(p, 0, 1.01, 0, 0.18, 0.08, 0.18, snow, FLAT);
        solid.box(p, 0.02, 0.05, 0, 0.5, 0.1, 0.44, snow, FLAT);
        const here = point(p, 0, 0.7, 0);
        if (last) cord(solid, last, here, 0.14, dark);
        last = here;
      }
    }
  }

  /* Inside: a board floor, shelves of stock to the roof, a packing line on one side and the machines the agents run on across from it. */
  solid.box(f, 0, 0.03, 0, W - 2 * T, 0.06, D - 2 * T, mix(c.top, c.accent, 0.3), PLANK);
  const pick = dice(17);
  for (const s of [-1, 1]) {
    for (let z = -5.1; z <= 5.2; z += 2.04) solid.box(f, s * 6.45, 2.9, z, 0.9, 5.8, 0.1, timber);
    for (let r = 0; r < 7; r++) {
      const y = 0.25 + r * 0.92;
      solid.box(f, s * 6.45, y, 0, 0.94, 0.07, 10.4, timber, PLANK);
      if (r === 6) break;
      for (let z = -5; z < 4.9; ) {
        const pw = 0.32 + pick() * 0.42;
        const ph = 0.26 + pick() * 0.46;
        if (pick() < 0.88) {
          const S = sub(f, s * 6.4, y + 0.035, z + pw / 2, -s * HALF);
          const tone = wares[Math.floor(pick() * 5)]!;
          solid.box(S, 0, ph / 2, 0, pw, ph, 0.7, tone);
          /* Some have tape down the front and some a label. */
          const mark = pick();
          if (mark < 0.45) solid.box(S, 0, ph / 2, -0.355, pw * 0.16, ph, 0.012, mix(tone, dark, 0.45), FLAT);
          else if (mark < 0.8) solid.box(S, pw * 0.2, ph * 0.6, -0.356, pw * 0.32, ph * 0.3, 0.012, snow, FLAT);
        }
        z += pw + 0.06;
      }
    }
    /* A ladder on a rail to reach the top shelves. */
    const Z = s * 2.1;
    solid.box(f, s * 5.9, 5.6, 0, 0.06, 0.06, 10.4, metal, FLAT);
    for (const e of [-0.24, 0.24]) rod(solid, point(f, s * 5.1, 0.06, Z + e), point(f, s * 5.9, 5.66, Z + e), 0.07, pale);
    for (let k = 1; k < 12; k++) solid.box(f, s * (5.1 + (k / 12) * 0.8), 0.06 + (k / 12) * 5.6, Z, 0.07, 0.05, 0.46, pale, FLAT);
    /* Lamps on long cords. */
    for (const z of [-3.4, 0, 3.4]) {
      solid.box(f, s * 4, 7.9, z, 0.03, 1.9, 0.03, metal, FLAT);
      solid.box(f, s * 4, 6.94, z, 0.34, 0.14, 0.34, metal);
      solid.box(f, s * 4, 6.83, z, 0.8, 0.09, 0.8, metal);
      glow.box(f, s * 4, 6.74, z, 0.3, 0.12, 0.3, WARM, FLAT);
    }
  }
  /* Trusses hold the roof up: a tie beam, a post in the middle, and a strut to each side. */
  for (const z of [-3.6, 0, 3.6]) {
    solid.box(f, 0, H - 0.6, z, W - 2 * T, 0.36, 0.3, timber, PLANK);
    solid.box(f, 0, H + rise / 2 - 0.4, z, 0.28, rise - 0.3, 0.28, timber);
    for (const s of [-1, 1]) {
      rod(solid, point(f, 0, H - 0.3, z), point(f, s * 3.6, H + rise * 0.48, z), 0.22, timber);
      rod(solid, point(f, s * 7, H - 1.9, z), point(f, s * 5.4, H - 0.7, z), 0.2, timber);
      solid.box(f, s * 6.98, H / 2, z, 0.14, H, 0.26, timber);
    }
  }
  const belt = sub(f, -4.55, 0.06, 0);
  for (const s of [-1, 1]) {
    solid.box(belt, s * 0.52, 0.8, 0, 0.08, 0.2, 8.6, steel);
    for (const z of [-3.9, -1.3, 1.3, 3.9]) solid.box(belt, s * 0.52, 0.36, z, 0.09, 0.72, 0.09, metal);
  }
  for (let z = -4.2; z < 4.3; z += 0.21) solid.box(belt, 0, 0.83, z, 0.98, 0.1, 0.1, pale, FLAT);
  for (let k = 0; k < 6; k++) parcel(belt, (pick() - 0.5) * 0.2, 0.89, -3.7 + k * 1.45, 0.45 + pick() * 0.3, 0.3 + pick() * 0.35, 0.5 + pick() * 0.3, wares[k % 5]!);
  /* A scanner over the line: two slim posts, a housing across them with four lenses looking down, a lamp on top and its cables in a loop to the wall. It stands near the far end, well ahead of the camera. */
  const scan = sub(belt, 0, 0, 3);
  for (const s of [-1, 1]) {
    solid.box(scan, s * 0.66, 0.8, 0, 0.09, 1.6, 0.12, steel);
    solid.box(scan, s * 0.66, 0.04, 0, 0.24, 0.08, 0.3, metal);
    solid.box(scan, s * 0.66, 1.1, -0.075, 0.13, 0.26, 0.05, pale);
    glow.box(scan, s * 0.59, 1.1, 0, 0.03, 0.2, 0.05, c.accent, FLAT);
    solid.box(scan, s * 0.68, 1.68, 0, 0.1, 0.24, 0.38, steel);
  }
  solid.box(scan, 0, 1.68, 0, 1.28, 0.2, 0.32, pale);
  solid.box(scan, 0, 1.8, 0, 1.36, 0.05, 0.4, steel);
  for (let k = 0; k < 4; k++) {
    solid.box(scan, -0.42 + k * 0.28, 1.55, 0, 0.14, 0.07, 0.16, metal);
    glow.box(scan, -0.42 + k * 0.28, 1.505, 0, 0.08, 0.02, 0.1, c.accent, FLAT);
    solid.box(scan, -0.42 + k * 0.28, 1.69, -0.165, 0.16, 0.05, 0.012, dark, FLAT);
  }
  glow.box(scan, 0.5, 1.89, 0, 0.09, 0.13, 0.09, WARM, FLAT);
  cord(solid, point(scan, -0.5, 1.82, 0.08), point(scan, -1.38, 2.5, 0.08), 0.2, metal);
  const led = dice(23);
  for (const z of [-3.4, -2, 2.6, 4]) {
    const rack = sub(f, 4.75, 0.06, z);
    solid.box(rack, 0, 1.2, 0, 0.9, 2.4, 1.2, INK);
    solid.box(rack, 0, 2.44, 0, 0.96, 0.08, 1.26, metal);
    for (let r = 0; r < 9; r++) {
      solid.box(rack, -0.46, 0.3 + r * 0.24, 0, 0.02, 0.18, 1.04, metal);
      for (let k = 0; k < 6; k++) if (led() < 0.7) glow.box(rack, -0.48, 0.3 + r * 0.24, -0.42 + k * 0.1, 0.02, 0.045, 0.045, led() < 0.3 ? CREAM : c.horizon, FLAT);
      solid.box(rack, -0.475, 0.3 + r * 0.24, 0.36, 0.02, 0.03, 0.2, steel, FLAT);
    }
    for (const e of [-0.3, 0, 0.3]) solid.box(rack, 0.1, 4.6, e, 0.05, 4.3, 0.05, metal, FLAT);
  }
  const till = sub(f, 4.75, 0.06, 0.3);
  solid.box(till, 0, 0.5, 0, 0.8, 1, 2.6, timber, PLANK);
  solid.box(till, 0, 1.04, 0, 0.96, 0.08, 2.8, pale);
  parcel(sub(till, 0, 1.08, -0.7, HALF), 0, 0, 0, 0.6, 0.4, 0.5, CREAM);
  parcel(sub(till, 0, 1.08, 0.3, HALF), 0, 0, 0, 0.5, 0.55, 0.5, card);

  /* Out the back: a row of solar panels facing the light, with the wind's snow still on them. */
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 4; k++) {
      const P = on(45 + r * 3.8, -13.6 + k * 2.15 + r * 0.6);
      const S = ramp(P, 0, 1.35, 0, -0.62);
      panel(S, 0, 0, 0, 2, 2.2, 0.35 + powder() * 0.6);
      for (const s of [-1, 1]) {
        solid.box(P, s * 0.75, 0.95, 0.72, 0.09, 1.9, 0.09, metal);
        solid.box(P, s * 0.75, 0.36, -0.75, 0.09, 0.8, 0.09, metal);
        rod(solid, point(P, s * 0.75, 0.2, -0.7), point(P, s * 0.75, 1.5, 0.7), 0.06, metal);
      }
      solid.box(P, 0, 0.06, 0.4, 2, 0.16, 1.2, snow, FLAT);
    }
  }

  /* The dock on the edge of the ice, near enough to the rail to be seen on the way out, where the sledges' loads go on to boats: planks on piles, bollards, and a hand crane with a load in its net. */
  const quay = on(53.6, 10.2, HALF);
  deck(solid, sub(quay, 0, 0.14, 0), 4.6, 9, timber, dark, false);
  for (const z of [-3.6, -0.6, 2.4, 4.2]) for (const s of [-1, 1]) {
    solid.pile(quay, s * 2.05, z, 0.34, 0.34, 0.5, dark);
    solid.box(quay, s * 2.05, 0.54, z, 0.42, 0.1, 0.42, snow, FLAT);
    if (s > 0) for (const e of [-1, 1]) rod(solid, point(quay, -2.05 * e, -0.5, z), point(quay, 2.05 * e, -4, z), 0.14, dark);
  }
  const bollard = (F: Frame, x: number, z: number) => {
    const P = sub(F, x, 0.14, z);
    solid.box(P, 0, 0.05, 0, 0.6, 0.1, 0.6, metal);
    drum(solid, P, 0.32, 0.17, 0.5, metal);
    drum(solid, P, 0.6, 0.26, 0.12, metal);
    drum(solid, P, 0.7, 0.2, 0.08, snow);
    for (const y of [0.22, 0.3, 0.38]) drum(solid, P, y, 0.22, 0.05, CREAM);
  };
  bollard(quay, -1.5, -2.4);
  bollard(quay, -1.5, 1);
  bollard(quay, -1.5, 3.7);
  bollard(quay, 1.5, 3.7);
  for (let k = 0; k < 4; k++) drum(solid, sub(quay, 1.2, 0.14, 1.4), 0.05 + k * 0.08, 0.42 - k * 0.03, 0.07, k % 2 ? CREAM : pale);
  const crane = sub(quay, 0.9, 0.14, -1.6);
  solid.box(crane, 0, 0.1, 0, 1.2, 0.2, 1.2, dark);
  solid.box(crane, 0, 1.9, 0, 0.3, 3.6, 0.3, steel);
  solid.box(crane, 0, 1, -0.32, 0.6, 0.5, 0.4, metal);
  solid.box(crane, 0.4, 1, -0.32, 0.06, 0.5, 0.06, CREAM, FLAT);
  rod(solid, point(crane, 0, 3.3, 0), point(crane, -1.4, 5.2, 2.6), 0.2, steel);
  rod(solid, point(crane, 0, 1.6, 0), point(crane, -0.7, 4.2, 1.3), 0.14, steel);
  rod(solid, point(crane, 0, 3.75, 0), point(crane, -1.4, 5.3, 2.6), 0.04, metal);
  const hang = point(crane, -1.4, 5.1, 2.6);
  rod(solid, hang, point(crane, -1.4, 2.9, 2.6), 0.04, metal);
  const net = sub(crane, -1.4, 1.5, 2.6, 0.3);
  parcel(net, -0.3, 0, 0, 0.6, 0.6, 0.8, CREAM);
  parcel(net, 0.32, 0, 0, 0.6, 0.5, 0.8, card);
  parcel(net, 0, 0.6, 0, 0.7, 0.4, 0.6, pale);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    rod(solid, point(net, 0, 1.45, 0), point(net, a * 0.65, 0.55, b * 0.45), 0.035, INK);
    rod(solid, point(net, a * 0.65, 0.55, b * 0.45), point(net, a * 0.6, -0.03, b * 0.42), 0.035, INK);
  }
  solid.box(net, 0, -0.05, 0, 1.3, 0.05, 0.9, dark, FLAT);
  pallet(sub(quay, -0.4, 0.14, -3.3), 208, 2);

  /* The robots, built facing back down the rail so they only have to move. */
  const flat: Frame = { o: new THREE.Vector3(), x: f.x, y: f.y, z: f.z };
  const robot = (extra: (b: Build) => void, reach = false) => {
    const b = new Build();
    b.box(flat, 0, 0.16, 0, 0.7, 0.24, 0.82, dark);
    /* Treads, each with its wheels and cleats. */
    for (const s of [-1, 1]) {
      b.box(flat, s * 0.4, 0.13, 0, 0.16, 0.24, 0.9, INK);
      for (const z of [-0.3, 0, 0.3]) b.box(flat, s * 0.49, 0.13, z, 0.03, 0.14, 0.14, steel, FLAT);
      for (let k = 0; k < 6; k++) b.box(flat, s * 0.4, 0.13, -0.38 + k * 0.15, 0.18, 0.265, 0.04, metal, FLAT);
    }
    b.box(flat, 0, 0.31, 0, 0.5, 0.08, 0.44, metal);
    b.box(flat, 0, 0.65, 0, 0.6, 0.62, 0.52, CREAM);
    b.box(flat, 0, 0.98, 0, 0.52, 0.05, 0.44, pale);
    b.box(flat, 0, 0.68, -0.27, 0.36, 0.28, 0.03, pale);
    b.box(flat, 0, 0.74, -0.29, 0.26, 0.1, 0.02, c.top, FLAT);
    for (let k = 0; k < 3; k++) b.box(flat, -0.1 + k * 0.1, 0.6, -0.29, 0.05, 0.05, 0.03, k ? dark : c.horizon, FLAT);
    for (const s of [-1, 1]) for (const y of [0.42, 0.9]) b.box(flat, s * 0.25, y, -0.265, 0.035, 0.035, 0.02, steel, FLAT);
    /* A pack on its back with two vents. */
    b.box(flat, 0, 0.68, 0.32, 0.4, 0.42, 0.14, steel);
    for (const y of [0.6, 0.7, 0.8]) b.box(flat, 0, y, 0.395, 0.28, 0.03, 0.02, INK, FLAT);
    b.box(flat, 0, 1.03, 0, 0.18, 0.1, 0.18, dark);
    b.box(flat, 0, 1.25, 0, 0.5, 0.36, 0.42, CREAM);
    b.box(flat, 0, 1.45, 0, 0.42, 0.05, 0.34, pale);
    b.box(flat, 0, 1.26, -0.22, 0.4, 0.2, 0.04, INK, FLAT);
    for (const s of [-1, 1]) {
      b.box(flat, s * 0.09, 1.27, -0.245, 0.08, 0.08, 0.02, c.horizon, FLAT);
      b.box(flat, s * 0.27, 1.25, 0, 0.05, 0.16, 0.16, dark);
      b.box(flat, s * 0.34, 0.82, 0, 0.1, 0.16, 0.16, dark);
      /* One of them holds its left arm out to the side, and that arm is drawn with what it holds. */
      if (reach && s < 0) continue;
      b.box(flat, s * 0.38, 0.73, -0.12, 0.1, 0.1, 0.44, steel);
      b.box(flat, s * 0.38, 0.73, -0.34, 0.14, 0.14, 0.08, dark);
      for (const e of [-0.04, 0.04]) b.box(flat, s * 0.38 + e, 0.73, -0.43, 0.035, 0.09, 0.12, INK, FLAT);
    }
    b.box(flat, 0.16, 1.58, 0, 0.035, 0.24, 0.035, dark);
    b.box(flat, 0.16, 1.73, 0, 0.09, 0.09, 0.09, c.accent, FLAT);
    extra(b);
    return b.geometry();
  };
  /* The one on the hoist stands beside the empty place, so the tile at its side rises straight into it. */
  const stand = yard(-4.8, AZ - 0.75);
  /* The packer goes straight along the front of the shop, the way it faces. */
  const path = sub(f, 0, on(23, 0).o.y - f.o.y + 0.02, -8.9);
  return {
    front: f.z.clone().negate(),
    side: f.x.clone(),
    /* One looks out from the balcony with a spyglass. One rides the hoist at the ad board and lifts a new tile into the empty place. One carries parcels from the bench to the handcart. */
    scout: {
      geometry: robot((b) => {
        b.box(flat, 0.09, 1.27, -0.42, 0.13, 0.13, 0.34, dark);
        b.box(flat, 0.09, 1.27, -0.68, 0.1, 0.1, 0.24, steel);
        b.box(flat, 0.09, 1.27, -0.82, 0.15, 0.15, 0.05, dark);
      }),
      at: point(watch, 5.24, 0.01, -1),
    },
    climber: {
      geometry: robot((b) => {
        /* The new tile, the same size as the empty place and just in front of it: a picture of a parcel, a few lines, and a price block. */
        const T0 = sub(flat, -1.28, 0.88, 0.47);
        b.box(T0, 0, 0, 0, 1.58, 1.28, 0.06, CREAM);
        b.box(T0, -0.29, 0.16, -0.05, 0.52, 0.52, 0.05, c.horizon);
        b.box(T0, -0.29, 0.16, -0.08, 0.1, 0.52, 0.012, CREAM, FLAT);
        for (const [y, w, h] of [[0.31, 0.42, 0.13], [0.1, 0.42, 0.065], [-0.03, 0.32, 0.065]] as const) b.box(T0, 0.43, y, -0.035, w, h, 0.02, dark, FLAT);
        b.box(T0, 0, -0.44, -0.035, 1.28, 0.16, 0.02, c.top, FLAT);
        /* The shelf it rides up on, held out from the platform, with a clip at each end. */
        b.box(flat, -1.02, 0.19, 0.44, 2.1, 0.07, 0.2, steel);
        for (const x of [-1.95, -0.62]) b.box(flat, x, 0.27, 0.41, 0.1, 0.16, 0.06, dark);
        rod(b, point(flat, -0.5, -0.1, 0.3), point(flat, -1.7, 0.16, 0.44), 0.06, metal);
        /* Its left arm, out to the side, with a hand on the edge of the tile. */
        rod(b, point(flat, -0.36, 0.82, 0), point(flat, -0.56, 0.9, 0.3), 0.1, steel);
        b.box(flat, -0.56, 0.9, 0.36, 0.16, 0.16, 0.1, dark);
        /* The platform it stands on, its toe boards and hand rails, and the clamp that grips the mast. */
        b.box(flat, 0, -0.05, 0, 1.16, 0.08, 1.1, timber, PLANK);
        b.box(flat, 0, -0.14, 0, 1, 0.1, 0.12, metal);
        b.box(flat, 0, -0.02, -0.56, 1.16, 0.16, 0.04, metal);
        b.box(flat, 0.25, 0.1, 0.66, 0.6, 0.5, 0.18, metal);
        for (const s of [-1, 1]) {
          const back = s < 0 ? 0.1 : 0.5;
          b.box(flat, s * 0.58, -0.02, 0, 0.04, 0.16, 1.1, metal);
          for (const z of [-0.5, back]) b.box(flat, s * 0.56, 0.4, z, 0.05, 0.9, 0.05, metal, FLAT);
          for (const y of [0.45, 0.85]) b.box(flat, s * 0.56, y, (back - 0.5) / 2, 0.045, 0.045, back + 0.55, metal, FLAT);
        }
        b.box(flat, 0.28, 0.85, 0.5, 0.56, 0.045, 0.045, metal, FLAT);
      }, true),
      at: point(stand, 0, 1.7, 0),
    },
    carrier: {
      geometry: robot((b) => {
        b.box(flat, 0, 0.92, -0.64, 0.62, 0.42, 0.46, card);
        b.box(flat, 0, 0.92, -0.64, 0.1, 0.434, 0.474, CREAM, FLAT);
        b.box(flat, 0.19, 0.96, -0.876, 0.15, 0.12, 0.012, snow, FLAT);
      }),
      from: point(path, 4.6, 0, 0),
      to: point(path, 7.6, 0, 0),
    },
  };
}

/** A wire or rope that hangs between two points. */
function cord(b: Build, p: THREE.Vector3, q: THREE.Vector3, sag: number, color: string) {
  const n = 5;
  const at = (k: number) => {
    const t = k / n;
    const o = p.clone().lerp(q, t);
    o.y -= sag * 4 * t * (1 - t);
    return o;
  };
  for (let k = 0; k < n; k++) rod(b, at(k), at(k + 1), 0.04, color);
}
