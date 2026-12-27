import * as THREE from "three";
import { along, stops } from "@/lib/ride";
import { BRICK, Build, COBBLE, dice, FLAT, frame, GLASS, mix, PLAIN, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { archring, archwall, board, building, bulbs, cornice, crate, CREAM, drum, facade, G, HALF, INK, lantern, marquee, pane, plane, rod, rooftop, slab, streetlamp, tank, WARM, type Look, type Plane } from "../parts";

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
  const leaf = mix(c.deep, c.horizon, 0.5);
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
  /* The wall at the far end, over the open river, is built the same way, and so are the two long sides: a capstone, a course of pale stone, a buttress at every step and an arch between them. */
  const end = sub(at(46), 0, 0, 2.01, Math.PI);
  solid.box(end, 0, G - 0.5, -0.1, 60.4, 0.34, 0.3, pale);
  solid.box(end, 0, G - 1.5, -0.06, 60.4, 0.3, 0.3, pale);
  for (let i = -3; i <= 3; i++) {
    solid.box(end, i * 8, G - 5, -0.05, 4, 5, 0.3, shade, FLAT);
    solid.box(end, i * 8, G - 2.1, -0.05, 2.6, 0.8, 0.3, shade, FLAT);
    solid.box(end, i * 8, G - 1.75, -0.12, 0.7, 0.6, 0.3, pale);
    solid.box(end, i * 8 + 4, G - 5.4, -0.16, 1, 7.5, 0.4, mix(stone, CREAM, 0.1), STONE);
  }
  for (let d = -8; d < 46; d += 4) for (const s of [-1, 1]) {
    const F = sub(at(d + 2), s * 30, d >= 26 && d < 40 ? G - 0.3 : G, 0, -s * HALF);
    solid.box(F, 0, -0.5, -0.1, 4.1, 0.34, 0.3, pale);
    solid.box(F, 0, -1.7, -0.05, 4.1, 0.24, 0.2, pale);
    solid.box(F, 1.9, -5.4, -0.14, 0.8, 7.2, 0.36, mix(stone, CREAM, 0.1), STONE);
    solid.box(F, -0.1, -5.6, -0.04, 1.9, 5.2, 0.2, shade, FLAT);
    solid.box(F, -0.1, -2.8, -0.04, 1.2, 0.5, 0.2, shade, FLAT);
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
  row.forEach(([d, out, floors, deep, look], i) => {
    const L = looks[look]!;
    const s = out < 0 ? 1 : -1;
    const seed = 31 + i * 7;
    /* The first on each side shows its front to the ride. */
    if (i % 3 === 0) return building(solid, glow, at(d, out, G), 9.6, deep, L, { bays: 4, sideBays: 4, floors, rate: 0.34, seed, side: s > 0 ? "right" : "left", escape: i ? 2 : 1, doors: i ? undefined : ["gate"], arched: i % 2 === 0, accent: c.accent, wood });
    /* The others stand against the back of the one before, so all they have is the side on the street, and the part of the front that rises over the roof next door. A roll-up door has no awning, so the ladder of a fire escape over it drops in the clear. */
    const f = at(d, out, G);
    const h = 3.4 + floors * 2.7;
    solid.box(f, 0, h / 2 - 0.4, 0, 9.6, h + 0.8, deep, L.wall, BRICK);
    facade(solid, glow, sub(f, s * 4.8, 0, 0, -s * HALF), deep, { bays: 4, floors, rate: 0.34, seed: seed + 5, escape: i % 3 === 1 ? 2 : undefined, arched: i % 2 === 0, accent: c.accent }, L);
    rooftop(solid, glow, sub(f, 0, h, 0), 9.6, deep, L, seed + 9, wood);
    if (i % 3 === 2) return;
    const F = sub(f, 0, 0, -deep / 2);
    cornice(solid, F, 9.6, h, L);
    for (let k = 0; k < 4; k++) pane(solid, glow, sub(F, -3.6 + k * 2.4, h - 1.95, 0), 1.2, 1.55, k % 3 === 1, 40 + k, L, false);
  });
  /* Taller buildings a block back on both sides. The last one on the right is a narrow one, because the bridge goes past its back corner. */
  const back: Back = [[-1, -22.5, 13, 19, 11], [12.5, -23, 14, 25.5, 11], [2, 22.5, 13, 22, 11], [15.5, 23, 14, 17.5, 11], [27, -22.5, 12, 21, 11], [24.8, 21.5, 10, 24.5, 6]];
  back.forEach(([d, out, w, h, deep], i) => slab(solid, glow, at(d, out, G), w, h, deep, looks[i % 3]!, 60 + i, 0.3, wood));

  /* The last building on each side of both rows turns its back to the water, and some of the others look over the roof behind them. Plain windows there, for whoever flies round behind. */
  const night = dice(808);
  for (const [d, out, w, deep, cols, rows, y0, L] of [
    [19.5, -10.3, 9.6, 12, 3, 3, 3.9, looks[2]!],
    [20, 10.3, 9.6, 12, 3, 2, 3.9, looks[0]!],
    [27, -22.5, 12, 11, 4, 6, 2.6, looks[1]!],
    [24.8, 21.5, 10, 6, 4, 6, 4, looks[2]!],
    [8, -10.3, 9.6, 11, 3, 1, 12.1, looks[1]!],
    [8.5, 10.3, 9.6, 11, 3, 2, 9.5, looks[2]!],
    [12.5, -23, 14, 11, 5, 1, 22.4, looks[1]!],
    [2, 22.5, 13, 11, 5, 1, 18.8, looks[2]!],
  ] as const) {
    const F = sub(at(d, out, G), 0, 0, deep / 2, Math.PI);
    for (let y = 0; y < rows; y++) for (let k = 0; k < cols; k++) {
      const x = -w / 2 + (w * (k + 0.5)) / cols;
      const on = night() < 0.34;
      (on ? glow : solid).box(F, x, y0 + 0.8 + y * 2.9, -0.03, 1.1, 1.6, 0.06, on ? WARM : shade, GLASS, Math.floor(night() * 255));
      solid.box(F, x, y0 - 0.05 + y * 2.9, -0.1, 1.36, 0.1, 0.2, L.stone);
    }
  }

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
  for (const [d, s] of [[3.55, 1], [23, -1]] as const) {
    const pot = at(d, s * 4.9, G + 0.16);
    plant(solid, pot, 0.8, 0.6, d + 40, pale, shade, leaf, c.horizon, 0.66);
  }
  for (const [d, y] of [[3, 7.2], [10, 8.2], [17, 7.6]] as const) bulbs(solid, glow, point(at(d, -5.5, G), 0, y, 0), point(at(d, 5.5, G), 0, y, 0), 1.2, 15, metal);

  street(solid, glow, row, { stone, shade, pale, metal, wood, accent: c.accent, blue: c.horizon });
  quay(solid, glow, { stone, shade, pale, metal, wood, accent: c.accent, blue: c.horizon });
  roofs(solid, glow, row, back, looks, { stone, shade, pale, metal, wood, accent: c.accent, blue: c.horizon });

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
  /* It stands off the wall on four arms, in front of the arch's keystone, which is proud of the wall and would otherwise poke through the lettering. */
  const sign = sub(front, 0, 6.85, -0.7);
  marquee(solid, glow, sign, 8.2, 1.9, shade, INK);
  for (const s of [-1, 1]) for (const up of [-1, 1]) solid.box(sign, s * 3.3, up * 0.7, 0.5, 0.14, 0.14, 0.46, metal);
  planes.officehours = plane(sub(sign, 0, 0, -0.08), 8.2, 1.9, along(3, -45), along(3, 27));
  for (const s of [-1, 1]) {
    solid.box(front, s * 4.6, 4.4, -0.3, 0.1, 0.1, 0.6, metal);
    rod(solid, point(front, s * 4.6, 3.9, -0.05), point(front, s * 4.6, 4.4, -0.5), 0.05, metal);
    lantern(solid, glow, sub(front, s * 4.6, 0, -0.55), 4.05, 1.5);
  }
  /* The two long sides have the same three windows each that light the room. */
  for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) {
    const P = sub(f, (s * W) / 2, 4.3, z, -s * HALF);
    glow.box(P, 0, 0, -0.02, 2.3, 3.2, 0.04, WARM, FLAT);
    for (const k of [-1, 0, 1]) solid.box(P, k * 0.58, 0, -0.06, 0.06, 3.2, 0.06, metal, FLAT);
    for (const k of [-1, 0, 1]) solid.box(P, 0, k * 0.8, -0.06, 2.3, 0.06, 0.06, metal, FLAT);
    solid.box(P, 0, -1.68, -0.14, 2.7, 0.14, 0.28, pale);
    solid.box(P, 0, 1.76, -0.1, 2.7, 0.32, 0.2, pale, STONE);
  }
  for (const s of [-1, 1]) solid.box(f, s * (W / 2 + 0.06), 0.5, 0, 0.12, 1, D, pale, STONE);
  /* A flag on the roof. */
  solid.box(f, 6.5, H + 2.6, -D / 2 + 0.6, 0.08, 4.4, 0.08, metal);
  solid.box(f, 7.2, H + 4.3, -D / 2 + 0.6, 1.3, 0.8, 0.04, c.accent, FLAT);

  /* Inside: a board floor, iron columns under timber beams, tall windows down both sides, and the desks. */
  const floor = mix(mix(c.deep, c.horizon, 0.3), CREAM, 0.27);
  /* Nothing in here is black. The ironwork is a mid tint, so a chair or a lamp reads as a thing and not as a hole. */
  const soft = mix(metal, pale, 0.42);
  const timber = mix(c.deep, c.accent, 0.4);
  const iron = mix(metal, pale, 0.5);
  solid.box(f, 0, 0.03, 0, W - 2 * T, 0.06, D - 2 * T, floor, PLANK);
  /* A lane for the rail is marked out across the floor with a pale line each side and a tick at every bay, and two runs of iron plate cover the cables that go to the crew. */
  for (const s of [-1, 1]) {
    solid.box(f, s * 1.8, 0.066, 0, 0.09, 0.012, D - 2 * T, pale, FLAT);
    for (let z = -6; z <= 6; z += 1.5) solid.box(f, s * 1.62, 0.066, z, 0.26, 0.012, 0.09, pale, FLAT);
  }
  for (let z = -5.8; z < 2; z += 1.15) solid.box(f, 2.95, 0.07, z, 0.6, 0.02, 1.1, mix(floor, pale, 0.35));
  for (let z = -5.8; z < 6; z += 1.15) solid.box(f, -2.85, 0.07, z, 0.6, 0.02, 1.1, mix(floor, pale, 0.35));
  for (let x = -7.7; x < 8; x += 1.4) solid.box(f, x, H - 0.16, 0, 0.14, 0.32, D - 2 * T, timber);
  for (const z of [-3.6, 0, 3.6]) {
    solid.box(f, 0, H - 0.55, z, W - 2 * T, 0.46, 0.36, timber, PLANK);
    /* The first beam stands on two columns. The other two carry the whole width on an iron rod slung under them, so nothing stands in front of the crew or the boards. */
    if (z >= 0) {
      const low = H - 1.78;
      for (const s of [-1, 1]) {
        for (const e of [-0.1, 0.1]) rod(solid, point(f, s * 7, H - 0.8, z + e), point(f, s * 2.6, low, z + e), 0.05, iron);
        solid.box(f, s * 7, H - 0.82, z, 0.2, 0.1, 0.4, iron);
        solid.box(f, s * 2.6, (H - 0.78 + low) / 2, z, 0.14, H - 0.78 - low, 0.14, iron);
        solid.box(f, s * 2.6, low, z, 0.24, 0.1, 0.32, iron);
      }
      for (const e of [-0.1, 0.1]) solid.box(f, 0, low, z + e, 5.2, 0.05, 0.05, iron, FLAT);
    }
    for (const s of [-1, 1]) {
      if (z < 0) {
        solid.box(f, s * 3.9, 0.2, z, 0.5, 0.4, 0.5, iron);
        solid.box(f, s * 3.9, 0.5, z, 0.36, 0.2, 0.36, iron);
        solid.box(f, s * 3.9, H / 2 - 0.15, z, 0.22, H - 1.5, 0.22, iron);
        solid.box(f, s * 3.9, H - 0.98, z, 0.36, 0.14, 0.36, iron);
        solid.box(f, s * 3.9, H - 0.84, z, 0.56, 0.14, 0.56, iron);
      }
      /* The window in the side wall, bright with the evening outside. */
      const x = s * (W / 2 - T);
      glow.box(f, x - s * 0.02, 4.3, z, 0.06, 3.2, 2.3, mix(c.horizon, CREAM, 0.5), FLAT);
      for (const k of [-1, 0, 1]) solid.box(f, x - s * 0.07, 4.3, z + k * 0.58, 0.05, 3.2, 0.06, soft, FLAT);
      for (const k of [-1, 0, 1]) solid.box(f, x - s * 0.07, 4.3 + k * 0.8, z, 0.05, 0.06, 2.3, soft, FLAT);
      solid.box(f, x - s * 0.13, 2.62, z, 0.26, 0.12, 2.6, pale);
      /* A lamp hung low over the desks. The last pair hangs high, over the line from the ride to the boards on the back wall. */
      const ly = z > 0 ? 6.6 : 4.82;
      solid.box(f, s * 6, (ly + 7.7) / 2, z, 0.03, 7.7 - ly, 0.03, soft, FLAT);
      solid.box(f, s * 6, ly, z, 0.8, 0.1, 0.8, soft);
      solid.box(f, s * 6, ly + 0.11, z, 0.4, 0.14, 0.4, soft);
      glow.box(f, s * 6, ly - 0.12, z, 0.3, 0.14, 0.3, WARM, FLAT);
    }
  }
  /* A duct along the ceiling on each side. */
  for (const s of [-1, 1]) {
    solid.box(f, s * 7.4, 7.2, 0, 0.6, 0.5, D - 2 * T - 0.4, mix(soft, pale, 0.25));
    for (let z = -5.5; z < 6; z += 1.6) solid.box(f, s * 7.4, 7.2, z, 0.66, 0.56, 0.08, soft);
  }
  const screen = dice(5);
  for (const s of [-1, 1]) {
    /* The desks keep to the walls. On the right that leaves the floor by the way out to the crew. */
    for (const [dx, z] of s > 0 ? ([[6, -3.2], [7.15, 0.1]] as const) : ([[-7.3, -1.4], [-7.3, 1.75]] as const)) {
      /* A desk against the wall: two screens with a few lines on each, a keyboard, a cup, and a chair pushed back from it. */
      const P = sub(f, dx, 0.06, z, s > 0 ? 0 : Math.PI);
      solid.box(P, 0, 1.02, 0, 1.9, 0.1, 3, timber, PLANK);
      for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(P, a * 0.85, 0.5, b * 1.4, 0.08, 1, 0.08, soft);
      solid.box(P, 0, 0.3, 0, 0.06, 0.06, 2.8, soft);
      for (const m of [-0.7, 0.7]) {
        solid.box(P, 0.5, 1.09, m, 0.3, 0.04, 0.4, soft);
        solid.box(P, 0.56, 1.32, m, 0.06, 0.45, 0.08, soft);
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
      solid.box(P, -1.3, 0.62, 0, 0.62, 0.1, 0.62, mix(shade, c.horizon, 0.5));
      solid.box(P, -1.6, 1.08, 0, 0.08, 0.78, 0.56, mix(shade, c.horizon, 0.5));
      solid.box(P, -1.3, 0.34, 0, 0.08, 0.5, 0.08, soft);
      for (const a of [0, HALF]) solid.box(sub(P, -1.3, 0, 0, a), 0, 0.08, 0, 0.7, 0.06, 0.08, soft);
    }
    /* A shelf of books against the back wall on each side. The one on the left is low, so the board over it hangs at eye height. */
    const rows = s > 0 ? 4 : 3;
    const wide = s > 0 ? 2.2 : 3;
    const S = sub(f, s > 0 ? 6.5 : -6.3, 0.06, D / 2 - T - 0.28);
    const tall = rows * 0.82 + 0.1;
    solid.box(S, 0, tall / 2, 0.2, wide, tall, 0.06, shade);
    for (const e of [-1, 1]) solid.box(S, (e * wide) / 2, tall / 2, 0, 0.08, tall, 0.46, timber);
    const book = dice(s + 70);
    for (let r = 0; r < rows; r++) {
      solid.box(S, 0, 0.1 + r * 0.82, 0, wide - 0.02, 0.07, 0.46, timber);
      for (let x = 0.1 - wide / 2; x < wide / 2 - 0.2; ) {
        const bw = 0.07 + book() * 0.1;
        const bh = 0.42 + book() * 0.3;
        if (book() < 0.88) solid.box(S, x + bw / 2, 0.14 + r * 0.82 + bh / 2, -0.04, bw, bh, 0.3, [c.accent, pale, c.horizon, CREAM, wall, shade][Math.floor(book() * 6)]!, FLAT);
        x += bw + 0.012;
      }
    }
    solid.box(S, 0, tall + 0.04, 0, wide + 0.1, 0.08, 0.5, timber);
  }
  /* By the door: a sofa and a low table on one side, a rack of machines with their lights on the other. */
  const sofa = sub(f, -7.2, 0.06, -4.6);
  solid.box(sofa, 0, 0.35, 0, 1.2, 0.4, 3, c.accent);
  solid.box(sofa, -0.5, 0.85, 0, 0.26, 0.8, 3, c.accent);
  for (const e of [-1, 1]) solid.box(sofa, 0, 0.6, e * 1.5, 1.2, 0.5, 0.24, c.accent);
  for (const e of [-0.7, 0.7]) solid.box(sofa, 0.1, 0.62, e, 0.9, 0.16, 1.3, mix(c.accent, CREAM, 0.25));
  solid.box(sofa, 1.6, 0.42, 0, 0.8, 0.07, 1.5, timber, PLANK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(sofa, 1.6 + a * 0.33, 0.2, b * 0.65, 0.06, 0.4, 0.06, soft);
  const rack = sub(f, 7.5, 0.06, -5.2);
  solid.box(rack, 0, 1.2, 0, 1, 2.4, 1.6, INK);
  const led = dice(9);
  for (let r = 0; r < 9; r++) {
    solid.box(rack, -0.51, 0.3 + r * 0.24, 0, 0.02, 0.18, 1.4, soft);
    for (let k = 0; k < 6; k++) if (led() < 0.7) glow.box(rack, -0.53, 0.3 + r * 0.24, -0.6 + k * 0.12, 0.02, 0.05, 0.05, led() < 0.3 ? WARM : c.accent, FLAT);
  }
  /* A plant at the way out, where the ride goes past it. */
  plant(solid, sub(f, -4.2, 0.06, 5.45), 0.5, 0.5, 86, pale, shade, leaf, c.horizon);

  const paint: Paint = { stone, shade, pale, metal, wood, accent: c.accent, blue: c.horizon };
  crew(solid, glow, sub(f, CREW[0], 0.06, CREW[1]), { ...paint, metal: soft });
  workroom(solid, glow, f, { ...paint, metal: soft });
  officeRoof(solid, glow, sub(f, 0, 8.8, 0), OL, paint);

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
      for (const e of [-1, 1]) solid.pile(bf, s * 11, z0 + e * 1.1, z0 ? 1 : 0.86, z0 ? 1 : 0.86, 34, z0 ? steel : girder);
      for (let y = -14; y < 32; y += 5) {
        solid.box(bf, s * 11, y, z0, 1.3, 0.5, 3.2, girder);
        rod(solid, point(bf, s * 11, y + 0.3, z0 - 1.1), point(bf, s * 11, y + 4.7, z0 + 1.1), z0 ? 0.3 : 0.2, girder);
        if (z0) continue;
        /* The near tower stands beside the ride, so it has its other brace, and a plate over each joint. */
        rod(solid, point(bf, s * 11.12, y + 0.3, z0 + 1.1), point(bf, s * 11.12, y + 4.7, z0 - 1.1), 0.2, girder);
        for (const e of [-1, 1]) solid.box(bf, s * 11, y, z0 + e * 1.1, 1.36, 0.8, 1.24, girder);
      }
      /* Its posts have a raised flange down each edge. */
      if (!z0) for (const e of [-1, 1]) for (const a of [-1, 1]) for (const g of [-1, 1]) solid.box(bf, s * 11 + a * 0.45, 9, z0 + e * 1.1 + g * 0.45, 0.24, 49.8, 0.24, g > 0 ? steel : mix(steel, c.accent, 0.45), FLAT);
      if (!z0) {
        /* A work lamp on a bracket, on the side the ride goes past. */
        solid.box(bf, s * 9.9, -1.6, z0, 1.1, 0.12, 0.12, metal);
        lantern(solid, glow, sub(bf, s * 9.5, 0, z0), -2.1, 1.6);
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
  /* The pier under the approach: a spreading foot, a course of pale stone at three heights, a cap under the steel, and a tall blind arch between two buttresses on each face. */
  const ashlar = mix(stone, CREAM, 0.12);
  solid.pile(bf, 0, -40, 10.6, 4.2, -11, ashlar, STONE);
  solid.box(bf, 0, -10.9, -40, 11, 0.4, 4.6, pale);
  for (const y of [-3.4, 4.2]) solid.box(bf, 0, y, -40, 9.5, 0.5, 3.1, pale);
  solid.box(bf, 0, 8.6, -40, 9.8, 0.5, 3.4, pale);
  solid.box(bf, 0, 9.3, -40, 10.3, 0.9, 3.9, ashlar, STONE);
  for (const s of [-1, 1]) {
    const F = sub(bf, 0, 0, -40 + s * 1.3, s > 0 ? Math.PI : 0);
    for (const e of [-1, 1]) solid.box(F, e * 3.7, -1.1, -0.2, 1.3, 19.2, 0.5, ashlar, STONE);
    for (const [y, tall] of [[-7.2, 6.4], [0.3, 6.4]] as const) {
      solid.box(F, 0, y, -0.03, 3.6, tall - 1.4, 0.14, shade, FLAT);
      solid.box(F, 0, y + tall / 2 - 0.45, -0.03, 2.9, 0.5, 0.14, shade, FLAT);
      solid.box(F, 0, y + tall / 2 - 0.03, -0.03, 1.7, 0.36, 0.14, shade, FLAT);
      solid.box(F, 0, y + tall / 2 + 0.1, -0.16, 0.7, 0.8, 0.3, pale, STONE);
      solid.box(F, 0, y - tall / 2 + 0.6, -0.18, 4, 0.24, 0.4, pale);
    }
  }
  for (const y of [-10, -2, 6]) solid.box(bf, 0, y, -69, 14.5, 0.5, 24.5, pale);
  for (const s of [-1, 1]) for (const z of [-76, -69, -62]) {
    solid.box(bf, s * 7, -5.6, z, 0.3, 5.6, 3.4, shade, FLAT);
    solid.box(bf, s * 7, 1.6, z, 0.3, 5, 3.4, shade, FLAT);
    solid.box(bf, s * 7.04, 4.5, z, 0.3, 0.7, 0.8, pale, STONE);
  }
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

/** The tints the small things are made from. */
type Paint = { stone: string; shade: string; pale: string; metal: string; wood: string; accent: string; blue: string };
/** The six front buildings: how far along, how far out, floors, depth, look. */
type Row = [number, number, number, number, number][];
/** The six taller ones: how far along, how far out, how wide, how high, how deep. */
type Back = [number, number, number, number, number][];
/** Where the middle of the crew's stand is in the office, across and along. A phone sees only a narrow slice of the room and the ride passes close by, so it is as near the rail as the camera allows. */
const CREW = [2.98, 5.51] as const;

/** A plant in a pot, `w` across and `h` high. `reach` makes its leaves longer or shorter: long thin leaves that rise from the middle, bend over and hang. */
function plant(b: Build, f: Frame, w: number, h: number, seed: number, pot: string, dark: string, leaf: string, deep: string, reach = 1) {
  b.box(f, 0, 0.04, 0, w * 0.72, 0.08, w * 0.72, dark);
  b.box(f, 0, (h + 0.02) / 2, 0, w * 0.86, h - 0.1, w * 0.86, pot, STONE);
  b.box(f, 0, h - 0.03, 0, w, 0.1, w, pot);
  b.box(f, 0, h + 0.025, 0, w * 0.78, 0.02, w * 0.78, dark, FLAT);
  const roll = dice(Math.round(seed * 100));
  const n = 20;
  for (let k = 0; k < n; k++) {
    const A = sub(f, 0, h, 0, k * 2.4);
    const color = mix(leaf, deep, roll() * 0.4);
    /* The later leaves stand straighter and taller, the first ones hang over the rim. */
    let lean = -0.75 - (k / n) * 0.7;
    const len = (0.34 + (k / n) * 0.2 + roll() * 0.08) * reach;
    let y = 0;
    let z = 0.04;
    for (let j = 0; j < 3; j++) {
      const L = j === 2 ? len * 0.7 : len;
      b.box(ramp(A, 0, y, z, lean), 0, 0, L / 2, [0.06, 0.09, 0.045][j]!, 0.018, L + 0.02, color, FLAT);
      y -= Math.sin(lean) * L;
      z += Math.cos(lean) * L;
      lean += 0.42 + roll() * 0.3;
    }
  }
}

/** An eight-sided ring standing up in the patch's x and y: a wheel, a coil of hose, a clock's rim. */
function ring(b: Build, f: Frame, x: number, y: number, z: number, r: number, t: number, color: string) {
  for (let k = 0; k < 8; k++) b.box(tilt(f, x + r * Math.cos((k * Math.PI) / 4), y + r * Math.sin((k * Math.PI) / 4), z, (k * Math.PI) / 4 + HALF), 0, 0, 0, r * 0.83, t, t, color, FLAT);
}

/** A wire that hangs between two points. */
function wire(b: Build, a: THREE.Vector3, z: THREE.Vector3, sag: number, t: number, color: string, n = 7) {
  let last = a;
  for (let k = 1; k <= n; k++) {
    const p = a.clone().lerp(z, k / n);
    p.y -= sag * 4 * (k / n) * (1 - k / n);
    rod(b, last, p, t, color);
    last = p;
  }
}

/** What stands on the pavements, on the walls just over them, and in the road by the kerb. */
function street(solid: Build, glow: Build, row: Row, c: Paint) {
  /* The top of the pavement at a place. It steps down every four units with the ground, so nothing stands in the air at a step. */
  const pave = (d: number, out: number, turn = 0) => {
    const f = frame(along(3, d), out, 0, turn);
    f.o.y = frame(along(3, Math.floor((d + 8) / 4) * 4 - 6)).o.y + G + 0.16;
    return f;
  };
  /* A spot in front of a wall: `q` is how far it is from the wall, and z points into the wall. */
  const by = (s: number, d: number, q: number) => pave(d, s * (5.5 - q), s > 0 ? HALF : -HALF);
  const steel = mix(c.metal, c.pale, 0.4);
  const light = mix(c.wood, CREAM, 0.25);
  const pavement = mix(c.stone, CREAM, 0.14);

  /* Paving slabs in two courses, no two quite the same shade, and a joint in the kerb wherever two of its stones meet. */
  const shade = dice(301);
  for (const s of [-1, 1]) {
    for (let d = -8; d < 46; d += 4) {
      if (d >= 26 && d < 40) continue;
      const f = pave(d + 2, s * 4.6);
      for (let k = 0; k < 3; k++) {
        const z = -1.333 + k * 1.333;
        solid.box(f, s * -0.43, 0.012, z, 0.82, 0.024, 1.3, mix(pavement, shade() < 0.5 ? c.shade : CREAM, shade() * 0.16));
        solid.box(f, s * 0.42, 0.012, z + 0.02, 0.8, 0.024, 1.27, mix(pavement, shade() < 0.5 ? c.shade : CREAM, shade() * 0.16));
        solid.box(f, s * -0.94, -0.095, z + 0.667, 0.17, 0.26, 0.025, mix(c.stone, c.shade, 0.5), FLAT);
      }
    }
  }
  /* Manhole covers in the road, and drains along the kerb. */
  for (const [d, out] of [[2.6, 2.75], [14, -2.8], [21.9, 2.75]] as const) {
    const f = pave(d, out);
    drum(solid, f, -0.15, 0.42, 0.03, c.metal);
    drum(solid, f, -0.14, 0.33, 0.03, steel);
    for (const k of [-0.15, 0, 0.15]) solid.box(f, k, -0.12, 0, 0.05, 0.02, 0.5, c.metal, FLAT);
  }
  for (const s of [-1, 1]) for (const d of [-3, 9, 18]) {
    const f = pave(d, s * 3.36);
    solid.box(f, 0, -0.15, 0, 0.4, 0.02, 0.9, INK, FLAT);
    for (let k = 0; k < 6; k++) solid.box(f, 0, -0.135, -0.375 + k * 0.15, 0.4, 0.03, 0.06, steel, FLAT);
  }

  /* Cellar hatches: two steel leaves in a stone rim, with a hinge and a ring on each. */
  for (const [s, d] of [[1, 9.55], [-1, 14.95], [-1, 21]] as const) {
    const f = by(s, d, 0.82);
    solid.box(f, 0, 0.03, 0, 1.62, 0.06, 1.16, c.pale);
    for (const e of [-1, 1]) {
      solid.box(f, e * 0.36, 0.055, 0, 0.69, 0.07, 0.98, steel);
      for (const z of [-0.28, 0, 0.28]) solid.box(f, e * 0.36, 0.095, z, 0.5, 0.012, 0.04, c.metal, FLAT);
      for (const z of [-0.36, 0.36]) solid.box(f, e * 0.7, 0.1, z, 0.12, 0.03, 0.1, c.metal, FLAT);
      solid.box(f, e * 0.1, 0.1, 0, 0.06, 0.03, 0.18, INK, FLAT);
    }
  }

  /* A loading dock at each roll-up door: a ridged plate over the step, rubber bumpers, a lamp over the door, and posts at the kerb. */
  for (const [s, d] of [[-1, -4.3], [-1, -1.8], [-1, 6.6], [-1, 24], [1, -3.9], [1, 21.5]] as const) {
    const f = by(s, d, 0);
    const P = ramp(f, 0, 0.0, -0.93, 0.09);
    solid.box(P, 0, 0.03, 0, 1.6, 0.05, 0.8, steel);
    for (let k = 0; k < 6; k++) solid.box(P, -0.65 + k * 0.26, 0.062, 0, 0.05, 0.02, 0.72, c.metal, FLAT);
    for (const e of [-1, 1]) {
      solid.box(f, e * 0.82, 0.42, -0.32, 0.16, 0.44, 0.14, INK);
      const post = by(s, d + e * 1.05, 1.62);
      drum(solid, post, 0.36, 0.09, 0.72, c.metal);
      drum(solid, post, 0.6, 0.1, 0.07, c.accent);
      drum(solid, post, 0.76, 0.12, 0.08, c.metal);
    }
    solid.box(f, 0, 3.08, -0.52, 0.06, 0.06, 0.6, c.metal, FLAT);
    solid.box(f, 0, 3.02, -0.82, 0.42, 0.1, 0.34, c.metal);
    glow.box(f, 0, 2.95, -0.82, 0.24, 0.06, 0.2, WARM, FLAT);
  }

  /* Goods. A pallet of boxes, a hand truck with a load on it, barrels, and crates. */
  const pallet = (s: number, d: number, seed: number) => {
    const f = by(s, d, 0.85);
    const roll = dice(seed);
    for (const x of [-0.42, 0, 0.42]) solid.box(f, x, 0.07, 0, 0.09, 0.1, 0.86, c.wood);
    for (let k = 0; k < 5; k++) solid.box(f, 0, 0.14, -0.36 + k * 0.18, 1, 0.035, 0.13, c.wood, PLANK);
    for (let y = 0; y < 3; y++) for (const x of [-1, 1]) for (const z of [-1, 1]) {
      if (y === 2 && roll() < 0.5) continue;
      solid.box(f, x * 0.23, 0.33 + y * 0.34, z * 0.2, 0.44, 0.32, 0.38, mix(light, c.pale, roll() * 0.7));
      solid.box(f, x * 0.23, 0.33 + y * 0.34, z * 0.2, 0.07, 0.33, 0.39, CREAM, FLAT);
    }
  };
  pallet(1, -5.95, 11);
  pallet(1, 19.5, 12);
  pallet(-1, 0.8, 13);
  pallet(-1, 4.6, 14);
  const truck = (s: number, d: number, q = 0.75) => {
    const f = sub(by(s, d, q), 0, 0, 0, 0.5);
    const T = ramp(f, 0, 0.14, 0, 0.24);
    for (const e of [-1, 1]) {
      solid.box(T, e * 0.2, 0.62, 0, 0.045, 1.24, 0.045, c.accent, FLAT);
      solid.box(T, e * 0.2, 1.25, 0.08, 0.05, 0.05, 0.2, INK, FLAT);
      ring(solid, sub(f, 0, 0, 0, HALF), 0.1, 0.15, e * 0.27, 0.12, 0.07, INK);
      solid.box(f, e * 0.27, 0.15, 0.1, 0.05, 0.1, 0.1, steel, FLAT);
    }
    for (const y of [0.3, 0.6, 0.9, 1.2]) solid.box(T, 0, y, 0, 0.4, 0.04, 0.04, c.accent, FLAT);
    solid.box(T, 0, 0.01, -0.18, 0.46, 0.03, 0.34, steel, FLAT);
    solid.box(T, 0, 0.22, -0.2, 0.44, 0.38, 0.32, light, PLANK);
    solid.box(T, 0, 0.57, -0.19, 0.38, 0.3, 0.3, c.pale);
  };
  truck(1, -2.1);
  truck(1, 23.45);
  truck(-1, -3.05, 1.25);
  const barrel = (s: number, d: number, q: number) => {
    const f = by(s, d, q);
    drum(solid, f, 0.42, 0.27, 0.84, c.wood, PLANK);
    for (const y of [0.12, 0.42, 0.72]) drum(solid, f, y, 0.285, 0.05, c.metal);
    drum(solid, f, 0.85, 0.23, 0.02, light);
  };
  for (const [s, d, q] of [[1, 24.6, 0.65], [1, 24.35, 1.25], [-1, 22.1, 0.6]] as const) barrel(s, d, q);
  crate(solid, by(-1, 10.75, 0.65), 0, 0, 0, 0.7, c.wood, c.metal);
  crate(solid, by(-1, 10.75, 0.65), 0.05, 0.7, 0, 0.5, light, c.metal);

  /* A sloped stand of fruit boxes under a shop window. */
  const stand = (s: number, d: number, seed: number) => {
    const f = by(s, d, 0.72);
    const roll = dice(seed);
    for (const e of [-1, 1]) for (const z of [-0.28, 0.28]) solid.box(f, e * 0.78, 0.26, z, 0.06, 0.52, 0.06, c.wood);
    const T = ramp(f, 0, 0.6, 0, 0.3);
    solid.box(T, 0, 0, 0, 1.7, 0.05, 0.74, c.wood, PLANK);
    for (let x = 0; x < 4; x++) for (const z of [-0.18, 0.18]) {
      solid.box(T, -0.62 + x * 0.415, 0.08, z, 0.38, 0.12, 0.33, light);
      const fruit = [c.accent, CREAM, c.blue, c.pale][Math.floor(roll() * 4)]!;
      for (const a of [-0.1, 0.02, 0.12]) solid.box(T, -0.62 + x * 0.415 + a, 0.16, z + (roll() - 0.5) * 0.12, 0.11, 0.09, 0.13, fruit, FLAT);
    }
  };
  stand(1, 7.45, 21);
  stand(1, 12.95, 22);
  stand(-1, -6.8, 23);

  /* A café table with two stools. */
  const cafe = (s: number, d: number) => {
    const f = by(s, d, 0.72);
    drum(solid, f, 0.74, 0.34, 0.05, CREAM);
    solid.box(f, 0, 0.37, 0, 0.06, 0.7, 0.06, c.metal);
    drum(solid, f, 0.03, 0.2, 0.05, c.metal);
    solid.box(f, 0.1, 0.81, 0.05, 0.08, 0.09, 0.08, c.accent, FLAT);
    solid.box(f, -0.12, 0.8, -0.05, 0.08, 0.07, 0.08, c.pale, FLAT);
    for (const e of [-1, 1]) {
      drum(solid, sub(f, e * 0.66, 0, 0), 0.46, 0.17, 0.05, c.wood);
      for (const a of [-1, 1]) for (const b of [-1, 1]) rod(solid, point(f, e * 0.66 + a * 0.09, 0.44, b * 0.09), point(f, e * 0.66 + a * 0.16, 0, b * 0.16), 0.03, c.metal);
    }
  };
  cafe(1, 1.75);
  cafe(1, 18);
  cafe(-1, 3.2);

  /* Bicycles left against the wall. */
  const bicycle = (s: number, d: number, color: string) => {
    const f = ramp(by(s, d, 0.62), 0, 0, 0, 0.16);
    const p = (x: number, y: number, z = 0) => point(f, x, y, z);
    for (const x of [-0.52, 0.52]) {
      ring(solid, f, x, 0.35, 0, 0.32, 0.05, INK);
      for (const a of [0, 1, 2]) solid.box(tilt(f, x, 0.35, 0, (a * Math.PI) / 3), 0, 0, 0, 0.6, 0.015, 0.015, c.pale, FLAT);
    }
    for (const [x, y, u, v] of [[-0.52, 0.35, -0.08, 0.35], [-0.52, 0.35, -0.2, 0.8], [-0.08, 0.35, -0.24, 0.95], [-0.2, 0.8, 0.36, 0.85], [-0.08, 0.35, 0.38, 0.78], [0.52, 0.35, 0.34, 1]] as const) rod(solid, p(x, y), p(u, v), 0.05, color);
    solid.box(f, -0.25, 0.98, 0, 0.26, 0.06, 0.13, INK);
    rod(solid, p(0.33, 1.01, -0.24), p(0.33, 1.01, 0.24), 0.04, INK);
    ring(solid, f, -0.08, 0.35, -0.05, 0.09, 0.03, c.metal);
    /* A basket on the front. */
    solid.box(f, 0.52, 0.94, 0, 0.26, 0.2, 0.3, c.wood, PLANK);
  };
  bicycle(1, 5.7, c.accent);
  bicycle(-1, 16.75, c.blue);
  bicycle(1, 11.12, c.pale);

  /* Standpipes for the fire hoses: a pipe up out of the pavement with two capped mouths. */
  for (const [s, d] of [[1, 8.55], [1, 16.85], [-1, 8.25], [-1, 19.45], [1, 0.25]] as const) {
    const f = by(s, d, 0.48);
    solid.box(f, 0, 0.36, 0, 0.12, 0.72, 0.12, c.accent);
    drum(solid, f, 0.03, 0.14, 0.05, c.metal);
    for (const e of [-1, 1]) {
      const M = tilt(f, 0, 0.7, 0, e * 0.5);
      solid.box(M, e * 0.13, 0.02, -0.06, 0.24, 0.13, 0.14, c.accent);
      solid.box(M, e * 0.27, 0.02, -0.06, 0.06, 0.18, 0.19, CREAM);
    }
  }
  /* A second hydrant, a letter box and two meters at the kerb. */
  const hyd = pave(10.4, 4.0);
  solid.box(hyd, 0, 0.3, 0, 0.22, 0.6, 0.22, c.accent);
  solid.box(hyd, 0, 0.05, 0, 0.32, 0.08, 0.32, c.accent);
  solid.box(hyd, 0, 0.64, 0, 0.28, 0.08, 0.28, c.accent);
  solid.box(hyd, 0, 0.74, 0, 0.14, 0.12, 0.14, c.accent);
  for (const s of [-1, 1]) solid.box(hyd, 0, 0.42, s * 0.16, 0.12, 0.12, 0.1, c.pale);
  const post = by(1, 13.9, 1.45);
  const box = mix(c.blue, c.shade, 0.6);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(post, a * 0.2, 0.1, b * 0.17, 0.06, 0.2, 0.06, c.metal);
  solid.box(post, 0, 0.64, 0, 0.52, 0.9, 0.46, box);
  solid.box(post, 0, 1.12, 0, 0.5, 0.08, 0.38, box);
  solid.box(post, 0, 1.19, 0, 0.48, 0.07, 0.24, box);
  solid.box(post, 0, 0.92, 0.24, 0.34, 0.06, 0.03, INK, FLAT);
  for (const d of [6.4, 16.9]) {
    const m = pave(d, 3.95);
    solid.box(m, 0, 0.55, 0, 0.06, 1.1, 0.06, c.metal);
    solid.box(m, 0, 1.22, 0, 0.16, 0.28, 0.2, steel);
    solid.box(m, 0, 1.38, 0, 0.12, 0.06, 0.15, steel);
    solid.box(m, 0, 1.26, -0.11, 0.1, 0.1, 0.02, CREAM, FLAT);
  }

  /* On the walls: a downpipe at both ends of every front, and lamps on the piers that have no awning beside them. */
  for (const [i, [d0, out, floors, deep]] of row.entries()) {
    const s = Math.sign(out);
    const f = sub(frame(along(3, d0), out, G), -s * 4.8, 0, 0, s * HALF);
    const top = 3.4 + floors * 2.7;
    for (const e of i % 3 === 1 ? [-1, 1] : [1]) {
      const x = e * (deep / 2 - 0.14);
      solid.box(f, x, (top + 0.3) / 2, -0.46, 0.13, top - 0.3, 0.13, steel);
      solid.box(f, x, top + 0.04, -0.46, 0.32, 0.3, 0.26, steel);
      solid.box(f, x, 0.3, -0.55, 0.14, 0.14, 0.24, steel);
      for (let y = 1.6; y < top - 0.5; y += 2.7) solid.box(f, x, y, -0.36, 0.22, 0.08, 0.36, c.metal, FLAT);
    }
  }
  for (const [s, d] of [[1, -5.25], [1, -2.5], [1, 0.25], [1, 5.75], [1, 8.5], [-1, -3.05], [-1, -0.5], [-1, 8.0], [-1, 16.5], [-1, 19.5], [-1, 22.5]] as const) {
    const f = by(s, d, 0);
    solid.box(f, 0, 2.5, -0.16, 0.16, 0.3, 0.1, c.metal);
    solid.box(f, 0, 2.72, -0.34, 0.05, 0.05, 0.42, c.metal, FLAT);
    solid.box(f, 0, 2.6, -0.17, 0.05, 0.28, 0.05, c.metal, FLAT);
    solid.box(f, 0, 2.66, -0.56, 0.3, 0.07, 0.3, c.metal);
    glow.box(f, 0, 2.54, -0.56, 0.14, 0.18, 0.14, WARM, FLAT);
  }
  /* Cables from wall to wall, over the strings of bulbs, tied to an iron on each side. */
  for (const [d, e, y, sag] of [[-2, 1.5, 10.1, 0.7], [-1.6, 1.5, 9.7, 0.9], [6, 0.8, 10.6, 0.8], [6.3, -1.5, 10.2, 1], [13, 1.2, 10.4, 0.8], [19.5, 1.5, 8, 0.6], [22, -1, 8.2, 0.7]] as const) {
    const a = point(frame(along(3, d), -5.35, G), 0, y, 0);
    const b = point(frame(along(3, d + e), 5.35, G), 0, y - 0.4, 0);
    wire(solid, a, b, sag, 0.035, INK);
    for (const [p, dd, o] of [[a, d, -5.4], [b, d + e, 5.4]] as const) {
      const f = frame(along(3, dd), o);
      f.o.y = p.y;
      solid.box(f, 0, 0, 0, 0.3, 0.12, 0.12, c.metal, FLAT);
    }
  }

  /* Past the office the street ends at the water: a railing along the edge, and iron posts for tying up boats. */
  for (const s of [-1, 1]) {
    const f = pave(45.7, 0);
    for (let x = 3.9; x < 15; x += 1.1) {
      solid.box(f, s * x, x > 5.5 ? 0.28 : 0.5, 0, 0.09, x > 5.5 ? 1.48 : 1.04, 0.09, c.metal);
      solid.box(f, s * x, 1.05, 0, 0.14, 0.08, 0.14, c.metal);
    }
    for (const y of [0.3, 0.62, 0.95]) solid.box(f, s * 9.4, y, 0, 11, 0.05, 0.05, c.metal, FLAT);
    const b = pave(43.6, s * 3.0);
    drum(solid, b, 0.12, 0.2, 0.6, c.metal);
    drum(solid, b, 0.46, 0.28, 0.12, c.metal);
    ring(solid, ramp(b, 0, -0.1, 0, HALF), 0, 0, 0, 0.34, 0.07, CREAM);
    /* A lamp on each side of the way out. Seen from inside the office they hang in the arch. */
    streetlamp(solid, glow, pave(44.9, s * 3.92, s > 0 ? 0 : Math.PI), c.metal);
  }
  /* Finished jobs, boxed and waiting to go out. */
  const out = pave(43.9, 4.55, 0.15);
  crate(solid, out, 0, 0, 0, 0.74, c.wood, c.metal);
  crate(solid, out, 0.04, 0.74, 0.03, 0.54, light, c.metal);
  crate(solid, out, 0.1, 0, 0.92, 0.62, light, c.metal);
}

/** The open quay on both sides of the office, for whoever flies round behind: a railing along the river, lamps, a shed, and goods waiting for a boat. */
function quay(solid: Build, glow: Build, c: Paint) {
  const light = mix(c.wood, CREAM, 0.25);
  /* The ground here steps down every four units, like the street. */
  const on = (d: number, out: number, turn = 0) => {
    const step = Math.floor((d + 8) / 4) * 4 - 8;
    const f = frame(along(3, d), out, 0, turn);
    f.o.y = frame(along(3, step + 2)).o.y + G - (step >= 26 && step < 40 ? 0.6 : 0.3);
    return f;
  };
  for (const s of [-1, 1]) {
    const e = on(45.7, 0);
    for (let x = 16; x < 30; x += 1.75) solid.box(e, s * x, 0.6, 0, 0.1, 1.2, 0.1, c.metal);
    for (const y of [0.6, 1.15]) solid.box(e, s * 22.4, y, 0, 14.9, 0.06, 0.06, c.metal, FLAT);
    streetlamp(solid, glow, on(44.6, s * 19, s > 0 ? 0 : Math.PI), c.metal);
    streetlamp(solid, glow, on(37, s * 28.4, s > 0 ? 0 : Math.PI), c.metal);
    /* Rows of crates, two and three high. */
    const roll = dice(s + 400);
    for (const [d, x] of [[40.9, 14], [40.9, 15.6], [41, 21.5], [41, 23.1], [40.9, 24.7], [37, 13], [37, 14.6]] as const) {
      const f = on(d, s * x, (roll() - 0.5) * 0.2);
      const n = roll() < 0.45 ? 2 : 1;
      for (let k = 0; k < n; k++) crate(solid, f, k * 0.08, k * 1.2, 0, 1.2, roll() < 0.5 ? c.wood : light, c.metal);
    }
  }
  /* A brick shed with a sloped roof, a lit window and a door. */
  const H = on(36.8, 21.5, Math.PI);
  solid.box(H, 0, 1.4, 0, 5, 2.8, 3, mix(c.stone, c.pale, 0.3), BRICK);
  solid.box(ramp(H, 0, 3, 0, 0.14), 0, 0, 0, 5.6, 0.14, 3.7, c.shade, PLANK);
  solid.box(H, -1.4, 1.05, -1.53, 1.1, 2.1, 0.08, c.wood, PLANK);
  glow.box(H, 1, 1.6, -1.52, 1.7, 1, 0.05, WARM, FLAT);
  for (const x of [0.15, 1, 1.85]) solid.box(H, x, 1.6, -1.57, 0.07, 1, 0.06, c.metal, FLAT);
  solid.box(H, 1, 1.03, -1.62, 2, 0.12, 0.24, c.pale);
}

/** More on the roofs of the street: skylights, antennas, a coop of pigeons, fans, dishes and pipes. Each spot is clear of what `rooftop` already put there. */
function roofs(solid: Build, glow: Build, row: Row, back: Back, looks: Look[], c: Paint) {
  const steel = mix(c.metal, c.pale, 0.4);
  const top = (i: number) => {
    const [d, out, floors] = row[i]!;
    return frame(along(3, d), out, G + 3.4 + floors * 2.7);
  };
  /* A glass ridge lit from the room below. */
  const skylight = (f: Frame, x: number, z: number, len: number, turn = 0) => {
    const S = sub(f, x, 0, z, turn);
    solid.box(S, 0, 0.2, 0, 1.5, 0.4, len, c.pale);
    for (const s of [-1, 1]) {
      const A = tilt(S, s * 0.37, 0.66, 0, -s * 0.62);
      glow.box(A, 0, 0, 0, 0.88, 0.05, len - 0.1, WARM, GLASS, 90);
      for (let k = 0; k <= 4; k++) solid.box(A, 0, 0.03, -len / 2 + 0.05 + (k * (len - 0.1)) / 4, 0.9, 0.07, 0.06, c.metal, FLAT);
    }
    solid.box(S, 0, 0.93, 0, 0.16, 0.08, len, c.metal);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) solid.box(S, 0, 0.45 + k * 0.17, s * (len / 2 - 0.05), 1.3 - k * 0.42, 0.17, 0.08, c.metal);
  };
  /* A tall mast with a comb of short bars, held by wires. */
  const mast = (f: Frame, x: number, z: number, h: number) => {
    solid.box(f, x, h / 2, z, 0.06, h, 0.06, c.metal, FLAT);
    solid.box(f, x, 0.06, z, 0.4, 0.12, 0.4, c.metal);
    solid.box(f, x, h - 0.5, z, 0.04, 0.04, 1.5, c.metal, FLAT);
    for (let k = 0; k < 5; k++) solid.box(f, x, h - 0.5, z - 0.7 + k * 0.35, 0.9 - k * 0.12, 0.03, 0.03, c.metal, FLAT);
    for (const [a, b] of [[-0.9, -0.6], [0.9, -0.6], [0, 1]] as const) rod(solid, point(f, x, h * 0.7, z), point(f, x + a, 0.05, z + b), 0.02, c.metal);
  };
  /* A dish that looks up at the sky. */
  const dish = (f: Frame, x: number, z: number, turn: number) => {
    const D = sub(f, x, 0, z, turn);
    solid.box(D, 0, 0.35, 0, 0.09, 0.7, 0.09, c.metal);
    const A = ramp(D, 0, 0.85, 0, 0.6);
    for (let k = 0; k < 4; k++) solid.box(tilt(A, 0, 0, 0, (k * Math.PI) / 4), 0, 0, 0, 0.9, 0.38, 0.06, c.pale, FLAT);
    solid.box(A, 0, -0.1, -0.22, 0.03, 0.03, 0.45, c.metal, FLAT);
    solid.box(A, 0, -0.06, -0.45, 0.1, 0.1, 0.1, c.metal, FLAT);
  };
  /* A box of fans on a frame, with a pipe that runs away across the roof. */
  const fans = (f: Frame, x: number, z: number, turn = 0) => {
    const B = sub(f, x, 0, z, turn);
    for (const a of [-1, 1]) solid.box(B, 0, 0.12, a * 0.4, 1.9, 0.12, 0.1, c.metal);
    solid.box(B, 0, 0.62, 0, 1.8, 0.88, 1.1, steel);
    for (const a of [-0.45, 0.45]) {
      drum(solid, sub(B, a, 0, 0), 1.1, 0.38, 0.1, c.metal);
      drum(solid, sub(B, a, 0, 0), 1.16, 0.1, 0.06, c.pale);
    }
    for (let k = 0; k < 4; k++) solid.box(B, 0, 0.36 + k * 0.17, -0.56, 1.5, 0.05, 0.03, c.metal, FLAT);
  };
  /* A pigeon coop: a shed on legs with a wire front, a sloped roof, a landing board, and the pigeons. */
  const coop = (f: Frame, x: number, z: number, turn: number, seed: number) => {
    const B = sub(f, x, 0, z, turn);
    const roll = dice(seed);
    for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(B, a * 1, 0.2, b * 0.5, 0.1, 0.4, 0.1, c.wood);
    solid.box(B, 0, 0.44, 0, 2.2, 0.1, 1.2, c.wood, PLANK);
    solid.box(B, 0, 1.1, 0.55, 2.2, 1.3, 0.08, mix(c.wood, CREAM, 0.2), PLANK);
    for (const a of [-1, 1]) solid.box(B, a * 1.06, 1.1, 0, 0.08, 1.3, 1.1, mix(c.wood, CREAM, 0.2), PLANK);
    for (let k = 0; k < 11; k++) solid.box(B, -0.95 + k * 0.19, 1.1, -0.54, 0.025, 1.3, 0.025, c.metal, FLAT);
    for (const y of [0.8, 1.15, 1.5]) solid.box(B, 0, y, -0.54, 2.1, 0.025, 0.02, c.metal, FLAT);
    solid.box(ramp(B, 0, 1.86, 0, 0.16), 0, 0, 0, 2.5, 0.08, 1.6, c.shade, PLANK);
    solid.box(B, 0, 0.5, -0.8, 2.2, 0.05, 0.4, c.wood, PLANK);
    for (let k = 0; k < 6; k++) {
      const px = -0.95 + k * 0.36 + roll() * 0.1;
      const on = roll() < 0.5;
      const P = on ? sub(B, px, 0.525, -0.8, roll() * 6) : sub(ramp(B, 0, 1.86, 0, 0.16), px, 0.04, -0.55, roll() * 6);
      solid.box(P, 0, 0.12, 0, 0.12, 0.12, 0.24, c.pale, FLAT);
      solid.box(P, 0, 0.21, 0.11, 0.08, 0.1, 0.09, c.blue, FLAT);
      solid.box(P, 0, 0.03, 0, 0.05, 0.06, 0.04, c.metal, FLAT);
    }
  };
  /* A spinning cowl on a flue, still for now. */
  const cowl = (f: Frame, x: number, z: number) => {
    const P = sub(f, x, 0, z);
    drum(solid, P, 0.35, 0.14, 0.7, steel);
    drum(solid, P, 0.84, 0.26, 0.28, c.pale);
    drum(solid, P, 1.02, 0.16, 0.1, c.pale);
  };

  skylight(top(0), 2.6, 1.9, 3, 0);
  mast(top(0), 4.2, -4.2, 4.6);
  cowl(top(0), 3.9, 4);
  coop(top(1), 2.2, 1.2, -HALF, 5);
  mast(top(1), 3.9, -4.4, 5);
  fans(top(1), 1.6, -3);
  skylight(top(2), -1.4, -3.6, 3, HALF);
  dish(top(2), 4, -5, 2.4);
  cowl(top(2), 4, -1.8);
  cowl(top(2), 4, -2.7);
  coop(top(3), -2.6, 3.2, HALF, 6);
  dish(top(3), -4, -4.7, 0.6);
  skylight(top(3), 1.6, 3.2, 3, HALF);
  mast(top(4), -4, -4.6, 5.2);
  fans(top(4), 3.4, 3.2, HALF);
  cowl(top(4), -4, 4.5);
  skylight(top(5), -1.5, -2.9, 3, HALF);
  mast(top(5), -4, -5, 4.2);
  coop(top(5), -2.4, 4, HALF, 7);
  /* The taller buildings behind get a stair house, fans, a mast and a dish. */
  back.forEach(([d, out, w, h, deep], i) => {
    const f = frame(along(3, d), out, G + h);
    const L = looks[i % 3]!;
    const k = deep / 11;
    const s = [1, -1, 1, 1, 1, -1][i]!;
    solid.box(f, s * (w / 2 - 2.4), 1.05, 2.8 * k, 2.4, 2.1, 2.6, L.pier, BRICK);
    solid.box(f, s * (w / 2 - 2.4), 2.16, 2.8 * k, 2.7, 0.14, 2.9, L.stone);
    solid.box(f, s * (w / 2 - 2.4), 0.95, 2.8 * k - 1.33, 0.9, 1.8, 0.06, L.dark);
    fans(f, s * (w / 2 - 2.2), -2.9 * k);
    mast(f, -s * (w / 2 - 1), 4.2 * k, 4.4);
    cowl(f, 0, 4.2 * k);
    cowl(f, -s * 1.1, -4.4 * k);
    if (i % 2) dish(f, 0.3, -4.2 * k, i);
  });
}

/** The roof of the office, which stands over the sign in the first view of the street. */
function officeRoof(solid: Build, glow: Build, f: Frame, L: Look, c: Paint) {
  const steel = mix(c.metal, c.pale, 0.4);
  tank(solid, sub(f, -4.3, 0, -3.4, 0.3), L, c.wood);
  /* Three lit sawtooth windows, the kind a workshop has so the light comes from one side. */
  for (let k = 0; k < 3; k++) {
    const S = sub(f, 1.2, 0, -3.6 + k * 3.2);
    glow.box(S, 0, 0.75, -0.9, 6.4, 1.1, 0.05, WARM, GLASS, 40 + k);
    solid.box(S, 0, 0.12, -0.9, 6.7, 0.24, 0.2, c.pale);
    for (let x = 0; x <= 8; x++) solid.box(S, -3.2 + x * 0.8, 0.75, -0.94, 0.07, 1.1, 0.08, c.metal, FLAT);
    solid.box(S, 0, 0.78, -0.95, 6.4, 0.05, 0.06, c.metal, FLAT);
    solid.box(ramp(S, 0, 0.72, 0.25, -0.52), 0, 0, 0, 6.8, 0.1, 2.75, L.dark, PLANK);
    for (const s of [-1, 1]) for (let y = 0; y < 4; y++) solid.box(S, s * 3.26, 0.16 + y * 0.3, -0.86 + (1.95 - y * 0.52) / 2, 0.12, 0.3, 1.95 - y * 0.52, L.pier, BRICK);
  }
  /* A brick chimney with two pots, a mast, and vents along the edge. */
  solid.box(f, 7.4, 0.9, 3.4, 1.2, 1.8, 0.9, L.pier, BRICK);
  solid.box(f, 7.4, 1.86, 3.4, 1.4, 0.14, 1.1, L.stone);
  for (const s of [-1, 1]) drum(solid, sub(f, 7.4 + s * 0.3, 0, 3.4), 2.15, 0.17, 0.46, c.wood);
  for (const [x, z] of [[-6.4, -5.9], [-6.4, -5], [6.2, -4.4], [-4, 1.4]] as const) {
    const P = sub(f, x, 0, z);
    drum(solid, P, 0.35, 0.16, 0.7, steel);
    drum(solid, P, 0.86, 0.28, 0.3, c.pale);
  }
  const m = sub(f, -7.8, 0, 1.6);
  solid.box(m, 0, 2.6, 0, 0.07, 5.2, 0.07, c.metal, FLAT);
  for (const y of [3.4, 4.1, 4.8]) solid.box(m, 0, y, 0, 1.5 - (y - 3.4) * 0.5, 0.04, 0.04, c.metal, FLAT);
  for (const [a, b] of [[-0.8, -0.8], [1, 0], [-0.4, 1]] as const) rod(solid, point(m, 0, 3.2, 0), point(m, a, 0, b), 0.025, c.metal);
}

/**
 * Mastermind: four agents that share one small computer. They work in an open stand
 * of four lit rooms, two over two, so they can be counted from the far end of the
 * street and still fit in the narrow view of a phone. The computer sits on the middle
 * post, where all four rooms meet, and a lit cable runs from it into each one. The one
 * at the top left gives out the work. The other three do it: one looks things up,
 * one writes code, and one carries jobs out.
 */
function crew(solid: Build, glow: Build, f: Frame, c: Paint) {
  const steel = mix(c.metal, c.pale, 0.4);
  const dark = mix(c.shade, c.blue, 0.12);
  /* The light the stand throws on the boards in front of it. */
  const boards = mix(c.stone, CREAM, 0.3);
  drum(glow, sub(f, 0.45, 0, -1.1), 0.014, 1.6, 0.012, mix(boards, WARM, 0.16));
  drum(glow, sub(f, 0.4, 0, -0.95), 0.024, 1.25, 0.012, mix(boards, WARM, 0.42));

  /* The stand: a foot, two floors and a roof on posts, with a lip of pale wood on each. */
  const W = 2.2;
  const D = 1.14;
  const levels = [0.16, 2.12] as const;
  const top = 4.02;
  const side = W / 4 + 0.005;
  solid.box(f, 0, 0.08, 0, W, 0.16, D, dark);
  solid.box(f, 0, 2.06, 0, W, 0.12, D, dark);
  solid.box(f, 0, top, 0, W + 0.1, 0.12, D + 0.08, dark);
  for (const y of [0.11, 2.06, top]) solid.box(f, 0, y, -D / 2 - 0.05, W + 0.1, 0.12, 0.08, c.pale);
  solid.box(f, 0, top / 2 + 0.05, D / 2 - 0.03, W, top - 0.1, 0.06, dark);
  for (const x of [-W / 2 + 0.03, 0, W / 2 - 0.03]) {
    solid.box(f, x, top / 2 + 0.05, 0, 0.05, top - 0.1, D - 0.1, dark);
    solid.box(f, x, top / 2 + 0.05, -D / 2 + 0.01, 0.09, top - 0.1, 0.1, c.pale);
  }
  for (const y of levels) for (const s of [-1, 1]) {
    /* Each room has a lit wall at the back, with two rails across it, and a lamp under its ceiling. */
    glow.box(f, s * side, y + 0.9, D / 2 - 0.08, 1, 1.78, 0.03, mix(c.blue, c.shade, 0.25), FLAT);
    for (const k of [0.5, 1.4]) solid.box(f, s * side, y + k, D / 2 - 0.11, 1, 0.035, 0.03, mix(c.blue, c.shade, 0.55), FLAT);
    solid.box(f, s * side, y + 1.78, -0.4, 0.86, 0.06, 0.18, c.metal);
    glow.box(f, s * side, y + 1.73, -0.4, 0.8, 0.06, 0.14, WARM, FLAT);
  }

  /* The side the ride goes past: pale edges, a louvre to each floor, and the lit cable that feeds the stand. */
  const E = sub(f, -W / 2, 0, 0, HALF);
  for (const y of [0.11, 2.06, top]) solid.box(E, 0, y, -0.015, D, 0.12, 0.05, c.pale);
  for (const x of [-D / 2 + 0.05, D / 2 - 0.05]) solid.box(E, x, top / 2 + 0.05, -0.012, 0.09, top - 0.1, 0.045, c.pale);
  for (const y of levels) for (let k = 0; k < 6; k++) solid.box(ramp(E, 0.08, y + 0.75 + k * 0.13, -0.03, 0.5), 0, 0, 0, 0.6, 0.03, 0.09, c.metal, FLAT);
  glow.box(E, -0.34, top / 2, -0.03, 0.035, top - 0.2, 0.035, c.accent, FLAT);

  /* The computer they share, on a bracket, and its four cables. */
  const M = sub(f, 0, 2.06, -D / 2 - 0.24);
  solid.box(M, 0, -0.12, 0, 0.46, 0.05, 0.34, INK);
  solid.box(M, 0, 0.03, 0, 0.4, 0.25, 0.3, CREAM);
  glow.box(M, 0, 0.03, -0.155, 0.4, 0.25, 0.01, CREAM, FLAT);
  glow.box(M, 0, 0.03, -0.17, 0.28, 0.1, 0.02, c.blue, FLAT);
  for (const u of [-1, 1]) for (const s of [-1, 1]) {
    const y = u > 0 ? 0.36 : -1.4;
    glow.box(f, s * 0.075, 2.06 + (y + u * 0.14) / 2, -D / 2 - 0.02, 0.035, Math.abs(y - u * 0.14), 0.035, c.accent, FLAT);
    glow.box(f, s * 0.17, 2.06 + y, -D / 2 - 0.02, 0.22, 0.035, 0.035, c.accent, FLAT);
  }

  /* On top, what the other system does: a page of a brief, the four skills it goes through, and the finished project. */
  const Q = sub(f, 0, 4.46, 0.1);
  solid.box(Q, 0, 0, 0, W, 0.76, 0.1, INK);
  for (const s of [-1, 1]) {
    solid.box(Q, 0, s * 0.4, -0.02, W + 0.08, 0.06, 0.18, c.pale);
    solid.box(Q, s * (W / 2 + 0.01), 0, -0.02, 0.06, 0.76, 0.18, c.pale);
  }
  glow.box(Q, -0.84, 0, -0.07, 0.38, 0.54, 0.02, CREAM, FLAT);
  for (let k = 0; k < 4; k++) solid.box(Q, -0.85, 0.16 - k * 0.11, -0.085, 0.26 - (k % 3) * 0.05, 0.035, 0.01, INK, FLAT);
  glow.box(Q, 0, 0, -0.06, 1.4, 0.04, 0.02, c.accent, FLAT);
  for (let k = 0; k < 4; k++) {
    glow.box(Q, -0.42 + k * 0.28, 0, -0.075, 0.2, 0.2, 0.02, c.blue, FLAT);
    solid.box(Q, -0.42 + k * 0.28, 0, -0.09, 0.08, 0.08, 0.01, CREAM, FLAT);
  }
  glow.box(Q, 0.84, 0, -0.07, 0.38, 0.54, 0.02, c.accent, FLAT);
  solid.box(Q, 0.84, 0.18, -0.085, 0.28, 0.07, 0.01, INK, FLAT);
  for (let k = 0; k < 4; k++) solid.box(Q, 0.77 + (k % 2) * 0.14, 0.04 - Math.floor(k / 2) * 0.15, -0.085, 0.1, 0.09, 0.01, c.blue, FLAT);

  /* What the four have in common: a body, a face with two lit eyes, and two arms. Z points the way it looks. `K` is how big they are, and every size below is times that. */
  const K = 1.18;
  const part = (b: Build, R: Frame, x: number, y: number, z: number, w: number, h: number, d: number, color: string, kind = FLAT) => b.box(R, x * K, y * K, z * K, w * K, h * K, d * K, color, kind);
  const agent = (R: Frame, h: number, shell: string, eye: string) => {
    part(solid, R, 0, h - 0.34, 0, 0.48, 0.54, 0.36, shell, PLAIN);
    part(solid, R, 0, h - 0.66, 0, 0.34, 0.1, 0.28, c.metal);
    part(solid, R, 0, h - 0.27, 0.19, 0.28, 0.2, 0.03, c.shade);
    part(solid, R, 0, h - 0.02, 0, 0.16, 0.1, 0.16, c.metal);
    part(solid, R, 0, h + 0.22, 0, 0.52, 0.38, 0.4, shell, PLAIN);
    /* The lamp over it lights its front, so it stands out from the room. */
    part(glow, R, 0, h - 0.34, 0.183, 0.46, 0.52, 0.01, shell);
    part(glow, R, 0, h + 0.22, 0.203, 0.5, 0.36, 0.01, shell);
    part(solid, R, 0, h + 0.23, 0.213, 0.42, 0.24, 0.03, INK);
    for (const s of [-1, 1]) {
      part(glow, R, s * 0.1, h + 0.24, 0.232, 0.1, 0.1, 0.02, eye);
      part(solid, R, s * 0.285, h - 0.16, 0, 0.1, 0.18, 0.18, c.metal);
      part(solid, R, s * 0.28, h + 0.22, 0, 0.05, 0.16, 0.16, c.metal);
    }
  };
  const arm = (R: Frame, s: number, h: number, hand: [number, number, number]) => {
    const elbow = point(R, s * 0.37 * K, (h - 0.38) * K, 0.08 * K);
    rod(solid, point(R, s * 0.31 * K, (h - 0.16) * K, 0), elbow, 0.1 * K, steel);
    const at = point(R, hand[0] * K, hand[1] * K, hand[2] * K);
    rod(solid, elbow, at, 0.08 * K, steel);
    solid.box({ ...R, o: at }, 0, 0, 0, 0.12 * K, 0.1 * K, 0.12 * K, INK);
  };
  const h = 0.92;

  /* The orchestrator, top left. It stands on a post in the brightest shell, with a mast on its head, and holds out a job in each hand. */
  const O = sub(f, -side, levels[1], 0.1, Math.PI + 0.12);
  const o = 0.84;
  part(solid, O, 0, 0.04, 0, 0.5, 0.08, 0.4, c.metal);
  part(solid, O, 0, 0.13, 0, 0.18, 0.12, 0.18, steel);
  agent(O, o, CREAM, WARM);
  for (const s of [-1, 1]) {
    arm(O, s, o, [s * 0.29, o - 0.36, 0.36]);
    part(glow, O, s * 0.29, o - 0.24, 0.39, 0.2, 0.16, 0.03, c.accent);
    for (const y of [o - 0.25, o - 0.19]) part(solid, O, s * 0.29, y, 0.41, 0.13, 0.02, 0.01, INK);
  }
  part(solid, O, 0, o + 0.46, 0, 0.04, 0.12, 0.04, c.metal);
  part(glow, O, 0, o + 0.54, 0, 0.11, 0.09, 0.11, WARM);
  for (let k = 0; k < 4; k++) part(glow, O, -0.09 + k * 0.06, o - 0.27, 0.212, 0.035, 0.035, 0.01, k ? c.accent : WARM);

  /* The researcher, top right, with a lens in one hand and an open book in the other. A pile it has been through stands beside it. */
  const S = sub(f, side - 0.02, levels[1], 0.1, Math.PI + 0.25);
  for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) part(solid, S, s * 0.15, 0.11, z, 0.05, 0.22, 0.05, steel);
  agent(S, h, c.accent, WARM);
  arm(S, -1, h, [-0.28, h - 0.36, 0.36]);
  ring(solid, S, -0.28 * K, (h - 0.14) * K, 0.42 * K, 0.15 * K, 0.05, INK);
  part(glow, S, -0.28, h - 0.14, 0.42, 0.2, 0.2, 0.015, WARM);
  arm(S, 1, h, [0.16, h - 0.5, 0.36]);
  for (const e of [-1, 1]) solid.box(ramp(sub(S, (0.12 + e * 0.1) * K, (h - 0.4) * K, 0.4 * K, e * 0.2), 0, 0, 0, -0.9), 0, 0, 0, 0.2 * K, 0.03, 0.26 * K, CREAM, FLAT);
  for (let k = 0; k < 4; k++) solid.box(sub(f, 0.9, levels[1], -0.34, k * 0.13), 0, 0.05 + k * 0.09, 0, 0.26, 0.08, 0.2, [c.wood, CREAM, c.blue, c.pale][k]!, FLAT);

  /* The developer, bottom left, in headphones, half turned to a tall screen of code on the wall beside it. */
  const V = sub(f, -side - 0.06, levels[0], 0.12, Math.PI - 0.38);
  part(solid, V, 0, 0.04, 0, 0.46, 0.06, 0.42, c.metal);
  part(solid, V, 0, 0.15, 0, 0.1, 0.16, 0.1, steel);
  agent(V, h, mix(c.pale, CREAM, 0.35), WARM);
  for (const s of [-1, 1]) part(solid, V, s * 0.31, h + 0.22, 0, 0.1, 0.26, 0.24, INK);
  part(solid, V, 0, h + 0.45, 0, 0.68, 0.06, 0.1, INK);
  arm(V, 1, h, [0.18, h - 0.42, 0.42]);
  arm(V, -1, h, [-0.2, h - 0.42, 0.42]);
  part(solid, V, 0, h - 0.5, 0.42, 0.5, 0.04, 0.18, INK);
  const Z = sub(f, -0.17, levels[0], -0.2, 0.4);
  solid.box(Z, 0, 1.12, 0, 0.27, 0.78, 0.04, INK);
  solid.box(Z, 0, 0.37, 0.02, 0.05, 0.74, 0.05, c.metal);
  const line = dice(33);
  for (let k = 0; k < 8; k++) {
    const w = 0.07 + line() * 0.1;
    glow.box(Z, -0.1 + (k % 3) * 0.02 + w / 2, 1.43 - k * 0.088, -0.03, w, 0.04, 0.01, k % 3 ? c.accent : WARM, FLAT);
  }

  /* The executor, bottom right, on tracks. It carries out a finished box, and two more stand by the stand. */
  const X = sub(f, side, levels[0], 0.14, Math.PI + 0.16);
  for (const s of [-1, 1]) {
    part(solid, X, s * 0.2, 0.12, 0, 0.18, 0.24, 0.62, INK);
    for (const z of [-0.18, 0, 0.18]) part(solid, X, s * 0.3, 0.12, z, 0.03, 0.12, 0.12, steel);
    part(solid, X, s * 0.2, 0.12, 0.315, 0.12, 0.05, 0.02, steel);
  }
  agent(X, h, mix(c.wood, CREAM, 0.55), WARM);
  for (const s of [-1, 1]) arm(X, s, h, [s * 0.25, h - 0.52, 0.42]);
  crate(solid, X, 0, (h - 0.62) * K, 0.4 * K, 0.4, mix(c.wood, CREAM, 0.7), c.blue);
  const done = sub(f, 1.55, 0, -0.1, 0.2);
  crate(solid, done, 0, 0, 0, 0.62, mix(c.wood, CREAM, 0.6), c.blue);
  crate(solid, done, 0.03, 0.62, 0, 0.46, mix(c.wood, CREAM, 0.7), c.blue);
}

/** What makes the office a working room: pipes and trays under the ceiling, radiators, boards on the walls, and the small things round the desks. */
function workroom(solid: Build, glow: Build, f: Frame, c: Paint) {
  const steel = mix(c.metal, c.pale, 0.4);
  const back = 6.4;
  /* Pipes along the ceiling, each hung from the beams, with collars and sprinkler heads. */
  for (const s of [-1, 1]) {
    for (const [x, y, t, tone] of [[4.7, 7.3, 0.16, steel], [5.05, 7.34, 0.1, c.accent], [5.3, 7.34, 0.1, c.metal]] as const) {
      solid.box(f, s * x, y, 0, t, t, 12.7, tone);
      for (const z of [-5, -1.7, 1.7, 5]) solid.box(f, s * x, y, z, t + 0.07, t + 0.07, 0.14, c.metal, FLAT);
    }
    for (const z of [-5.4, -1.9, 1.9, 5.4]) {
      solid.box(f, s * 5, 7.16, z, 0.9, 0.05, 0.08, c.metal, FLAT);
      for (const e of [-1, 1]) solid.box(f, s * (5 + e * 0.42), 7.62, z, 0.03, 0.92, 0.03, c.metal, FLAT);
      solid.box(f, s * 5.05, 7.2, z + 0.7, 0.04, 0.24, 0.04, c.metal, FLAT);
      solid.box(f, s * 5.05, 7.07, z + 0.7, 0.14, 0.03, 0.14, CREAM, FLAT);
    }
    /* One pipe turns down the back wall to a valve wheel. */
    const px = s > 0 ? 7.95 : -8.18;
    solid.box(f, px, 3.7, back - 0.2, 0.13, 7.3, 0.13, steel);
    for (const y of [1.2, 3, 4.8, 6.6]) solid.box(f, px, y, back - 0.12, 0.24, 0.1, 0.26, c.metal, FLAT);
    solid.box(f, px, 2, back - 0.34, 0.06, 0.06, 0.2, c.metal, FLAT);
    ring(solid, f, px, 2, back - 0.44, 0.14, 0.04, c.accent);
  }

  /* A lit board on the back wall over the low shelf: one agent over three, joined by lines, which is how the crew across the room is run. */
  const A = sub(f, -6.52, 3.88, back - 0.08);
  solid.box(A, 0, 0, 0, 3, 1.9, 0.12, INK);
  for (const s of [-1, 1]) {
    solid.box(A, 0, s * 0.98, -0.02, 3.12, 0.08, 0.2, c.pale);
    solid.box(A, s * 1.53, 0, -0.02, 0.08, 1.9, 0.2, c.pale);
  }
  glow.box(A, 0, 0.5, -0.08, 0.5, 0.42, 0.02, WARM, FLAT);
  glow.box(A, 0, 0.06, -0.075, 0.05, 0.42, 0.02, c.accent, FLAT);
  glow.box(A, 0, -0.14, -0.077, 1.95, 0.05, 0.02, c.accent, FLAT);
  for (const s of [-1, 0, 1]) {
    glow.box(A, s * 0.95, -0.24, -0.073, 0.05, 0.2, 0.02, c.accent, FLAT);
    glow.box(A, s * 0.95, -0.53, -0.08, 0.5, 0.42, 0.02, c.blue, FLAT);
  }
  for (const [x, y] of [[0, 0.5], [-0.95, -0.53], [0, -0.53], [0.95, -0.53]] as const) for (const s of [-1, 1]) solid.box(A, x + s * 0.1, y + 0.03, -0.1, 0.08, 0.1, 0.02, INK, FLAT);

  /* A clock with twenty-four marks, for the crew that never goes home. */
  const K = sub(f, -4.38, 4.55, back - 0.06);
  for (let k = 0; k < 4; k++) solid.box(tilt(K, 0, 0, 0, (k * Math.PI) / 4), 0, 0, 0, 1, 0.42, 0.08, CREAM, FLAT);
  ring(solid, K, 0, 0, -0.04, 0.5, 0.07, c.metal);
  for (let k = 0; k < 24; k++) solid.box(tilt(K, 0.4 * Math.sin((k * Math.PI) / 12), 0.4 * Math.cos((k * Math.PI) / 12), -0.05, (-k * Math.PI) / 12), 0, 0, 0, 0.02, k % 6 ? 0.05 : 0.1, 0.02, INK, FLAT);
  solid.box(tilt(K, 0, 0, -0.06, -0.9), 0, 0.12, 0, 0.04, 0.26, 0.02, INK, FLAT);
  solid.box(tilt(K, 0, 0, -0.075, 0.7), 0, 0.16, 0, 0.03, 0.36, 0.02, c.blue, FLAT);

  /* A radiator under the last window on the right, and one by the sofa. */
  for (const [s, z] of [[1, 3.6], [-1, -4.4]] as const) {
    const R = sub(f, s * 8.22, 0.06, z);
    for (let k = 0; k < 9; k++) solid.box(R, 0, 0.55, -0.72 + k * 0.18, 0.2, 0.8, 0.13, c.pale);
    for (const y of [0.24, 0.86]) solid.box(R, 0, y, 0, 0.1, 0.08, 1.6, steel, FLAT);
    for (const z2 of [-0.7, 0.7]) solid.box(R, 0, 0.08, z2, 0.14, 0.16, 0.08, c.metal);
  }

  /* On the wall over the left desks: a board of notes pinned in rows, with thread between them. */
  const N = sub(f, -8.36, 0, 0, -HALF);
  const pin = dice(77);
  for (const x of [-1.8, 1.8]) {
    solid.box(N, x, 4.35, -0.03, 0.96, 2.2, 0.08, c.wood);
    for (let k = 0; k < 8; k++) solid.box(N, x + (k % 2 ? 0.22 : -0.22), 5.12 - Math.floor(k / 2) * 0.5, -0.085, 0.3, 0.3 + pin() * 0.1, 0.02, [CREAM, c.accent, c.pale, c.blue][Math.floor(pin() * 4)]!, FLAT);
  }

  /* A fire extinguisher on each of the columns, a water cooler, a printer on a cabinet, and a stack of boxes. */
  for (const s of [-1, 1]) {
    const E = sub(f, s * 3.9, 0.06, -3.85);
    drum(solid, E, 1.3, 0.09, 0.42, c.accent);
    solid.box(E, 0, 1.56, 0, 0.08, 0.1, 0.08, INK);
    solid.box(E, 0, 1.6, -0.08, 0.05, 0.04, 0.16, INK, FLAT);
  }
  const W = sub(f, 8, 0.06, 5.4);
  solid.box(W, 0, 0.5, 0, 0.42, 1, 0.42, c.pale);
  solid.box(W, 0, 0.72, -0.22, 0.26, 0.2, 0.03, c.shade);
  drum(solid, W, 1.27, 0.18, 0.5, c.accent, GLASS);
  const C = sub(f, 7.7, 0.06, -3.75);
  solid.box(C, 0, 0.42, 0, 0.9, 0.84, 0.7, steel);
  for (const y of [0.24, 0.62]) solid.box(C, -0.46, y, 0, 0.03, 0.32, 0.6, c.metal);
  solid.box(C, 0, 1, 0, 0.66, 0.3, 0.56, CREAM);
  solid.box(C, -0.36, 0.94, 0, 0.14, 0.03, 0.36, c.pale, FLAT);
  glow.box(C, -0.34, 1.08, 0.16, 0.02, 0.06, 0.12, c.accent, FLAT);

  /* On the left, a table for going over a brief: pages laid out in rows, a cup, a lamp, and a stool at each end. */
  const T = sub(f, -5.5, 0.06, 4.1, 0.12);
  solid.box(T, 0, 0.012, -0.35, 3.1, 0.024, 2.5, mix(c.blue, c.shade, 0.6), FLAT);
  solid.box(T, 0, 0.026, -0.35, 2.7, 0.016, 2.1, mix(c.blue, c.shade, 0.35), FLAT);
  for (const s of [-1, 1]) solid.box(T, s * 1.08, 0.036, -0.35, 0.07, 0.014, 2.1, c.pale, FLAT);
  solid.box(T, 0, 0.92, 0, 2.2, 0.08, 1.1, mix(c.wood, CREAM, 0.3), PLANK);
  for (const a of [-1, 1]) {
    rod(solid, point(T, a * 0.9, 0.88, -0.4), point(T, a * 0.9, 0, 0.4), 0.07, c.metal);
    rod(solid, point(T, a * 0.9, 0.88, 0.4), point(T, a * 0.9, 0, -0.4), 0.07, c.metal);
    const st = sub(T, a * 0.55, 0, -0.95);
    drum(solid, st, 0.62, 0.2, 0.07, c.wood);
    for (const u of [-1, 1]) for (const v of [-1, 1]) rod(solid, point(st, u * 0.1, 0.6, v * 0.1), point(st, u * 0.19, 0, v * 0.19), 0.035, c.metal);
  }
  solid.box(T, 0, 0.3, 0, 1.8, 0.05, 0.05, c.metal, FLAT);
  const page = dice(51);
  for (let k = 0; k < 8; k++) solid.box(sub(T, -0.66 + (k % 4) * 0.36, 0, k < 4 ? -0.22 : 0.22, (page() - 0.5) * 0.3), 0, 0.968, 0, 0.26, 0.014, 0.34, page() < 0.6 ? CREAM : c.accent, FLAT);
  solid.box(T, 0.86, 1.03, -0.2, 0.11, 0.14, 0.11, c.blue);
  solid.box(T, 0.86, 0.98, 0.3, 0.26, 0.04, 0.26, INK);
  rod(solid, point(T, 0.86, 1, 0.3), point(T, 0.92, 1.42, 0.3), 0.04, INK);
  rod(solid, point(T, 0.92, 1.42, 0.3), point(T, 0.6, 1.66, 0.2), 0.04, INK);
  solid.box(T, 0.56, 1.62, 0.18, 0.24, 0.1, 0.22, INK);
  glow.box(T, 0.56, 1.555, 0.18, 0.18, 0.04, 0.16, WARM, FLAT);
}
