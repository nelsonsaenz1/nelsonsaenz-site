import * as THREE from "three";
import { along, stops, WATER } from "@/lib/ride";
import { BRICK, Build, COBBLE, dice, FLAT, frame, GLASS, ICE, mix, PLANK, point, ramp, STONE, sub, tilt, type Frame } from "../kit";
import { crate, CREAM, drum, HALF, HOME, INK, lantern, rod, rooftop, streetlamp, tank, WARM, type Look, type Site } from "../parts";

/**
 * The shore between the rail and the city, from MetaOrtho to Glacwell. It is the
 * Brooklyn waterfront. On the left are a hospital, a carousel in a glass house,
 * a row of old coffee stores and a power station with its coal dock. On the right
 * are a helipad, a glass laboratory, a boat house and a ferry landing. Past the
 * bridge the water starts to freeze. A parachute tower like the one at Coney
 * Island stands there over every roof, and a lightship is stuck in the ice.
 *
 * All of it is seen from 60 units away or more, through mist that thins with
 * height. So the big shapes are tall and plain, and the small parts are for a
 * visitor who leaves the rail to look round.
 */

/** The top of every quay, in world height. The water is at -7. */
const QUAY = -2.6;
const TURN = Math.PI * 2;

/** A patch at a world height, d units past stop 2 and out to the right of the rail. */
const land = (d: number, out: number, y = QUAY, turn = 0): Frame => {
  const f = frame(along(2, d), out, 0, turn);
  f.o.y = y;
  return f;
};
/** A patch on the edge of a circle, with z pointing at its middle and x running round it. */
const rim = (f: Frame, r: number, a: number, y = 0) => sub(f, r * Math.cos(a), y, r * Math.sin(a), -(a + HALF));
/** The four walls of a block w across and d along. Each patch is on the face of its wall, with z going in. The first looks back down the rail. */
const walls = (f: Frame, w: number, d: number): { back: Frame; right: Frame; left: Frame; fore: Frame } => ({
  back: sub(f, 0, 0, -d / 2),
  right: sub(f, w / 2, 0, 0, -HALF),
  left: sub(f, -w / 2, 0, 0, HALF),
  fore: sub(f, 0, 0, d / 2, Math.PI),
});

/** A ring made of straight pieces. */
function hoop(b: Build, f: Frame, y: number, r: number, n: number, t: number, h: number, color: string, kind = FLAT) {
  for (let k = 0; k < n; k++) b.box(rim(f, r, ((k + 0.5) / n) * TURN), 0, y, 0, 2 * (r + t / 2) * Math.tan(Math.PI / n), h, t, color, kind);
}

/** A walkway between two points, with a braced railing down each side. */
function gangway(b: Build, p: THREE.Vector3, q: THREE.Vector3, w: number, floor: string, steel: string) {
  const z = q.clone().sub(p);
  const len = z.length();
  z.normalize();
  const x = new THREE.Vector3(-z.z, 0, z.x).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  if (y.y < 0) y.negate();
  const f: Frame = { o: p.clone().add(q).multiplyScalar(0.5), x, y, z };
  b.box(f, 0, -0.08, 0, w, 0.14, len, floor, PLANK);
  const n = Math.max(2, Math.round(len / 2.1));
  for (const s of [-1, 1]) {
    b.box(f, (s * w) / 2, -0.2, 0, 0.18, 0.36, len, steel);
    b.box(f, (s * w) / 2, 1.1, 0, 0.12, 0.12, len, steel, FLAT);
    for (let k = 0; k <= n; k++) {
      const a = -len / 2 + (k * len) / n;
      b.box(f, (s * w) / 2, 0.5, a, 0.1, 1.1, 0.1, steel, FLAT);
      if (k < n) rod(b, point(f, (s * w) / 2, k % 2 ? 1.05 : 0, a), point(f, (s * w) / 2, k % 2 ? 0 : 1.05, a + len / n), 0.07, steel);
    }
  }
}

/** A railing along x: posts, a top rail and two thin bars. */
function railing(b: Build, f: Frame, x0: number, x1: number, color: string) {
  const w = x1 - x0;
  const n = Math.max(1, Math.round(w / 2.4));
  for (let k = 0; k <= n; k++) b.box(f, x0 + (k * w) / n, 0.55, 0, 0.13, 1.1, 0.13, color, FLAT);
  b.box(f, x0 + w / 2, 1.12, 0, w + 0.14, 0.1, 0.18, color, FLAT);
  for (const y of [0.4, 0.76]) b.box(f, x0 + w / 2, y, 0, w, 0.06, 0.06, color, FLAT);
}

/** A stone quay: a solid block standing in the water, with a pale coping, a paved top and timbers down its sides for boats to rub on. */
function quay(b: Build, f: Frame, w: number, d: number, stone: string, coping: string, timber: string, pave = COBBLE) {
  b.pile(f, 0, 0, w, d, -0.3, stone, STONE);
  b.box(f, 0, -0.17, 0, w - 1, 0.3, d - 1, mix(stone, coping, 0.12), pave);
  for (const s of [-1, 1]) {
    b.box(f, s * (w / 2 - 0.3), -0.14, 0, 0.9, 0.32, d + 0.3, coping);
    b.box(f, 0, -0.12, s * (d / 2 - 0.3), w + 0.34, 0.32, 0.9, coping);
    for (let z = -d / 2 + 1.5; z < d / 2; z += 4.4) b.pile(f, s * (w / 2 + 0.17), z, 0.3, 0.4, -0.5, timber);
    for (let x = -w / 2 + 1.5; x < w / 2; x += 4.4) b.pile(f, x, s * (d / 2 + 0.17), 0.4, 0.3, -0.5, timber);
  }
}

/** The top of a brick wall seen from far off: two bands stepping out over a row of wide blocks. */
function coping(b: Build, F: Frame, w: number, top: number, L: Look, blocks = true) {
  b.box(F, 0, top + 0.14, -0.14, w + 0.2, 0.28, 0.28, L.pier);
  b.box(F, 0, top + 0.44, -0.3, w + 0.55, 0.32, 0.6, L.stone);
  const n = blocks ? Math.round(w / 1.7) : 0;
  for (let k = 0; k < n; k++) b.box(F, -w / 2 + ((k + 0.5) * w) / n, top - 0.12, -0.2, 0.55, 0.5, 0.36, L.stone);
}

/** A small round-headed tree in a box: a dark middle, and small bunches of leaves set evenly all round it. */
function tree(b: Build, f: Frame, leaf: string, light: string, bark: string, seed: number) {
  const r = dice(seed);
  const h = 2.5 + r() * 0.8;
  b.box(f, 0, 0.12, 0, 1.3, 0.24, 1.3, light, STONE);
  b.box(f, 0, h / 2, 0, 0.2, h, 0.2, bark, FLAT);
  const C = sub(f, 0, h + 0.7, 0, r() * 3);
  b.box(C, 0, 0, 0, 1.45, 1.35, 1.45, leaf, FLAT);
  const n = 15;
  for (let k = 0; k < n; k++) {
    const up = 1 - (2 * k + 1) / n;
    const out = Math.sqrt(1 - up * up);
    const a = k * 2.4;
    const s = 0.54 + r() * 0.28;
    /* The top catches the light, so the crown is paler as it goes up. */
    b.box(tilt(sub(C, out * Math.cos(a) * 0.9, up * 0.8, out * Math.sin(a) * 0.9, r() * 3), 0, 0, 0, r()), 0, 0, 0, s, s * 0.85, s, mix(leaf, light, 0.08 + (up + 1) * 0.14 + r() * 0.14), FLAT);
  }
}

/** The stumps of a pier that is gone: rows of old piles, some leaning, some broken low, a few still tied by a beam. */
function stumps(b: Build, f: Frame, w: number, d: number, nx: number, nz: number, dark: string, pale: string, seed: number) {
  const r = dice(seed);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const top = 0.8 + r() ** 2 * 3.6;
      if (r() < 0.16) continue;
      const x = -w / 2 + (i * w) / (nx - 1) + (r() - 0.5) * 0.5;
      const z = -d / 2 + (j * d) / (nz - 1) + (r() - 0.5) * 0.5;
      const T = tilt(sub(f, x, -0.8, z, r() * 3), 0, 0, 0, (r() - 0.5) * 0.24);
      b.box(T, 0, top / 2, 0, 0.42, top + 0.8, 0.42, mix(dark, pale, r() * 0.3), FLAT);
      if (r() < 0.4) b.box(T, 0, top / 2 + top / 2 + 0.44, 0, 0.46, 0.1, 0.46, pale, FLAT);
    }
  for (let j = 0; j < nz; j += 3) b.box(tilt(sub(f, -w * 0.2, 1.4, -d / 2 + (j * d) / (nz - 1)), 0, 0, 0, 0.06), 0, 0, 0, w * 0.5, 0.36, 0.3, dark, PLANK);
}

export function shoreB(site: Site) {
  medical(site);
  pavilion(site);
  carousel(site);
  stores(site);
  power(site);
  landing(site);
  jump(site);
  freeze(site);
}

/** The colors of the MetaOrtho end: navy, clinical blue and a clean pale. */
function clinic() {
  const c = stops[2]!;
  return {
    c,
    white: mix(c.accent, CREAM, 0.5),
    pale: mix(c.horizon, c.accent, 0.55),
    blue: mix(c.top, c.horizon, 0.62),
    navy: mix(c.top, c.horizon, 0.2),
    dark: mix(c.deep, c.top, 0.5),
    metal: mix(c.deep, INK, 0.35),
    steel: mix(c.top, c.horizon, 0.45),
    stone: mix(c.top, c.horizon, 0.34),
    timber: mix(c.deep, c.horizon, 0.26),
    leaf: mix(c.top, c.horizon, 0.5),
  };
}

/** The colors of the Dumbo end: brick mixed from the blues. */
function brick() {
  const c = stops[3]!;
  const pale = mix(c.horizon, CREAM, 0.42);
  const dark = mix(c.deep, c.top, 0.5);
  const metal = mix(c.deep, INK, 0.45);
  const look = (wall: string, k: number): Look => ({ wall, pier: mix(wall, CREAM, k), stone: pale, dark, metal });
  return {
    c,
    pale,
    dark,
    metal,
    stone: mix(c.deep, c.horizon, 0.24),
    wood: mix(c.deep, c.accent, 0.45),
    timber: mix(c.deep, c.horizon, 0.18),
    steel: mix(c.top, c.horizon, 0.5),
    leaf: mix(c.top, c.accent, 0.34),
    looks: [look(mix(c.top, c.horizon, 0.28), 0.14), look(mix(c.deep, c.accent, 0.36), 0.14), look(mix(c.top, c.accent, 0.24), 0.14)],
  };
}

