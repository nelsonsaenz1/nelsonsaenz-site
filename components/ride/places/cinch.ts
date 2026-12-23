import { along, center, curve, stops } from "@/lib/ride";
import { Build, COBBLE, dice, FLAT, frame, GLASS, mix, PLAIN, PLANK, point, ramp, Sheets, STONE, sub, tilt, type Frame } from "../kit";
import { CREAM, drum, G, HALF, INK, marquee, plane, rod, WARM, type Plane } from "../parts";

type Paint = ReturnType<typeof paints>;

/** Every color here is a tint of Cinch's own four: burgundy, tan, black and cream. */
function paints() {
  const c = stops[1]!;
  return {
    top: c.top,
    horizon: c.horizon,
    deep: c.deep,
    accent: c.accent,
    floor: mix(c.deep, c.horizon, 0.42),
    slate: mix(c.deep, c.horizon, 0.3),
    bed: mix(c.deep, c.horizon, 0.24),
    dark: mix(c.deep, c.horizon, 0.14),
    steel: mix(c.deep, c.horizon, 0.26),
    lip: mix(c.deep, c.horizon, 0.42),
    stone: mix(c.horizon, CREAM, 0.3),
    shade: mix(c.deep, c.horizon, 0.72),
    wine: mix(c.top, c.horizon, 0.12),
    rose: mix(c.top, c.horizon, 0.3),
    wood: mix(c.top, c.horizon, 0.5),
    glass: mix(c.deep, "#000000", 0.3),
    leaf: mix(c.deep, c.horizon, 0.5),
  };
}

/** Where the floor starts and ends, measured from the stop. */
const FROM = 6;
const TO = 58;
/** The raised boards the desk stands on. They end short of the legs of the Cinch billboard, the nearest of which `world.ts` stands at 15.3 on a wide screen. */
const OFFICE = { from: 9, to: 15.2, in: 2.2, out: 10.2, h: 0.26 };
/** Where the billboard's near leg comes down through the edge of the floor. */
const LEG = [16.2, 16.86] as const;
/** Half the width of the floor. */
const EDGE = 7;

/** A patch on the floor that leans with the fall of the rail, so the paving runs down in one smooth slope and not in steps. */
function sloped(d: number, out = 0): Frame {
  const t = curve.getTangentAt(along(1, d));
  return ramp(frame(along(1, d), out, G), 0, 0, 0, -Math.asin(t.y));
}

/**
 * Cinch: the desk it was written at, 29 slabs of code for its 290,000 lines, and
 * the store it ships to, with a phone for a sign. Nothing here stands in the
 * camera's way but one wide gate.
 */
export function cinch(solid: Build, glow: Build, screens: Sheets, planes: Record<string, Plane>) {
  const p = paints();
  ground(solid, glow, p);
  under(solid, p);
  office(solid, glow, screens, p);
  slabs(solid, glow, screens, p);
  service(solid, glow, p);
  gate(solid, glow, planes, p);
  phone(solid, glow, planes, p);
}

/** The floor: a cobbled bed under the rail, stone flags to each side, a drain, a kerb and a railing. */
function ground(solid: Build, glow: Build, p: Paint) {
  const step = 2;
  for (let d = FROM; d < TO; d += step) {
    const f = sloped(d + step / 2);
    const n = (d - FROM) / step;
    /* The rail curves, so each stretch of floor laps the next by a little. Every other one sits a little lower, or the laps would flicker. */
    const low = n % 2 ? 0.02 : 0;
    const len = step + 0.05;
    solid.box(f, 0, -0.17 - low, 0, EDGE * 2, 0.18, len, p.steel);
    solid.box(f, 0, -0.05 - low, 0, 3.3, 0.1, len, p.bed, COBBLE);
    for (const s of [-1, 1]) {
      /* The border on the right carries the lights. The one on the left is plain, so it shows its joints. */
      if (s > 0) solid.box(f, s * 1.82, -0.04 - low, 0, 0.34, 0.1, len, p.shade, FLAT);
      else for (let k = 0; k < 3; k++) solid.box(f, s * 1.82, -0.04 - low, -0.667 + k * 0.667, 0.34, 0.1, 0.635, (n * 3 + k) % 2 ? p.shade : mix(p.shade, p.deep, 0.14), FLAT);
      solid.box(f, s * 2.72, -0.05 - low, 0, 1.46, 0.1, len, p.floor, STONE);
      solid.box(f, s * 5.23, -0.05 - low, 0, 2.86, 0.1, len, p.slate, STONE);
      /* The drain: a dark channel with a stone lip to each side and iron bars across it. */
      for (const e of [-1, 1]) solid.box(f, s * (3.63 + e * 0.15), -0.045 - low, 0, 0.06, 0.1, len, p.shade, FLAT);
      for (let k = 0; k < 6; k++) solid.box(f, s * 3.63, -0.03, -1 + (k + 0.5) * (step / 6), 0.24, 0.04, 0.17, p.dark, FLAT);
      /* On the right the boards of the desk run out past the edge, so that side is done below. */
      if (s > 0 && d + step > OFFICE.from && d < LEG[1]) continue;
      solid.box(f, s * 6.83, 0.04 - low, 0, 0.36, 0.3, len, p.shade, PLAIN);
      solid.box(f, s * 6.83, 0.21 - low, 0, 0.44, 0.06, len, p.stone, FLAT);
      railing(solid, f, s * 6.86, step, p);
    }
  }
  /* The kerb and railing on the right pick up again past the desk, and leave a gap for the billboard's leg to come down through. */
  for (const [a, b] of [[8.02, OFFICE.from - 0.06], [OFFICE.to + 0.08, LEG[0]], [LEG[1], 17.98]] as const) {
    const f = sloped((a + b) / 2);
    solid.box(f, 6.83, 0.03, 0, 0.36, 0.3, b - a, p.shade, PLAIN);
    solid.box(f, 6.83, 0.2, 0, 0.44, 0.06, b - a, p.stone, FLAT);
    railing(solid, f, 6.86, b - a, p, (b - a) / 2 - 0.08);
  }
  /* 123 small lights set flush in the border stones, one for each migration, in one row that runs with the rail. */
  for (let i = 0; i < 123; i++) {
    const f = sloped(FROM + 0.35 + (i * (TO - FROM - 0.7)) / 122, 1.82);
    solid.box(f, 0, 0, 0, 0.17, 0.066, 0.26, p.dark, FLAT);
    glow.box(f, 0, 0.03, 0, 0.09, 0.05, 0.17, i % 10 ? p.accent : WARM, FLAT);
  }
  /* The two ends of the floor: a stone nosing over a riveted steel beam, with a post at each corner. */
  for (const [d, turn] of [[FROM, 0], [TO, Math.PI]] as const) {
    const f = sub(frame(along(1, d), 0, G), 0, 0, 0, turn);
    solid.box(f, 0, -0.1, -0.08, EDGE * 2 + 0.3, 0.17, 0.3, p.stone, FLAT);
    solid.box(f, 0, -0.52, -0.02, EDGE * 2, 0.66, 0.12, p.wine);
    for (const y of [-0.22, -0.84]) solid.box(f, 0, y, -0.1, EDGE * 2 + 0.06, 0.07, 0.22, p.steel);
    /* Ribs and rivets on the near beam. The far one is only seen from the water. */
    if (d === FROM) for (let k = 0; k <= 14; k++) {
      solid.box(f, -6.86 + k * 0.98, -0.53, -0.12, 0.07, 0.56, 0.12, p.steel);
      for (const y of [-0.36, -0.7]) for (const e of [-0.16, 0.16]) if (Math.abs(-6.86 + k * 0.98 + e) < 6.9) solid.box(f, -6.86 + k * 0.98 + e, y, -0.1, 0.06, 0.06, 0.05, p.shade, FLAT);
    }
    /* Four work lamps hang under the near end, which is the one the ride looks at. */
    if (d === FROM) for (const x of [-4.4, -2.45, 2.45, 4.4]) {
      solid.box(f, x, -1.02, 0.02, 0.04, 0.34, 0.04, p.dark, FLAT);
      lamp(solid, glow, sub(f, x, 0, 0.02), -1.44, 1.3, p);
    }
    for (const s of [-1, 1]) {
      const b = sub(f, s * 6.83, 0, 0.25);
      solid.box(b, 0, 0.3, 0, 0.5, 0.9, 0.5, p.stone, STONE);
      solid.box(b, 0, 0.79, 0, 0.62, 0.1, 0.62, p.shade);
      solid.box(b, 0, 0.9, 0, 0.3, 0.12, 0.3, p.dark);
      lamp(solid, glow, b, 1.24, 1.5, p);
      solid.box(b, 0, 0.99, 0, 0.12, 0.08, 0.12, p.dark, FLAT);
    }
  }
}

/** A small iron lantern: a light between four thin posts, on a stepped foot, under a cap of three tiers with a finial. */
function lamp(solid: Build, glow: Build, f: Frame, y: number, s: number, p: Paint) {
  const b = (dy: number, w: number, h: number) => solid.box(f, 0, y + dy * s, 0, w * s, h * s, w * s, p.dark, FLAT);
  glow.box(f, 0, y, 0, 0.13 * s, 0.25 * s, 0.13 * s, WARM, FLAT);
  for (const a of [-1, 1]) for (const c of [-1, 1]) solid.box(f, a * 0.095 * s, y, c * 0.095 * s, 0.018 * s, 0.28 * s, 0.018 * s, p.dark, FLAT);
  b(-0.155, 0.24, 0.03);
  b(-0.195, 0.13, 0.05);
  b(0.155, 0.28, 0.03);
  b(0.19, 0.19, 0.045);
  b(0.23, 0.1, 0.04);
  b(0.29, 0.025, 0.09);
}

/** One stretch of railing: two posts on foot plates, a thick top rail and two thin ones. `post` is how far the posts stand from its middle. */
function railing(b: Build, f: Frame, x: number, len: number, p: Paint, post = len / 4) {
  for (const z of [-post, post]) {
    b.box(f, x, 0.26, z, 0.2, 0.04, 0.2, p.dark, FLAT);
    b.box(f, x, 0.78, z, 0.07, 1.04, 0.07, p.dark, FLAT);
    b.box(f, x, 1.36, z, 0.11, 0.05, 0.11, p.shade, FLAT);
  }
  b.box(f, x, 1.29, 0, 0.12, 0.07, len + 0.04, p.rose, FLAT);
  for (const y of [0.58, 0.94]) b.box(f, x, y, 0, 0.03, 0.03, len + 0.04, p.dark, FLAT);
}

