import { open, tower, type District } from "./kit";

/** Downtown: a grid of lots on an island past the end of the rail, tallest in the middle. */
export function downtown(c: District) {
  const { roll } = c;
  const PITCH = 25;
  for (let z = -610; z > -1080; z -= PITCH) {
    for (let x = -470; x < 470; x += PITCH) {
      if (!open(x, z) || roll() < 0.08) continue;
      /* A cross street every sixth row is left wide. */
      if (Math.round(-z / PITCH) % 6 === 0) continue;
      const peak = Math.exp(-(((x - 30) / 230) ** 2 + ((z + 800) / 190) ** 2));
      const h = (22 + 150 * peak * (0.4 + 0.6 * roll())) * (roll() < 0.05 ? 1.35 : 1);
      tower(c, x + (roll() - 0.5) * 3, z + (roll() - 0.5) * 3, 13 + roll() * 6, 13 + roll() * 6, h);
    }
  }
}