/** A hospital on the left: a tall ward block with a sun balcony on the end of every floor, and a low wing in front with a canopy for ambulances. */
function medical({ solid, glow }: Site) {
  const k = clinic();
  const roll = dice(211);
  const base = land(17, -69);
  quay(solid, base, 30, 29, k.stone, k.pale, k.timber, STONE);

  /* The ward block, fourteen floors of long windows. */
  const [W, D, FL, FH] = [11, 21, 14, 3.1];
  const f = sub(base, -6, 0, 1.6);
  const H = 4 + FL * FH;
  solid.box(f, 0, H / 2 - 0.3, 0, W, H + 0.6, D, k.white);
  const w = walls(f, W, D);
  for (const [F, span, n, rate] of [[w.right, D, 7, 0.42], [w.left, D, 1, 0.3]] as const) {
    solid.box(F, 0, 1.9, -0.05, span - 1, 3, 0.14, k.dark, GLASS, 40);
    for (let i = 0; i <= n; i++) solid.box(F, -span / 2 + 0.5 + (i * (span - 1)) / n, 1.9, -0.16, 0.24, 3.4, 0.2, k.navy);
    for (let r = 0; r < FL; r++) {
      const y = 4 + r * FH;
      solid.box(F, 0, y + 0.35, -0.12, span, 0.16, 0.24, k.pale);
      for (let i = 0; i < n; i++) {
        const on = roll() < rate;
        const pw = (span - 3) / n;
        (on ? glow : solid).box(F, -(span - 3) / 2 + pw * (i + 0.5), y + 1.55, -0.03, pw - 0.24, 1.6, 0.08, on ? WARM : k.navy, GLASS, Math.floor(roll() * 255));
      }
      if (n > 5) solid.box(F, 0, y + 2.45, -0.2, span - 2.4, 0.1, 0.4, k.blue);
    }
    /* Two dark ribs run the full height and break the wall into three. */
    for (const s of [-1, 1]) solid.box(F, s * (span / 2 - 0.75), H / 2, -0.16, 0.7, H, 0.32, k.blue);
  }
  /* The sun balconies. Each is a round-ended slab with a rail, glass behind it and a lamp under some. */
  for (const [F, side] of [[w.back, 1], [w.fore, 0]] as const)
    for (let r = 0; r < FL; r++) {
      const y = 4 + r * FH;
      const on = roll() < 0.5;
      (on ? glow : solid).box(F, 0, y + 1.4, -0.03, W - 3, 2.1, 0.08, on ? WARM : k.navy, GLASS, Math.floor(roll() * 255));
      if (!side) continue;
      solid.box(F, 0, y + 0.1, -1.1, W - 0.6, 0.26, 2.2, k.pale);
      solid.box(F, 0, y + 0.1, -2.5, W - 2.4, 0.26, 0.8, k.pale);
      solid.box(F, 0, y + 0.78, -2.86, W - 2.4, 0.9, 0.08, k.blue, FLAT);
      for (const s of [-1, 1]) {
        solid.box(sub(F, s * (W / 2 - 0.75), 0, -2.5, s * -0.72), 0, y + 0.78, 0, 1.3, 0.9, 0.08, k.blue, FLAT);
        solid.box(F, s * (W / 2 - 0.34), y + 0.78, -1.1, 0.08, 0.9, 2.1, k.blue, FLAT);
      }
    }
  /* Two slim posts run up through every balcony. */
  for (const s of [-1, 1]) solid.box(w.back, s * (W / 2 - 1.6), 4 + (FL * FH) / 2, -1.6, 0.18, FL * FH, 0.18, k.white, FLAT);
  /* The stair tower stands proud of the river side, with a slit of light up it. */
  const stair = sub(f, W / 2 + 1.1, 0, -3);
  solid.box(stair, 0, (H + 5) / 2, 0, 3.2, H + 5, 4.4, k.blue);
  solid.box(stair, 0, H + 5.1, 0, 3.6, 0.3, 4.8, k.white);
  glow.box(stair, 1.6, (H + 5) / 2 + 1, 0, 0.08, H - 3, 0.7, WARM, GLASS, 250);
  for (let y = 5; y < H + 3; y += FH) solid.box(stair, 1.66, y, 0, 0.1, 0.16, 0.9, k.blue, FLAT);
  /* On the roof: a parapet, a plant room with louvers, five flues in a row, a tank and a mast. */
  const top = sub(f, 0, H, 0);
  for (const s of [-1, 1]) {
    solid.box(top, s * (W / 2 - 0.1), 0.45, 0, 0.3, 1, D + 0.1, k.pale);
    solid.box(top, 0, 0.43, s * (D / 2 - 0.1), W, 0.96, 0.3, k.pale);
  }
  solid.box(top, -0.6, 2, 3, 7, 4, 10, k.blue);
  solid.box(top, -0.6, 4.1, 3, 7.5, 0.24, 10.5, k.white);
  for (let y = 0.8; y < 3.7; y += 0.42) solid.box(top, 2.95, y, 3, 0.14, 0.2, 9, k.navy, FLAT);
  for (let i = 0; i < 5; i++) {
    const p = sub(top, -1.5, 4, -0.6 + i * 1.8);
    drum(solid, p, 1.7, 0.42, 3.4, k.white);
    drum(solid, p, 3.2, 0.5, 0.3, k.navy);
  }
  const mast = sub(top, 0, 0, -6.4);
  for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [0, 0.8]] as const) rod(solid, point(mast, a, 0, b), point(mast, 0, 9, 0), 0.14, k.metal);
  for (const y of [2, 4, 6]) hoop(solid, mast, y, 0.75 * (1 - y / 9), 3, 0.08, 0.08, k.metal);
  solid.box(mast, 0, 10.5, 0, 0.12, 4, 0.12, k.metal, FLAT);
  glow.box(mast, 0, 12.6, 0, 0.4, 0.4, 0.4, WARM, FLAT);

  /* The low wing: three floors on the river, with ribbons of glass and a garden on the roof. */
  const wing = sub(base, 6.6, 0, 4);
  const [WW, WD, WH] = [11, 18, 10.4];
  solid.box(wing, 0, WH / 2 - 0.2, 0, WW, WH + 0.4, WD, k.white);
  const v = walls(wing, WW, WD);
  for (const [F, span, n] of [[v.right, WD, 8], [v.back, WW, 4], [v.fore, WW, 4]] as const) {
    for (let r = 0; r < 3; r++) {
      const y = r * 3.4;
      for (let i = 0; i < n; i++) {
        const on = roll() < (r ? 0.45 : 0.8);
        const pw = (span - 1.2) / n;
        (on ? glow : solid).box(F, -(span - 1.2) / 2 + pw * (i + 0.5), y + 1.75, -0.03, pw - 0.16, 2, 0.08, on ? WARM : k.navy, GLASS, Math.floor(roll() * 255));
      }
      solid.box(F, 0, y + 3.05, -0.28, span + 0.5, 0.2, 0.56, k.pale);
      solid.box(F, 0, y + 0.6, -0.08, span, 0.14, 0.16, k.blue);
    }
  }
  const garden = sub(wing, 0, WH, 0);
  for (const s of [-1, 1]) solid.box(garden, s * (WW / 2 - 0.15), 0.4, 0, 0.3, 0.9, WD, k.pale);
  for (const s of [-1, 1]) solid.box(garden, 0, 0.38, s * (WD / 2 - 0.15), WW, 0.86, 0.3, k.pale);
  for (let i = 0; i < 3; i++) tree(solid, sub(garden, 2.4, 0.1, -6 + i * 6), k.leaf, k.pale, k.metal, 31 + i);
  /* The canopy at the way in, held by four posts, with lamps under it. The ambulance waits there. */
  const can = sub(base, 6.4, 0, -9);
  solid.box(can, 0, 4.4, 0, 12, 0.4, 7, k.blue);
  solid.box(can, 0, 4.4, -3.55, 12.3, 0.7, 0.3, k.white);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    solid.box(can, a * 5, 2.1, b * 2.8, 0.36, 4.2, 0.36, k.white);
    glow.box(can, a * 2.4, 4.14, b * 1.6, 0.9, 0.12, 0.3, WARM, FLAT);
  }
  const amb = sub(can, 1, 0, 0, 1.35);
  solid.box(amb, 0, 1.55, 0.7, 2.1, 2.2, 3.9, CREAM);
  solid.box(amb, 0, 1.1, -2, 2, 1.3, 1.7, CREAM);
  solid.box(ramp(amb, 0, 1.95, -1.5, -0.5), 0, 0, 0, 1.8, 0.1, 1.2, k.navy, GLASS, 90);
  solid.box(amb, 0, 1.35, 0.7, 2.16, 0.34, 3.94, k.c.horizon, FLAT);
  for (const s of [-1, 1]) {
    for (const z of [-1.9, 1.7]) drum(solid, tilt(amb, s * 0.95, 0.45, z, HALF), 0, 0.45, 0.3, INK);
    glow.box(amb, s * 0.6, 2.78, -0.9, 0.5, 0.2, 0.3, k.c.accent, FLAT);
    glow.box(amb, s * 0.7, 0.95, -2.87, 0.34, 0.26, 0.06, WARM, FLAT);
  }
  /* Lamps and trees along the water, and a railing. */
  const edge = sub(base, 14.4, 0, 0, HALF);
  railing(solid, edge, -13.9, 13.9, k.steel);
  for (const z of [-12, 0, 12]) streetlamp(solid, glow, sub(base, 13.6, 0, z), k.metal);
}

