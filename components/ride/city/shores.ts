import { open, tower, type District } from "./kit";

/** The two shores. The towers are low at the water and climb as the ground goes back, with a tall one here and there. */
export function shores(c: District) {
  const { roll } = c;
  for (const side of [-1, 1]) {
    for (let z = 150; z > -600; z -= 27) {
      for (let off = 128; off < 460; off += 27) {
        const x = side * off + Math.sin(z / 90) * 10;
        if (!open(x, z) || roll() < 0.16) continue;
        const back = (off - 128) / 332;
        const h = 26 + 70 * roll() * roll() + 60 * back * roll() + (roll() < 0.06 ? 70 : 0);
        tower(c, x + (roll() - 0.5) * 4, z + (roll() - 0.5) * 4, 14 + roll() * 7, 14 + roll() * 7, h);
      }
    }
  }
}