/** What holds the floor up: steel beams on braced piles, a pipe hung under them, and a ladder down to the water. */
function under(solid: Build, p: Paint) {
  for (let d = FROM; d < TO; d += 4) {
    const f = sloped(d + 2);
    for (const x of [-5.6, 0, 5.6]) {
      solid.box(f, x, -0.6, 0, 0.12, 0.56, 4.1, p.steel);
      for (const y of [-0.31, -0.89]) solid.box(f, x, y, 0, 0.4, 0.06, 4.1, p.lip);
      solid.box(f, x, -0.6, 0, 0.32, 0.5, 0.05, p.steel, FLAT);
    }
    for (const z of [-1, 1]) solid.box(f, 0, -0.42, z, 13.6, 0.24, 0.16, p.steel);
    /* The pipe the drains run into, on hangers. */
    for (const s of [-1, 1]) {
      solid.box(f, s * 3.63, -0.62, 0, 0.26, 0.26, 4.1, p.wine, FLAT);
      solid.box(f, s * 3.63, -0.42, 0.6, 0.05, 0.3, 0.05, p.dark, FLAT);
    }
    if ((d - FROM) % 8) continue;
    const b = frame(along(1, d + 2), 0, G);
    for (const s of [-1, 1]) {
      solid.pile(b, s * 5.6, 0, 0.5, 0.5, -0.98, p.steel);
      solid.box(b, s * 5.6, -1, 0, 0.9, 0.16, 0.9, p.lip);
      for (const y of [-2.2, -6]) solid.box(b, s * 5.6, y, 0, 0.64, 0.22, 0.64, p.lip);
      solid.pile(b, s * 5.6, 0, 1.1, 1.1, -b.o.y - 6.1, p.dark, STONE);
      /* Knee braces along the length. The first and last piles are close to an end, so they have one each, facing in. */
      for (const z of [-1, 1]) if (d + 2 + z * 3.4 > FROM && d + 2 + z * 3.4 < TO) rod(solid, point(b, s * 5.6, -2.4, z * 0.2), point(b, s * 5.6, -1.05, z * 3.4), 0.16, p.steel);
    }
    solid.box(b, 0, -1.12, 0, 11.6, 0.34, 0.36, p.steel);
    solid.box(b, 0, -6, 0, 11, 0.24, 0.24, p.steel);
    rod(solid, point(b, -5.6, -1.4, 0.06), point(b, 5.6, -6, 0.06), 0.16, p.steel);
    rod(solid, point(b, 5.6, -1.4, -0.06), point(b, -5.6, -6, -0.06), 0.16, p.steel);
    solid.box(b, 0, -3.7, 0, 0.6, 0.6, 0.36, p.lip);
  }
  const l = frame(along(1, 28), 7.14, G);
  const deep = l.o.y + 7.4;
  for (const z of [-0.24, 0.24]) solid.box(l, 0, 0.2 - deep / 2, z, 0.06, deep, 0.06, p.lip, FLAT);
  for (let y = 0; y < deep - 0.3; y += 0.46) solid.box(l, 0, -0.1 - y, 0, 0.04, 0.04, 0.44, p.lip, FLAT);
}

