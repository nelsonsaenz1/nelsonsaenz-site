import { ramp, tilt } from "../kit";
import { at, open, type District } from "./kit";

/** The old front: rows of the same slab, built right at the water and now going into it. */
export function ruins({ b, roll }: District) {
  /* The old front. Rows of the same slab, built right at the water and now going into it: each one leans toward the sea, some have dropped a storey or lost their top, and what fell off lies in the shallows. */
  const ruin = (x: number, z: number, yaw: number, lean: number, h: number) => {
    const sunk = 2 + roll() * 14;
    const [w, d] = [15, 10];
    const tone = 0.5 + roll() * 0.4;
    const seed = roll();
    const f = ramp(tilt(at(x, z, yaw), 0, -sunk, 0, (roll() - 0.5) * 0.08), 0, 0, 0, lean);
    const cut = h * (0.45 + roll() * 0.4);
    b.box(f, 0, cut / 2, 0, w, cut, d, tone, 0.02, 1, seed);
    if (roll() < 0.6) {
      /* The top has broken off and slid, and hangs at its own angle. */
      const g = ramp(tilt(f, (roll() - 0.5) * 3, cut, 0, (roll() - 0.5) * 0.22), 0, 0, 0, lean * 0.8 + roll() * 0.12);
      b.box(g, 0, (h - cut) / 2, 1.5, w, h - cut, d, tone, 0, 1, seed + 0.2);
    } else b.box(f, w * 0.2, cut + 2, 0, w * 0.6, 4, d, tone, 0, 1, seed);
    /* Floors hanging off the broken edge, and rubble. */
    for (let k = 0; k < 3; k++) b.box(f, (roll() - 0.5) * w, cut + 0.2 + k * 0.5, (roll() - 0.5) * 4, w * (0.3 + roll() * 0.4), 0.4, d + 2 + roll() * 3, tone - 0.3, 0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const r = tilt(at(x + (roll() - 0.5) * 30, z + 8 + roll() * 22, roll() * 3), 0, -1 - roll() * 2, 0, (roll() - 0.5) * 1.2);
      b.box(r, 0, 2, 0, 4 + roll() * 9, 3 + roll() * 3, 3 + roll() * 6, tone - 0.1, 0, roll() < 0.4 ? 1 : 0, seed);
    }
  };
  for (const [z, n] of [[-566, 0], [-588, 1]] as const) {
    for (let x = -440 + n * 11; x < 440; x += 22) {
      if (!open(x, z, 6) || roll() < 0.12) continue;
      ruin(x, z, (roll() - 0.5) * 0.14, 0.05 + roll() * 0.2, 46 + roll() * 46);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = 120; z > -560; z -= 30) {
      if (roll() < 0.3) continue;
      const x = side * (104 + roll() * 8) + Math.sin(z / 90) * 10;
      if (!open(x, z, 6)) continue;
      ruin(x, z, -side * Math.PI / 2 + (roll() - 0.5) * 0.2, 0.05 + roll() * 0.2, 40 + roll() * 40);
    }
  }
}