/** A helipad on piles, and the laboratory it serves: glass floors stepped back over the water under one thin roof. */
function pavilion({ solid, glow }: Site) {
  const k = clinic();
  const roll = dice(223);

  /* The helipad: an eight-sided deck held over the water by braced piles, with its lights round the edge. */
  const pad = land(10, 52, 1.8, 0.2);
  const R = 8;
  drum(solid, pad, -0.3, R, 0.6, k.steel);
  drum(solid, pad, 0.03, R - 0.35, 0.06, k.navy);
  drum(solid, pad, -0.85, R * 0.86, 0.5, k.dark);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TURN;
    const p = sub(pad, Math.cos(a) * 6, 0, Math.sin(a) * 6);
    solid.pile(p, 0, 0, 0.7, 0.7, -1, k.timber);
    const q = point(pad, Math.cos(a + TURN / 8) * 6, -7.6, Math.sin(a + TURN / 8) * 6);
    rod(solid, point(p, 0, -1.4, 0), q, 0.2, k.steel);
    rod(solid, point(p, 0, -7.6, 0), point(pad, Math.cos(a + TURN / 8) * 6, -1.4, Math.sin(a + TURN / 8) * 6), 0.2, k.steel);
  }
  hoop(solid, pad, -4.4, 6, 8, 0.3, 0.3, k.steel);
  /* A net on brackets runs round the deck, to catch what the wind takes. It stops where the walkway leaves, at the corner that faces the laboratory. */
  const exit = 1.184;
  for (let i = 0; i < 16; i++) {
    const E = rim(pad, R + 0.1, exit + ((i + 0.5) / 16) * TURN);
    rod(solid, point(E, 0, -0.3, 0), point(E, 0, 0.1, -1.3), 0.1, k.steel);
    glow.box(E, 0, 0.16, 0.42, 0.34, 0.2, 0.34, i % 2 ? WARM : k.c.accent, FLAT);
    if (i) solid.box(rim(pad, R + 1.35, exit + (i / 16) * TURN), 0, 0.1, 0, 2 * (R + 1.4) * Math.tan(Math.PI / 16), 0.1, 0.1, k.pale, FLAT);
  }
  hoop(solid, pad, 0.08, 5.2, 16, 0.4, 0.05, k.white);
  for (const s of [-1, 1]) solid.box(pad, s * 1.5, 0.085, 0, 0.7, 0.05, 5, k.white, FLAT);
  solid.box(pad, 0, 0.08, 0, 2.4, 0.05, 0.7, k.white, FLAT);

  /* The helicopter on it. */
  const h = sub(pad, 0, 0.1, 0.4, -0.7);
  for (const s of [-1, 1]) {
    solid.box(h, s * 1.05, 0.12, -0.2, 0.14, 0.14, 4.4, k.metal);
    solid.box(ramp(h, s * 1.05, 0.26, -2.5, 0.7), 0, 0, 0, 0.13, 0.13, 0.6, k.metal, FLAT);
    for (const z of [-1.2, 0.9]) rod(solid, point(h, s * 1.05, 0.15, z), point(h, s * 0.6, 0.9, z), 0.12, k.metal);
  }
  solid.box(h, 0, 1.55, -0.3, 1.9, 1.6, 3.4, CREAM);
  solid.box(h, 0, 1.2, -0.3, 1.96, 0.3, 3.44, k.c.horizon, FLAT);
  /* The nose: a sloping windscreen over a chin that narrows in two steps. */
  solid.box(h, 0, 1.12, -2.35, 1.7, 0.74, 0.8, CREAM);
  solid.box(ramp(h, 0, 1.1, -2.85, 0.35), 0, 0, 0, 1.3, 0.6, 0.6, CREAM);
  solid.box(ramp(h, 0, 1.86, -2.32, -0.72), 0, 0, 0, 1.66, 0.12, 1.36, k.navy, GLASS, 80);
  solid.box(ramp(h, 0, 1.76, -2.2, -0.72), 0, 0, 0, 1.6, 0.4, 1.1, k.navy, FLAT);
  solid.box(ramp(h, 0, 1.92, -2.36, -0.72), 0, 0, 0, 0.1, 0.1, 1.38, CREAM, FLAT);
  for (const s of [-1, 1]) for (const z of [-1.2, 0.3]) solid.box(h, s * 0.96, 1.82, z, 0.06, 0.72, 1.1, k.navy, GLASS, 70);
  solid.box(h, 0, 2.55, 0.1, 1.1, 0.5, 2.2, k.pale);
  solid.box(h, 0, 1.75, 1.75, 1.2, 1.1, 0.9, CREAM);
  solid.box(ramp(h, 0, 2.05, 4, -0.05), 0, 0, 0, 0.44, 0.5, 4.2, CREAM);
  solid.box(ramp(h, 0, 2.75, 6, -0.5), 0, 0, 0, 0.14, 1.7, 0.7, k.c.horizon);
  solid.box(h, 0, 2.25, 5.4, 1.9, 0.1, 0.5, k.c.horizon);
  solid.box(tilt(h, 0.24, 2.6, 6.1, 0), 0, 0, 0, 0.06, 1.7, 0.16, k.metal, FLAT);
  solid.box(h, 0, 2.95, 0.1, 0.24, 0.6, 0.24, k.metal);
  solid.box(h, 0, 3.24, 0.1, 0.5, 0.14, 0.5, k.metal);
  for (let i = 0; i < 4; i++) solid.box(sub(h, 0, 0, 0.1, i * HALF + 0.5), 0, 3.2, 2.7, 0.3, 0.06, 5, k.metal, FLAT);
  /* A wind sock on a pole, blown out along the shore. */
  const sock = rim(pad, R + 1.8, 3.5);
  solid.pile(sock, 0, 0, 0.3, 0.3, 5.2, k.steel);
  for (let i = 0; i < 5; i++) solid.box(ramp(sock, 0, 5 - i * 0.12, 0.5 + i * 0.62, 0.18), 0, 0, 0, 0.8 - i * 0.1, 0.8 - i * 0.1, 0.62, i % 2 ? CREAM : k.c.horizon, FLAT);

  /* The laboratory. Its quay stands on piles, so the water runs under it. */
  const base = land(28, 73);
  const [W, D] = [22, 25];
  solid.box(base, 0, -0.45, 0, W, 0.9, D, k.stone);
  solid.box(base, 0, 0.02, 0, W - 0.8, 0.08, D - 0.8, k.steel, STONE);
  for (const s of [-1, 1]) {
    solid.box(base, s * (W / 2), -0.36, 0, 0.3, 1, D + 0.3, k.white);
    solid.box(base, 0, -0.34, s * (D / 2), W + 0.34, 1, 0.3, k.white);
  }
  for (const x of [-10, 0, 10]) for (let z = -11.4; z <= 11.5; z += 5.7) solid.pile(base, x, z, 0.8, 0.8, -0.9, k.timber);
  for (let z = -11.4; z < 11; z += 5.7) {
    rod(solid, point(base, -10, -1, z), point(base, -10, -4.6, z + 5.7), 0.2, k.steel);
    rod(solid, point(base, -10, -4.6, z), point(base, -10, -1, z + 5.7), 0.2, k.steel);
  }
  /* Six glass floors stacked like drawers left open, each pushed out a different way, with a pale slab between. */
  const f = sub(base, 0.8, 0, 1);
  const plan: [number, number, number, number][] = [[13, 15, 0.4, 0], [15, 18, 0, -1], [13, 16, 1.8, 1.6], [16, 15, -0.8, -1.8], [12, 16, 2, 1.2], [14, 13, -0.6, -0.6]];
  const FH = 4;
  plan.forEach(([w, d, x, z], i) => {
    const P = sub(f, x, i * FH, z);
    solid.box(P, 0, FH / 2, 0, w - 0.4, FH - 0.2, d - 0.4, k.navy);
    solid.box(P, 0, FH - 0.05, 0, w + 0.7, 0.34, d + 0.7, k.white);
    solid.box(P, 0, FH - 0.32, 0, w + 0.3, 0.2, d + 0.3, k.blue);
    const s = walls(P, w - 0.4, d - 0.4);
    for (const [F, span, near] of [[s.left, d - 0.4, 1], [s.back, w - 0.4, 1], [s.right, d - 0.4, 0], [s.fore, w - 0.4, 0]] as const) {
      const n = Math.round(span / (near ? 2 : 6));
      for (let j = 0; j < n; j++) {
        const on = roll() < 0.6;
        const x0 = -span / 2 + (span * (j + 0.5)) / n;
        (on ? glow : solid).box(F, x0, 1.9, -0.05, span / n - 0.14, 3, 0.1, on ? (roll() < 0.4 ? k.c.accent : WARM) : k.blue, GLASS, Math.floor(roll() * 255));
        solid.box(F, x0 - span / n / 2, 1.9, -0.18, 0.14, 3.5, 0.36, k.white, FLAT);
      }
      if (near) solid.box(F, 0, 1.15, -0.13, span, 0.1, 0.16, k.white, FLAT);
      if (near && i) solid.box(F, 0, 0.75, -0.4, span + 0.6, 0.08, 0.08, k.white, FLAT);
    }
  });
  /* One thin roof over the top floor, tipped up toward the river and held on slim posts. */
  const H = plan.length * FH;
  const cap = ramp(tilt(f, -0.4, H + 2.6, 0, -0.09), 0, 0, 0, 0);
  solid.box(cap, 0, 0, 0, 18, 0.4, 17, k.white);
  solid.box(cap, 0, -0.32, 0, 17, 0.24, 16, k.blue, PLANK);
  for (const [x, z] of [[-6, -5], [5, -5], [-6, 4.6], [5, 4.6]] as const) solid.box(f, x, H + 1.3 - x * 0.045, z, 0.26, 2.6 - x * 0.09, 0.26, k.white, FLAT);
  for (let i = 0; i < 4; i++) for (const j of [-1, 1]) solid.box(cap, -6 + i * 4, 0.32, j * 3.7, 3.5, 0.14, 6.8, k.navy, GLASS, 90 + i);
  /* The service tower beside it, higher than the roof, with the flues a laboratory needs in a row on top. */
  const core = sub(f, 7, 0, 8.4);
  solid.box(core, 0, 16, 0, 5, 32, 5, k.blue);
  for (let y = 4; y < 32; y += 4) solid.box(core, 0, y, 0, 5.16, 0.16, 5.16, k.pale, FLAT);
  for (let y = 2; y < 31; y += 4) glow.box(core, -1.4, y, -2.53, 0.7, 2.4, 0.08, WARM, GLASS, 30 + y);
  solid.box(core, 0, 32.1, 0, 5.5, 0.4, 5.5, k.white);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const p = sub(core, -1 + i * 2, 32, -1 + j * 2);
    drum(solid, p, 2.4, 0.42, 4.8, k.white);
    drum(solid, p, 4.4, 0.5, 0.36, k.navy);
  }
  /* The terrace over the water: planters, benches, a railing and lamps. */
  const side = sub(base, -W / 2 + 0.5, 0, 0, HALF);
  railing(solid, side, -12, 0.8, k.steel);
  railing(solid, side, 5.2, 12, k.steel);
  railing(solid, sub(base, 0, 0, -D / 2 + 0.5), -10.4, 10.4, k.steel);
  for (const z of [-8.6, 3.6, 8.8]) tree(solid, sub(base, -8.6, 0, z), k.leaf, k.white, k.metal, 66 + z);
  for (const z of [-9, 1.5, 11]) lantern(solid, glow, sub(base, -10.5, 0, z), 1.5, 1.8);
  /* An open gangway from the helipad down to the terrace. It rests on a small landing outside the gap in the railing, with a plate to step off on. */
  const land0 = sub(base, -W / 2 - 1.45, 0, -3);
  solid.box(land0, 0, -0.08, 0, 2.5, 0.3, 4.4, k.white, PLANK);
  for (const z of [-1.7, 1.7]) solid.pile(land0, -0.7, z, 0.5, 0.5, -0.24, k.timber);
  const from = sub(pad, Math.cos(exit) * 8.2, 0, Math.sin(exit) * 8.2);
  const to = point(land0, -0.5, 0.52, -0.3);
  gangway(solid, point(from, 0, 0.1, 0), to, 2, k.pale, k.steel);
  const way = to.clone().sub(from.o).setY(0).normalize();
  const lip: Frame = { o: to.clone().addScaledVector(way, 0.42), x: new THREE.Vector3(-way.z, 0, way.x), y: base.y, z: way };
  solid.box(ramp(lip, 0, -0.24, 0, 0.45), 0, 0, 0, 1.7, 0.07, 0.95, k.steel, FLAT);
}

