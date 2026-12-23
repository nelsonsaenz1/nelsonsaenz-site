import { along, center, stops } from "@/lib/ride";
import { Build, dice, FLAT, frame, GLASS, mix, PLANK, point, Sheets, STONE, sub } from "../kit";
import { crate, CREAM, G, INK, lantern, marquee, opening, plane, rod, slab, WARM, type Plane } from "../parts";

/** Cinch: the desk it was written at, 29 slabs of code for its 290,000 lines, and the store it ships to, with a phone for a sign. Nothing here stands in the camera's way but one wide gate. */
export function cinch(solid: Build, glow: Build, screens: Sheets, planes: Record<string, Plane>) {
  const c = stops[1]!;
  const floor = mix(c.deep, c.horizon, 0.36);
  const dark = mix(c.deep, c.horizon, 0.14);
  const steel = mix(c.deep, c.horizon, 0.26);
  const lip = mix(c.deep, c.horizon, 0.42);
  const stone = mix(c.horizon, CREAM, 0.3);
  const wine = mix(c.top, c.horizon, 0.16);
  const wood = mix(c.top, c.horizon, 0.5);
  const glass = mix(c.deep, "#000000", 0.3);
  const green = mix(c.deep, c.horizon, 0.5);

  /* The floor: stone on steel beams, on braced piles down to the water. */
  for (let d = 6; d < 58; d += 4) {
    const f = frame(along(1, d + 2), 0, G);
    const odd = (d / 2) % 4 === 3 ? 0.006 : 0;
    solid.box(f, 0, -0.14 - odd, 0, 14, 0.28, 4.12, floor, STONE);
    for (const e of [-1, 1]) solid.box(f, e * 6.9, 0.06, 0, 0.3, 0.42, 4.12, dark);
    for (const x of [-5.6, 0, 5.6]) solid.box(f, x, -0.52, 0, 0.3, 0.48, 4.12, steel);
    if ((d - 6) % 8 !== 0) continue;
    for (const e of [-1, 1]) solid.pile(f, e * 5.6, 0, 0.5, 0.5, -0.76, steel);
    solid.box(f, 0, -0.9, 0, 11.6, 0.3, 0.36, steel);
    rod(solid, point(f, -5.6, -1.2, 0), point(f, 5.6, -6, 0), 0.16, steel);
    rod(solid, point(f, 5.6, -1.2, 0), point(f, -5.6, -6, 0), 0.16, steel);
  }

  /* The desk. One desk and one chair, because one person wrote all of it. */
  const s = frame(along(1, 12), 4.3, G, 0.4);
  solid.box(s, 0, 0.03, -0.3, 4.8, 0.05, 4, wine, FLAT);
  solid.box(s, 0, 0.035, -0.3, 4.2, 0.05, 3.4, mix(wine, c.horizon, 0.25), FLAT);
  solid.box(s, 0, 1.02, 0.5, 3.7, 0.12, 1.5, wood, PLANK);
  for (const [x, z] of [[-1.7, -0.1], [1.7, -0.1], [-1.7, 1.1], [1.7, 1.1]] as const) solid.box(s, x, 0.5, z, 0.12, 0.96, 0.12, dark);
  solid.box(s, 1.25, 0.56, 0.5, 0.86, 0.8, 1.3, steel);
  for (const y of [0.34, 0.6, 0.86]) solid.box(s, 1.25, y, -0.16, 0.5, 0.04, 0.04, lip);
  /* Two screens, the second one turned on its end, the way people who read a lot of code keep one. */
  solid.box(s, -0.35, 2.12, 0.86, 2.6, 1.56, 0.12, glass, FLAT);
  screens.sheet(s, -0.35, 2.12, 0.79, 2.42, 1.38, 5.3);
  solid.box(s, -0.35, 1.26, 0.92, 0.16, 0.36, 0.12, dark);
  solid.box(s, -0.35, 1.1, 0.86, 0.9, 0.05, 0.5, dark);
  solid.box(s, 1.36, 2.08, 0.78, 1.04, 1.76, 0.1, glass, FLAT);
  screens.sheet(s, 1.36, 2.08, 0.72, 0.9, 1.62, 6.1);
  solid.box(s, 1.36, 1.16, 0.84, 0.14, 0.2, 0.1, dark);
  solid.box(s, 1.36, 1.1, 0.8, 0.6, 0.05, 0.4, dark);
  /* A keyboard, a mouse, a mug, a phone face down, and a lamp. */
  solid.box(s, -0.35, 1.1, 0.12, 1.3, 0.05, 0.42, dark, FLAT);
  for (let k = 0; k < 4; k++) solid.box(s, -0.35, 1.13, -0.03 + k * 0.1, 1.18, 0.02, 0.07, lip, FLAT);
  solid.box(s, 0.62, 1.1, 0.12, 0.2, 0.06, 0.3, lip, FLAT);
  solid.box(s, -1.5, 1.22, 0.1, 0.22, 0.28, 0.22, CREAM, FLAT);
  solid.box(s, -1.34, 1.22, 0.1, 0.1, 0.16, 0.05, CREAM, FLAT);
  solid.box(s, 1.2, 1.1, 0.05, 0.3, 0.04, 0.56, dark, FLAT);
  solid.box(s, -1.55, 1.1, 0.95, 0.4, 0.05, 0.4, dark);
  rod(solid, point(s, -1.55, 1.1, 0.95), point(s, -1.55, 2.3, 0.95), 0.07, dark);
  rod(solid, point(s, -1.55, 2.3, 0.95), point(s, -1.0, 2.62, 0.6), 0.07, dark);
  solid.box(s, -0.95, 2.6, 0.56, 0.56, 0.1, 0.34, dark);
  glow.box(s, -0.95, 2.53, 0.56, 0.46, 0.04, 0.26, WARM, FLAT);
  /* The chair, pushed back a little, on five feet. */
  solid.box(s, -0.35, 0.64, -0.85, 1, 0.14, 1, wine);
  solid.box(s, -0.35, 1.3, -1.32, 1, 1.1, 0.14, wine);
  solid.box(s, -0.35, 0.36, -0.85, 0.12, 0.44, 0.12, dark);
  for (let k = 0; k < 5; k++) rod(solid, point(s, -0.35, 0.14, -0.85), point(s, -0.35 + Math.sin(k * 1.257) * 0.55, 0.06, -0.85 + Math.cos(k * 1.257) * 0.55), 0.08, dark);
  for (const e of [-1, 1]) solid.box(s, -0.35 + e * 0.56, 0.92, -0.9, 0.08, 0.06, 0.6, dark);
  /* A plant, and the boxes the first phones came in. */
  solid.box(s, -2.1, 0.3, 1.2, 0.56, 0.6, 0.56, stone);
  for (const [x, y, z, w] of [[0, 0.9, 0, 0.5], [-0.2, 1.2, 0.1, 0.36], [0.2, 1.15, -0.12, 0.34], [0, 1.5, 0, 0.26]] as const) solid.box(s, -2.1 + x, y, 1.2 + z, w, 0.44, w, green);
  crate(solid, s, 2.1, 0, 1.4, 0.8, lip, dark);
  crate(solid, s, 2.05, 0.8, 1.45, 0.55, stone, dark);

  /* The code. 29 slabs, 10,000 lines on each, turned like blinds so they face whoever rides in. */
  for (let i = 0; i < 29; i++) {
    const left = i % 2 === 0;
    const f = frame(along(1, 18 + Math.floor(i / 2) * 1.62), left ? -4.9 : 4.9, G, left ? -0.55 : 0.55);
    solid.box(f, 0, 0.17, 0, 1.6, 0.34, 0.76, steel);
    solid.box(f, 0, 2.94, 0, 1.3, 5.2, 0.24, glass, FLAT);
    screens.sheet(f, 0, 2.94, -0.13, 1.12, 4.9, 7 + i * 0.37);
    for (const e of [-1, 1]) solid.box(f, e * 0.69, 2.94, 0, 0.08, 5.2, 0.32, lip);
    solid.box(f, 0, 5.6, 0, 1.46, 0.12, 0.36, lip);
    glow.box(f, 0, 5.7, 0, 0.6, 0.07, 0.12, c.accent, FLAT);
    /* The cable from each one runs along the floor to the next. */
    solid.box(f, left ? 0.9 : -0.9, 0.04, 0.3, 0.1, 0.06, 1.7, dark, FLAT);
  }

  /* The store: two stone piers and a deep lintel. The rail goes in under it and the app is out. */
  const f = frame(along(1, 48), 0, G);
  for (const e of [-1, 1]) {
    solid.box(f, e * 4.5, 0.22, 0, 2.5, 0.44, 4.1, dark);
    solid.box(f, e * 4.5, 3.2, 0, 2, 5.6, 3.6, stone, STONE);
    solid.box(f, e * 4.5, 6.1, 0, 2.4, 0.26, 4, stone);
    /* A shop window in each pier, lit, with something on a shelf. */
    solid.box(f, e * 4.5, 2.9, -1.82, 1.3, 2.6, 0.1, dark);
    glow.box(f, e * 4.5, 2.9, -1.86, 1.1, 2.4, 0.06, WARM, GLASS, 3 + e);
    lantern(solid, glow, sub(f, e * 3.2, 0, -1.95), 4.4, 0.9);
    solid.box(f, e * 3.2, 5.3, -1.9, 0.08, 0.08, 0.3, dark);
  }
  solid.box(f, 0, 6.85, 0, 11.4, 1.24, 3.8, dark);
  solid.box(f, 0, 7.58, 0, 11.9, 0.22, 4.2, stone);
  for (let k = 0; k < 19; k++) solid.box(f, -5.4 + k * 0.6, 7.38, -2, 0.3, 0.18, 0.2, stone);
  glow.box(f, 0, 6.2, 0, 6, 0.06, 2.6, WARM, FLAT);
  marquee(solid, glow, sub(f, 0, 6.85, -1.96), 5.6, 1.0, lip);
  planes.appstore = plane(sub(f, 0, 6.85, -2.04), 5.2, 0.8, along(1, -30), along(1, 47.5));

  /* The phone stands on the store like the sign over a cinema. It is a plain slab with a grid of app tiles and shows no maker's details, on purpose. */
  const [x0, x1, y0, y1] = [-3.9, 3.9, 8.1, 21.6];
  const shell = mix(c.deep, c.horizon, 0.2);
  glow.box(f, 0, (y0 + y1) / 2, 0.1, x1 - x0, y1 - y0, 0.4, glass, FLAT);
  for (const y of [y0 - 0.3, y1 + 0.3]) solid.box(f, 0, y, 0, x1 - x0 + 1.2, 0.6, 0.8, shell);
  for (const x of [x0 - 0.3, x1 + 0.3]) solid.box(f, x, (y0 + y1) / 2, 0, 0.6, y1 - y0, 0.8, shell);
  for (const y of [17.6, 16.1]) solid.box(f, x1 + 0.66, y, 0, 0.14, 1.1, 0.34, lip);
  solid.box(f, x0 - 0.66, 17, 0, 0.14, 1.7, 0.34, lip);
  solid.box(f, 0, y1 - 0.5, -0.12, 1.6, 0.16, 0.06, INK, FLAT);
  for (const e of [-1, 1]) {
    solid.box(f, e * 2.6, 7.75, 0.2, 0.7, 0.12, 1.4, steel);
    rod(solid, point(f, e * 2.6, 7.7, 1.7), point(f, e * 2.6, 14, 0.5), 0.2, steel);
  }
  const tiles = [mix(c.top, c.horizon, 0.25), mix(c.top, c.horizon, 0.55), mix(c.deep, c.horizon, 0.45), mix(c.top, c.accent, 0.4), mix(c.deep, c.horizon, 0.7)];
  const roll = dice(11);
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 4; col++) {
      const x = (col - 1.5) * 1.8;
      const y = y1 - 1.75 - r * 1.8;
      const own = r === 1 && col === 2;
      const tint = tiles[Math.floor(roll() * tiles.length)]!;
      glow.box(f, x, y, -0.14, 1.45, 1.45, 0.1, own ? CREAM : tint, FLAT);
      if (own) planes["cinch-tile"] = plane(sub(f, x, y, -0.2), 1.45, 1.45, center(1) - 0.05, along(1, 47.5));
      else {
        /* Each tile has some plain shape on it, the way an app icon does. */
        const k = Math.floor(roll() * 3);
        const light = mix(tint, CREAM, 0.5);
        if (k === 0) glow.box(f, x, y, -0.2, 0.7, 0.7, 0.03, light, FLAT);
        else if (k === 1) for (const e of [-1, 0, 1]) glow.box(f, x, y + e * 0.34, -0.2, 0.9 - Math.abs(e) * 0.25, 0.14, 0.03, light, FLAT);
        else for (const e of [-1, 1]) glow.box(f, x + e * 0.26, y - e * 0.1, -0.2, 0.34, 0.7, 0.03, light, FLAT);
      }
    }
  }
}