/** The desk. One desk and one chair, because one person wrote all of it. */
function office(solid: Build, glow: Build, screens: Sheets, p: Paint) {
  /* The boards it stands on, raised a step, with their own legs where they reach past the floor. */
  const mid = (OFFICE.in + OFFICE.out) / 2;
  const wide = OFFICE.out - OFFICE.in;
  const long = OFFICE.to - OFFICE.from;
  const o = frame(along(1, (OFFICE.from + OFFICE.to) / 2), 0, G + OFFICE.h);
  /* The rail falls but the boards are level, so everything on them takes its height from them. */
  const on = (d: number, out: number, turn: number) => {
    const f = frame(along(1, d), out, 0, turn);
    f.o.y = o.o.y;
    return f;
  };
  solid.box(o, mid, -0.06, 0, wide, 0.12, long, p.wood, PLANK);
  solid.box(o, mid, -0.34, 0, wide - 0.1, 0.44, long - 0.1, p.dark);
  /* A short bay at the far end, for the back leg of the desk. */
  const [bay, reach] = [0.55, 3.2];
  solid.box(o, OFFICE.in + reach / 2, -0.06, long / 2 + bay / 2, reach, 0.12, bay, p.wood, PLANK);
  solid.box(o, OFFICE.in + reach / 2, -0.34, long / 2 + bay / 2 - 0.05, reach - 0.1, 0.44, bay, p.dark);
  solid.box(o, mid, -0.07, -long / 2, wide + 0.1, 0.16, 0.1, p.wine, FLAT);
  solid.box(o, mid + reach / 2, -0.07, long / 2, wide - reach + 0.1, 0.16, 0.1, p.wine, FLAT);
  solid.box(o, OFFICE.in + reach / 2, -0.07, long / 2 + bay, reach + 0.1, 0.16, 0.1, p.wine, FLAT);
  solid.box(o, OFFICE.in + reach, -0.07, long / 2 + bay / 2, 0.1, 0.16, bay, p.wine, FLAT);
  solid.box(o, OFFICE.in, -0.07, bay / 2, 0.1, 0.16, long + bay, p.wine, FLAT);
  for (const z of [-2.7, 0, 2.7]) {
    solid.box(o, 8.4, -0.72, z, 4, 0.32, 0.24, p.steel);
    solid.pile(o, 9.7, z, 0.34, 0.34, -0.5, p.steel);
    solid.box(o, 9.7, -0.62, z, 0.6, 0.12, 0.6, p.lip);
    rod(solid, point(o, 9.7, -3.4, z), point(o, 6, -0.9, z), 0.14, p.steel);
    if (z < 2) rod(solid, point(o, 9.7, -1, z), point(o, 9.7, -5, z + 2.7), 0.12, p.steel);
    if (z < 2) rod(solid, point(o, 9.7, -5, z), point(o, 9.7, -1, z + 2.7), 0.12, p.steel);
  }
  /* A railing round the three sides that face the drop. */
  const guard = (f: Frame, w: number) => {
    const n = Math.round(w / 0.8);
    for (let k = 0; k <= n; k++) {
      solid.box(f, -w / 2 + (k * w) / n, 0.5, 0, 0.06, 1, 0.06, p.dark, FLAT);
      solid.box(f, -w / 2 + (k * w) / n, 0.03, 0, 0.16, 0.05, 0.16, p.dark, FLAT);
    }
    solid.box(f, 0, 1.02, 0, w + 0.1, 0.07, 0.12, p.rose, FLAT);
    for (const y of [0.3, 0.54, 0.78]) solid.box(f, 0, y, 0, w, 0.03, 0.03, p.dark, FLAT);
  };
  guard(sub(o, OFFICE.out - 0.1, 0, 0, HALF), long - 0.2);
  guard(sub(o, 8.6, 0, -long / 2 + 0.1), 3);
  guard(sub(o, 8.6, 0, long / 2 - 0.1), 3);

  /* A rug, and the desk on a steel frame with a panel across the back. All of it stands close to the rail, so a phone's narrow view takes in both screens and the chair. */
  const rug = on(12.45, 3.95, 0.2);
  for (const [k, tone] of [p.wine, p.stone, p.rose].entries()) solid.box(rug, 0, 0.012 + k * 0.02, 0, 2.9 - k * 0.2, 0.024, 2.2 - k * 0.2, tone, FLAT);
  for (let k = 0; k < 11; k++) for (const e of [-1, 1]) solid.box(rug, e * 1.5, 0.012, -1 + k * 0.2, 0.1, 0.014, 0.05, p.stone, FLAT);
  const s = on(13.5, 3.6, 0.45);
  solid.box(s, -0.1, 1.03, 0.5, 3.2, 0.1, 1.5, p.wood, PLANK);
  solid.box(s, -0.1, 0.95, 0.5, 3, 0.08, 1.3, p.dark);
  for (const x of [-1.56, 1.42]) {
    for (const z of [-0.12, 1.12]) {
      solid.box(s, x, 0.5, z, 0.1, 0.9, 0.1, p.dark);
      solid.box(s, x, 0.06, z, 0.16, 0.05, 0.16, p.lip, FLAT);
    }
    solid.box(s, x, 0.2, 0.5, 0.07, 0.07, 1.2, p.dark);
  }
  solid.box(s, -0.07, 0.66, 1.12, 2.9, 0.44, 0.05, p.steel);
  /* The drawers under the right end. */
  solid.box(s, 0.95, 0.5, 0.5, 0.78, 0.82, 1.2, p.steel);
  for (const [y, h] of [[0.27, 0.32], [0.57, 0.22], [0.8, 0.18]] as const) {
    solid.box(s, 0.95, y, -0.12, 0.72, h, 0.05, p.lip);
    solid.box(s, 0.95, y + 0.02, -0.17, 0.3, 0.03, 0.05, p.dark, FLAT);
  }
  /* Two screens, one of them turned on its end, the way people who read a lot of code keep one. The tall one is on the left, nearest the rail. */
  const screen = (x: number, y: number, z: number, w: number, h: number, mark: number) => {
    solid.box(s, x, y, z, w + 0.18, h + 0.18, 0.1, p.glass, FLAT);
    /* The wide one has two files open side by side, which also keeps its type small. */
    if (w > 1) {
      for (const e of [-1, 1]) screens.sheet(s, x + (e * w) / 4, y, z - 0.07, w / 2 - 0.04, h, mark + e * 0.6);
      solid.box(s, x, y, z - 0.055, 0.012, h, 0.02, p.dark, FLAT);
    } else screens.sheet(s, x, y, z - 0.07, w, h, mark);
    for (const e of [-1, 1]) {
      solid.box(s, x + e * (w / 2 + 0.1), y, z, 0.03, h + 0.23, 0.13, p.lip, FLAT);
      solid.box(s, x, y + e * (h / 2 + 0.1), z, w + 0.23, 0.03, 0.13, p.lip, FLAT);
    }
    /* The back: a thinner box with vents and a plate the arm bolts to. */
    solid.box(s, x, y, z + 0.1, w * 0.7, h * 0.66, 0.12, p.dark);
    for (let k = 0; k < 5; k++) solid.box(s, x, y + h * 0.2 - k * 0.07, z + 0.17, w * 0.4, 0.025, 0.02, p.lip, FLAT);
    solid.box(s, x, y - h * 0.1, z + 0.2, 0.24, 0.24, 0.08, p.lip);
    glow.box(s, x + w / 2 - 0.06, y - h / 2 - 0.045, z - 0.055, 0.05, 0.018, 0.02, WARM, FLAT);
  };
  screen(0.18, 2.06, 0.86, 1.66, 1.22, 5.3);
  screen(-1.27, 2.08, 0.78, 0.82, 1.62, 6.1);
  for (const [x, z, y] of [[0.18, 1.06, 1.94], [-1.27, 0.98, 1.92]] as const) {
    solid.box(s, x, (1.1 + y) / 2, z + 0.06, 0.09, y - 1.06, 0.09, p.dark, FLAT);
    solid.box(s, x, 1.1, z, 0.4, 0.05, 0.34, p.dark, FLAT);
  }
  /* A keyboard with every key on it, a mat, a mouse. */
  solid.box(s, 0.24, 1.088, 0.12, 1.66, 0.014, 0.66, p.wine, FLAT);
  solid.box(s, 0.12, 1.115, 0.12, 1.24, 0.04, 0.42, p.dark, FLAT);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) solid.box(s, -0.43 + k * 0.092, 1.145, 0.27 - r * 0.092, 0.074, 0.03, 0.074, (r + k * 3) % 11 ? p.shade : p.rose, FLAT);
  solid.box(s, 0.12, 1.145, -0.09, 0.5, 0.03, 0.06, p.shade, FLAT);
  solid.box(s, 0.92, 1.12, 0.1, 0.15, 0.06, 0.24, p.shade, FLAT);
  solid.box(s, 0.92, 1.15, 0.17, 0.03, 0.02, 0.06, p.dark, FLAT);
  /* A laptop, open, at the left end. */
  const lap = sub(s, -1.18, 1.08, 0.18, -0.2);
  solid.box(lap, 0, 0.03, 0, 0.94, 0.05, 0.66, p.lip, FLAT);
  solid.box(lap, 0, 0.055, 0.09, 0.8, 0.03, 0.32, p.dark, FLAT);
  solid.box(lap, 0, 0.055, -0.2, 0.28, 0.03, 0.17, p.shade, FLAT);
  const lid = ramp(lap, 0, 0.05, 0.33, 0);
  solid.box(lid, 0, 0.33, 0.02, 0.94, 0.63, 0.04, p.lip, FLAT);
  solid.box(lid, 0, 0.33, -0.01, 0.86, 0.55, 0.04, p.glass, FLAT);
  const line = dice(23);
  for (let k = 0; k < 7; k++) {
    const w = 0.18 + line() * 0.46;
    glow.box(lid, -0.36 + w / 2 + (k % 3) * 0.04, 0.54 - k * 0.066, -0.04, w, 0.024, 0.02, k % 3 ? p.accent : p.horizon, FLAT);
  }
  /* Notebooks in a stack, one open with a pen on it, a mug, a jar of pencils, and headphones. */
  for (const [k, tone] of [p.wine, CREAM, p.dark, p.rose].entries()) solid.box(sub(s, 1.26, 1.105 + k * 0.05, 0.26, 0.1 - k * 0.13), 0, 0, 0, 0.44, 0.045, 0.32, tone, FLAT);
  const book = sub(s, 1.27, 1.085, -0.08, 0.1);
  for (const e of [-1, 1]) {
    solid.box(book, e * 0.11, 0.012, 0, 0.21, 0.024, 0.3, CREAM, FLAT);
    for (let k = 0; k < 5; k++) solid.box(book, e * 0.11, 0.026, 0.1 - k * 0.045, 0.16, 0.004, 0.012, p.lip, FLAT);
  }
  rod(solid, point(book, 0.02, 0.05, -0.08), point(book, 0.2, 0.05, 0.08), 0.022, p.wine);
  drum(solid, sub(s, -0.52, 0, 0.6), 1.2, 0.08, 0.24, CREAM);
  solid.box(s, -0.41, 1.2, 0.6, 0.09, 0.13, 0.03, CREAM, FLAT);
  drum(solid, sub(s, -0.52, 0, 0.6), 1.322, 0.06, 0.012, p.dark);
  const jar = sub(s, 0.72, 1.08, 0.68);
  drum(solid, jar, 0.1, 0.07, 0.2, p.dark);
  for (let k = 0; k < 5; k++) rod(solid, point(jar, 0, 0.1, 0), point(jar, Math.sin(k * 1.3) * 0.08, 0.36 + (k % 2) * 0.05, Math.cos(k * 1.3) * 0.08), 0.02, k % 2 ? p.stone : p.wine);
  /* The lamp: a foot, a stem, and a lit shade that stands out against the dark screen behind it. */
  const lit = sub(s, 1.31, 0, 0.64);
  drum(solid, lit, 1.105, 0.13, 0.05, p.dark);
  solid.box(lit, 0, 1.34, 0, 0.035, 0.46, 0.035, p.lip, FLAT);
  drum(glow, lit, 1.7, 0.17, 0.27, WARM);
  for (const y of [1.56, 1.845]) drum(solid, lit, y, 0.185, 0.03, p.wine);
  /* The cables: a tray under the desk, two leads into it, and one run down to a floor box. */
  solid.box(s, -0.1, 0.84, 1.26, 2.6, 0.05, 0.2, p.lip, FLAT);
  for (let k = 0; k < 10; k++) solid.box(s, -1.35 + k * 0.28, 0.9, 1.36, 0.03, 0.12, 0.02, p.lip, FLAT);
  for (const [x, z] of [[0.18, 1.12], [0.28, 1.12], [-1.27, 1.04]] as const) {
    rod(solid, point(s, x, 1.9, z), point(s, x + 0.12, 1.2, 1.32), 0.03, p.glass);
    rod(solid, point(s, x + 0.12, 1.2, 1.32), point(s, x + 0.1, 0.88, 1.28), 0.03, p.glass);
  }
  for (const k of [0, 1, 2]) {
    rod(solid, point(s, 0.5 + k * 0.05, 0.86, 1.28), point(s, 0.55 + k * 0.05, 0.03, 1.5), 0.03, k === 1 ? p.wine : p.glass);
    rod(solid, point(s, 0.55 + k * 0.05, 0.03, 1.5), point(s, 0.95, 0.03, 1.49 + k * 0.05), 0.03, k === 1 ? p.wine : p.glass);
  }
  solid.box(s, 1.1, 0.06, 1.54, 0.4, 0.12, 0.26, p.lip);
  for (const e of [-0.12, 0, 0.12]) solid.box(s, 1.1 + e, 0.125, 1.54, 0.07, 0.02, 0.1, p.dark, FLAT);
  /* A bin with paper in it, by the left leg. */
  const bin = sub(s, 0.35, 0, 0.78);
  drum(solid, bin, 0.24, 0.17, 0.44, p.lip);
  drum(solid, bin, 0.47, 0.19, 0.04, p.dark);
  for (const [x, z, y] of [[0.04, 0.02, 0.5], [-0.07, -0.05, 0.49], [0.02, -0.09, 0.52]] as const) solid.box(sub(bin, x, y, z, x * 20), 0, 0, 0, 0.1, 0.09, 0.1, CREAM, FLAT);

  /* The chair, rolled back from the desk and turned side on, so its shape shows against the pale boards: a star foot on five wheels, a gas stem, a seat with a rolled front edge, and a back that bends. */
  const ch = sub(s, 0.32, 0.055, -1.42, -1.42);
  for (let k = 0; k < 5; k++) {
    const [x, z] = [Math.sin(k * 1.257) * 0.46, Math.cos(k * 1.257) * 0.46];
    rod(solid, point(ch, 0, 0.23, 0), point(ch, x, 0.14, z), 0.065, p.glass);
    solid.box(sub(ch, x, 0, z, k), 0, 0.06, 0, 0.07, 0.11, 0.11, p.glass, FLAT);
  }
  solid.box(ch, 0, 0.31, 0, 0.13, 0.2, 0.13, p.glass, FLAT);
  solid.box(ch, 0, 0.48, 0, 0.065, 0.2, 0.065, p.stone, FLAT);
  solid.box(ch, 0, 0.585, -0.04, 0.34, 0.06, 0.46, p.glass, FLAT);
  solid.box(ch, 0.27, 0.58, 0.1, 0.26, 0.025, 0.04, p.glass, FLAT);
  solid.box(ch, 0, 0.635, 0, 0.78, 0.04, 0.74, p.glass, FLAT);
  solid.box(ch, 0, 0.7, -0.03, 0.76, 0.09, 0.66, p.stone, FLAT);
  solid.box(ramp(ch, 0, 0.675, 0.36, 0.55), 0, 0, 0, 0.76, 0.085, 0.17, p.stone, FLAT);
  /* The back is five plates along a curve, narrow at the waist and wide at the shoulders. It starts well above the seat. */
  const bend = [[0.9, -0.37], [1.04, -0.42], [1.18, -0.43], [1.34, -0.45], [1.5, -0.5], [1.62, -0.57]] as const;
  for (const [k, w] of [0.6, 0.5, 0.56, 0.68, 0.62].entries()) {
    const [a, b] = [bend[k]!, bend[k + 1]!];
    const B = ramp(ch, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    solid.box(B, 0, 0, -0.02, w, long + 0.015, 0.045, p.glass, FLAT);
    solid.box(B, 0, 0, 0.025, w - 0.08, long - 0.02, 0.05, p.stone, FLAT);
  }
  /* The spine that carries it, and a headrest on a thin neck. */
  rod(solid, point(ch, 0, 0.58, -0.24), point(ch, 0, 0.74, -0.5), 0.07, p.glass);
  rod(solid, point(ch, 0, 0.74, -0.5), point(ch, 0, 1.2, -0.52), 0.07, p.glass);
  rod(solid, point(ch, 0, 1.58, -0.57), point(ch, 0, 1.78, -0.57), 0.045, p.glass);
  const rest = ramp(ch, 0, 1.79, -0.53, 0.12);
  solid.box(rest, 0, 0, 0.01, 0.38, 0.14, 0.06, p.stone, FLAT);
  solid.box(rest, 0, 0, -0.035, 0.42, 0.18, 0.05, p.glass, FLAT);
  for (const e of [-1, 1]) {
    rod(solid, point(ch, e * 0.36, 0.63, -0.08), point(ch, e * 0.47, 0.7, -0.08), 0.05, p.glass);
    rod(solid, point(ch, e * 0.47, 0.68, -0.08), point(ch, e * 0.47, 0.98, -0.02), 0.05, p.glass);
    solid.box(ch, e * 0.47, 1, 0.02, 0.1, 0.045, 0.4, p.glass, FLAT);
  }
  tables(solid, glow, on(13.5, 7.8, 0.46), p);
  bench(solid, glow, sub(o, 9.6, 0, -0.2, HALF), p);

  /* A plant in a pot, in the gap between the desk and the cabinet. */
  const pot = on(14.72, 6.3, 0.3);
  solid.box(pot, 0, 0.3, 0, 0.6, 0.56, 0.6, p.stone);
  solid.box(pot, 0, 0.6, 0, 0.7, 0.1, 0.7, p.shade);
  solid.box(pot, 0, 0.66, 0, 0.54, 0.04, 0.54, p.dark, FLAT);
  rod(solid, point(pot, 0, 0.6, 0), point(pot, 0.06, 1.7, 0.05), 0.07, p.lip);
  const leaf = dice(41);
  for (let k = 0; k < 26; k++) {
    const a = k * 2.4;
    const y = 1 + (k / 26) * 1.1;
    const r = 0.42 * (1 - Math.abs(k / 26 - 0.45));
    const L = ramp(sub(pot, 0.03, y, 0.03, a), 0, 0, r, 0.5 - leaf() * 0.8);
    solid.box(L, 0, 0, 0, 0.17, 0.025, 0.48, mix(p.leaf, k % 3 ? p.deep : p.horizon, leaf() * 0.4), FLAT);
  }
}