/** A carousel in a round glass house on the water, as Dumbo has on its own shore. The house is an iron frame, so the carousel shows through it. It turns, slowly. */
function carousel(site: Site) {
  const { solid, glow } = site;
  const k = brick();
  const f = land(45.8, -54.5);
  const R = 9;
  const N = 16;
  /* A round pier, stepped down to the water. */
  for (const [r, y] of [[12.2, -2.4], [11.8, -1.5], [11.4, -0.6]] as const) for (let i = 0; i < 4; i++) solid.pile(sub(f, 0, 0, 0, (i * Math.PI) / 4), 0, 0, r * 2, r * 0.83, y, k.stone, STONE);
  drum(solid, f, -0.3, 11.2, 0.6, k.pale, STONE);
  drum(solid, f, 0.02, 10.7, 0.08, k.stone, COBBLE);
  /* The house: a post at every corner, three rings, thin bars between, and a dome of ribs up to a lantern. */
  const V = 7;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TURN;
    const P = rim(f, R, a);
    solid.box(P, 0, V / 2, 0, 0.34, V, 0.34, k.pale);
    solid.box(P, 0, 0.3, 0, 0.6, 0.6, 0.6, k.steel);
    solid.box(P, 0, V + 0.1, 0, 0.6, 0.4, 0.6, k.pale);
    const Q = rim(f, R * Math.cos(Math.PI / N), a + Math.PI / N);
    for (const x of [-0.6, 0.6]) solid.box(Q, x, V / 2, 0, 0.07, V, 0.07, k.steel, FLAT);
    /* An arch of glass over every other bay is lit from inside. */
    glow.box(Q, 0, V - 0.75, 0.02, 3, 0.9, 0.05, i % 2 ? WARM : k.c.accent, GLASS, i * 9);
    const pts = [[R, V + 0.2], [R * 0.8, V + 2.2], [R * 0.5, V + 3.7], [1.5, V + 4.4]] as const;
    for (let j = 0; j < 3; j++) rod(solid, point(rim(f, pts[j]![0], a), 0, pts[j]![1], 0), point(rim(f, pts[j + 1]![0], a), 0, pts[j + 1]![1], 0), 0.2, k.pale);
  }
  for (const [y, r, t] of [[0.55, R, 0.24], [V - 1.4, R, 0.2], [V + 0.1, R, 0.36], [V + 2.2, R * 0.8, 0.16], [V + 3.7, R * 0.5, 0.16]] as const) hoop(solid, f, y, r, N, t, t, k.pale);
  const top = sub(f, 0, V + 4.4, 0);
  drum(solid, top, 0.05, 1.7, 0.3, k.pale);
  for (let i = 0; i < 8; i++) solid.box(rim(top, 1.2, (i / 8) * TURN), 0, 0.9, 0, 0.14, 1.5, 0.14, k.pale, FLAT);
  glow.box(top, 0, 0.9, 0, 1.1, 1.2, 1.1, WARM, FLAT);
  drum(solid, top, 1.75, 1.6, 0.24, k.steel);
  drum(solid, top, 2.05, 1.1, 0.4, k.steel);
  drum(solid, top, 2.45, 0.55, 0.44, k.steel);
  solid.box(top, 0, 3.7, 0, 0.12, 2.2, 0.12, k.metal, FLAT);
  solid.box(top, 0.65, 4.4, 0, 1.2, 0.6, 0.05, k.c.accent, FLAT);

  /* The part that turns: a floor, a drum of mirrors, a striped top hung with bulbs, and twelve horses on poles. */
  const o = f.o.clone();
  site.mover(
    (s, g) => {
      const B = HOME;
      drum(s, B, 0.4, 7, 0.36, k.wood, PLANK);
      hoop(s, B, 0.4, 6.7, N, 0.3, 0.5, k.c.accent);
      drum(s, B, 2.9, 1.7, 4.8, k.c.horizon);
      for (let i = 0; i < 8; i++) {
        g.box(rim(B, 1.76, (i / 8) * TURN), 0, 2.8, 0, 0.95, 2.6, 0.06, i % 2 ? WARM : CREAM, FLAT);
        s.box(rim(B, 1.8, ((i + 0.5) / 8) * TURN), 0, 2.9, 0, 0.2, 4.6, 0.2, CREAM, FLAT);
      }
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) / N) * TURN;
        const tone = i % 2 ? CREAM : k.c.horizon;
        /* Two slopes of canvas, steeper near the middle, and a scalloped edge. */
        s.box(ramp(rim(B, 5.4, a), 0, 5.75, 0, -0.26), 0, 0, 0, 2.55, 0.08, 3.6, tone, FLAT);
        s.box(ramp(rim(B, 2.4, a), 0, 6.85, 0, -0.42), 0, 0, 0, 1.36, 0.09, 2.9, tone, FLAT);
        s.box(rim(B, 7.1, a), 0, 4.95, 0, 2.86, 0.7, 0.14, i % 2 ? k.c.horizon : CREAM, FLAT);
        s.box(rim(B, 7.1, a), 0, 4.5, 0, 1.5, 0.3, 0.13, i % 2 ? k.c.horizon : CREAM, FLAT);
        for (const x of [-0.7, 0.7]) g.box(rim(B, 7.24, a), x, 4.95, 0, 0.24, 0.24, 0.12, WARM, FLAT);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TURN;
        const r = i % 2 ? 5.7 : 3.9;
        const y = 1.7 + (i % 3) * 0.34;
        const coat = [CREAM, k.c.accent, k.pale][i % 3]!;
        const P = rim(B, r, a);
        s.box(P, 0, 2.7, 0, 0.1, 4.4, 0.1, WARM, FLAT);
        s.box(P, 0, y, 0, 1.3, 0.54, 0.46, coat);
        s.box(P, 0.05, y + 0.32, 0, 0.46, 0.14, 0.52, k.c.horizon, FLAT);
        s.box(tilt(P, 0.72, y + 0.45, 0, -0.5), 0, 0, 0, 0.34, 0.9, 0.3, coat);
        s.box(tilt(P, 1.06, y + 0.82, 0, -0.35), 0, 0, 0, 0.6, 0.28, 0.26, coat);
        s.box(tilt(P, 0.5, y + 0.55, 0, -0.5), 0, 0, 0, 0.12, 0.8, 0.12, k.metal, FLAT);
        s.box(tilt(P, -0.76, y, 0, -0.5), 0, 0, 0, 0.16, 0.7, 0.16, k.metal, FLAT);
        for (const [x, t] of [[0.5, 0.6], [-0.5, -0.4]] as const) s.box(tilt(P, x + t * 0.3, y - 0.5, 0, t), 0, 0, 0, 0.14, 0.7, 0.34, coat, FLAT);
      }
    },
    /* It goes round a circle too small to see, and since a mover faces the way it goes, it turns in place. Once round takes 40 seconds. */
    (t, to) => {
      const a = (t / 40) * TURN;
      to.set(o.x + 0.02 * Math.cos(a), o.y, o.z + 0.02 * Math.sin(a));
    },
  );
  /* Lamps round the pier, a bench between them, and a railing. */
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TURN;
    const P = rim(f, 10.4, a);
    if (i % 2) {
      solid.box(P, 0, 1.4, 0, 0.16, 2.8, 0.16, k.metal, FLAT);
      lantern(solid, glow, P, 3, 2);
    } else {
      solid.box(P, 0, 0.5, 0, 2.2, 0.12, 0.6, k.wood, PLANK);
      for (const x of [-0.8, 0.8]) solid.box(P, x, 0.24, 0, 0.12, 0.44, 0.5, k.metal);
    }
  }
}

/** One floor of round-headed windows the way the coffee stores on the river have them. Most have iron shutters folded back. A plain floor has none. */
function arches(solid: Build, glow: Build, F: Frame, span: number, y: number, n: number, h: number, rate: number, L: Look, roll: () => number, shutter: string | null, plain = false) {
  const bay = span / n;
  const w = Math.min(1.5, bay * 0.42);
  for (let i = 0; i < n; i++) {
    const x = -span / 2 + bay * (i + 0.5);
    const on = roll() < rate;
    const b = on ? glow : solid;
    const tone = on ? WARM : L.dark;
    const seed = Math.floor(roll() * 255);
    if (!shutter) {
      b.box(F, x, y + h / 2, -0.04, w, h, 0.08, tone, GLASS, seed);
      b.box(F, x, y + h + 0.14, -0.04, w * 0.7, 0.28, 0.08, tone, GLASS, seed);
      continue;
    }
    /* The glass runs up behind the arch. Two leaning stones cover its corners and a keystone locks them, so what shows of it is round-headed. */
    b.box(F, x, y + h / 2 + 0.18, -0.04, w, h + 0.36, 0.08, tone, GLASS, seed);
    for (const s of [-1, 1]) solid.box(tilt(F, x + s * w * 0.41, y + h + 0.32, -0.11, -s * 0.72), 0, 0, 0, w * 0.62, 0.34, 0.22, L.stone);
    solid.box(F, x, y + h + 0.56, -0.14, w * 0.3, 0.42, 0.28, L.stone);
    solid.box(F, x, y - 0.1, -0.12, w + 0.4, 0.2, 0.24, L.stone);
    if (plain) continue;
    for (const s of [-1, 1]) if (roll() < 0.8) solid.box(F, x + s * (w * 0.76 + 0.02), y + h / 2, -0.09, w * 0.46, h, 0.08, shutter);
  }
}

