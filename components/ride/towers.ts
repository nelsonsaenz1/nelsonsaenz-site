import * as THREE from "three";
import { curve, WATER } from "@/lib/ride";
import { dice, point, ramp, tilt, type Frame } from "./kit";
import { SUN } from "./state";

/**
 * The city the rail runs through. It is one mesh: a downtown on an island past
 * the end of the rail, a bank of towers along each shore, and at the waterline a
 * rank of old slabs that lean and sink, the way a city someone dreamed up and then
 * left would. Each tower is a few boxes. Its windows are drawn by the shader in
 * `City.tsx`, so a tower costs almost nothing and there can be thousands.
 * It has no colors of its own. It takes the level's, so it belongs to every stop.
 */

/** Boxes without bottoms. Each corner carries where it is on its wall, in units, so the shader can lay out floors and windows. */
class Towers {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private info: number[] = [];
  private idx: number[] = [];
  private n = 0;
  count = 0;

  /** `tone` lightens the wall, `lit` is the share of windows with a light on, `style` is 0 for no windows and otherwise picks how they are set, `seed` tells one tower from the next. */
  box(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, d: number, tone: number, lit: number, style: number, seed: number) {
    const m = point(f, cx, cy, cz);
    const sides: [THREE.Vector3, THREE.Vector3, THREE.Vector3, number, number, number, number[]][] = [
      [f.x, f.z, f.y, w / 2, d / 2, h / 2, [1, -1]],
      [f.z, f.x, f.y, d / 2, w / 2, h / 2, [1, -1]],
      [f.y, f.x, f.z, h / 2, w / 2, d / 2, [1]],
    ];
    for (const [N, U, V, hn, hu, hv, signs] of sides) {
      for (const s of signs) {
        const base = this.n;
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
          this.pos.push(m.x + N.x * s * hn + U.x * i * hu + V.x * j * hv, m.y + N.y * s * hn + U.y * i * hu + V.y * j * hv, m.z + N.z * s * hn + U.z * i * hu + V.z * j * hv);
          this.nor.push(N.x * s, N.y * s, N.z * s);
          this.uv.push((i + 1) * hu, (j + 1) * hv);
          this.info.push(tone, lit, style, seed);
          this.n++;
        }
        this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    this.count++;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("info", new THREE.Float32BufferAttribute(this.info, 4));
    g.setIndex(this.idx);
    return g;
  }
}

/** A patch standing in the water at a spot on the map, turned by `yaw`. */
const at = (x: number, z: number, yaw = 0): Frame => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { o: new THREE.Vector3(x, WATER - 1, z), x: new THREE.Vector3(c, 0, -s), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(s, 0, c) };
};