/** A cabinet of 63 drawers, one for each table in the database, seven across and nine up. It is narrow so all of it shows between the desk and the edge of a wide screen. */
function tables(solid: Build, glow: Build, f: Frame, p: Paint) {
  const [cw, ch, nx, ny] = [0.28, 0.265, 7, 9];
  const [w, h, y0] = [cw * nx, ch * ny, 0.26];
  solid.box(f, 0, y0 + h / 2, 0.38, w + 0.1, h + 0.08, 0.7, p.dark);
  solid.box(f, 0, 0.13, 0.4, w + 0.06, 0.22, 0.6, p.dark);
  solid.box(f, 0, y0 + h + 0.08, 0.34, w + 0.34, 0.1, 0.9, p.wine);
  solid.box(f, 0, y0 - 0.03, 0.34, w + 0.24, 0.07, 0.84, p.wine);
  for (const e of [-1, 1]) solid.box(f, e * (w / 2 + 0.07), y0 + h / 2, 0.36, 0.1, h + 0.1, 0.8, p.wine);
  /* The back is seen from the water: a frame and two panels. */
  for (const x of [-0.49, 0.49]) solid.box(f, x, y0 + h / 2, 0.74, 0.86, h - 0.24, 0.04, p.wood, PLANK);
  for (let r = 0; r < ny; r++) {
    for (let k = 0; k < nx; k++) {
      /* Two of them are pulled out a little, as if someone just looked something up. */
      const out = (r === 6 && k === 1) || (r === 3 && k === 5) ? 0.26 : 0;
      const D = sub(f, -w / 2 + (k + 0.5) * cw, y0 + (r + 0.5) * ch, -out);
      solid.box(D, 0, 0, 0.02 + out / 2, cw - 0.035, ch - 0.035, 0.08 + out, (r + k) % 2 ? p.wood : mix(p.wood, p.top, 0.18), FLAT);
      solid.box(D, 0, 0.045, -0.028, 0.14, 0.058, 0.02, p.stone, FLAT);
      solid.box(D, 0, -0.055, -0.045, 0.09, 0.03, 0.05, p.accent, FLAT);
    }
  }
  /* On top: a small router with its lights on. */
  const t = sub(f, 0.5, y0 + h + 0.13, 0.4);
  solid.box(t, 0, 0.07, 0, 0.6, 0.12, 0.36, p.dark);
  for (let k = 0; k < 6; k++) glow.box(t, -0.2 + k * 0.08, 0.08, -0.19, 0.035, 0.035, 0.02, k % 3 ? p.accent : WARM, FLAT);
}

/** A workbench along the outside rail, where the app is tried on real phones before it ships, with the cartons they came in below. F looks back at the desk. */
function bench(solid: Build, glow: Build, f: Frame, p: Paint) {
  solid.box(f, 0, 0.9, 0, 2.7, 0.07, 0.62, p.wood, PLANK);
  solid.box(f, 0, 0.82, 0, 2.56, 0.1, 0.5, p.dark, FLAT);
  for (const x of [-1.24, 1.24]) for (const z of [-0.22, 0.22]) solid.box(f, x, 0.4, z, 0.07, 0.8, 0.07, p.dark, FLAT);
  solid.box(f, 0, 0.24, 0, 2.5, 0.05, 0.46, p.lip, FLAT);
  for (const [x, w, h, tone] of [[-0.8, 0.6, 0.3, p.stone], [-0.1, 0.5, 0.24, p.wine], [0.62, 0.66, 0.34, p.rose]] as const) {
    solid.box(f, x, 0.265 + h / 2, 0, w, h, 0.36, tone, FLAT);
    solid.box(f, x, 0.275 + h, 0, w + 0.04, 0.05, 0.4, p.dark, FLAT);
  }
  /* Each phone leans back on a stand, with its lead running to a strip along the wall side. */
  solid.box(f, 0, 0.965, 0.24, 2.3, 0.06, 0.08, p.shade, FLAT);
  for (let k = 0; k < 5; k++) {
    const T = ramp(f, -1 + k * 0.5, 0.94, 0, 0.3);
    solid.box(f, -1 + k * 0.5, 0.95, 0.03, 0.2, 0.03, 0.22, p.lip, FLAT);
    solid.box(T, 0, 0.27, 0, 0.27, 0.5, 0.035, p.glass, FLAT);
    glow.box(T, 0, 0.27, -0.02, 0.23, 0.44, 0.012, k % 2 ? p.rose : p.accent, FLAT);
    glow.box(T, 0, 0.36, -0.03, 0.16, 0.13, 0.012, k % 2 ? CREAM : p.wine, FLAT);
    for (const y of [0.22, 0.15]) glow.box(T, 0, y, -0.03, 0.16, 0.03, 0.012, k % 2 ? p.accent : p.rose, FLAT);
    /* The back: a pale plate inside the rim, one plain round eye, and the lead. */
    solid.box(T, 0, 0.27, 0.02, 0.23, 0.46, 0.012, k % 2 ? p.stone : p.rose, FLAT);
    solid.box(T, 0.06, 0.43, 0.03, 0.055, 0.055, 0.016, p.dark, FLAT);
    rod(solid, point(T, 0, 0.04, 0.02), point(f, -1 + k * 0.5, 0.985, 0.22), 0.018, p.dark);
  }
}

/** Which side each slab is on, and where: 15 on the left and 14 on the right. */
const slabAt = (i: number) => {
  const s = i % 2 ? 1 : -1;
  return { s, f: frame(along(1, 18 + Math.floor(i / 2) * 1.62), s * 4.9, G, s * 0.55) };
};

/** The code. 29 slabs, 10,000 lines on each, turned like blinds so they face whoever rides in. */
function slabs(solid: Build, glow: Build, screens: Sheets, p: Paint) {
  const led = dice(29);
  const file = dice(77);
  for (let i = 0; i < 29; i++) {
    const { s, f } = slabAt(i);
    /* The foot: two steps, bolted down, with slots for the air to go in. */
    solid.box(f, 0, 0.02, 0.16, 1.6, 0.36, 1.08, p.dark);
    solid.box(f, 0, 0.27, 0.18, 1.46, 0.16, 0.94, p.steel);
    solid.box(f, -s * 0.74, 0.215, -0.33, 0.07, 0.05, 0.07, p.shade, FLAT);
    for (let k = 0; k < 4; k++) solid.box(f, -0.45 + k * 0.3, 0.27, -0.295, 0.2, 0.07, 0.02, p.glass, FLAT);
    /* The case stands well back between two posts, and the frame steps in to it twice, so the code lies at the bottom of a recess. */
    solid.box(f, 0, 2.94, 0.31, 1.3, 5.2, 0.5, p.glass, FLAT);
    for (const e of [-1, 1]) {
      solid.box(f, e * 0.69, 2.94, -0.02, 0.1, 5.2, 0.34, p.lip);
      solid.box(f, e * 0.61, 2.94, -0.02, 0.06, 5.2, 0.2, p.wine, FLAT);
      solid.box(f, e * 0.565, 2.94, 0.01, 0.035, 5.1, 0.12, p.lip, FLAT);
      solid.box(f, 0, 2.94 + e * 2.55, -0.02, 1.22, 0.12, 0.2, p.wine, FLAT);
      solid.box(f, 0, 2.94 + e * 2.47, 0.01, 1.12, 0.035, 0.12, p.lip, FLAT);
    }
    /* What is on the screen. Every slab is another file: a strip of tabs on top, a column of line marks on the left, and a few headings that stay put while the code runs by under them. */
    const z = 0.035;
    const kind = Math.floor(i / 2 + (i % 2) * 2) % 4;
    const map = kind === 1 ? 0.17 : 0;
    const gutter = 0.13;
    const [x0, x1] = [-0.545 + gutter, 0.545 - map];
    const [w, xm] = [x1 - x0, (x0 + x1) / 2];
    const foot = kind === 2 ? 1.25 : 0.12;
    const [y0, y1] = [0.49 + foot, 5.22];
    screens.sheet(f, xm, (y0 + y1) / 2, z, w, y1 - y0, 7 + i * 0.37);
    solid.box(f, 0, 5.31, z, 1.09, 0.17, 0.05, p.steel, FLAT);
    const tab = kind * 0.13;
    glow.box(f, -0.36 + tab, 5.3, z - 0.03, 0.3, 0.13, 0.015, p.rose, FLAT);
    glow.box(f, -0.36 + tab, 5.3, z - 0.042, 0.19, 0.03, 0.012, p.accent, FLAT);
    solid.box(f, -0.545 + gutter / 2, (y0 + y1) / 2, z - 0.005, gutter, y1 - y0, 0.03, p.dark, FLAT);
    for (let k = 0; k < 8; k++) glow.box(f, -0.485, y1 - 0.2 - (k * (y1 - y0 - 0.3)) / 7, z - 0.025, k % 2 ? 0.035 : 0.06, 0.022, 0.012, p.lip, FLAT);
    const n = 2 + Math.floor(file() * 2);
    for (let k = 0; k < n; k++) {
      /* A heading: an empty line, then a word in one color and a name in another. */
      const y = y1 - 0.45 - ((k + 0.15 + file() * 0.6) * (y1 - y0 - 0.7)) / n;
      const [a, b] = [0.12 + file() * 0.1, 0.2 + file() * 0.22];
      solid.box(f, xm, y, z - 0.012, w, 0.24, 0.02, p.glass, FLAT);
      glow.box(f, x0 + 0.05 + a / 2, y - 0.02, z - 0.03, a, 0.055, 0.012, kind % 2 ? p.wood : p.rose, FLAT);
      glow.box(f, x0 + 0.1 + a + b / 2, y - 0.02, z - 0.03, b, 0.055, 0.012, WARM, FLAT);
    }
    if (kind === 1) {
      /* The whole file, drawn small down the right side, with a frame round the part in view. */
      solid.box(f, 0.545 - map / 2, (y0 + y1) / 2, z - 0.005, map, y1 - y0, 0.03, p.dark, FLAT);
      for (let k = 0; k < 9; k++) {
        const m = 0.04 + file() * 0.08;
        glow.box(f, 0.4 + m / 2, y1 - 0.2 - k * 0.32, z - 0.025, m, 0.07 + file() * 0.16, 0.012, k % 3 ? p.lip : p.shade, FLAT);
      }
      glow.box(f, 0.545 - map / 2, y1 - 1.1, z - 0.022, map - 0.01, 0.5, 0.006, p.steel, FLAT);
    } else if (kind === 2) {
      /* A second pane under the code: rows of checks that ran, one of them still going. */
      solid.box(f, 0, 0.49 + foot - 0.05, z - 0.01, 1.09, 0.1, 0.05, p.steel, FLAT);
      for (let k = 0; k < 5; k++) {
        const y = 0.49 + foot - 0.25 - k * 0.2;
        const m = 0.36 + file() * 0.36;
        glow.box(f, -0.44, y, z - 0.01, 0.07, 0.07, 0.015, k === 4 ? WARM : p.horizon, FLAT);
        glow.box(f, -0.33 + m / 2, y, z - 0.01, m, 0.045, 0.015, p.lip, FLAT);
      }
    } else if (kind === 3) {
      /* A change: the lines that are new and the lines that went, marked down the edge. */
      for (let k = 0; k < 5; k++) glow.box(f, x0 + 0.015, y1 - 0.55 - k * 0.86, z - 0.02, 0.035, 0.3 + file() * 0.4, 0.015, k % 2 ? p.rose : p.accent, FLAT);
    }
    if (foot < 1) {
      solid.box(f, 0, 0.49 + foot / 2, z, 1.09, foot, 0.05, p.wine, FLAT);
      glow.box(f, -0.38, 0.49 + foot / 2, z - 0.03, 0.2, 0.03, 0.012, p.accent, FLAT);
    }
    /* The column of status lights is on the post nearest the rail. */
    for (let k = 0; k < 8; k++) {
      if (led() < 0.12) continue;
      glow.box(f, -s * 0.69, 0.91 + k * 0.58, -0.2, 0.045, 0.13, 0.02, led() < 0.25 ? WARM : p.accent, FLAT);
    }
    /* The sides: three burgundy doors with handles on the side you pass, and one plain sheet on the other. */
    for (let k = 0; k < 3; k++) {
      solid.box(f, -s * 0.67, 1.22 + k * 1.72, 0.36, 0.05, 1.64, 0.36, p.wine);
      solid.box(f, -s * 0.71, 1.22 + k * 1.72, 0.24, 0.04, 0.3, 0.04, p.shade, FLAT);
    }
    solid.box(f, s * 0.67, 2.94, 0.36, 0.05, 5.08, 0.36, p.wine);
    /* The head: a stepped cap, a blank number plate, and a line of light. */
    solid.box(f, 0, 5.7, 0.18, 1.5, 0.32, 0.8, p.wine);
    solid.box(f, 0, 5.89, 0.18, 1.58, 0.07, 0.9, p.lip);
    solid.box(f, 0, 5.71, -0.235, 0.56, 0.2, 0.03, p.stone, FLAT);
    glow.box(f, 0, 5.96, 0.02, 0.9, 0.07, 0.12, p.accent, FLAT);
    /* The back: the lead that goes up to the tray. The next slab hides the rest of it, so only the last in each row has its ribs and fans. */
    solid.box(f, -0.42, 3.4, 0.6, 0.12, 4.6, 0.08, p.dark, FLAT);
    const from = point(f, -0.42, 5.7, 0.62);
    const to = point(frame(along(1, 18 + Math.floor(i / 2) * 1.62), s * 5.95, G), 0, 6.24, 0.3);
    rod(solid, from, to, 0.08, p.dark);
    if (i < 27) continue;
    for (let k = 0; k < 4; k++) solid.box(f, 0, 0.8 + k * 1.5, 0.575, 1.2, 0.06, 0.05, p.lip, FLAT);
    for (let k = 0; k < 3; k++) {
      solid.box(f, 0.2, 1.55 + k * 1.5, 0.57, 0.62, 0.62, 0.04, p.steel);
      for (const a of [0, HALF]) solid.box(tilt(f, 0.2, 1.55 + k * 1.5, 0.6, a + 0.4), 0, 0, 0, 0.5, 0.07, 0.03, p.shade, FLAT);
    }
  }
}

