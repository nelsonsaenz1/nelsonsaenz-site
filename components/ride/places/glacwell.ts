import * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { BRICK, Build, dice, FLAT, frame, ICE, mix, PLANK, point, sub, tilt, type Frame } from "../kit";
import { archring, archwall, building, bulbs, crate, CREAM, deck, G, INK, lantern, pane, plane, rod, WARM, type Look, type Plane } from "../parts";

/** Glacwell: a small shop on an ice floe, run by three robots, with one lit window for the person in charge. */
export function glacwell(solid: Build, glow: Build, planes: Record<string, Plane>) {
  const c = stops[4]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(4, d), out, lift, turn);
  const ice = mix(c.horizon, c.accent, 0.78);
  const blue = mix(c.horizon, c.accent, 0.35);
  const dark = mix(c.deep, c.top, 0.5);
  const pale = mix(c.accent, CREAM, 0.45);
  const snow = mix(c.accent, "#ffffff", 0.6);
  const metal = mix(c.deep, INK, 0.4);
  const timber = mix(c.top, c.horizon, 0.3);
  [18, 23, 25, 24, 22, 16].forEach((w, i) => solid.pile(at(7.5 + i * 5, i % 2 ? 0.8 : -0.6, G), 0, 0, w, 5.02, 0, ice, ICE));
  solid.pile(at(13, -13, G, 0.35), 0, 0, 9, 11, -2.2, blue, ICE);
  solid.pile(at(25, 14, G, -0.4), 0, 0, 10, 13, -3.4, blue, ICE);
  solid.pile(at(8, 9, G, 0.6), 0, 0, 6, 6, -5, blue, ICE);
  /* Icebergs: slabs of ice stacked a little askew, each smaller than the one under it. */
  const berg = (d: number, out: number, w: number, top: number, tone: string, seed: number) => {
    const roll = dice(seed);
    const base = top * 0.3;
    solid.pile(at(d, out, G, roll()), 0, 0, w, w * 1.2, base, tone, ICE);
    let y = base;
    let s = w;
    for (let k = 0; k < 5; k++) {
      s *= 0.74;
      const h = ((top - base) / 5) * (1.3 - k * 0.15);
      solid.box(at(d, out, G, roll() * 2), (roll() - 0.5) * w * 0.18, y + h / 2, (roll() - 0.5) * w * 0.18, s, h, s * 1.15, mix(tone, "#ffffff", 0.07 * (k + 1)), ICE);
      y += h;
    }
  };
  berg(31, -10.5, 7, 5.5, c.accent, 3);
  berg(33, 10, 6, 3.6, c.accent, 5);
  berg(42, -20, 11, 9, blue, 7);
  berg(4, -21, 9, 6.5, blue, 9);
  berg(40, 21, 10, 7.5, mix(blue, c.accent, 0.5), 11);
  berg(16, 24, 7, 4.2, c.accent, 13);

  const f = at(20, 0, G);
  const [W, H, D, T, R, SP] = [10, 8, 9, 0.5, 2.3, 2];
  const wall = mix(c.top, c.horizon, 0.42);
  const L: Look = { wall, pier: mix(wall, CREAM, 0.15), stone: pale, dark, metal };
  for (const s of [-1, 1]) {
    solid.box(f, s * (W / 2 - T / 2), H / 2, 0, T, H, D, wall, PLANK);
    /* Posts at the corners and a beam at each floor, the way a timber building is framed. */
    for (const e of [-1, 1]) solid.box(f, s * (W / 2 - 0.02), H / 2, e * (D / 2 - 0.16), 0.34, H, 0.34, timber);
    for (const y of [0.2, 4.6, H - 0.15]) solid.box(f, s * (W / 2 + 0.03), y, 0, 0.12, 0.3, D, timber);
  }
  archwall(solid, f, -D / 2 + T / 2, W, H, T, R, SP, wall, PLANK);
  archwall(solid, f, D / 2 - T / 2, W, H, T, R, SP, wall, PLANK);
  const front = sub(f, 0, 0, -D / 2);
  const rear = sub(f, 0, 0, D / 2, Math.PI);
  /* The arch is cut blocks of ice. */
  archring(solid, front, T / 2, R, SP, T + 0.5, { ...L, stone: snow, dark: blue }, 13);
  archring(solid, rear, T / 2, R, SP, T + 0.5, { ...L, stone: snow, dark: blue }, 13);
  solid.box(f, 0, 0.04, 0, W - 2 * T, 0.08, D - 2 * T, mix(c.top, c.accent, 0.3), PLANK);
  /* A pitched roof under snow, with icicles along both eaves. */
  const rise = 2.3;
  const ang = Math.atan2(rise, W / 2);
  const len = Math.hypot(rise, W / 2) + 0.7;
  for (const s of [-1, 1]) {
    const S = tilt(f, s * (W / 4 + 0.15), H + rise / 2 - 0.08, 0, -s * ang);
    solid.box(S, 0, 0, 0, len, 0.22, D + 1.2, dark, PLANK);
    solid.box(S, s * -0.2, 0.17, 0, len * 0.86, 0.14, D + 0.9, snow, FLAT);
    const drip = dice(s + 20);
    for (let z = -D / 2 - 0.5; z < D / 2 + 0.5; z += 0.27) {
      const l = 0.15 + drip() * 0.7;
      solid.box(f, s * (W / 2 + 0.52), H - 0.34 - l / 2, z, 0.07, l, 0.07, snow, FLAT);
    }
  }
  solid.box(f, 0, H + rise + 0.12, 0, 0.5, 0.2, D + 1.3, snow, FLAT);
  for (const z of [-D / 2 + T / 2, D / 2 - T / 2]) for (let k = 0; k < 7; k++) solid.box(f, 0, H + ((k + 0.5) * rise) / 7, z, W * (1 - (k + 0.5) / 7), rise / 7 + 0.01, T, wall, PLANK);
  /* A chimney, and a small deck up top for the one who keeps watch. */
  solid.box(f, 2.6, H + 2, 1.5, 0.9, 2.6, 0.9, pale, BRICK);
  solid.box(f, 2.6, H + 3.36, 1.5, 1.1, 0.14, 1.1, snow, FLAT);
  solid.box(f, -2.4, 9.52, -3.3, 1.7, 0.1, 1.7, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    solid.box(f, -2.4 + a * 0.78, 9.1, -3.3 + b * 0.78, 0.08, 1.8, 0.08, timber);
  }
  for (const b of [-1, 1]) solid.box(f, -2.4, 10.1, -3.3 + b * 0.78, 1.64, 0.06, 0.06, timber);
  for (const a of [-1, 1]) solid.box(f, -2.4 + a * 0.78, 10.1, -3.3, 0.06, 0.06, 1.64, timber);

  /* The sign over the door, in a dark frame with icicles under it and a lantern at each end. */
  solid.box(front, 0, 6.05, -0.14, 5.9, 1.6, 0.26, dark);
  solid.box(front, 0, 6.05, -0.29, 5.5, 1.25, 0.06, CREAM, FLAT);
  for (const s of [-1, 1]) solid.box(front, 0, 6.05 + s * 0.84, -0.2, 6.1, 0.1, 0.42, timber);
  planes.glacwell = plane(sub(front, 0, 6.05, -0.34), 5.2, 1.07, along(4, -40), along(4, 16));
  const drip = dice(41);
  for (let x = -2.9; x < 2.95; x += 0.26) {
    const l = 0.12 + drip() * 0.5;
    solid.box(front, x, 5.16 - l / 2, -0.3, 0.06, l, 0.06, snow, FLAT);
  }
  for (const s of [-1, 1]) {
    solid.box(front, s * 3.5, 6.5, -0.4, 0.08, 0.08, 0.7, metal);
    lantern(solid, glow, sub(front, s * 3.5, 0, -0.7), 6.05, 1.3);
  }
  /* A window in the gable, dark, and one beside the sign with the light on: the one human in charge. */
  pane(solid, glow, sub(front, 0, 8.3, 0), 1.2, 1.3, false, 3, L, true);
  pane(solid, glow, sub(front, 4.05, 5.5, 0), 1.2, 1.5, true, 90, L, false);
  for (const s of [-1, 1]) solid.box(front, 4.05 + s * 0.86, 6.25, -0.06, 0.46, 1.5, 0.06, timber, PLANK);

  /* Inside: shelves of parcels down both walls, a counter, and two lamps. */
  const parcel = dice(17);
  for (const s of [-1, 1]) {
    for (const z of [-3.9, -1.3, 1.3, 3.9]) solid.box(f, s * 4.1, 2.2, z, 0.7, 4.4, 0.1, timber);
    for (let r = 0; r < 5; r++) {
      solid.box(f, s * 4.1, 0.4 + r * 0.95, 0, 0.74, 0.08, 7.9, timber, PLANK);
      for (let z = -3.7; z < 3.6; ) {
        const pw = 0.4 + parcel() * 0.5;
        const ph = 0.3 + parcel() * 0.45;
        if (parcel() < 0.85) solid.box(f, s * 4.05, 0.44 + r * 0.95 + ph / 2, z + pw / 2, 0.56, ph, pw, [CREAM, blue, pale, mix(c.top, c.horizon, 0.6)][Math.floor(parcel() * 4)]!);
        z += pw + 0.08;
      }
    }
    solid.box(f, s * 2.3, 6.9, 0, 0.03, 1.6, 0.03, metal, FLAT);
    solid.box(f, s * 2.3, 6.05, 0, 0.7, 0.1, 0.7, metal);
    glow.box(f, s * 2.3, 5.93, 0, 0.28, 0.14, 0.28, WARM, FLAT);
  }
  /* Out front: a ladder to the sign, crates on a pallet, a sled, two lamp posts and a string of bulbs between them. */
  for (const s of [-1, 1]) solid.box(f, -3.75 + s * 0.3, 2.6, -4.95, 0.08, 5.2, 0.08, dark);
  for (let i = 0; i < 8; i++) solid.box(f, -3.75, 0.5 + i * 0.62, -4.95, 0.6, 0.07, 0.07, dark);
  const stack = sub(f, 7.9, 0, -5.9);
  for (let k = 0; k < 5; k++) solid.box(stack, 0, 0.07, -0.9 + k * 0.45, 2.4, 0.08, 0.3, timber, PLANK);
  crate(solid, stack, -0.55, 0.12, 0, 1, mix(c.top, c.horizon, 0.6), dark);
  crate(solid, stack, 0.55, 0.12, 0.2, 1, mix(c.top, c.horizon, 0.5), dark);
  crate(solid, stack, 0, 1.12, 0.1, 0.9, CREAM, dark);
  const sled = sub(f, -6.6, 0, -6.4, 0.5);
  for (const s of [-1, 1]) solid.box(sled, s * 0.4, 0.06, 0, 0.08, 0.1, 2.4, dark);
  for (let k = 0; k < 5; k++) solid.box(sled, 0, 0.3, -0.9 + k * 0.45, 1, 0.06, 0.34, timber, PLANK);
  for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) solid.box(sled, s * 0.4, 0.2, z, 0.06, 0.24, 0.06, dark);
  crate(solid, sled, 0, 0.33, 0, 0.7, pale, dark);
  const poles = [-1, 1].map((s) => {
    const p = at(9.5, s * 4.6, G);
    solid.box(p, 0, 0.2, 0, 0.3, 0.4, 0.3, dark);
    solid.box(p, 0, 2.2, 0, 0.12, 4.4, 0.12, timber);
    solid.box(p, 0, 4.5, 0, 0.5, 0.14, 0.5, snow, FLAT);
    lantern(solid, glow, sub(p, 0, 0, -0.3), 3.6, 1.2);
    solid.box(p, 0, 3.95, -0.15, 0.06, 0.06, 0.4, dark);
    return point(p, 0, 4.3, 0);
  });
  bulbs(solid, glow, poles[0]!, poles[1]!, 0.9, 13, dark);
  for (const s of [-1, 1]) bulbs(solid, glow, poles[s < 0 ? 0 : 1]!, point(front, s * 4.9, 7.6, -0.3), 0.7, 11, dark);
  /* Stakes and a rope along the edge of the ice. */
  for (const s of [-1, 1]) {
    let last: THREE.Vector3 | null = null;
    for (let d = 8; d <= 34; d += 3.25) {
      if (d > 14 && d < 27) {
        last = null;
        continue;
      }
      const p = at(d, s * 7.4, G);
      solid.box(p, 0, 0.45, 0, 0.14, 0.9, 0.14, c.accent);
      solid.box(p, 0, 0.93, 0, 0.2, 0.08, 0.2, snow, FLAT);
      const here = point(p, 0, 0.75, 0);
      if (last) rod(solid, last, here, 0.04, dark);
      last = here;
    }
  }

  /* The robots, built facing back down the rail so they only have to move. */
  const flat: Frame = { o: new THREE.Vector3(), x: f.x, y: f.y, z: f.z };
  const robot = (extra: (b: Build) => void) => {
    const b = new Build();
    b.box(flat, 0, 0.14, 0, 0.74, 0.28, 0.86, dark);
    for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) b.box(flat, s * 0.4, 0.12, z, 0.1, 0.24, 0.24, INK);
    b.box(flat, 0, 0.62, 0, 0.6, 0.68, 0.52, CREAM);
    b.box(flat, 0, 0.66, -0.27, 0.34, 0.26, 0.03, pale);
    for (let k = 0; k < 3; k++) b.box(flat, -0.1 + k * 0.1, 0.52, -0.275, 0.05, 0.05, 0.03, k ? dark : c.accent, FLAT);
    b.box(flat, 0, 1, 0, 0.2, 0.1, 0.2, dark);
    b.box(flat, 0, 1.22, 0, 0.5, 0.4, 0.44, CREAM);
    b.box(flat, 0, 1.24, -0.23, 0.38, 0.16, 0.04, INK, FLAT);
    for (const s of [-1, 1]) b.box(flat, s * 0.09, 1.24, -0.255, 0.07, 0.07, 0.02, c.horizon, FLAT);
    b.box(flat, 0.16, 1.54, 0, 0.04, 0.28, 0.04, dark);
    b.box(flat, 0.16, 1.7, 0, 0.09, 0.09, 0.09, c.accent, FLAT);
    for (const s of [-1, 1]) {
      b.box(flat, s * 0.34, 0.8, 0, 0.1, 0.16, 0.16, dark);
      b.box(flat, s * 0.38, 0.72, -0.12, 0.12, 0.12, 0.5, dark);
      b.box(flat, s * 0.38, 0.72, -0.4, 0.16, 0.16, 0.1, INK);
    }
    extra(b);
    return b.geometry();
  };
  return {
    front: f.z.clone().negate(),
    side: f.x.clone(),
    /* One looks out from the roof. One is up the ladder at the sign. One carries crates. */
    scout: { geometry: robot((b) => b.box(flat, 0.1, 1.24, -0.52, 0.14, 0.14, 0.6, dark)), at: point(f, -2.4, 9.58, -3.3) },
    climber: { geometry: robot((b) => b.box(flat, 0, 0.95, -0.42, 0.5, 0.36, 0.08, CREAM)), at: point(f, -3.75, 1.5, -5.5) },
    carrier: { geometry: robot((b) => crate(b, flat, 0, 0.55, -0.6, 0.5, mix(c.top, c.horizon, 0.6), dark)), from: point(f, 3.1, 0.08, -5.7), to: point(f, 6.1, 0.08, -6.1) },
  };
}