/** The old coffee stores: three brick warehouses in a row behind a cobbled walk, with arched windows and doors that face the river. */
function stores({ solid, glow }: Site) {
  const k = brick();
  const roll = dice(239);
  const base = land(82.8, -61.5, QUAY, -0.06);
  quay(solid, base, 35, 35, k.stone, k.pale, k.timber);
  /* Each is a middle along the row, a length, a number of floors and a brick. */
  const row: [number, number, number, number][] = [[-11.6, 11, 5, 0], [0, 12, 7, 1], [11.6, 11, 4, 2]];
  const [W, G0, FH] = [17, 5, 3.3];
  row.forEach(([z, d, floors, look], i) => {
    const L = k.looks[look]!;
    const f = sub(base, -5, 0, z);
    const H = G0 + floors * FH;
    const iron = mix(L.dark, k.c.horizon, 0.25 + i * 0.1);
    solid.box(f, 0, H / 2 - 0.2, 0, W, H + 0.4, d, L.wall, BRICK);
    const s = walls(f, W, d);
    for (const [F, span, n, deep] of [[s.right, d, 4, true], [s.back, W, 5, true], [s.fore, W, 3, false], [s.left, d, 2, false]] as const) {
      /* A wall another store stands against is left plain below its roof. */
      const next = F === s.back ? row[i - 1] : F === s.fore ? row[i + 1] : undefined;
      const from = next ? next[2] + 1 : 0;
      for (let r = from; r < floors; r++) arches(solid, glow, F, span, G0 + 0.7 + r * FH, n, 1.6, deep ? 0.36 : 0.2, L, roll, deep ? iron : null, !i);
      for (let r = from; r < floors; r += 2) solid.box(F, 0, G0 + r * FH + 0.12, -0.07, span, 0.2, 0.14, L.pier);
      coping(solid, F, span, H, L, deep);
      if (next) continue;
      /* The ground floor is a row of tall arched doors with a lamp over every second one. */
      solid.box(F, 0, 0.35, -0.1, span + 0.2, 0.7, 0.2, L.dark, STONE);
      for (let j = 0; j < n; j++) {
        const x = -span / 2 + (span * (j + 0.5)) / n;
        const lit = deep && roll() < 0.6;
        (lit ? glow : solid).box(F, x, 1.7, -0.13, 1.7, 3.1, 0.1, lit ? WARM : iron, lit ? GLASS : PLANK, Math.floor(roll() * 255));
        (lit ? glow : solid).box(F, x, 3.5, -0.13, 1.25, 0.5, 0.1, lit ? WARM : iron, FLAT);
        for (const e of [-1, 1]) solid.box(F, x + e * 0.98, 1.75, -0.14, 0.28, 3.5, 0.28, L.stone);
        if (deep) for (const e of [-1, 0, 1]) solid.box(tilt(F, x + e * 0.72, e ? 3.78 : 4.02, -0.16, -e * 0.62), 0, 0, 0, 0.84, 0.32, 0.3, e ? L.pier : L.stone);
        if (deep) solid.box(F, x, 1.7, -0.2, 0.1, 3.1, 0.06, L.metal, FLAT);
        if (deep && j % 2) {
          solid.box(F, x, 4.6, -0.4, 0.08, 0.08, 0.8, L.metal, FLAT);
          glow.box(F, x, 4.36, -0.7, 0.26, 0.3, 0.26, WARM, FLAT);
        }
      }
    }
    /* Iron stars on the river wall hold the ends of the tie rods. */
    for (let r = 1; r < floors; r += 2) for (const j of [1, 3]) solid.box(tilt(s.right, -d / 2 + (j * d) / 4, G0 + r * FH + 0.2, -0.17, 0.78), 0, 0, 0, 0.4, 0.4, 0.1, L.metal, FLAT);
    /* A hoist beam under a little roof, with a crate on its rope. */
    const J = sub(s.right, 0, H - 0.6, 0);
    solid.box(J, 0, 0, -1.3, 0.3, 0.36, 2.8, L.metal);
    solid.box(J, 0, 0.7, -1.1, 1.8, 0.14, 2.6, L.dark, PLANK);
    const drop = 5 + i * 2.4;
    solid.box(J, 0, -drop / 2, -2.4, 0.07, drop, 0.07, L.metal, FLAT);
    crate(solid, J, 0, -drop - 1.2, -2.4, 1.2, k.wood, L.metal);
    const top = sub(f, 0, H, 0);
    if (i < 2) return rooftop(solid, glow, top, W, d, L, 300 + i * 13, k.wood);
    /* The lowest roof is a garden, with a low wall round it and a lit glass room to come up into. */
    for (const e of [-1, 1]) {
      solid.box(top, 0, 0.5, e * (d / 2 - 0.15), W, 1, 0.3, L.stone);
      solid.box(top, e * (W / 2 - 0.15), 0.48, 0, 0.3, 0.96, d - 0.6, L.stone);
    }
    glow.box(top, -4, 1.4, 0, 4.6, 2.6, 5, WARM, GLASS, 30);
    solid.box(top, -4, 2.8, 0, 5.6, 0.24, 6, L.dark);
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]] as const) solid.box(top, -4 + cx * 2.32, 1.35, cz * 2.52, 0.18, 2.7, 0.18, L.metal, FLAT);
    for (const [cx, cz] of [[3, -3], [5.6, 2.4]] as const) tree(solid, sub(top, cx, 0, cz), k.leaf, k.pale, k.metal, 120 + cx);
  });
  /* A big tank on the tallest roof, so the row can be told from far off. */
  const high = sub(base, -9, G0 + 7 * FH, -1.6);
  tank(solid, { ...high, x: high.x.clone().multiplyScalar(1.7), y: high.y.clone().multiplyScalar(1.7), z: high.z.clone().multiplyScalar(1.7) }, k.looks[1]!, k.wood);

  /* The cobbled walk along the water: lamps, trees, benches, a railing, and iron posts for tying up boats. */
  const walk = sub(base, 10.5, 0, 0);
  railing(solid, sub(base, 16.9, 0, 0, HALF), -16.9, 16.9, k.metal);
  for (let i = 0; i < 5; i++) {
    const z = -15 + i * 7.5;
    streetlamp(solid, glow, sub(walk, 4.8, 0, z), k.metal);
    if (i > 3) continue;
    if (i !== 1) tree(solid, sub(walk, 2.6, 0, z + 3.6), k.leaf, k.pale, k.metal, 90 + i);
    const b = sub(walk, 4.9, 0, z + 3.6);
    solid.box(b, 0, 0.5, 0, 0.6, 0.1, 2.2, k.wood, PLANK);
    solid.box(b, -0.3, 0.92, 0, 0.08, 0.6, 2.2, k.wood, PLANK);
    for (const s of [-0.8, 0.8]) solid.box(b, 0, 0.24, s, 0.5, 0.44, 0.12, k.metal);
  }
  for (const [x, z, s] of [[-2.2, -14, 1.2], [-2.4, -12.4, 1], [-2.1, 3.6, 1.3], [-2.2, 14.6, 1.1], [-1, 15.2, 0.9]] as const) crate(solid, walk, x, 0, z, s, k.wood, k.metal);
  crate(solid, walk, -2.3, 1.2, -13.8, 0.9, k.wood, k.metal);
  /* Between the hospital and the carousel, what is left of an old pier. */
  stumps(solid, land(29, -47, WATER), 6, 7, 4, 4, k.timber, k.pale, 77);
}