/** What serves the slabs: a tray of cables along the top of each row, masts with lamps to carry it, and a catwalk behind with ladders up to it. */
function service(solid: Build, glow: Build, p: Paint) {
  for (const s of [-1, 1]) {
    for (let d = 17; d < 46; d += 2) {
      const len = Math.min(2, 46 - d);
      const f = sloped(d + len / 2, s * 5.95);
      for (const e of [-1, 1]) solid.box(f, e * 0.2, 6.2, 0, 0.04, 0.16, len + 0.04, p.lip, FLAT);
      for (let z = 0.5; z < len; z++) solid.box(f, 0, 6.14, z - len / 2, 0.4, 0.03, 0.06, p.lip, FLAT);
      for (const [k, tone] of [p.glass, p.wine].entries()) solid.box(f, -0.08 + k * 0.16, 6.2, 0, 0.1, 0.08, len + 0.04, tone, FLAT);
      if (d > 42) continue;
      /* The catwalk: iron slats on two bearers, and a handrail on the outside. */
      const c = sloped(d + 1, s * 6.42);
      for (let k = 0; k < 5; k++) solid.box(c, 0, 3, -0.8 + k * 0.4, 0.6, 0.04, 0.3, p.lip, FLAT);
      for (const e of [-1, 1]) solid.box(c, e * 0.3, 2.94, 0, 0.06, 0.16, 2.04, p.dark, FLAT);
      solid.box(c, s * 0.32, 4, 0, 0.06, 0.05, 2.04, p.rose, FLAT);
      solid.box(c, s * 0.32, 3.5, 0, 0.03, 0.03, 2.04, p.dark, FLAT);
      solid.box(c, s * 0.32, 3.5, 0, 0.05, 1, 0.05, p.dark, FLAT);
      if (d % 4 === 1) {
        solid.box(c, s * 0.24, 1.45, 0, 0.1, 2.9, 0.1, p.steel, FLAT);
        rod(solid, point(c, s * 0.24, 2.2, 0), point(c, -s * 0.28, 2.88, 0), 0.06, p.steel);
      }
    }
    for (const d of [17, 23.5, 30, 36.5, 43]) {
      /* A mast: a bolted foot, a post, an arm for the tray, and a lamp that lights the slabs. It leans over them and no nearer the rail than they are. */
      const m = frame(along(1, d), s * 6.32, G);
      solid.box(m, 0, 0.06, 0, 0.5, 0.2, 0.5, p.dark);
      for (const a of [-1, 1]) for (const b of [-1, 1]) solid.box(m, a * 0.18, 0.19, b * 0.18, 0.07, 0.07, 0.07, p.shade, FLAT);
      solid.box(m, 0, 3.8, 0, 0.17, 7.4, 0.17, p.steel);
      for (const y of [0.4, 2.8, 6.02, 7.4]) solid.box(m, 0, y, 0, 0.28, 0.1, 0.28, p.lip, FLAT);
      solid.box(m, -s * 0.34, 6.06, 0, 0.76, 0.1, 0.12, p.steel, FLAT);
      rod(solid, point(m, 0, 5.5, 0), point(m, -s * 0.6, 6, 0), 0.06, p.steel);
      solid.box(m, -s * 0.5, 7.5, 0, 1.2, 0.09, 0.09, p.steel, FLAT);
      rod(solid, point(m, 0, 6.8, 0), point(m, -s * 0.8, 7.46, 0), 0.06, p.steel);
      solid.box(m, -s * 1.05, 7.4, 0, 0.5, 0.14, 0.66, p.wine);
      solid.box(m, -s * 1.05, 7.52, 0, 0.3, 0.12, 0.4, p.dark, FLAT);
      glow.box(m, -s * 1.05, 7.31, 0, 0.4, 0.05, 0.56, WARM, FLAT);
      solid.box(m, 0, 7.72, 0, 0.05, 0.5, 0.05, p.dark, FLAT);
    }
    /* A ladder at each end of the catwalk, and a cabinet of switches beside it. */
    for (const [d, e] of [[17, -1], [43, 1]] as const) {
      const l = sloped(d + e * 0.05, s * 6.42);
      for (const x of [-0.2, 0.2]) solid.box(l, x, 2, 0, 0.05, 4.1, 0.05, p.lip, FLAT);
      for (let k = 0; k < 12; k++) solid.box(l, 0, 0.28 + k * 0.25, 0, 0.38, 0.035, 0.035, p.lip, FLAT);
      /* The one at the near end on the right would stand where the billboard's leg comes down, so it is left out. */
      if (s > 0 && e < 0) continue;
      const b = frame(along(1, d + e * 0.7), s * 6.2, G);
      solid.box(b, 0, 0.72, 0, 0.7, 1.5, 0.5, p.wine);
      solid.box(b, 0, 1.5, 0, 0.8, 0.08, 0.6, p.lip);
      for (const x of [-0.17, 0.17]) solid.box(b, x, 0.75, -0.26, 0.31, 1.2, 0.03, p.rose, FLAT);
      for (let k = 0; k < 4; k++) solid.box(b, 0.17, 0.35 + k * 0.07, -0.28, 0.2, 0.025, 0.02, p.dark, FLAT);
      for (let k = 0; k < 3; k++) glow.box(b, -0.24 + k * 0.08, 1.24, -0.28, 0.04, 0.04, 0.02, k ? p.accent : WARM, FLAT);
    }
  }
}

