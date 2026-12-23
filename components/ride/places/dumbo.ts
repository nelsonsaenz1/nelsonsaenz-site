import * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { BRICK, Build, COBBLE, dice, FLAT, frame, mix, PLANK, point, STONE, sub, tilt, type Frame } from "../kit";
import { archring, archwall, board, building, bulbs, cornice, crate, CREAM, drum, escape, G, HALF, INK, lantern, marquee, plane, rod, slab, streetlamp, WARM, type Look, type Plane } from "../parts";

/** Dumbo, Brooklyn: a cobbled street between brick warehouses, the office at the end of it, and the Manhattan Bridge behind. */
export function dumbo(solid: Build, glow: Build, planes: Record<string, Plane>) {
  const c = stops[3]!;
  const at = (d: number, out = 0, lift = 0, turn = 0) => frame(along(3, d), out, lift, turn);
  const stone = mix(c.deep, c.horizon, 0.2);
  const cobble = mix(c.deep, c.horizon, 0.16);
  const shade = mix(c.deep, c.top, 0.5);
  const pale = mix(c.horizon, CREAM, 0.42);
  const metal = mix(c.deep, INK, 0.45);
  const wood = mix(c.deep, c.accent, 0.45);
  const looks: Look[] = [
    { wall: mix(c.top, c.horizon, 0.2), pier: mix(c.top, c.horizon, 0.3), stone: pale, dark: shade, metal },
    { wall: mix(c.deep, c.accent, 0.3), pier: mix(c.deep, c.accent, 0.4), stone: mix(c.accent, CREAM, 0.3), dark: shade, metal },
    { wall: mix(c.top, c.accent, 0.18), pier: mix(c.top, c.accent, 0.28), stone: pale, dark: shade, metal },
  ];

  /* The ground steps down with the rail, and each step stands in the water as a sea wall. A cobbled road runs down the middle, between two stone sidewalks. */
  for (let d = -8; d < 46; d += 4) {
    const f = at(d + 2);
    const inside = d >= 26 && d < 40;
    solid.pile(f, 0, 0, 60, 4.02, G - (inside ? 0.6 : 0.3), stone, STONE);
    if (inside) continue;
    solid.box(f, 0, G - 0.15, 0, 7.4, 0.3, 4.02, cobble, COBBLE);
    for (const s of [-1, 1]) {
      solid.box(f, s * 4.6, G - 0.07, 0, 1.8, 0.46, 4.02, mix(stone, CREAM, 0.14), STONE);
      solid.box(f, s * 3.66, G - 0.06, 0, 0.16, 0.5, 4.02, pale, FLAT);
    }
  }
  /* The wall facing the river has a row of arches, like the old stores on the waterfront. */
  const face = at(-8);
  solid.box(face, 0, G - 1.5, -0.06, 60.4, 0.4, 0.3, pale);
  for (let i = -3; i <= 3; i++) {
    solid.box(face, i * 8, G - 6, -0.05, 4, 5, 0.3, shade, FLAT);
    solid.box(face, i * 8, G - 3.1, -0.05, 2.6, 0.8, 0.3, shade, FLAT);
    solid.box(face, i * 8, G - 2.55, -0.1, 0.7, 0.5, 0.3, pale);
  }
  /* A crossing painted on the cobbles where the street begins. */
  for (let k = 0; k < 7; k++) solid.box(at(-6), -3 + k, G + 0.006, 0, 0.5, 0.012, 2.2, CREAM, FLAT);

  const row: [number, number, number, number, number][] = [
    [-3, -10.3, 3, 10, 0],
    [8, -10.3, 4, 11, 1],
    [19.5, -10.3, 3, 12, 2],
    [-2.5, 10.3, 3, 11, 1],
    [8.5, 10.3, 4, 11, 2],
    [20, 10.3, 2, 12, 0],
  ];
  row.forEach(([d, out, floors, deep, look], i) =>
    building(solid, glow, at(d, out, G), 9.6, deep, looks[look]!, {
      bays: 4,
      sideBays: 4,
      floors,
      rate: 0.34,
      seed: 31 + i * 7,
      side: out < 0 ? "right" : "left",
      escape: i === 0 || i === 3 ? 1 : undefined,
      sideEscape: i === 1 || i === 4 ? 1 : undefined,
      arched: i % 2 === 0,
      accent: c.accent,
      wood,
    }),
  );
  /* Taller buildings a block back on both sides. */
  const back: [number, number, number, number][] = [[-1, -22.5, 13, 19], [12.5, -23, 14, 25.5], [2, 22.5, 13, 22], [15.5, 23, 14, 17.5], [27, -22.5, 12, 21], [28, 22.5, 12, 24.5]];
  back.forEach(([d, out, w, h], i) => slab(solid, glow, at(d, out, G), w, h, 11, looks[i % 3]!, 60 + i, 0.3, wood));

  /* The street itself: lamps, a hydrant, crates by the loading doors, bins, and strings of bulbs from one side to the other. */
  for (const [d, s] of [[1, 1], [11, -1], [21, 1], [-6, -1]] as const) streetlamp(solid, glow, at(d, s * 4.25, G + 0.16, s > 0 ? 0 : Math.PI), metal);
  const hyd = at(5, -4.1, G + 0.16);
  solid.box(hyd, 0, 0.3, 0, 0.22, 0.6, 0.22, c.accent);
  solid.box(hyd, 0, 0.64, 0, 0.28, 0.08, 0.28, c.accent);
  solid.box(hyd, 0, 0.74, 0, 0.14, 0.12, 0.14, c.accent);
  for (const s of [-1, 1]) solid.box(hyd, s * 0.16, 0.42, 0, 0.1, 0.12, 0.12, pale);
  const yard = at(15, 4.6, G + 0.16);
  crate(solid, yard, 0.2, 0, 0, 0.8, wood, metal);
  crate(solid, yard, 0.3, 0.8, 0.1, 0.6, mix(wood, CREAM, 0.2), metal);
  crate(solid, yard, 0.1, 0, 1, 0.7, wood, metal);
  for (const [d, s] of [[-1, 1], [9, -1], [18, -1]] as const) {
    const bin = at(d, s * 4.7, G + 0.16);
    drum(solid, bin, 0.45, 0.3, 0.9, metal);
    drum(solid, bin, 0.92, 0.33, 0.06, shade);
  }
  /* A bench, and two planters with something growing in them. */
  const bench = at(13, -4.9, G + 0.16);
  solid.box(bench, 0, 0.45, 0, 0.5, 0.07, 1.8, wood, PLANK);
  solid.box(bench, -0.24, 0.8, 0, 0.06, 0.5, 1.8, wood, PLANK);
  for (const z of [-0.8, 0.8]) solid.box(bench, 0, 0.22, z, 0.44, 0.44, 0.07, metal);
  for (const [d, s] of [[3, 1], [23, -1]] as const) {
    const pot = at(d, s * 4.9, G + 0.16);
    solid.box(pot, 0, 0.3, 0, 0.8, 0.6, 0.8, pale, STONE);
    const leaf = dice(d + 40);
    for (let k = 0; k < 9; k++) solid.box(sub(pot, 0, 0, 0, leaf() * 3), (leaf() - 0.5) * 0.5, 0.75 + leaf() * 0.7, (leaf() - 0.5) * 0.5, 0.36, 0.3, 0.36, mix(c.accent, c.horizon, leaf() * 0.6), FLAT);
  }
  for (const [d, y] of [[3, 7.2], [10, 8.2], [17, 7.6]] as const) bulbs(solid, glow, point(at(d, -5.5, G), 0, y, 0), point(at(d, 5.5, G), 0, y, 0), 1.2, 15, metal);

  /* The office. The rail goes in under a stone arch, past four desks, and out by another arch over the water. */
  const f = at(33, 0, G - 0.1);
  const [W, H, D, T, R, SP] = [18, 8.4, 14, 0.6, 2.9, 2.6];
  const wall = mix(c.top, c.accent, 0.36);
  const OL: Look = { wall, pier: mix(wall, CREAM, 0.12), stone: pale, dark: shade, metal };
  for (const s of [-1, 1]) {
    solid.box(f, s * (W / 2 - T / 2), H / 2, 0, T, H, D, wall, BRICK);
    solid.box(f, s * 15.5, -0.35, 0, 13, 0.7, D, stone, STONE);
  }
  solid.box(f, 0, H + 0.2, 0, W + 0.4, 0.4, D + 0.4, shade);
  archwall(solid, f, -D / 2 + T / 2, W, H, T, R, SP, wall, BRICK);
  archwall(solid, f, D / 2 - T / 2, W, H, T, R, SP, wall, BRICK);
  const front = sub(f, 0, 0, -D / 2);
  const rear = sub(f, 0, 0, D / 2, Math.PI);
  archring(solid, front, T / 2, R, SP, T + 0.5, OL, 17);
  archring(solid, rear, T / 2, R, SP, T + 0.5, OL, 17);
  for (const F of [front, rear]) {
    cornice(solid, F, W, H - 0.1, OL);
    /* Big stones up both corners, and two tall windows of small panes under brick arches. */
    for (const s of [-1, 1]) {
      for (let k = 0; k < 14; k++) solid.box(F, s * (W / 2 - (k % 2 ? 0.3 : 0.42)), 0.3 + k * 0.58, -0.06, k % 2 ? 0.6 : 0.84, 0.5, 0.14, k % 2 ? pale : mix(pale, shade, 0.2), STONE);
      const P = sub(F, s * 6.2, 1.2, 0);
      glow.box(P, 0, 1.5, -0.02, 2.3, 3, 0.04, WARM, FLAT);
      for (const k of [-1, 0, 1]) solid.box(P, k * 0.58, 1.5, -0.06, 0.05, 3, 0.06, metal, FLAT);
      for (let k = 1; k < 5; k++) solid.box(P, 0, k * 0.6, -0.06, 2.3, 0.05, 0.06, metal, FLAT);
      solid.box(P, 0, -0.06, -0.14, 2.7, 0.12, 0.28, pale);
      for (const e of [-1, 1]) solid.box(P, e * 1.2, 1.5, -0.08, 0.1, 3, 0.16, metal);
      for (let k = -3; k <= 3; k++) solid.box(tilt(P, k * 0.37, 3.16 + (9 - k * k) * 0.02, -0.1, -k * 0.07), 0, 0, 0, 0.38, 0.3, 0.2, k ? OL.pier : pale, k ? BRICK : STONE);
    }
  }
  /* Over the arch: the sign, in a frame of bulbs, with a lantern on a bracket to each side. */
  const sign = sub(front, 0, 6.85, -0.36);
  marquee(solid, glow, sign, 8.2, 1.9, shade, INK);
  planes.officehours = plane(sub(sign, 0, 0, -0.08), 8.2, 1.9, along(3, -45), along(3, 27));
  for (const s of [-1, 1]) {
    solid.box(front, s * 4.6, 4.4, -0.3, 0.1, 0.1, 0.6, metal);
    rod(solid, point(front, s * 4.6, 3.9, -0.05), point(front, s * 4.6, 4.4, -0.5), 0.05, metal);
    lantern(solid, glow, sub(front, s * 4.6, 0, -0.55), 4.05, 1.5);
  }
  /* A flag on the roof. */
  solid.box(f, 6.5, H + 2.6, -D / 2 + 0.6, 0.08, 4.4, 0.08, metal);
  solid.box(f, 7.2, H + 4.3, -D / 2 + 0.6, 1.3, 0.8, 0.04, c.accent, FLAT);

  /* Inside: a board floor, iron columns under timber beams, tall windows down both sides, and the desks. */
  const floor = mix(c.deep, c.horizon, 0.34);
  const timber = mix(c.deep, c.accent, 0.4);
  const iron = mix(metal, c.horizon, 0.3);
  solid.box(f, 0, 0.03, 0, W - 2 * T, 0.06, D - 2 * T, floor, PLANK);
  for (let x = -7.7; x < 8; x += 1.4) solid.box(f, x, H - 0.16, 0, 0.14, 0.32, D - 2 * T, timber);
  for (const z of [-3.6, 0, 3.6]) {
    solid.box(f, 0, H - 0.55, z, W - 2 * T, 0.46, 0.36, timber, PLANK);
    for (const s of [-1, 1]) {
      solid.box(f, s * 3.9, 0.2, z, 0.5, 0.4, 0.5, iron);
      solid.box(f, s * 3.9, 0.5, z, 0.36, 0.2, 0.36, iron);
      solid.box(f, s * 3.9, H / 2 - 0.15, z, 0.22, H - 1.5, 0.22, iron);
      solid.box(f, s * 3.9, H - 0.98, z, 0.36, 0.14, 0.36, iron);
      solid.box(f, s * 3.9, H - 0.84, z, 0.56, 0.14, 0.56, iron);
      /* The window in the side wall, bright with the evening outside. */
      const x = s * (W / 2 - T);
      glow.box(f, x - s * 0.02, 4.3, z, 0.06, 3.2, 2.3, mix(c.horizon, CREAM, 0.5), FLAT);
      for (const k of [-1, 0, 1]) solid.box(f, x - s * 0.07, 4.3, z + k * 0.58, 0.05, 3.2, 0.06, metal, FLAT);
      for (const k of [-1, 0, 1]) solid.box(f, x - s * 0.07, 4.3 + k * 0.8, z, 0.05, 0.06, 2.3, metal, FLAT);
      solid.box(f, x - s * 0.13, 2.62, z, 0.26, 0.12, 2.6, pale);
      /* A lamp hung low over where the desks are. */
      solid.box(f, s * 6, 6.3, z, 0.03, 2.8, 0.03, metal, FLAT);
      solid.box(f, s * 6, 4.82, z, 0.8, 0.1, 0.8, metal);
      solid.box(f, s * 6, 4.93, z, 0.4, 0.14, 0.4, metal);
      glow.box(f, s * 6, 4.7, z, 0.3, 0.14, 0.3, WARM, FLAT);
    }
  }
  /* A duct along the ceiling on each side. */
  for (const s of [-1, 1]) {
    solid.box(f, s * 7.4, 7.2, 0, 0.6, 0.5, D - 2 * T - 0.4, mix(metal, pale, 0.25));
    for (let z = -5.5; z < 6; z += 1.6) solid.box(f, s * 7.4, 7.2, z, 0.66, 0.56, 0.08, metal);
  }
  const screen = dice(5);
  for (const s of [-1, 1]) {
    for (const z of [-3.2, 3.2]) {
      /* A desk against the wall: two screens with a few lines on each, a keyboard, a cup, and a chair pushed back from it. */
      const P = sub(f, s * 6, 0.06, z, s > 0 ? 0 : Math.PI);
      solid.box(P, 0, 1.02, 0, 1.9, 0.1, 3, timber, PLANK);
      for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(P, a * 0.85, 0.5, b * 1.4, 0.08, 1, 0.08, metal);
      solid.box(P, 0, 0.3, 0, 0.06, 0.06, 2.8, metal);
      for (const m of [-0.7, 0.7]) {
        solid.box(P, 0.5, 1.09, m, 0.3, 0.04, 0.4, metal);
        solid.box(P, 0.56, 1.32, m, 0.06, 0.45, 0.08, metal);
        solid.box(P, 0.52, 1.75, m, 0.08, 0.74, 1.22, INK);
        glow.box(P, 0.47, 1.75, m, 0.02, 0.64, 1.12, c.accent, FLAT);
        for (let k = 0; k < 6; k++) {
          const len = 0.2 + screen() * 0.6;
          glow.box(P, 0.455, 1.98 - k * 0.09, m - 0.48 + len / 2 + (k % 3) * 0.06, 0.01, 0.035, len, k % 4 ? CREAM : WARM, FLAT);
        }
      }
      solid.box(P, -0.1, 1.09, 0, 0.3, 0.03, 0.9, INK);
      solid.box(P, -0.1, 1.09, 0.7, 0.12, 0.04, 0.08, INK);
      solid.box(P, 0.1, 1.14, -1.2, 0.13, 0.15, 0.13, CREAM);
      solid.box(P, -0.5, 1.09, 1.1, 0.4, 0.04, 0.3, pale);
      solid.box(P, -1.3, 0.62, 0, 0.62, 0.1, 0.62, shade);
      solid.box(P, -1.6, 1.08, 0, 0.08, 0.78, 0.56, shade);
      solid.box(P, -1.3, 0.34, 0, 0.08, 0.5, 0.08, metal);
      for (const a of [0, HALF]) solid.box(sub(P, -1.3, 0, 0, a), 0, 0.08, 0, 0.7, 0.06, 0.08, metal);
    }
    /* Shelves of books either side of the way out. */
    const S = sub(f, s * 6.3, 0.06, D / 2 - T - 0.28);
    solid.box(S, 0, 2.1, 0.2, 3, 4.2, 0.06, shade);
    for (const e of [-1, 1]) solid.box(S, e * 1.5, 2.1, 0, 0.08, 4.2, 0.46, timber);
    const book = dice(s + 70);
    for (let r = 0; r < 5; r++) {
      solid.box(S, 0, 0.1 + r * 0.82, 0, 3, 0.07, 0.46, timber);
      for (let x = -1.4; x < 1.3; ) {
        const bw = 0.07 + book() * 0.1;
        const bh = 0.42 + book() * 0.3;
        if (book() < 0.88) solid.box(S, x + bw / 2, 0.14 + r * 0.82 + bh / 2, -0.04, bw, bh, 0.3, [c.accent, pale, c.horizon, CREAM, wall, shade][Math.floor(book() * 6)]!, FLAT);
        x += bw + 0.012;
      }
    }
    solid.box(S, 0, 4.24, 0, 3.1, 0.08, 0.5, timber);
  }
  /* By the door: a sofa and a low table on one side, a rack of machines with their lights on the other. */
  const sofa = sub(f, -7.2, 0.06, -4.6);
  solid.box(sofa, 0, 0.35, 0, 1.2, 0.4, 3, c.accent);
  solid.box(sofa, -0.5, 0.85, 0, 0.26, 0.8, 3, c.accent);
  for (const e of [-1, 1]) solid.box(sofa, 0, 0.6, e * 1.5, 1.2, 0.5, 0.24, c.accent);
  for (const e of [-0.7, 0.7]) solid.box(sofa, 0.1, 0.62, e, 0.9, 0.16, 1.3, mix(c.accent, CREAM, 0.25));
  solid.box(sofa, 1.6, 0.42, 0, 0.8, 0.07, 1.5, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(sofa, 1.6 + a * 0.33, 0.2, b * 0.65, 0.06, 0.4, 0.06, metal);
  const rack = sub(f, 7.5, 0.06, -5.2);
  solid.box(rack, 0, 1.2, 0, 1, 2.4, 1.6, INK);
  const led = dice(9);
  for (let r = 0; r < 9; r++) {
    solid.box(rack, -0.51, 0.3 + r * 0.24, 0, 0.02, 0.18, 1.4, metal);
    for (let k = 0; k < 6; k++) if (led() < 0.7) glow.box(rack, -0.53, 0.3 + r * 0.24, -0.6 + k * 0.12, 0.02, 0.05, 0.05, led() < 0.3 ? WARM : c.accent, FLAT);
  }
  for (const [x, z] of [[-7.4, -1.2], [7.4, 0]] as const) {
    const pot = sub(f, x, 0.06, z);
    solid.box(pot, 0, 0.3, 0, 0.6, 0.6, 0.6, pale);
    const leaf = dice(x + 90);
    for (let k = 0; k < 12; k++) solid.box(sub(pot, 0, 0, 0, leaf() * 3), (leaf() - 0.5) * 0.6, 0.8 + leaf() * 1.3, (leaf() - 0.5) * 0.6, 0.34, 0.26, 0.34, mix(c.accent, c.horizon, leaf() * 0.6), FLAT);
  }

  /* The Manhattan Bridge crosses behind the office at an angle, and the rail goes between the legs of its tower. */
  const bf = at(52, 0, 5, -0.963);
  const steel = mix(c.horizon, c.accent, 0.3);
  const girder = mix(c.top, c.horizon, 0.45);
  solid.box(bf, 0, 11.2, 27.5, 11, 0.5, 195, girder);
  for (const s of [-1, 1]) {
    solid.box(bf, s * 5.3, 13.2, 27.5, 0.4, 0.4, 195, steel);
    solid.box(bf, s * 5.3, 10.6, 27.5, 0.5, 0.8, 195, steel);
    for (let z = -70; z <= 125; z += 5) {
      solid.box(bf, s * 5.3, 12.2, z, 0.3, 1.6, 0.3, steel);
      /* The railing is a truss: a brace leans one way, then the other. */
      if (z < 125) rod(solid, point(bf, s * 5.3, (z / 5) % 2 ? 11.5 : 13.1, z), point(bf, s * 5.3, (z / 5) % 2 ? 13.1 : 11.5, z + 5), 0.2, steel);
    }
  }
  for (let z = -70; z <= 125; z += 5) solid.box(bf, 0, 10.75, z, 10.6, 0.4, 0.3, steel);
  const hang = (z: number) => (z < 0 ? 33.6 + (z / 56) * 20.2 : z > 80 ? 33.6 - ((z - 80) / 45) * 20.2 : 14.2 + 19.4 * ((z - 40) / 40) ** 2);
  for (const z0 of [0, 80]) {
    /* Each leg of a tower is two steel posts tied together every few yards, so it reads as open steelwork and not a wall. */
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) solid.pile(bf, s * 11, z0 + e * 1.1, 1, 1, 34, steel);
      for (let y = -14; y < 32; y += 5) {
        solid.box(bf, s * 11, y, z0, 1.3, 0.5, 3.2, girder);
        rod(solid, point(bf, s * 11, y + 0.3, z0 - 1.1), point(bf, s * 11, y + 4.7, z0 + 1.1), 0.3, girder);
      }
      solid.box(bf, s * 11, 35.1, z0, 1.2, 2.2, 1.2, steel);
      solid.box(bf, s * 11, 36.6, z0, 0.7, 0.8, 0.7, CREAM);
      solid.box(bf, s * 11, 37.5, z0, 0.2, 1.2, 0.2, steel);
    }
    solid.box(bf, 0, 8.6, z0, 22, 1.3, 1.4, steel);
    solid.box(bf, 0, 21, z0, 22, 1.2, 1.4, steel);
    solid.box(bf, 0, 30.4, z0, 19.8, 1.4, 1.4, girder);
    solid.box(bf, 0, 32.6, z0, 24.6, 2.2, 3.4, steel);
    /* The crossed braces between the legs, which is how you know this bridge from the others. */
    for (const [lo, hi] of [[9.4, 20.3], [21.7, 29.6]] as const) {
      rod(solid, point(bf, -10.4, lo, z0), point(bf, 10.4, hi, z0), 0.55, steel);
      rod(solid, point(bf, 10.4, lo, z0), point(bf, -10.4, hi, z0), 0.55, steel);
    }
  }
  for (const s of [-1, 1]) {
    for (let z = -56; z < 125; z += 2) {
      const a = hang(z);
      const b = hang(z + 2);
      rod(solid, point(bf, s * 5.3, a, z), point(bf, s * 5.3, b, z + 2), 0.34, steel);
      if (z % 4 === 0 && a > 14.6) solid.box(bf, s * 5.3, (a + 13.4) / 2, z, 0.1, a - 13.4, 0.1, steel, FLAT);
    }
  }
  /* The stone block the cables are tied into. The train runs into it and is gone. */
  solid.pile(bf, 0, -69, 14, 24, 13.6, stone, STONE);
  solid.pile(bf, 0, -40, 9, 2.6, 11, stone, STONE);
  solid.box(bf, 0, 13.9, -69, 14.6, 0.5, 24.6, pale);

  /* A train to cross it, built facing along the bridge so it only has to slide. */
  const flat: Frame = { o: new THREE.Vector3(), x: bf.x, y: bf.y, z: bf.z };
  const cars = new Build();
  const lit = new Build();
  const body = mix(c.accent, c.horizon, 0.25);
  for (let i = 0; i < 4; i++) {
    const z = i * 6.8;
    cars.box(flat, 0, 0.72, z, 1.9, 1.4, 6.4, body);
    cars.box(flat, 0, 1.47, z, 1.6, 0.12, 6.2, mix(body, INK, 0.3));
    cars.box(flat, 0, 0.22, z, 1.96, 0.1, 6.44, CREAM, FLAT);
    for (const e of [-2.2, 2.2]) cars.box(flat, 0, -0.06, z + e, 1.5, 0.3, 1.3, INK);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) lit.box(flat, s * 0.96, 0.95, z - 2.6 + k * 0.75, 0.06, 0.44, 0.5, WARM, FLAT);
      for (const e of [-1.5, 1.5]) cars.box(flat, s * 0.965, 0.72, z + e, 0.04, 1.2, 0.08, mix(body, INK, 0.4), FLAT);
    }
  }
  return { cars: cars.geometry(), lit: lit.geometry(), from: point(bf, -2.9, 11.45, 125), to: point(bf, -2.9, 11.45, -78) };
}