/** The power station: a brick boiler house with windows as tall as a church's, a stepped top, and four chimneys in a row. A coal tower stands in the water in front, with a covered belt up to the roof. */
function power({ solid, glow }: Site) {
  const k = brick();
  const roll = dice(251);
  const L = k.looks[0]!;
  const base = land(123.5, -79);
  quay(solid, base, 29, 23, k.stone, k.pale, k.timber);
  const [W, D, H] = [25, 21, 19];
  const f = sub(base, -0.6, 0, 0);
  solid.box(f, 0, H / 2 - 0.2, 0, W, H + 0.4, D, L.wall, BRICK);
  const s = walls(f, W, D);
  for (const [F, span, n, near] of [[s.back, W, 6, 1], [s.right, D, 5, 1], [s.fore, W, 6, 0], [s.left, D, 5, 0]] as const) {
    const bay = span / n;
    solid.box(F, 0, 0.8, -0.14, span + 0.2, 1.7, 0.28, L.dark, STONE);
    for (let i = 0; i <= n; i++) {
      solid.box(F, -span / 2 + i * bay, H / 2 + 0.4, -0.24, 0.9, H + 0.8, 0.5, L.pier, BRICK);
      solid.box(F, -span / 2 + i * bay, H + 1, -0.26, 1.2, 0.5, 0.8, L.stone);
    }
    for (let i = 0; i < n; i++) {
      const x = -span / 2 + bay * (i + 0.5);
      const on = roll() < 0.62;
      const b = on ? glow : solid;
      const w = bay - 1.6;
      b.box(F, x, 7.6, -0.04, w, 10, 0.08, on ? WARM : L.dark, GLASS, 255);
      b.box(F, x, 12.95, -0.04, w * 0.84, 0.7, 0.08, on ? WARM : L.dark, FLAT);
      b.box(F, x, 13.55, -0.04, w * 0.5, 0.5, 0.08, on ? WARM : L.dark, FLAT);
      solid.box(F, x, 2.45, -0.16, w + 0.5, 0.3, 0.32, L.stone);
      if (!near) continue;
      for (const e of [-1, 0, 1]) solid.box(F, x + (e * w) / 4, 7.8, -0.12, 0.12, 10.4, 0.1, L.metal, FLAT);
      for (const y of [5.1, 7.7, 10.3]) solid.box(F, x, y, -0.13, w, 0.12, 0.1, L.metal, FLAT);
      for (const e of [-1, 0, 1]) solid.box(tilt(F, x + e * w * 0.36, e ? 13.75 : 14.25, -0.12, -e * 0.6), 0, 0, 0, w * 0.44, 0.4, 0.26, L.stone);
      solid.box(F, x, 16, -0.08, w * 0.7, 1.5, 0.14, L.pier, BRICK);
    }
    coping(solid, F, span, H - 0.6, L, !!near);
  }
  /* The upper house, set back, with a long roof light. */
  const up = sub(f, 0, H, 0);
  solid.box(up, -1, 3.4, 3, 15, 6.8, 13, L.wall, BRICK);
  for (const [F, span] of [[sub(up, -1, 0, -3.5), 15], [sub(up, 6.5, 0, 3, -HALF), 13]] as const) {
    coping(solid, F, span, 6.6, L);
    const n = Math.round(span / 2.2);
    for (let i = 0; i < n; i++) {
      const on = roll() < 0.5;
      (on ? glow : solid).box(F, -span / 2 + (span * (i + 0.5)) / n, 3.6, -0.04, 1.2, 3, 0.08, on ? WARM : L.dark, GLASS, Math.floor(roll() * 255));
      solid.box(F, -span / 2 + (span * (i + 0.5)) / n, 1.95, -0.1, 1.6, 0.2, 0.2, L.stone);
    }
  }
  for (const e of [-1, 1]) {
    const A = tilt(up, -1 + e * 1.3, 7.7, 3, -e * 0.6);
    solid.box(A, 0, 0, 0, 3.2, 0.14, 11, L.dark);
    glow.box(A, 0, 0.1, 0, 2.4, 0.08, 10, WARM, GLASS, 100);
    for (let z = -5; z <= 5; z += 2) solid.box(A, 0, 0.17, z, 2.8, 0.08, 0.16, L.metal, FLAT);
  }
  /* The chimneys stand in a row across the front, far enough apart that the ride sees four and not one. Each is on a square brick foot, narrowing in four lengths, with iron bands, a proud lip, a ladder and a lamp for aircraft. */
  for (let i = 0; i < 4; i++) {
    const C = sub(f, -9.3 + i * 6.2, H, -7.4);
    solid.box(C, 0, 2, 0, 4.2, 4.4, 4.2, L.pier, BRICK);
    solid.box(C, 0, 4.3, 0, 4.6, 0.4, 4.6, L.stone);
    let y = 4.4;
    for (let j = 0; j < 4; j++) {
      const r = 1.72 - j * 0.15;
      drum(solid, C, y + 4.25, r, 8.5, j === 2 ? k.pale : j % 2 ? L.wall : L.pier);
      if (j % 2) drum(solid, C, y + 8.4, r + 0.1, 0.36, k.metal);
      /* The ladder steps in with each length, so it always stands the same way off the brick. */
      const x = r + 0.2;
      for (const z of [-0.24, 0.24]) solid.box(C, x, y + 4.25, z, 0.07, 8.5, 0.07, k.metal, FLAT);
      for (let q = 0; q < 4; q++) solid.box(C, x, y + 1.06 + q * 2.12, 0, 0.06, 0.07, 0.48, k.metal, FLAT);
      if (j % 2) solid.box(C, r + 0.1, y + 7.4, 0, 0.22, 0.08, 0.6, k.metal, FLAT);
      y += 8.5;
    }
    drum(solid, C, y + 0.3, 1.5, 0.7, k.pale);
    solid.box(C, 0, y + 0.72, 0, 1.7, 0.2, 1.7, INK, FLAT);
    glow.box(C, 0, y - 1, -1.45, 0.4, 0.5, 0.4, WARM, FLAT);
  }
  /* The coal tower: a hopper house on legs in the water, with a boom out over it. */
  const T = land(117, -51, WATER);
  for (const a of [-1, 1]) for (const b of [-1, 1]) solid.pile(T, a * 2.7, b * 2.7, 0.6, 0.6, 15, k.steel);
  for (const y of [2, 8.4]) for (const e of [-1, 1]) {
    for (const [p, q] of [[-1, 1], [1, -1]] as const) {
      rod(solid, point(T, p * 2.7, y, e * 2.7), point(T, q * 2.7, y + 6, e * 2.7), 0.26, k.steel);
      rod(solid, point(T, e * 2.7, y, p * 2.7), point(T, e * 2.7, y + 6, q * 2.7), 0.26, k.steel);
    }
    solid.box(T, 0, y + 6.1, e * 2.7, 5.8, 0.4, 0.4, k.steel);
    solid.box(T, e * 2.7, y + 6.1, 0, 0.4, 0.4, 5.8, k.steel);
  }
  solid.box(T, 0, 18, 0, 6.6, 6.4, 6.6, k.looks[1]!.wall, PLANK);
  solid.box(T, 0, 21.4, 0, 7.2, 0.4, 7.2, k.dark);
  for (const e of [-1, 1]) solid.box(tilt(T, e * 1.9, 22.5, 0, -e * 0.55), 0, 0, 0, 4.5, 0.24, 7.6, k.dark, PLANK);
  for (let j = 0; j < 4; j++) solid.box(T, 0, 21.9 + j * 0.5, 0, 6 - j * 1.65, 0.5, 6.4, k.looks[1]!.wall, PLANK);
  for (const x of [-1.8, 0, 1.8]) glow.box(T, x, 18.6, -3.33, 1, 1.6, 0.08, WARM, GLASS, 60 + x);
  for (let j = 0; j < 3; j++) solid.box(T, 0, 14.4 - j * 0.9, 0, 5 - j * 1.4, 0.9, 5 - j * 1.4, k.metal);
  /* The boom, its stays, and the grab bucket on its rope. */
  const tip = point(T, 7.6, 21.4, 0);
  for (const z of [-1, 1]) rod(solid, point(T, 3.3, 16, z * 1.2), tip, 0.3, k.steel);
  /* A post through the ridge holds the stay that carries the tip, and a second stay ties the post down behind. */
  solid.box(T, 0, 24.3, 0, 0.36, 2.2, 0.36, k.steel, FLAT);
  rod(solid, point(T, 0, 25.2, 0), tip, 0.12, k.metal);
  rod(solid, point(T, 0, 25.2, 0), point(T, -3.4, 21.6, 0), 0.12, k.metal);
  for (let j = 1; j < 6; j++) {
    const p = point(T, 3.3, 16, -1.2).lerp(tip, j / 6);
    const q = point(T, 3.3, 16, 1.2).lerp(tip, (j - 0.5) / 6);
    rod(solid, p, q, 0.12, k.steel);
  }
  const grab = sub(T, 7.6, 8, 0);
  solid.box(grab, 0, 6.7, 0, 0.1, 13.4, 0.1, k.metal, FLAT);
  for (const e of [-1, 1]) solid.box(tilt(grab, e * 0.42, -0.4, 0, e * 0.5), 0, 0, 0, 0.7, 1.4, 1.5, k.metal);
  /* The covered belt from the tower up to the boiler house, on two trestles. */
  const p0 = point(T, -3, 17, 0);
  const p1 = point(f, 6, H + 3.4, 3);
  const z = p1.clone().sub(p0);
  const len = z.length();
  z.normalize();
  const x = new THREE.Vector3(-z.z, 0, z.x).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  if (y.y < 0) y.negate();
  const belt: Frame = { o: p0.clone().add(p1).multiplyScalar(0.5), x, y, z };
  solid.box(belt, 0, 0, 0, 2.6, 2.4, len, k.steel, PLANK);
  solid.box(belt, 0, 1.3, 0, 3, 0.24, len, k.dark);
  solid.box(belt, 0, -1.3, 0, 2.9, 0.3, len, k.metal);
  for (let j = -len / 2 + 1.5; j < len / 2 - 1; j += 3.9) for (const e of [-1, 1]) glow.box(belt, e * 1.31, 0.3, j, 0.05, 0.8, 1.1, WARM, GLASS, 20);
  for (const t of [0.32, 0.6]) {
    const m = p0.clone().lerp(p1, t);
    const foot: Frame = { ...T, o: m.clone().setY(WATER) };
    const top = m.y - WATER - 1.4;
    for (const e of [-1, 1]) {
      rod(solid, point(foot, 0, top, e * 1), point(foot, 0, -0.8, e * 2.2), 0.4, k.steel);
      rod(solid, point(foot, 0, top * 0.5, e * 1.6), point(foot, 0, 0.6, -e * 2.1), 0.2, k.steel);
    }
    solid.box(foot, 0, top * 0.5, 0, 0.3, 0.3, 3.4, k.steel);
  }
}