/** The store: two stone piers and a deep lintel. The rail goes in under it and the app is out. */
function gate(solid: Build, glow: Build, planes: Record<string, Plane>, p: Paint) {
  const f = frame(along(1, 48), 0, G);
  const old = mix(p.stone, p.deep, 0.16);
  for (const e of [-1, 1]) {
    /* Each pier stands on three steps and is a core of blocks with bigger stones up its corners. */
    solid.box(f, e * 4.5, 0, 0, 2.5, 0.5, 4.1, p.dark, STONE);
    solid.box(f, e * 4.62, -0.06, 0, 2.6, 0.32, 5, p.steel, STONE);
    solid.box(f, e * 4.56, 0.34, 0, 2.26, 0.2, 3.86, p.shade);
    solid.box(f, e * 4.5, 3.2, 0, 1.76, 5.6, 2.4, p.stone, STONE);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      /* The corners nearest the rail are passed at arm's length, so their stones are smaller, and each is a dressed face standing out from a darker bed. */
      const near = a !== e;
      const n = near ? 14 : 10;
      const rise = 5.2 / n;
      for (let k = 0; k < n; k++) {
        const [w, d] = (k + (a > 0 ? 1 : 0)) % 2 === 0 ? [0.5, 0.34] : [0.34, 0.62];
        const y = 0.44 + (k + 0.5) * rise;
        if (near) solid.box(f, e * 4.5 + a * (0.955 - w / 2), y, b * (1.755 - d / 2), w - 0.04, rise, d - 0.04, mix(p.stone, p.deep, 0.42), FLAT);
        solid.box(f, e * 4.5 + a * (1 - w / 2), y, b * (1.8 - d / 2), w, rise - (near ? 0.07 : 0.03), d, k % 2 ? old : k % 3 ? p.stone : mix(p.stone, p.deep, 0.08), FLAT);
      }
    }
    /* The top of the pier: a neck, a bead, and three bands stepping out. */
    solid.box(f, e * 4.5, 5.72, 0, 2.02, 0.1, 3.64, p.wine, FLAT);
    solid.box(f, e * 4.5, 5.88, 0, 2.1, 0.2, 3.72, old);
    solid.box(f, e * 4.5, 6.02, 0, 2.24, 0.1, 3.86, p.stone);
    solid.box(f, e * 4.5, 6.15, 0, 2.4, 0.16, 4, p.stone);
    /* The two long faces each have two sunk panels with a molded frame. */
    for (const side of [-1, 1]) {
      const F = sub(f, e * 4.5 + side * 0.88, 0, 0, -side * HALF);
      for (const z of [-0.62, 0.62]) {
        solid.box(F, z, 3.1, -0.02, 0.9, 4, 0.04, old, FLAT);
        for (const a of [-1, 1]) {
          solid.box(F, z + a * 0.45, 3.1, -0.05, 0.08, 4.08, 0.1, p.stone, FLAT);
          solid.box(F, z, 3.1 + a * 2, -0.05, 0.9, 0.08, 0.1, p.stone, FLAT);
        }
        if (side === e) solid.box(F, z, 3.1, -0.05, 0.5, 3.3, 0.04, p.wine, FLAT);
      }
      if (side !== e) reveal(solid, glow, F, old, p);
    }
  }
  /* The lintel: two beams with a ceiling set up between them, so there is a deep underside to look into. */
  solid.box(f, 0, 6.98, 0, 11.1, 0.98, 3.2, p.dark);
  for (const z of [-1, 1]) {
    solid.box(f, 0, 6.85, z * 1.62, 11.4, 1.24, 0.56, p.dark);
    solid.box(f, 0, 6.32, z * 1.84, 11.5, 0.17, 0.2, p.stone, FLAT);
    solid.box(f, 0, 6.48, z * 1.8, 11.46, 0.1, 0.24, p.wine, FLAT);
  }
  for (let k = 0; k < 7; k++) solid.box(f, -3 + k, 6.38, 0, 0.14, 0.28, 2.7, p.shade, FLAT);
  for (let k = 0; k < 6; k++) {
    glow.box(f, -2.5 + k, 6.46, 0, 0.84, 0.05, 2.6, WARM, FLAT);
    for (const z of [-0.45, 0.45]) solid.box(f, -2.5 + k, 6.41, z, 0.86, 0.1, 0.08, p.shade, FLAT);
  }
  solid.box(f, 0, 7.58, 0, 11.9, 0.22, 4.2, p.stone);
  solid.box(f, 0, 7.72, 0, 11.7, 0.08, 4, old);

  for (const F of [f, sub(f, 0, 0, 0, Math.PI)]) {
    const rear = F !== f;
    for (const e of [-1, 1]) {
      const P = sub(F, e * 4.5, 0, -1.65);
      window(solid, glow, P, old, p, !rear);
      /* A striped awning over it, with a flap along its front edge and an iron arm at each end. */
      const A = ramp(P, 0, 4.55, -0.46, -0.5);
      for (let k = 0; k < 7; k++) {
        solid.box(A, -0.618 + k * 0.206, 0, 0, 0.206, 0.035, 0.86, k % 2 ? CREAM : p.wine, FLAT);
        solid.box(P, -0.618 + k * 0.206, 4.26, -0.845, 0.206, 0.17, 0.025, k % 2 ? CREAM : p.wine, FLAT);
      }
      for (const x of [-0.69, 0.69]) rod(solid, point(P, x, 4.32, -0.8), point(P, x, 4, -0.02), 0.03, p.dark);
      /* A ledge and a fan of stones above, and a sunk panel in the wall below. */
      solid.box(P, 0, 4.86, -0.14, 1.4, 0.1, 0.3, p.stone, FLAT);
      solid.box(P, 0, 0.94, -0.04, 1.1, 0.62, 0.05, old, FLAT);
      solid.box(P, 0, 0.94, -0.07, 0.92, 0.44, 0.05, p.wine, FLAT);
      for (const y of [0.7, 1.18]) solid.box(P, 0, y, -0.085, 1.04, 0.06, 0.09, p.stone, FLAT);
      for (const x of [-0.49, 0.49]) solid.box(P, x, 0.94, -0.085, 0.06, 0.42, 0.09, p.stone, FLAT);
      for (const x of [-0.23, 0.23]) solid.box(P, x, 0.94, -0.1, 0.34, 0.3, 0.04, p.rose, FLAT);
      for (let k = -2; k <= 2; k++) solid.box(tilt(P, k * 0.23, 5.2 - Math.abs(k) * 0.02, -0.06, -k * 0.1), 0, 0, 0, 0.215, k ? 0.48 : 0.58, k ? 0.14 : 0.24, k % 2 ? old : k ? p.shade : CREAM, FLAT);
      /* A lamp on an iron bracket, on the corner nearest the rail. */
      const B = sub(F, e * 3.2, 0, -1.95);
      lamp(solid, glow, B, 4.36, 1.05, p);
      solid.box(B, e * 0.24, 4.72, 0.14, 0.5, 0.06, 0.06, p.dark, FLAT);
      solid.box(B, e * 0.32, 4.5, 0.13, 0.1, 0.62, 0.05, p.dark, FLAT);
      rod(solid, point(B, e * 0.3, 4.3, 0.13), point(B, 0.04 * e, 4.7, 0.13), 0.04, p.dark);
      /* A clock over each pier. */
      const C = sub(F, e * 4.55, 7.02, -1.92);
      for (let k = 0; k < 4; k++) solid.box(tilt(C, 0, 0, 0, (k * Math.PI) / 4), 0, 0, 0, 0.98, 0.41, 0.1, p.wine, FLAT);
      for (let k = 0; k < 4; k++) glow.box(tilt(C, 0, 0, -0.06, (k * Math.PI) / 4), 0, 0, 0, 0.8, 0.33, 0.03, CREAM, FLAT);
      for (let k = 0; k < 12; k++) solid.box(tilt(C, 0, 0, -0.085, (k * Math.PI) / 6), 0, 0.33, 0, k % 3 ? 0.02 : 0.04, 0.08, 0.02, INK, FLAT);
      solid.box(tilt(C, 0, 0, -0.1, 1.05), 0, 0.1, 0, 0.045, 0.22, 0.02, INK, FLAT);
      solid.box(tilt(C, 0, 0, -0.12, -1.05), 0, 0.14, 0, 0.03, 0.32, 0.02, p.wine, FLAT);
      /* Grooved blocks between the clock and the sign. */
      for (const x of [3.35, 3.72, 5.4]) {
        solid.box(F, e * x, 7.02, -1.93, 0.24, 0.84, 0.08, old, FLAT);
        for (const g of [-0.06, 0.06]) solid.box(F, e * x + g, 7.02, -1.975, 0.035, 0.7, 0.02, p.dark, FLAT);
      }
    }
    /* The small blocks under the cornice stop where the sign is. */
    for (let k = 0; k < 29; k++) {
      const x = -5.6 + k * 0.4;
      if (rear || Math.abs(x) > 3.2) solid.box(F, x, 7.42, -2.02, 0.2, 0.14, 0.18, p.stone, FLAT);
    }
    if (!rear) continue;
    /* The back has no sign, so it gets a long sunk panel and a row of studs. */
    solid.box(F, 0, 6.92, -1.92, 5.8, 0.72, 0.06, p.wine);
    for (const y of [6.54, 7.3]) solid.box(F, 0, y, -1.95, 6, 0.07, 0.12, p.shade, FLAT);
    for (let k = 0; k < 15; k++) solid.box(F, -2.66 + k * 0.38, 6.92, -1.97, 0.1, 0.1, 0.06, p.shade, FLAT);
  }
  marquee(solid, glow, sub(f, 0, 6.85, -1.96), 5.6, 1.0, p.lip);
  planes.appstore = plane(sub(f, 0, 6.85, -2.04), 5.2, 0.8, along(1, -30), along(1, 47.5));

  /* The roof: a low wall, a block at each corner with a bare flagpole on the front two, and the gear a roof has. */
  for (const e of [-1, 1]) {
    for (let k = 0; k < 7; k++) solid.box(f, e * 5.55, 7.98, -1.35 + k * 0.45, 0.14, 0.44, 0.16, p.stone, FLAT);
    solid.box(f, e * 5.55, 8.24, 0, 0.3, 0.1, 3.2, p.stone, FLAT);
    for (const z of [-1.7, 1.7]) {
      solid.box(f, e * 5.5, 8.05, z, 0.5, 0.6, 0.5, old);
      solid.box(f, e * 5.5, 8.38, z, 0.62, 0.1, 0.62, p.stone);
      if (z > 0) drum(solid, sub(f, e * 5.5, 0, z), 8.6, 0.2, 0.34, p.stone);
    }
    solid.box(f, e * 5.5, 8.5, -1.7, 0.26, 0.14, 0.26, p.dark, FLAT);
    solid.box(f, e * 5.5, 10.6, -1.7, 0.09, 4.2, 0.09, p.lip, FLAT);
    solid.box(f, e * 5.5, 12.76, -1.7, 0.19, 0.15, 0.19, CREAM, FLAT);
    solid.box(f, e * 5.42, 10.6, -1.8, 0.02, 4, 0.02, p.dark, FLAT);
    solid.box(f, e * 5.44, 9.3, -1.78, 0.08, 0.16, 0.06, p.dark, FLAT);
    /* The tray of cables from the slabs ends in a box on the side of the pier. */
    solid.box(f, e * 5.62, 5.5, -1.1, 0.36, 0.7, 0.7, p.wine);
    solid.box(f, e * 5.82, 5.5, -1.1, 0.04, 0.56, 0.54, p.rose, FLAT);
    solid.box(f, e * 5.62, 3, -1.1, 0.12, 4.5, 0.12, p.dark, FLAT);
    rod(solid, point(f, e * 5.95, 6.1, -2), point(f, e * 5.75, 5.7, -1.4), 0.16, p.dark);
    for (const y of [1.4, 2.8, 4.2]) solid.box(f, e * 5.6, y, -1.1, 0.2, 0.08, 0.24, p.lip, FLAT);
  }
}

