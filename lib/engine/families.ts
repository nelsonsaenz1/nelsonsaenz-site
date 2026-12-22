// The part of Cinch (src/lib/color/families.ts) the scorer needs: how much a color behaves like a neutral.
import type { Oklch } from './oklch';

/**
 * How much this colour behaves like a neutral, 0..1.
 *
 * 1.0  — true achromatic: black, white, grey.
 * ~0.8 — navy, charcoal, chocolate, deep olive. Dark and unsaturated enough to
 *        read as structural rather than as "a colour".
 * ~0.6 — camel, beige, cream, stone. Light, warm, low chroma.
 * 0.0  — anything vivid.
 */
export function neutrality({ L, C, h }: Oklch): number {
  // True achromatic. Below ~0.03 chroma nothing reads as coloured.
  if (C < 0.03) return 1;

  // Base falloff: neutrality decays as chroma rises, gone by C ~= 0.16.
  let n = Math.max(0, 1 - C / 0.16);

  // Dark colours read as neutral at much higher chroma than light ones do. A
  // navy at C=0.09 is a neutral; a sky blue at C=0.09 is a colour. Darkness
  // suppresses the perception of chroma, so the tolerance widens as L falls —
  // this is what makes navy, charcoal, forest and espresso behave like the
  // wardrobe neutrals they are rather than like colours.
  if (L < 0.45) {
    const denom = 0.16 + (0.45 - L) * 0.2;
    n = Math.max(n, Math.max(0, 1 - C / denom));
  }

  // Earth-tone corridor: warm hues (orange through yellow-green) at moderate
  // chroma are camel/tan/olive/khaki territory and function as neutrals.
  const warmEarth = h >= 45 && h <= 145;
  if (warmEarth && C < 0.11) n = Math.max(n, 0.65 + (1 - C / 0.11) * 0.25);

  return Math.min(1, n);
}

export type GarmentColor = {
  oklch: Oklch;
  name: string;
  neutrality: number;
  metallic: boolean;
  weight: number;
};