/** On the right, past the laboratory: a boat house with two slips, and a ferry landing: a float with a glass shelter, and a gangway up to the quay. */
function landing({ solid, glow }: Site) {
  const k = brick();
  const L = k.looks[2]!;
  const base = land(53, 68);
  /* The quay has two notches cut in its river side for the slips, which leaves three fingers of stone. */
  quay(solid, sub(base, 3.4, 0, 0), 19.2, 17, k.stone, k.pale, k.timber);
  for (const [z, w] of [[-7.15, 2.7], [0, 2], [7.15, 2.7]] as const) {
    solid.pile(base, -9.6, z, 6.8, w, -0.3, k.stone, STONE);
    solid.box(base, -9.8, -0.15, z, 6.88, 0.32, w + 0.2, k.pale);
    solid.pile(base, -13.17, z, 0.3, 0.5, -0.5, k.timber);
  }
  /* The boat house stands on the quay with its gable to the river. */
  const f = sub(base, 1.5, 0, 0, HALF);
  const [W, D, H, RISE] = [14, 15, 6.4, 4.6];
  const wall = mix(k.c.top, k.c.accent, 0.4);
  solid.box(f, 0, H / 2 - 0.1, 0, W, H + 0.2, D, wall, PLANK);
  for (let j = 0; j < 8; j++) solid.box(f, 0, H + ((j + 0.5) * RISE) / 8, 0, W * (1 - (j + 0.5) / 8), RISE / 8 + 0.01, D, wall, PLANK);
  const a = Math.atan2(RISE, W / 2);
  const len = Math.hypot(RISE, W / 2) + 1;
  for (const e of [-1, 1]) {
    const S = tilt(f, e * (W / 4 + 0.35), H + RISE / 2 + 0.05, 0, -e * a);
    solid.box(S, 0, 0, 0, len, 0.26, D + 1.8, k.dark, PLANK);
    for (let j = -4; j <= 4; j++) solid.box(S, 0, 0.18, j * 2, len, 0.12, 0.14, k.steel, FLAT);
    for (const q of [-1, 1]) solid.box(S, 0, -0.1, q * (D / 2 + 0.94), len, 0.5, 0.14, k.pale);
  }
  solid.box(f, 0, H + RISE + 0.24, 0, 0.7, 0.3, D + 1.9, k.steel);
  const cup = sub(f, 0, H + RISE, 0);
  solid.box(cup, 0, 1.2, 0, 2.2, 2.4, 2.2, k.pale);
  for (const [cx, cz, cw, cd] of [[0, -1.12, 1.4, 0.06], [0, 1.12, 1.4, 0.06], [-1.12, 0, 0.06, 1.4], [1.12, 0, 0.06, 1.4]] as const) glow.box(cup, cx, 1.5, cz, cw, 1, cd, WARM, FLAT);
  for (let j = 0; j < 3; j++) solid.box(cup, 0, 2.6 + j * 0.4, 0, 2.7 - j * 0.9, 0.42, 2.7 - j * 0.9, k.dark);
  solid.box(cup, 0, 4.4, 0, 0.1, 1.6, 0.1, k.metal, FLAT);
  solid.box(cup, 0.2, 4.7, 0, 1.1, 0.12, 0.08, k.c.accent, FLAT);
  /* Two wide doors, one open on a lit boat and one shut. The lower gable has a round light. */
  const front = sub(f, 0, 0, -D / 2);
  for (const e of [-1, 1]) {
    const x = e * 3.4;
    if (e > 0) glow.box(front, x, 2.5, -0.04, 4.6, 4.6, 0.08, WARM, FLAT);
    else for (let j = 0; j < 6; j++) solid.box(front, x - 1.95 + j * 0.78, 2.5, -0.06, 0.74, 4.6, 0.12, k.steel, FLAT);
    for (const q of [-1, 1]) solid.box(front, x + q * 2.45, 2.5, -0.14, 0.34, 5, 0.3, k.pale);
    solid.box(front, x, 5, -0.16, 5.4, 0.4, 0.36, k.pale);
    if (e < 0) for (const q of [-1, 1]) rod(solid, point(front, x + q * 2, 0.4, -0.16), point(front, x, 4.6, -0.16), 0.2, k.pale);
    /* The slip runs from the door down its notch and into the water, on rails. */
    const R = ramp(front, x, -2.85, -5.35, -0.5);
    solid.box(R, 0, 0, 0, 4.4, 0.3, 11, k.wood, PLANK);
    for (const q of [-1, 1]) solid.box(R, q * 1, 0.24, 0, 0.18, 0.2, 10.8, k.pale, FLAT);
  }
  /* A rowing shell on racks shows against the light. */
  for (const y of [1.2, 2.4, 3.6]) {
    solid.box(front, 3.4, y, -0.16, 3.4, 0.34, 0.12, k.c.horizon, FLAT);
    solid.box(front, 3.4, y - 0.26, -0.15, 4.4, 0.1, 0.1, k.metal, FLAT);
  }
  for (let j = 0; j < 4; j++) solid.box(tilt(front, 0, H + 1.7, -0.08, (j * Math.PI) / 4), 0, 0, 0, 2, 0.83, 0.16 - j * 0.01, k.pale, FLAT);
  for (let j = 0; j < 4; j++) glow.box(tilt(front, 0, H + 1.7, -0.18, (j * Math.PI) / 4), 0, 0, 0, 1.5, 0.62, 0.06, WARM, FLAT);
  for (const e of [-1, 1]) {
    const F = sub(f, (e * W) / 2, 0, 0, -e * HALF);
    for (let j = 0; j < 4; j++) {
      const on = (j + (e > 0 ? 1 : 0)) % 3 > 0;
      const x = -5.4 + j * 3.6;
      (on ? glow : solid).box(F, x, 3.4, -0.04, 1.6, 2, 0.08, on ? WARM : L.dark, GLASS, 30 + j * 9);
      solid.box(F, x, 2.3, -0.12, 2, 0.16, 0.24, k.pale);
      solid.box(F, x, 4.5, -0.1, 2, 0.2, 0.2, k.pale);
      solid.box(F, x, 3.4, -0.1, 0.08, 2, 0.06, k.pale, FLAT);
      solid.box(F, x, 3.4, -0.1, 1.6, 0.08, 0.06, k.pale, FLAT);
    }
  }

  /* The ferry float, held by four tall guide piles with pale caps. */
  const P = land(38, 49.5, WATER);
  solid.box(P, 0, 0.35, 0, 9, 1.5, 14, k.steel);
  solid.box(P, 0, 1.12, 0, 8.8, 0.1, 13.8, k.wood, PLANK);
  for (const e of [-1, 1]) {
    for (let j = -3; j <= 3; j++) solid.box(P, e * 4.65, 0.4, j * 2, 0.4, 1, 0.7, INK, FLAT);
    for (const q of [-1, 1]) {
      const g = sub(P, e * 5.1, 0, q * 5);
      drum(solid, g, 3.6, 0.42, 8.8, k.timber);
      drum(solid, g, 8.1, 0.52, 0.4, k.pale);
    }
  }
  const D0 = sub(P, 0, 1.17, 0);
  railing(solid, sub(D0, 0, 0, -6.7), -4.2, 4.2, k.metal);
  /* The gangway leaves through the gap in this railing. */
  railing(solid, sub(D0, 4.2, 0, 0, HALF), -6.6, 1.5, k.metal);
  railing(solid, sub(D0, 4.2, 0, 0, HALF), 4.6, 6.6, k.metal);
  /* The shelter: glass on three sides, a bench, and a roof that tips up toward the boats. */
  const sh = sub(D0, 1.4, 0, 2.2);
  for (const x of [-1.8, 1.8]) for (const q of [-4, 0, 4]) solid.box(sh, x, 1.6, q, 0.18, 3.2, 0.18, k.pale);
  glow.box(sh, 1.8, 1.6, 0, 0.06, 2.2, 7.8, k.c.accent, GLASS, 120);
  for (let j = -3; j <= 3; j++) solid.box(sh, 1.76, 1.6, j * 1.1, 0.12, 2.3, 0.1, k.pale, FLAT);
  for (const q of [-4, 4]) solid.box(sh, 0.4, 1.6, q, 2.6, 2.2, 0.08, k.c.horizon, GLASS, 60);
  solid.box(tilt(sh, -0.3, 3.5, 0, -0.1), 0, 0, 0, 5.4, 0.24, 9.4, k.pale);
  solid.box(tilt(sh, -0.3, 3.3, 0, -0.1), 0, 0, 0, 5, 0.14, 9, k.steel, FLAT);
  for (const q of [-2.6, 0, 2.6]) glow.box(sh, -0.4, 3.2, q, 0.3, 0.1, 1.4, WARM, FLAT);
  solid.box(sh, 1.2, 0.5, 0, 0.6, 0.12, 6.4, k.wood, PLANK);
  for (const q of [-2.6, 0, 2.6]) solid.box(sh, 1.2, 0.24, q, 0.4, 0.44, 0.14, k.metal);
  gangway(solid, point(D0, 4.3, 0.1, -3), point(base, -8, 0.4, -8.75), 2, k.wood, k.pale);
  streetlamp(solid, glow, sub(base, -11.6, 0, 0), k.metal);
  streetlamp(solid, glow, sub(base, -11.6, 0, 7), k.metal);
  stumps(solid, land(57, 46, WATER), 7, 11, 5, 6, k.timber, k.pale, 83);
}

/**
 * A parachute tower, after the one that has stood over the beach at Coney Island
 * since 1941. It is the tallest open thing on this shore, so it shows over the
 * Dumbo roofs from the MetaOrtho pier. Six legs lean in to a narrow neck, and
 * twelve arms open out of the top like a flower, with parachutes hung from four.
 */
function jump({ solid, glow }: Site) {
  const k = brick();
  /* It is paler than the other steel here, and no taller than the gap over the roofs, so it stays clear of the page's own buttons at stop 2. */
  const steel = mix(k.c.accent, CREAM, 0.4);
  const f = land(107, 60, WATER);
  /* A round stone foot, and the low ticket hall the legs come up through. */
  for (let i = 0; i < 4; i++) solid.pile(sub(f, 0, 0, 0, (i * Math.PI) / 4), 0, 0, 9.8, 4.07, 1.3, k.stone, STONE);
  drum(solid, f, 1.45, 5, 0.3, k.pale, STONE);
  drum(solid, f, 3, 3, 2.8, k.looks[0]!.wall);
  for (let i = 0; i < 8; i++) glow.box(rim(f, 3.02, (i / 8) * TURN), 0, 3, 0, 1.6, 1.7, 0.08, i % 2 ? WARM : k.c.accent, GLASS, i * 20);
  drum(solid, f, 4.5, 3.7, 0.3, k.pale);
  /* The shaft: each entry is a height and how far the legs stand from the middle there. */
  const shaft = [[1.6, 4.1], [7, 3], [12, 2.35], [17, 1.9], [22, 1.6], [26.6, 1.4], [31, 1.35]] as const;
  const leg = (i: number, [y, r]: readonly [number, number]) => point(f, r * Math.cos((i / 6) * TURN), y, r * Math.sin((i / 6) * TURN));
  for (let j = 0; j < 6; j++) {
    const [a, b] = [shaft[j]!, shaft[j + 1]!];
    for (let i = 0; i < 6; i++) {
      rod(solid, leg(i, a), leg(i, b), 0.5 - j * 0.02, steel);
      rod(solid, leg(i, b), leg(i + 1, b), 0.2, steel);
      rod(solid, leg(i + ((i + j) % 2), a), leg(i + 1 - ((i + j) % 2), b), 0.16, steel);
      if (i % 2) glow.box({ ...f, o: leg(i, b) }, 0, 0, 0, 0.5, 0.5, 0.5, WARM, FLAT);
    }
  }
  /* The flower: twelve arms in two lengths, a ring where they bend and a ring at their tips, with a lamp on each tip. */
  const arm = (i: number, r: number, y: number) => point(f, r * Math.cos((i / 12) * TURN), y, r * Math.sin((i / 12) * TURN));
  for (let i = 0; i < 12; i++) {
    rod(solid, arm(i, 1.35, 30.8), arm(i, 3.4, 34.2), 0.36, steel);
    rod(solid, arm(i, 3.4, 34.2), arm(i, 6.6, 35.6), 0.34, steel);
    rod(solid, arm(i, 6.6, 35.6), arm(i + 1, 6.6, 35.6), 0.42, steel);
    if (i % 2) rod(solid, arm(i, 3.4, 34.2), arm(i + 2, 3.4, 34.2), 0.18, steel);
    else rod(solid, point(f, 0, 38.6, 0), arm(i, 6.6, 35.6), 0.1, steel);
    glow.box({ ...f, o: arm(i, 6.7, 36.05) }, 0, 0, 0, 0.6, 0.6, 0.6, i % 2 ? k.c.accent : WARM, FLAT);
  }
  solid.box(f, 0, 34.8, 0, 0.34, 8.4, 0.34, steel, FLAT);
  glow.box(f, 0, 39.2, 0, 0.8, 0.8, 0.8, WARM, FLAT);
  /* Four parachutes at different heights on their cables, each with a bench under it. */
  for (const [i, y] of [[0, 28], [3, 17], [6, 31.5], [9, 22]] as const) {
    const P: Frame = { ...f, o: arm(i, 6.4, y) };
    const cloth = i % 2 ? CREAM : k.c.accent;
    rod(solid, point(P, 0, 0.6, 0), point(P, 0, 35.4 - y, 0), 0.1, k.metal);
    drum(solid, P, 0, 1.6, 0.5, cloth);
    drum(solid, P, 0.42, 1.1, 0.4, k.c.horizon);
    for (const e of [-1, 1]) rod(solid, point(P, e * 1.4, -0.2, 0), point(P, e * 0.4, -2.6, 0), 0.07, k.metal);
    solid.box(P, 0, -2.7, 0, 1.3, 0.14, 0.5, k.wood, FLAT);
  }
}