/** A shop window in the front of a pier. The wall is built round it, so the glass is set back and the shelves inside are real. `full` is for the two the ride looks at: more parts on each phone. */
function window(solid: Build, glow: Build, P: Frame, old: string, p: Paint, full: boolean) {
  for (const e of [-1, 1]) solid.box(P, e * 0.665, 3.2, 0.225, 0.43, 5.6, 0.45, p.stone, STONE);
  solid.box(P, 0, 1.01, 0.225, 0.9, 1.22, 0.45, p.stone, STONE);
  solid.box(P, 0, 5.19, 0.225, 0.9, 1.62, 0.45, p.stone, STONE);
  glow.box(P, 0, 3, 0.43, 0.9, 2.76, 0.03, mix(p.horizon, WARM, 0.45), FLAT);
  /* Timber linings down the deep jambs, and a molded frame in two steps round the opening. */
  for (const e of [-1, 1]) {
    solid.box(P, e * 0.435, 3, 0.21, 0.03, 2.76, 0.42, p.wine, FLAT);
    solid.box(P, e * 0.485, 3, -0.05, 0.07, 2.82, 0.12, p.wine, FLAT);
    solid.box(P, e * 0.43, 3, 0.01, 0.04, 2.76, 0.05, p.rose, FLAT);
  }
  solid.box(P, 0, 4.41, -0.05, 1.04, 0.08, 0.12, p.wine, FLAT);
  solid.box(P, 0, 4.34, 0.01, 0.86, 0.04, 0.05, p.rose, FLAT);
  /* The sill, with a drip under its edge, on two stepped brackets. */
  solid.box(P, 0, 1.59, -0.13, 1.3, 0.08, 0.38, p.stone, FLAT);
  solid.box(P, 0, 1.53, -0.12, 1.2, 0.05, 0.28, old, FLAT);
  for (const x of [-0.42, 0.42]) {
    solid.box(P, x, 1.44, -0.12, 0.1, 0.13, 0.22, p.stone, FLAT);
    solid.box(P, x, 1.34, -0.07, 0.08, 0.1, 0.12, old, FLAT);
  }
  /* Thin bars: one down the middle and one across at each shelf. */
  solid.box(P, 0, 3, 0.03, 0.022, 2.7, 0.03, p.dark, FLAT);
  for (let r = 0; r < 3; r++) {
    const y = 1.66 + r * 0.9;
    solid.box(P, 0, y, 0.25, 0.84, 0.035, 0.32, p.wood, FLAT);
    solid.box(P, 0, y, 0.05, 0.84, 0.03, 0.03, p.dark, FLAT);
    glow.box(P, 0, y + 0.86, 0.13, 0.7, 0.02, 0.05, WARM, FLAT);
    for (const x of [-0.21, 0.21]) {
      /* A phone leaning on a stand, with something different on each screen. */
      const n = r * 2 + (x > 0 ? 1 : 0);
      const [back, ink, soft] = n % 3 === 0 ? [p.accent, p.wine, p.rose] : n % 3 === 1 ? [p.wine, CREAM, p.horizon] : [p.rose, CREAM, p.accent];
      solid.box(P, x, y + 0.035, 0.22, 0.2, 0.035, 0.16, p.dark, FLAT);
      const T = ramp(P, x, y + 0.05, 0.2, 0.14);
      const g = (dx: number, dy: number, w: number, h: number, tone: string) => glow.box(T, dx, dy, -0.032, w, h, 0.01, tone, FLAT);
      solid.box(T, 0, 0.33, 0, 0.32, 0.64, 0.035, p.glass, FLAT);
      glow.box(T, 0, 0.33, -0.02, 0.28, 0.59, 0.012, back, FLAT);
      if (!full) {
        g(0, 0.42, 0.18, 0.2, ink);
        continue;
      }
      g(-0.07, 0.585, 0.08, 0.018, soft);
      if (n % 3 === 0) {
        g(0, 0.45, 0.22, 0.15, ink);
        for (const [k, w] of [0.2, 0.14].entries()) g(-0.11 + w / 2, 0.32 - k * 0.055, w, 0.022, soft);
        g(0, 0.12, 0.2, 0.06, ink);
      } else if (n % 3 === 1) {
        for (const [k, h] of [0.09, 0.16, 0.12, 0.22].entries()) g(-0.09 + k * 0.06, 0.28 + h / 2, 0.035, h, k === 3 ? ink : soft);
        g(-0.03, 0.18, 0.16, 0.022, ink);
      } else for (let k = 0; k < 3; k++) {
        g(-0.09, 0.48 - k * 0.14, 0.05, 0.05, ink);
        g(0.03, 0.48 - k * 0.14, 0.13, 0.022, soft);
      }
    }
  }
}

/** The face of a pier that the rail runs past. The camera goes by it close, so each tall panel is three plates in a frame, each with a thin bead round a raised field, and a lamp on the stone between them. */
function reveal(solid: Build, glow: Build, F: Frame, old: string, p: Paint) {
  for (const z of [-0.62, 0.62]) {
    for (const y of [2.42, 3.78]) solid.box(F, z, y, -0.05, 0.84, 0.08, 0.1, p.stone, FLAT);
    for (const y of [1.76, 3.1, 4.44]) {
      solid.box(F, z, y, -0.045, 0.7, 1.14, 0.05, p.wine, FLAT);
      for (const e of [-1, 1]) {
        solid.box(F, z + e * 0.27, y, -0.08, 0.025, 0.99, 0.04, p.rose, FLAT);
        solid.box(F, z, y + e * 0.485, -0.08, 0.54, 0.025, 0.04, p.rose, FLAT);
      }
      solid.box(F, z, y, -0.075, 0.4, 0.82, 0.03, mix(p.wine, p.rose, 0.5), FLAT);
      for (const a of [0, HALF / 2]) solid.box(tilt(F, z, y, -0.1 - a * 0.01, a), 0, 0, 0, 0.075, 0.075, 0.04, p.shade, FLAT);
    }
  }
  /* A ledge under the panels and one over them. */
  for (const y of [0.98, 5.24]) {
    solid.box(F, 0, y, -0.06, 2.2, 0.06, 0.2, p.stone, FLAT);
    solid.box(F, 0, y - 0.055, -0.05, 2.14, 0.05, 0.15, old, FLAT);
    solid.box(F, 0, y - 0.11, -0.04, 2.08, 0.05, 0.1, p.stone, FLAT);
  }
  solid.box(F, 0, 3.05, -0.04, 0.13, 0.9, 0.04, p.dark, FLAT);
  for (const y of [2.68, 3.42]) solid.box(F, 0, y, -0.065, 0.07, 0.07, 0.03, p.shade, FLAT);
  rod(solid, point(F, 0, 2.75, -0.06), point(F, 0, 2.98, -0.2), 0.03, p.dark);
  lamp(solid, glow, sub(F, 0, 0, -0.2), 3.18, 0.95, p);
}

/** The phone's screen: half its width, its foot and its top, and how thick the shell is round it. It is short enough that its round top shows from where the marble rests. */
const PHONE = { x: 1.85, y0: 8.45, y1: 15.55, rim: 0.35 };

/** The phone stands on the store like the sign over a cinema. It is a plain slab with a grid of app tiles and shows no maker's details, on purpose. */
function phone(solid: Build, glow: Build, planes: Record<string, Plane>, p: Paint) {
  const f = frame(along(1, 48), 0, G);
  const { x: x1, y0, y1, rim } = PHONE;
  const [w, h, ym] = [x1 * 2, y1 - y0, (y0 + y1) / 2];
  const shell = mix(p.deep, p.horizon, 0.3);
  /* What it stands on: a stone block, with steps going down to each side. */
  solid.box(f, 0, 7.93, 0, 5, 0.36, 1.5, p.stone);
  for (const e of [-1, 1]) for (const [k, up] of [1.1, 0.75, 0.42].entries()) {
    solid.box(f, e * (2.68 + k * 0.56), 7.74 + up / 2, 0, 0.52, up, 1.1 - k * 0.1, k % 2 ? p.shade : mix(p.stone, p.deep, 0.16));
    solid.box(f, e * (2.68 + k * 0.56), 7.74 + up / 2 + 0.03, -0.55 + k * 0.05, 0.32, up - 0.26, 0.05, p.wine, FLAT);
    solid.box(f, e * (2.68 + k * 0.56), 7.76 + up, 0, 0.6, 0.08, 1.2 - k * 0.1, p.stone, FLAT);
  }
  glow.box(f, 0, ym, 0.08, w, h, 0.36, p.glass, FLAT);
  /* A shell with round corners, and a bright metal band round the outside. The corners are short slabs set round a quarter turn. */
  const [r0, r1] = [0.3, 0.6];
  const inset = r1 - rim;
  for (const e of [-1, 1]) {
    solid.box(f, 0, ym + e * (h / 2 + rim / 2), 0, w - inset * 2, rim, 0.8, shell, FLAT);
    solid.box(f, e * (x1 + rim / 2), ym, 0, rim, h - inset * 2, 0.8, shell, FLAT);
    solid.box(f, e * (x1 + rim + 0.02), ym, 0, 0.05, h - inset * 2, 0.5, p.stone, FLAT);
    solid.box(f, 0, ym + e * (h / 2 + rim + 0.02), 0, w - inset * 2, 0.05, 0.5, p.stone, FLAT);
    for (const u of [-1, 1]) for (let k = 0; k < 7; k++) {
      const a = ((k + 0.5) / 7) * HALF;
      const T = tilt(f, e * (x1 - inset), ym + u * (h / 2 - inset), 0, Math.atan2(u * Math.sin(a), e * Math.cos(a)));
      solid.box(T, (r0 + r1) / 2, 0, 0, r1 - r0, 0.145, 0.8 - k * 0.004, shell, FLAT);
      solid.box(T, r1 + 0.02, 0, 0, 0.05, 0.145, 0.5, p.stone, FLAT);
    }
    solid.box(f, e * (x1 + 0.02), ym, -0.41, 0.05, h - inset * 2, 0.05, p.dark, FLAT);
    solid.box(f, 0, ym + e * (h / 2 + 0.02), -0.41, w - inset * 2, 0.05, 0.05, p.dark, FLAT);
  }
  for (const y of [13.6, 12.8]) solid.box(f, x1 + rim + 0.07, y, 0, 0.1, 0.6, 0.3, p.shade, FLAT);
  solid.box(f, -x1 - rim - 0.07, 13.3, 0, 0.1, 0.9, 0.3, p.shade, FLAT);
  /* The slot in the rim, and the strip along the top of the screen: the time as a bar, the signal, and the battery. */
  solid.box(f, 0, y1 + rim / 2, -0.4, 0.8, 0.09, 0.05, INK, FLAT);
  for (let k = 0; k < 3; k++) glow.box(f, 0, y0 + ((k + 0.5) * h) / 3, -0.105, w, h / 3, 0.02, mix(p.top, p.deep, 0.62 - k * 0.2), FLAT);
  glow.box(f, -1.3, y1 - 0.27, -0.13, 0.46, 0.1, 0.03, p.accent, FLAT);
  for (let k = 0; k < 4; k++) glow.box(f, 0.86 + k * 0.08, y1 - 0.32 + k * 0.02, -0.13, 0.05, 0.05 + k * 0.04, 0.03, p.accent, FLAT);
  glow.box(f, 1.42, y1 - 0.27, -0.13, 0.3, 0.13, 0.03, p.accent, FLAT);

  const tiles = [mix(p.top, p.horizon, 0.25), mix(p.top, p.horizon, 0.55), mix(p.deep, p.horizon, 0.45), mix(p.top, p.accent, 0.4), mix(p.deep, p.horizon, 0.7)];
  const roll = dice(11);
  const size = 0.68;
  const tile = (x: number, y: number, name: boolean) => {
    const tint = tiles[Math.floor(roll() * tiles.length)]!;
    /* A tile is drawn 1.45 across and shrunk to fit. */
    const at = sub(f, x, y, 0);
    const T = { ...at, x: at.x.clone().multiplyScalar(size / 1.45), y: at.y.clone().multiplyScalar(size / 1.45) };
    /* Three slabs, one behind the other, round off its corners. */
    glow.box(T, 0, 0, -0.15, 1.45, 1.13, 0.1, tint, FLAT);
    glow.box(T, 0, 0, -0.14, 1.35, 1.35, 0.1, tint, FLAT);
    glow.box(T, 0, 0, -0.13, 1.13, 1.45, 0.1, tint, FLAT);
    glyph(glow, sub(T, 0, 0, -0.02), Math.floor(roll() * 7), mix(tint, CREAM, 0.6), mix(tint, p.deep, 0.45));
    if (name) glow.box(T, 0, -0.88, -0.13, 0.5 + roll() * 0.4, 0.1, 0.03, p.shade, FLAT);
  };
  /* Five rows of four. Cinch takes the four places in the middle, so it is the one you see from the far end. */
  for (let r = 0; r < 5; r++) for (let col = 0; col < 4; col++) {
    if ((r === 1 || r === 2) && (col === 1 || col === 2)) continue;
    tile((col - 1.5) * 0.87, y1 - 0.92 - r * 0.92, true);
  }
  const own = y1 - 0.92 - 1.5 * 0.92;
  glow.box(f, 0, own, -0.14, 1.54, 1.54, 0.1, CREAM, FLAT);
  planes["cinch-tile"] = plane(sub(f, 0, own, -0.21), 1.54, 1.54, center(1) - 0.05, along(1, 47.5));
  /* The dots that say which page this is, and four more tiles on a tray along the foot. */
  for (let k = 0; k < 3; k++) glow.box(f, (k - 1) * 0.18, 10.03, -0.13, 0.08, 0.08, 0.03, k ? p.lip : p.accent, FLAT);
  glow.box(f, 0, y0 + 0.62, -0.115, w - 0.16, 0.92, 0.03, mix(p.deep, p.horizon, 0.26), FLAT);
  for (let col = 0; col < 4; col++) tile((col - 1.5) * 0.87, y0 + 0.62, false);
  back(solid, glow, f, p);
}