function build() {
  const b = new Towers();
  const roll = dice(41);
  const end = curve.getPointAt(1);
  /* One avenue is left open through the whole island, on the line from the end of the rail to the sun, so the sun sets at the far end of a street. */
  const az = new THREE.Vector2(SUN.x, SUN.z).normalize();
  const street = (x: number, z: number) => {
    const dx = x - end.x;
    const dz = z - end.z;
    return dx * az.x + dz * az.y < 30 ? 1e9 : Math.abs(dx * az.y - dz * az.x);
  };

  /* What stands on a roof: a parapet, and then a tank on legs, a plant room, or a mast. */
  const roof = (f: Frame, y: number, w: number, d: number, tone: number) => {
    for (const s of [-1, 1]) {
      b.box(f, s * (w / 2 - 0.2), y + 0.5, 0, 0.4, 1, d, tone + 0.1, 0, 0, 0);
      b.box(f, 0, y + 0.5, s * (d / 2 - 0.2), w, 1, 0.4, tone + 0.1, 0, 0, 0);
    }
    const k = roll();
    if (k < 0.3) {
      const [x, z] = [(roll() - 0.5) * w * 0.4, (roll() - 0.5) * d * 0.4];
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.box(f, x + i * 1.1, y + 1.4, z + j * 1.1, 0.24, 2.8, 0.24, tone - 0.2, 0, 0, 0);
      b.box(f, x, y + 4.4, z, 3.2, 3.4, 3.2, tone + 0.25, 0, 0, 0);
      b.box(f, x, y + 6.4, z, 2.2, 0.7, 2.2, tone + 0.05, 0, 0, 0);
    } else if (k < 0.62) {
      b.box(f, (roll() - 0.5) * w * 0.3, y + 1.6, (roll() - 0.5) * d * 0.3, w * 0.4, 3.2, d * 0.36, tone - 0.1, 0, 0, 0);
      b.box(f, w * 0.28, y + 0.9, -d * 0.26, 1.6, 1.8, 1.6, tone + 0.15, 0, 0, 0);
    } else if (k < 0.8) {
      b.box(f, 0, y + 1.2, 0, w * 0.3, 2.4, d * 0.3, tone, 0, 0, 0);
      b.box(f, 0, y + 2.4 + w * 0.5, 0, 0.5, w, 0.5, tone - 0.2, 0, 0, 0);
    }
  };

  /* A tower. Some are one shaft, some step back as they rise and end in a spire, and some stand on a wide base. */
  const tower = (x: number, z: number, w: number, d: number, h: number) => {
    const f = at(x, z, (roll() - 0.5) * 0.06);
    const tone = roll() * 0.8;
    const lit = 0.05 + roll() * roll() * 0.4;
    const style = 1 + Math.floor(roll() * 3);
    const seed = roll();
    const kind = roll();
    if (kind < 0.42 || h < 34) {
      b.box(f, 0, h / 2, 0, w, h, d, tone, lit, style, seed);
      roof(f, h, w, d, tone);
      return;
    }
    if (kind < 0.76) {
      /* Setbacks: each tier narrower than the one under it. */
      let [y, tw, td] = [0, w, d];
      const tiers = 2 + Math.floor(roll() * 3);
      for (let i = 0; i < tiers; i++) {
        const th = (h * (i === 0 ? 0.5 : 0.5 / (tiers - 1))) * (0.9 + roll() * 0.2);
        b.box(f, 0, y + th / 2, 0, tw, th, td, tone, lit, style, seed);
        b.box(f, 0, y + th + 0.3, 0, tw + 0.5, 0.6, td + 0.5, tone + 0.15, 0, 0, 0);
        y += th;
        tw *= 0.7;
        td *= 0.7;
      }
      if (roll() < 0.6) {
        b.box(f, 0, y + 2, 0, tw * 0.8, 4, td * 0.8, tone + 0.1, 0, 0, 0);
        b.box(f, 0, y + 4 + h * 0.07, 0, 0.7, h * 0.14, 0.7, tone - 0.2, 0, 0, 0);
      } else roof(f, y, tw / 0.7, td / 0.7, tone);
      return;
    }
    /* A base that fills the lot, and a slimmer shaft on it, set to one side. */
    const base = 8 + roll() * 10;
    b.box(f, 0, base / 2, 0, w, base, d, tone + 0.1, lit * 1.5, 3, seed);
    b.box(f, 0, base + 0.3, 0, w + 0.6, 0.6, d + 0.6, tone + 0.2, 0, 0, 0);
    const [tw, td] = [w * (0.5 + roll() * 0.2), d * (0.5 + roll() * 0.2)];
    const [ox, oz] = [(roll() - 0.5) * (w - tw), (roll() - 0.5) * (d - td)];
    b.box(f, ox, base + (h - base) / 2, oz, tw, h - base, td, tone, lit, style, seed + 0.3);
    /* A crown: a lit band under a dark cap. */
    b.box(f, ox, h + 1, oz, tw + 0.6, 2, td + 0.6, tone + 0.3, 0.9, 3, seed);
    b.box(f, ox, h + 2.4, oz, tw * 0.6, 0.8, td * 0.6, tone - 0.2, 0, 0, 0);
  };

  /* Downtown: a grid of lots on an island past the end of the rail, tallest in the middle. */
  const PITCH = 25;
  for (let z = -610; z > -1080; z -= PITCH) {
    for (let x = -470; x < 470; x += PITCH) {
      if (street(x, z) < 44 || roll() < 0.08) continue;
      /* A cross street every fifth row is left wide. */
      if (Math.round(-z / PITCH) % 6 === 0) continue;
      const peak = Math.exp(-(((x - 30) / 230) ** 2 + ((z + 800) / 190) ** 2));
      const h = (22 + 150 * peak * (0.4 + 0.6 * roll())) * (roll() < 0.05 ? 1.35 : 1);
      tower(x + (roll() - 0.5) * 3, z + (roll() - 0.5) * 3, 13 + roll() * 6, 13 + roll() * 6, h);
    }
  }

  /* The two shores. The towers are low at the water and climb as the ground goes back, with a tall one here and there. */
  for (const side of [-1, 1]) {
    for (let z = 150; z > -600; z -= 27) {
      for (let off = 128; off < 460; off += 27) {
        const x = side * off + Math.sin(z / 90) * 10;
        if (street(x, z) < 44 || roll() < 0.16) continue;
        const back = (off - 128) / 332;
        const h = 26 + 70 * roll() * roll() + 60 * back * roll() + (roll() < 0.06 ? 70 : 0);
        tower(x + (roll() - 0.5) * 4, z + (roll() - 0.5) * 4, 14 + roll() * 7, 14 + roll() * 7, h);
      }
    }
  }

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
      if (street(x, z) < 50 || roll() < 0.12) continue;
      ruin(x, z, (roll() - 0.5) * 0.14, 0.05 + roll() * 0.2, 46 + roll() * 46);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = 120; z > -560; z -= 30) {
      if (roll() < 0.3) continue;
      const x = side * (104 + roll() * 8) + Math.sin(z / 90) * 10;
      ruin(x, z, -side * Math.PI / 2 + (roll() - 0.5) * 0.2, 0.05 + roll() * 0.2, 40 + roll() * 40);
    }
  }

  return { geometry: b.geometry(), boxes: b.count };
}

let made: ReturnType<typeof build> | null = null;
/** The city, built once. */
export const city = () => (made ??= build());