/** Past the bridge the river begins to freeze: plates of ice, a few bergs, and an old lightship stuck fast, with its lamp still lit. */
function freeze({ solid, glow }: Site) {
  const c = stops[4]!;
  const ice = mix(c.horizon, c.accent, 0.78);
  const blue = mix(c.horizon, c.accent, 0.35);
  const deep = mix(c.horizon, c.top, 0.35);
  const snow = mix(c.accent, "#ffffff", 0.6);
  const metal = mix(c.deep, INK, 0.4);
  const hull = mix(c.top, c.horizon, 0.36);
  const pale = mix(c.accent, CREAM, 0.45);
  const r = dice(263);
  const shard = (f: Frame, y: number, w: number, h: number, l: number, a: number, b: number, tone: string, cap: boolean) => {
    const S = ramp(tilt(f, 0, y, 0, a), 0, 0, 0, b);
    solid.box(S, 0, 0, 0, w, h, l, tone, ICE);
    if (cap) solid.box(S, 0, h / 2 + 0.06, 0, w * 0.88, 0.14, l * 0.88, snow, FLAT);
  };
  /** A flat plate of ice with two or three corners frozen on, and snow lying on it. */
  const plate = (f: Frame, w: number, k: number) => {
    const h = 0.7 + r() * 0.5;
    for (let j = 0; j < 2; j++) {
      const P = sub(f, (r() - 0.5) * w * 0.4, 0, (r() - 0.5) * w * 0.4, r() * 3);
      const s = w * (1 - j * 0.2);
      solid.box(P, 0, h / 2 - 0.5 - j * 0.09, 0, s, h, s * (0.6 + r() * 0.3), mix(blue, ice, k), ICE);
    }
    solid.box(sub(f, 0, h - 0.45, 0, r() * 3), 0, 0, 0, w * 0.6, 0.12, w * 0.4, snow, FLAT);
  };
  const berg = (f: Frame, w: number, h: number, tone: string) => {
    const n = 8;
    for (let k = 0; k < n; k++) {
      const s = w * (1 - (k / n) ** 0.9 * 0.93);
      shard(sub(f, (r() - 0.5) * w * 0.16, 0, (r() - 0.5) * w * 0.16, r() * 3), (h * (k + 0.4)) / n, s, (h / n) * 1.9, s * (0.7 + r() * 0.5), (r() - 0.5) * 0.6, (r() - 0.5) * 0.6, mix(tone, snow, 0.07 * k), k > 3);
    }
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TURN + r() * 0.4;
      const tall = h * (0.2 + r() * 0.45);
      const s = w * (0.18 + r() * 0.2);
      shard(sub(f, Math.cos(a) * w * 0.42, 0, Math.sin(a) * w * 0.42, r() * 3), tall / 2 - 0.8, s, tall, s, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, mix(tone, r() < 0.5 ? snow : deep, r() * 0.35), r() < 0.5);
    }
  };
  /* The plates get bigger and closer together toward Glacwell. */
  for (let i = 0; i < 27; i++) {
    const t = r();
    const d = 113 + t * 22;
    plate(land(d, 45 + r() * 46, WATER, r() * 3), 2 + r() * 2.5 + t * 3.5, r());
  }
  for (let i = 0; i < 7; i++) plate(land(131 + r() * 4, -(45 + r() * 14), WATER, r() * 3), 2.5 + r() * 3, r());
  berg(land(125, 86, WATER), 10, 17, mix(blue, c.accent, 0.4));
  berg(land(129, 52, WATER), 8, 10, blue);
  berg(land(113, 90, WATER), 6, 6, c.accent);
  berg(land(130, -51, WATER), 8, 11, mix(blue, c.accent, 0.3));

  /* The lightship. It lists a little, with ice piled along its side. */
  const S = tilt(land(119, 67, WATER, 0.9), 0, 0.6, 0, 0.07);
  const L = 19;
  /** Half the width of the hull and the height of its deck, from the bow at -1 to the stern at 1. */
  const beam = (t: number) => (t < 0 ? 2.6 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.6)) + 0.12 : 2.6 * (1 - t ** 4 * 0.45));
  const sheer = (t: number) => 1.5 + t * t * 1.1;
  for (let i = 0; i < 10; i++) {
    const t = -0.9 + i * 0.2;
    solid.box(S, 0, sheer(t) / 2 - 0.4, (t * L) / 2, 2 * Math.min(beam(t - 0.1), beam(t + 0.1)) + 0.04, sheer(t) + 1, L / 10 + 0.01, i % 2 ? pale : mix(pale, hull, 0.12), PLANK);
    /* The side is one plate from rib to rib, with a pale band along it and a rail on top. */
    for (const e of [-1, 1]) {
      const p = point(S, e * beam(t - 0.1), sheer(t - 0.1), ((t - 0.1) * L) / 2);
      const q = point(S, e * beam(t + 0.1), sheer(t + 0.1), ((t + 0.1) * L) / 2);
      const x = q.clone().sub(p);
      const len = x.length() + 0.06;
      x.normalize();
      const z = new THREE.Vector3().crossVectors(x, S.y).normalize();
      const P: Frame = { o: p.clone().add(q).multiplyScalar(0.5), x, y: new THREE.Vector3().crossVectors(z, x), z };
      solid.box(P, 0, -1, 0, len, 3.8, 0.16, hull, FLAT);
      solid.box(P, 0, -0.55, 0, len, 0.6, 0.24, CREAM, FLAT);
      solid.box(P, 0, 0.95, 0, len, 0.16, 0.34, pale, FLAT);
    }
  }
  solid.box(S, 0, sheer(1) - 1, L / 2, 2 * beam(1), 3.8, 0.2, hull, FLAT);
  solid.box(S, 0, 3.4, 0.6, 3.2, 2.2, 8, pale);
  solid.box(S, 0, 4.6, 0.6, 3.8, 0.24, 8.8, hull);
  solid.box(S, 0, 4.82, 0.6, 3.5, 0.2, 8.4, snow, FLAT);
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) (i % 2 ? solid : glow).box(S, e * 1.62, 3.6, -2.4 + i * 1.5, 0.06, 0.7, 0.7, i % 2 ? metal : WARM, FLAT);
  solid.box(S, 0, 5.8, -2, 2.6, 2, 2.4, pale);
  glow.box(S, 0, 6.1, -3.22, 2, 0.8, 0.06, WARM, GLASS, 40);
  solid.box(S, 0, 6.95, -2, 3.2, 0.3, 3, snow, FLAT);
  drum(solid, sub(S, 0, 0, 2.6), 6.4, 0.75, 3.4, hull);
  drum(solid, sub(S, 0, 0, 2.6), 7.7, 0.82, 0.5, pale);
  /* Two masts, each with a cage for the great lamp, and stays down to the deck. */
  for (const [z, h] of [[-5.6, 15], [6.4, 12.4]] as const) {
    const M = sub(S, 0, 0, z);
    solid.box(M, 0, h / 2 + 1, 0, 0.36, h, 0.36, metal);
    drum(solid, M, h - 0.4, 0.9, 0.2, metal);
    glow.box(M, 0, h + 0.45, 0, 1.1, 1.3, 1.1, WARM, FLAT);
    for (let i = 0; i < 6; i++) solid.box(rim(M, 0.86, (i / 6) * TURN), 0, h + 0.4, 0, 0.09, 1.6, 0.09, metal, FLAT);
    drum(solid, M, h + 1.3, 1, 0.2, metal);
    drum(solid, M, h + 1.6, 0.5, 0.4, metal);
    for (const e of [-1, 1]) for (const q of [-1.6, 1.6]) rod(solid, point(M, 0, h - 1.2, 0), point(M, e * 1.7, 2.4, q), 0.07, metal);
    for (let y = 4; y < h - 1; y += 1.4) solid.box(M, 0, y, 0, 0.9, 0.07, 0.07, metal, FLAT);
  }
  rod(solid, point(S, 0, 14.6, -5.6), point(S, 0, 12, 6.4), 0.07, metal);
  rod(solid, point(S, 0, 14.6, -5.6), point(S, 0, 3.4, -9.6), 0.07, metal);
  for (let i = 0; i < 14; i++) {
    const e = i % 2 ? 1 : -1;
    const s = 1.4 + r() * 1.6;
    shard(sub(S, e * (2.9 + r()), 0, -8 + i * 1.2, r() * 3), 0, s, 0.5 + r() * 0.5, s, (r() - 0.5) * 1.1, (r() - 0.5) * 1.1, mix(blue, snow, r()), r() < 0.5);
  }
}