/** A plain shape on a tile, the way an app icon has one: a clock, a chart, a list, a map, a note, a dial or a grid. */
function glyph(glow: Build, T: Frame, kind: number, light: string, dim: string) {
  const b = (x: number, y: number, w: number, h: number, tone = light, z = -0.2) => glow.box(T, x, y, z, w, h, 0.03, tone, FLAT);
  if (kind === 0) {
    for (let k = 0; k < 4; k++) glow.box(tilt(T, 0, 0, -0.2, (k * Math.PI) / 4), 0, 0, 0, 0.9, 0.37, 0.03, light, FLAT);
    b(0, 0.14, 0.07, 0.3, dim, -0.23);
    b(0.12, 0, 0.26, 0.07, dim, -0.23);
  } else if (kind === 1) {
    for (const [k, h] of [0.3, 0.55, 0.42, 0.8].entries()) b(-0.36 + k * 0.24, -0.4 + h / 2, 0.15, h);
    b(0, -0.46, 0.96, 0.05);
  } else if (kind === 2) {
    for (const y of [0.3, 0, -0.3]) {
      b(-0.38, y, 0.14, 0.14);
      b(0.12, y, 0.66, 0.1);
    }
  } else if (kind === 3) {
    b(0, 0, 0.96, 0.96, dim);
    b(-0.14, 0, 0.13, 0.96, light, -0.23);
    b(0, 0.2, 0.96, 0.1, light, -0.25);
    glow.box(tilt(T, 0.22, -0.14, -0.28, HALF / 2), 0, 0, 0, 0.24, 0.24, 0.03, CREAM, FLAT);
  } else if (kind === 4) {
    b(0, 0, 0.72, 0.94);
    for (const y of [0.26, 0.08, -0.1]) b(0, y, 0.5, 0.06, dim, -0.23);
    b(-0.12, -0.28, 0.26, 0.06, dim, -0.23);
  } else if (kind === 5) {
    for (let k = 0; k < 8; k++) glow.box(tilt(T, 0, 0, -0.2, (k * Math.PI) / 4), 0, 0.38, 0, 0.13, 0.2, 0.03, light, FLAT);
    b(0, 0, 0.3, 0.3);
  } else for (const x of [-0.24, 0.24]) for (const y of [-0.24, 0.24]) b(x, y, 0.36, 0.36, x === y ? light : dim);
}

/** The back of the phone, which is what you see of it once you are past: a paneled shell held up by two braced steel masts, with a ladder, a walkway and wires down to the roof. */
function back(solid: Build, glow: Build, f: Frame, p: Paint) {
  const { x: x1, y0, y1, rim } = PHONE;
  const h = y1 - y0;
  solid.box(f, 0, (y0 + y1) / 2, 0.33, x1 * 2, h, 0.12, p.wine, FLAT);
  for (let r = 0; r < 4; r++) for (const e of [-1, 1]) {
    const [x, y] = [e * 0.92, y0 + ((r + 0.5) * h) / 4];
    solid.box(f, x, y, 0.41, 1.7, h / 4 - 0.12, 0.05, (r * 2 + e) % 4 === 1 ? p.rose : mix(p.rose, p.top, 0.3), FLAT);
    for (const a of [-1, 1]) solid.box(f, x + a * 0.74, y + 0.7, 0.45, 0.07, 0.07, 0.05, p.shade, FLAT);
    if (r % 2 === 0) for (let v = 0; v < 5; v++) solid.box(f, x, y - 0.3 + v * 0.11, 0.45, 0.7, 0.045, 0.03, p.dark, FLAT);
  }
  const top = 14.7;
  const z0 = 0.75;
  const z1 = 1.55;
  for (const e of [-1, 1]) {
    const x = e * 1.35;
    solid.box(f, x, 7.84, 1.15, 0.8, 0.16, 1.5, p.dark);
    for (const a of [-0.3, 0.3]) for (const b of [0.95, 1.8]) solid.box(f, x + a, 7.95, b, 0.1, 0.1, 0.1, p.shade, FLAT);
    for (const z of [z0, z1]) solid.box(f, x, (7.9 + top) / 2, z, 0.15, top - 7.9, 0.15, p.steel);
    for (let k = 0; k < 5; k++) {
      const y = 8.4 + k * 1.5;
      solid.box(f, x, y, (z0 + z1) / 2, 0.11, 0.11, z1 - z0, p.lip, FLAT);
      solid.box(f, x, y, 0.58, 0.26, 0.26, 0.3, p.lip, FLAT);
      if (k < 4) rod(solid, point(f, x, y, k % 2 ? z0 : z1), point(f, x, y + 1.5, k % 2 ? z1 : z0), 0.08, p.lip);
    }
    /* A long prop from the back edge of the roof, and a wire to each corner. */
    rod(solid, point(f, e * 2.2, 7.8, 1.95), point(f, e * 1.45, 11.9, 0.8), 0.15, p.steel);
    solid.box(f, e * 2.2, 7.84, 1.9, 0.44, 0.14, 0.3, p.dark, FLAT);
    rod(solid, point(f, e * 5.5, 8.7, 1.7), point(f, e * (x1 + 0.1), 14.9, 0.42), 0.05, p.dark);
    rod(solid, point(f, e * 5.5, 8.4, 1.6), point(f, e * (x1 + 0.1), 11.4, 0.42), 0.05, p.dark);
  }
  for (let k = 0; k < 3; k++) {
    const y = 8.4 + k * 3;
    solid.box(f, 0, y, z1, 2.7, 0.12, 0.12, p.lip, FLAT);
    if (k === 2) break;
    rod(solid, point(f, -1.35, y, z1 + 0.02), point(f, 1.35, y + 3, z1 + 0.02), 0.09, p.steel);
    rod(solid, point(f, 1.35, y, z1 - 0.1), point(f, -1.35, y + 3, z1 - 0.1), 0.09, p.steel);
  }
  /* A walkway across the back for whoever changes the lamps, and the ladder up to it. */
  for (let k = 0; k < 13; k++) solid.box(f, -1.8 + k * 0.3, 12.5, 1.95, 0.24, 0.05, 0.62, p.lip, FLAT);
  for (const z of [1.68, 2.22]) solid.box(f, 0, 12.42, z, 3.9, 0.12, 0.08, p.dark, FLAT);
  for (let k = 0; k <= 5; k++) solid.box(f, -1.9 + k * 0.76, 13, 2.24, 0.05, 1, 0.05, p.dark, FLAT);
  for (const y of [13, 13.5]) solid.box(f, 0, y, 2.24, 3.9, 0.05, 0.05, p.shade, FLAT);
  for (const x of [-0.22, 0.22]) solid.box(f, x, 10.6, 1.82, 0.05, 5.7, 0.05, p.shade, FLAT);
  for (let k = 0; k < 15; k++) solid.box(f, 0, 8 + k * 0.3, 1.82, 0.42, 0.035, 0.035, p.shade, FLAT);
  /* The box that feeds the screen, its lights, and a fat cable up into the shell. */
  solid.box(f, 0.78, 8.5, 1.72, 0.74, 1.3, 0.4, p.dark);
  solid.box(f, 0.78, 8.5, 1.94, 0.62, 1.12, 0.04, p.steel, FLAT);
  for (let k = 0; k < 4; k++) glow.box(f, 0.57 + k * 0.14, 8.9, 1.97, 0.07, 0.07, 0.03, k % 2 ? WARM : p.accent, FLAT);
  rod(solid, point(f, 0.78, 9.1, 1.7), point(f, 0.78, 10.2, 1.3), 0.12, p.dark);
  rod(solid, point(f, 0.78, 10.2, 1.3), point(f, 0.78, 10.7, 0.5), 0.12, p.dark);
  /* Three lamps on short arms over the top edge, for the night. */
  for (const x of [-1.15, 0, 1.15]) {
    rod(solid, point(f, x, y1 + rim, 0.1), point(f, x, y1 + 0.58, -0.8), 0.06, p.dark);
    solid.box(f, x, y1 + 0.58, -0.88, 0.56, 0.1, 0.3, p.wine, FLAT);
    glow.box(f, x, y1 + 0.52, -0.88, 0.46, 0.04, 0.22, WARM, FLAT);
  }
}
