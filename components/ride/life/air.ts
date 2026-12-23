import * as THREE from "three";
import { along, WATER } from "@/lib/ride";
import { Build, dice, FLAT, frame, mix, point, ramp, sub, tilt, type Frame } from "../kit";
import { CREAM, HOME, INK, rod, WARM, type Site } from "../parts";

/**
 * What is in the sky: a small airship, a seaplane, two hot air balloons, two kites,
 * and birds. All of it is slow, and far off or small.
 * These things fly over several levels, so they are made only of cream, ink and
 * mixes of the two, with warm white for lights. The air tints them for free.
 *
 * Every path is a closed loop walked at a steady speed. The haze decides where
 * things fly. The top of the picture is only about ten degrees up, and a thing that
 * low is all haze from about 80 units on. So what should be seen flies within 80 units of
 * the stop it flies for, and is a small one of its kind: an airship for a crew of two and
 * balloons for a basket of two. The one far thing, the seaplane, is seen as a dark shape on the sun.
 * Each path was laid out against the stop it is for, on a wide screen and on a phone,
 * so that it stays clear of the signs, the header and the scoreboard.
 */

const PALE = mix(CREAM, INK, 0.1);
const SAND = mix(CREAM, INK, 0.26);
const DUSK = mix(CREAM, INK, 0.5);
const SLATE = mix(CREAM, INK, 0.72);
const DARK = mix(CREAM, INK, 0.88);
const NIGHT = mix(CREAM, INK, 0.98);

type Spot = [x: number, y: number, z: number];
type Where = (t: number, to: THREE.Vector3) => void;

/** A closed path past some spots, walked at a steady speed for ever. `from` is how far round it starts, 0 to 1. The line through the spots is evened out first, so nothing ever swings round a corner. */
const loop = (spots: Spot[], speed: number, from = 0): Where => {
  const rough = new THREE.CatmullRomCurve3(spots.map((s) => new THREE.Vector3(...s)), true, "centripetal");
  rough.arcLengthDivisions = 600;
  const n = 160;
  let line = Array.from({ length: n }, (_, k) => rough.getPointAt(k / n));
  for (let pass = 0; pass < 3; pass++) {
    line = line.map((_, k) => {
      const mid = new THREE.Vector3();
      for (let j = -5; j <= 5; j++) mid.add(line[(k + j + n) % n]!);
      return mid.multiplyScalar(1 / 11);
    });
  }
  const path = new THREE.CatmullRomCurve3(line, true, "centripetal");
  path.arcLengthDivisions = 1600;
  const len = path.getLength();
  return (t, to) => void path.getPointAt((from + (t * speed) / len) % 1, to);
};

/** A slow drift round a small oval, rising and sinking a little. */
const drift = (x: number, y: number, z: number, rx: number, rz: number, lap: number, bob: number): Where => (t, to) => {
  const a = (t / lap) * Math.PI * 2;
  to.set(x + rx * Math.cos(a), y + bob * Math.sin(a * 3), z + rz * Math.sin(a));
};

/**
 * The way of a kite on its string. A mover turns to face the way it goes, so a
 * kite is built with its flyer's feet in the middle, and here the feet creep
 * forward by less than a hand's width while the way they point swings from side
 * to side. That swings the kite over the water at the end of its string. Then the
 * wind drops, the kite hangs still, and the feet creep back, too slowly for the
 * mover to turn round. The flyer and the kite are one shape, so nothing here moves
 * up or down, or the boots would leave the paving. `way` is where the string points: 0 is straight down the
 * rail, and more is to the right.
 */
const tether = (feet: THREE.Vector3, way: number, swing: number, blow: number, late: number): Where => {
  const pace = 0.00106;
  const n = 400;
  const steps = [new THREE.Vector3()];
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    /* Two swings of different length, so it does not look like clockwork. Both start and end in the middle, without a jerk. */
    const a = way + swing * Math.sin(Math.PI * u) * (0.8 * Math.sin(u * Math.PI * 4) + 0.3 * Math.sin(u * Math.PI * 10));
    steps.push(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)).multiplyScalar((pace * blow) / n).add(steps[k]!));
  }
  const end = steps[n]!;
  const calm = end.length() / 0.0009;
  return (t, to) => {
    const u = (t + late) % (blow + calm);
    if (u < blow) {
      const k = Math.min(n - 1, Math.floor((u / blow) * n));
      to.lerpVectors(steps[k]!, steps[k + 1]!, (u / blow) * n - k);
    } else to.copy(end).multiplyScalar(1 - (u - blow) / calm);
    to.add(feet);
  };
};

/** A short round thing made of `n` slabs through one middle, which gives it 2n sides. The patch has its y along the axis. */
const round = (b: Build, f: Frame, y: number, r: number, h: number, n: number, color: string) => {
  for (let k = 0; k < n; k++) b.box(sub(f, 0, 0, 0, (k * Math.PI) / n), 0, y, 0, r * 2, h, 2 * r * Math.tan(Math.PI / (2 * n)), color, FLAT);
};

/**
 * A smooth round skin: the hull of the airship, the cloth of a balloon. `line` is
 * its outline as pairs of height along the patch's y and radius, from the top
 * down. Every piece between two heights is `sides` flat panels, each tipped to
 * lie along the outline, so there are no steps. A panel is as wide as its narrow
 * end, so nothing sticks out past its neighbor, and thick enough that the seam
 * this leaves at its wide end is closed further in. `color` says what color the panel
 * in a row and on a side is, and whether it goes with the solid things or the lit ones.
 */
const shell = (f: Frame, line: [y: number, r: number][], sides: number, color: (row: number, side: number) => [Build, string]) => {
  for (let i = 0; i < line.length - 1; i++) {
    const [y1, r1] = line[i]!;
    const [y0, r0] = line[i + 1]!;
    const lean = Math.atan2(r1 - r0, y1 - y0);
    const thick = Math.max(0.4, Math.abs(r1 - r0) + 0.12);
    const w = 2 * Math.min(r0, r1) * Math.tan(Math.PI / sides);
    for (let k = 0; k < sides; k++) {
      const S = ramp(sub(f, 0, 0, 0, (k / sides) * Math.PI * 2), 0, (y0 + y1) / 2, (r0 + r1) / 2, lean);
      const [b, c] = color(i, k);
      b.box(S, 0, 0, -thick / 2, w, Math.hypot(r1 - r0, y1 - y0) + 0.1, thick, c, FLAT);
    }
  }
};

/**
 * The cloth of a balloon: strips from the crown to the mouth, like the hull above.
 * A balloon is so round that square panels leave a thin notch down every seam, so a
 * load tape lies over each seam and runs from the crown down to the mouth. Real
 * balloons have them in the same place: they carry the weight, not the cloth.
 */
const cloth = (solid: Build, line: [y: number, r: number][], sides: number, tape: string, color: (row: number, side: number) => [Build, string]) => {
  const half = Math.PI / sides;
  for (let i = 0; i < line.length - 1; i++) {
    const [y1, r1] = line[i]!;
    const [y0, r0] = line[i + 1]!;
    const long = Math.hypot(r1 - r0, y1 - y0);
    const lean = Math.atan2(r1 - r0, y1 - y0);
    const thick = Math.max(0.4, Math.abs(r1 - r0) + 0.12);
    for (let k = 0; k < sides; k++) {
      const [b, c] = color(i, k);
      const S = ramp(sub(HOME, 0, 0, 0, k * 2 * half), 0, (y0 + y1) / 2, (r0 + r1) / 2, lean);
      b.box(S, 0, 0, -thick / 2, (r0 + r1) * Math.tan(half), long + 0.04, thick, c, FLAT);
      const T = ramp(sub(HOME, 0, 0, 0, (k * 2 + 1) * half), 0, (y0 + y1) / 2, (r0 + r1) / 2 / Math.cos(half), lean);
      solid.box(T, 0, 0, -0.06, 0.07 * line[3]![1], long + 0.08, 0.24, tape, FLAT);
    }
  }
};

/**
 * A turning propeller, the way the eye sees it: a two-bladed one caught as a smear.
 * The dark piece is where the blades are now, and the paler ones behind it are where
 * they have just been, a quarter of a turn in all. The rest is open air, so it does not
 * hide what is behind it. Each piece lies a little behind the one before it.
 */
const whirl = (b: Build, f: Frame, x: number, y: number, z: number, r: number, way: number) => {
  for (let k = 0; k < 7; k++) b.box(tilt(f, x, y, z - k * 0.024, 0.4 + way * k * 0.2), 0, 0, 0, 2 * r, r * 0.2, 0.03, mix(SLATE, PALE, Math.min(1, k / 5)), FLAT);
};

/** A bar between two spots on a patch. */
const bar = (b: Build, f: Frame, p: Spot, q: Spot, t: number, color: string) => rod(b, point(f, ...p), point(f, ...q), t, color);

/** A build that makes everything smaller by one factor, round the middle of `HOME`. A thing is drawn at a handy size and then flown at its real one. */
class Small extends Build {
  constructor(private to: Build, private k: number) {
    super();
  }
  override box(f: Frame, cx: number, cy: number, cz: number, w: number, h: number, d: number, color: string, kind = FLAT, seed = 0) {
    const k = this.k;
    this.to.box({ ...f, o: f.o.clone().multiplyScalar(k) }, cx * k, cy * k, cz * k, w * k, h * k, d * k, color, kind, seed);
  }
}
const small = (k: number, build: (solid: Build, glow: Build) => void) => (solid: Build, glow: Build) => build(new Small(solid, k), new Small(glow, k));

/* ------------------------------------------------------------------ */

/** How fat the airship is at a place along it: s is 0 at the nose and 1 at the tail. A blunt nose, fattest a third of the way back, and a long fine tail. */
const LONG = 58;
const FAT = 6.4;
const girth = (s: number) => (s < 0.36 ? FAT * Math.sqrt(Math.max(0, 1 - ((0.36 - s) / 0.36) ** 2)) : FAT * (1 - ((s - 0.36) / 0.66) ** 2.1));
/** Where along the ship a share of its length is, nose first. */
const back = (s: number) => LONG * (0.42 - s);

function airship(solid: Build, glow: Build) {
  /* The hull has sixteen sides. Its panels are short where it curves in fast, and longer amidships. */
  const cuts = [0.003, 0.02, 0.055, 0.105, 0.175, 0.26, 0.36, 0.48, 0.59, 0.69, 0.78, 0.86, 0.93, 0.994];
  /* On this patch y points at the nose and z points down, so side 0 is the belly and sides 4 and 12 are the flanks. */
  const axis = ramp(HOME, 0, 0, 0, Math.PI / 2);
  /* The cloth is dark, so the ship is a clean shape on a bright sky. Its keel is lit from inside by three lamps, and a paler stripe runs down each flank. */
  shell(axis, cuts.map((s) => [back(s), girth(s)]), 16, (i, k) => {
    const up = Math.min(k, 16 - k);
    if (up === 4) return [solid, DARK];
    if (up > 0) return [solid, up > 4 ? NIGHT : INK];
    const pool = 0.5 - 0.5 * Math.cos((((cuts[i]! + cuts[i + 1]!) / 2 - 0.05) / 0.3) * Math.PI * 2);
    return [glow, mix(WARM, INK, 0.3 + 0.4 * (1 - pool))];
  });
  /** A spot on the skin: how far along, how far round from the top toward the right, and how far off the skin. */
  const skin = (s: number, a: number, off = 0): Spot => [Math.sin(a) * (girth(s) + off), Math.cos(a) * (girth(s) + off), back(s)];

  /* The frame under the cloth shows through it: eight girders from nose to tail along the seams, one on each edge of the stripes, and two rings. */
  for (const seam of [1.5, 3.5, 4.5, 6.5, 9.5, 11.5, 12.5, 14.5]) {
    const a = (seam / 8) * Math.PI;
    for (let i = 3; i < cuts.length - 1; i++) bar(solid, HOME, skin(cuts[i]!, a, 0.1), skin(cuts[i + 1]!, a, 0.1), 0.2, SLATE);
  }
  for (const s of [0.26, 0.59]) for (let k = 0; k < 16; k++) bar(solid, HOME, skin(s, ((k + 0.5) / 8) * Math.PI, 0.1), skin(s, ((k + 1.5) / 8) * Math.PI, 0.1), 0.2, SLATE);

  /* The nose: a cap, the cone that locks on a mooring mast, and battens that stop the wind pushing the nose in. */
  const tip = back(0);
  solid.box(HOME, 0, 0, tip + 0.1, 1.5, 1.5, 0.7, SLATE, FLAT);
  solid.box(HOME, 0, 0, tip + 0.7, 0.7, 0.7, 0.8, DARK, FLAT);
  solid.box(HOME, 0, 0, tip + 1.25, 0.3, 0.3, 0.5, SAND, FLAT);
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    bar(solid, HOME, skin(0.01, a, 0.3), skin(0.05, a, 0.42), 0.18, DUSK);
    bar(solid, HOME, skin(0.05, a, 0.42), skin(0.12, a, 0.24), 0.15, DUSK);
  }

  /* Four fins at the tail, stepping back as they rise, each with a dark hinged edge that steers. */
  for (let q = 0; q < 4; q++) {
    const F = tilt(HOME, 0, 0, 0, (q * Math.PI) / 2);
    const n = 6;
    for (let k = 0; k < n; k++) {
      const y = 1.5 + k * 1.22;
      const front = back(0.765 + k * 0.021);
      const rear = back(0.94 + k * 0.004);
      solid.box(F, 0, y + 0.61, (front + rear) / 2, 0.42 - k * 0.04, 1.23, front - rear, k === n - 1 ? SLATE : NIGHT, FLAT);
      if (k) solid.box(F, 0, y + 0.61, rear - 1.05 + k * 0.05, 0.26, 1.23, 1.8 - k * 0.1, INK, FLAT);
    }
    /* A slanting front edge covers the steps. */
    solid.box(ramp(F, 0, 5.16, (back(0.744) + back(0.87)) / 2, -Math.PI / 4), 0, 0, -0.46, 0.34, 10.3, 0.92, DARK, FLAT);
    for (const y of [3.4, 6.2]) solid.box(F, 0, y, back(0.945) - 0.1, 0.56, 0.22, 0.9, DARK, FLAT);
    /* Wires that brace the fin to the hull and to the fin beside it. */
    const G = tilt(HOME, 0, 0, 0, ((q + 1) * Math.PI) / 2);
    rod(solid, point(F, 0, 7.2, back(0.88)), point(G, 0, 7.2, back(0.88)), 0.07, DUSK);
    rod(solid, point(F, 0, 4.8, back(0.845)), point(G, 0, 4.8, back(0.845)), 0.07, DUSK);
    glow.box(F, 0, 8.95, back(0.93), 0.3, 0.3, 0.5, WARM, FLAT);
  }
  solid.box(HOME, 0, 0, back(1), 0.8, 0.8, 1.2, SLATE, FLAT);
  glow.box(HOME, 0, 0, back(1) - 0.75, 0.42, 0.42, 0.4, WARM, FLAT);

  /* The car. It hangs from a fairing under the fattest part of the hull. */
  const car = sub(HOME, 0, -FAT - 1.75, back(0.33));
  solid.box(car, 0, 1.75, -0.3, 2, 1.3, 13, DARK, FLAT);
  solid.box(car, 0, 1.18, 0, 2.9, 0.26, 15.2, NIGHT);
  solid.box(car, 0, 0.32, -0.2, 2.6, 1.5, 14, DARK);
  solid.box(car, 0, -0.62, -0.2, 2.9, 0.4, 14.6, SLATE);
  solid.box(car, 0, -0.95, -0.4, 2.2, 0.3, 13, NIGHT);
  solid.box(car, 0, -1.18, -0.5, 0.6, 0.24, 10, DARK, FLAT);
  /* The bow of the car: a slanted windshield in three panes over a rounded chin. */
  const bow = ramp(car, 0, 0.34, 7.05, -0.42);
  solid.box(bow, 0, 0, 0, 2.5, 1.6, 0.4, DARK, FLAT);
  for (const x of [-0.8, 0, 0.8]) glow.box(bow, x, 0.05, 0.2, 0.68, 1.15, 0.1, WARM, FLAT);
  solid.box(car, 0, -0.6, 7.3, 2.3, 0.5, 0.6, PALE, FLAT);
  solid.box(car, 0, 0.2, -7.4, 1.9, 1.2, 0.6, DUSK, FLAT);
  glow.box(car, 0, 0.35, -7.72, 1.1, 0.55, 0.08, WARM, FLAT);
  /* Lit windows down each side, with a door between them and posts that stand proud of the glass. */
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const z = 5.6 - k * 1.36;
      if (k === 6) {
        solid.box(car, s * 1.33, 0.18, z, 0.1, 1.5, 0.95, SLATE, FLAT);
        glow.box(car, s * 1.4, 0.5, z, 0.06, 0.5, 0.5, WARM, FLAT);
        solid.box(car, s * 1.6, -0.72, z, 0.5, 0.12, 1.1, DARK, FLAT);
        continue;
      }
      glow.box(car, s * 1.31, 0.4, z, 0.08, 0.74, 1.02, WARM, FLAT);
      solid.box(car, s * 1.36, 0.4, z + 0.68, 0.14, 1.1, 0.2, SLATE, FLAT);
    }
    solid.box(car, s * 1.37, -0.06, -0.2, 0.18, 0.14, 13.4, SLATE, FLAT);
    /* The four slanting stays that carry the car. */
    for (const z of [-5.4, 5.2]) bar(solid, car, [s * 1.3, 1.25, z], [s * 3.4, 3, z], 0.16, SLATE);
  }
  /* A landing wheel on a strut, and the lamp that lights the ground. */
  bar(solid, car, [0, -1, 2.6], [0, -2.15, 2.2], 0.24, SLATE);
  solid.box(car, 0, -2.35, 2.2, 0.32, 0.8, 0.5, DARK, FLAT);
  solid.box(car, 0, -2.35, 2.2, 0.3, 0.5, 0.8, DARK, FLAT);
  glow.box(car, 0, -1.2, 5.4, 0.5, 0.3, 0.5, WARM, FLAT);

  /* Four engines, two each side, held off the hull on struts. Each has a cowl, a tail cone and a propeller behind it. */
  for (const s of [-1, 1]) {
    for (const [z, y, x] of [[back(0.46), -5.6, 5.5], [back(0.62), -4.4, 5.7]] as const) {
      const E = ramp(HOME, s * x, y, z, Math.PI / 2);
      round(solid, E, 0, 0.95, 2.8, 4, DARK);
      round(solid, E, 1.65, 0.72, 0.6, 4, NIGHT);
      round(solid, E, -1.75, 0.62, 0.9, 2, NIGHT);
      const P = sub(HOME, s * x, y, z);
      solid.box(P, 0, 0, -2.5, 0.36, 0.36, 0.8, DARK, FLAT);
      whirl(solid, P, 0, 0, -2.66, 1.85, s);
      for (const e of [-0.8, 0.8]) {
        bar(solid, HOME, [s * x, y, z + e], [s * 3.2, y + 0.9, z + e], 0.2, SLATE);
        bar(solid, HOME, [s * x, y, z + e], [s * 4.1, y + 2.4, z + e], 0.2, SLATE);
      }
      glow.box(P, s * 1, 0, 0.6, 0.12, 0.3, 0.3, WARM, FLAT);
    }
  }

  /* Mooring lines trail from under the nose, blown back, each with a weight on the end. */
  for (const [x, z, l] of [[-1.7, 0.05, 6.5], [0, 0.03, 8.5], [1.7, 0.05, 6.5]] as const) {
    const y = -Math.sqrt(Math.max(0, girth(z) ** 2 - x * x)) + 0.1;
    const top = back(z);
    bar(solid, HOME, [x, y, top], [x * 1.15, y - l * 0.62, top - 1], 0.09, DUSK);
    bar(solid, HOME, [x * 1.15, y - l * 0.62, top - 1], [x * 1.2, y - l, top - 2.6], 0.09, DUSK);
    solid.box(HOME, x * 1.2, y - l - 0.15, top - 2.65, 0.26, 0.4, 0.26, SLATE, FLAT);
  }
  /* On top: two valves with their caps, a hatch, and a riding light. */
  for (const s of [0.3, 0.42, 0.56]) {
    solid.box(HOME, 0, girth(s) + 0.1, back(s), 1.1, 0.4, 1.1, SLATE, FLAT);
    solid.box(HOME, 0, girth(s) + 0.36, back(s), 0.7, 0.2, 0.7, DARK, FLAT);
  }
  glow.box(HOME, 0, FAT + 0.55, back(0.36), 0.34, 0.5, 0.34, WARM, FLAT);
  glow.box(HOME, 0, -FAT * 0.93, back(0.55), 0.4, 0.4, 0.4, WARM, FLAT);
}

/* ------------------------------------------------------------------ */

/** A hot air balloon. Its middle is the middle of the envelope. `gore` says which strips of cloth are which color. */
function balloon(solid: Build, glow: Build, r: number, gore: (row: number, side: number) => string, trim: string, seed: number) {
  /* The envelope: twelve strips, round over the top and drawn in to a mouth below. */
  const at = [0.975, 0.87, 0.65, 0.33, -0.08, -0.5, -0.88, -1.22];
  const wide = (y: number) => (y > 0 ? Math.sqrt(1 - y * y) : 0.24 + 0.76 * Math.cos((Math.min(1, -y / 1.24) * Math.PI) / 2) ** 0.9);
  /* The burner lights the cloth from inside, up to the waist. Above that it takes the light of the sky. */
  cloth(solid, at.map((y) => [y * r, wide(y) * r]), 12, trim, (i, k) => {
    const c = gore(i, k);
    const near = (i - 3) / 3;
    return i < 4 ? [solid, c] : [glow, c === CREAM ? mix(WARM, INK, 0.26 * (1 - near)) : mix(c, WARM, 0.06 + 0.34 * near)];
  });
  /* The crown is a round flap that lets the hot air out to come down. */
  round(solid, HOME, r * 0.975, r * 0.25, 0.3, 6, trim);
  /* The skirt round the mouth, lit from inside by the burner. */
  const mouth = -1.22 * r;
  round(solid, HOME, mouth - 0.28, r * 0.27, 0.5, 6, trim);
  round(glow, HOME, mouth - 0.6, r * 0.2, 0.12, 6, WARM);

  /* The basket: woven sides, a padded rim, corner posts, and a floor on runners. */
  const y = mouth - 5.1;
  const w = 1.9;
  const B = sub(HOME, 0, y, 0);
  for (let k = 0; k < 5; k++) solid.box(B, 0, 0.14 + k * 0.27, 0, w - (k % 2) * 0.08, 0.27, w * 0.82 - (k % 2) * 0.08, k % 2 ? DUSK : SAND, FLAT);
  solid.box(B, 0, 1.44, 0, w + 0.16, 0.2, w * 0.82 + 0.16, SLATE, FLAT);
  for (const s of [-1, 1]) solid.box(B, s * 0.55, -0.08, 0, 0.2, 0.18, w * 0.82 + 0.1, DARK, FLAT);
  /* The burner: a frame on four posts, two cans and a flame. */
  const fire = mouth - 1.75;
  solid.box(HOME, 0, fire - 0.35, 0, 1.3, 0.12, 0.16, DARK, FLAT);
  solid.box(HOME, 0, fire - 0.35, 0, 0.16, 0.13, 1.1, DARK, FLAT);
  for (const s of [-1, 1]) solid.box(HOME, s * 0.3, fire - 0.12, 0, 0.32, 0.4, 0.32, SLATE, FLAT);
  glow.box(HOME, 0, fire + 0.45, 0, 0.5, 0.8, 0.5, WARM, FLAT);
  glow.box(HOME, 0, fire + 1.05, 0, 0.26, 0.6, 0.26, WARM, FLAT);
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    const foot: Spot = [a * (w / 2 - 0.08), y + 1.5, c * (w * 0.41 - 0.08)];
    const frame: Spot = [a * 0.62, fire - 0.35, c * 0.5];
    bar(solid, HOME, foot, frame, 0.12, SLATE);
    /* The ropes go up from the frame to the skirt. Two leave each corner. */
    for (const e of [0.35, 1.2]) bar(solid, HOME, frame, [a * Math.cos(e) * r * 0.26, mouth - 0.4, c * Math.sin(e) * r * 0.26], 0.07, SLATE);
    solid.box(B, a * (w / 2 + 0.14), 0.85, c * 0.42, 0.24, 0.5, 0.26, DUSK, FLAT);
  }
  /* Two people looking out over the rim. */
  const d = dice(seed);
  for (const s of [-1, 1]) {
    const x = s * 0.42;
    const z = (d() - 0.5) * 0.7;
    solid.box(B, x, 1.75, z, 0.4, 0.75, 0.32, s < 0 ? SLATE : DUSK, FLAT);
    solid.box(B, x, 2.27, z, 0.26, 0.3, 0.26, CREAM, FLAT);
    solid.box(B, x, 2.46, z, 0.34, 0.12, 0.34, DARK, FLAT);
  }
  /* One line hangs from the basket. */
  bar(solid, HOME, [0.7, y, 0.5], [0.9, y - 3.4, 0.7], 0.06, DUSK);
}

/* ------------------------------------------------------------------ */

/** A small biplane on floats. Wings are cloth over ribs, held apart by posts and crossed wires. */
function seaplane(solid: Build, glow: Build) {
  /* The body, from the engine back to the tail. */
  const body: [number, number, number, number, string][] = [
    [4.5, 1.3, 1.35, 0.5, SLATE], [3.75, 1.5, 1.55, 1.1, DUSK], [2.4, 1.45, 1.6, 1.7, CREAM], [0.6, 1.4, 1.55, 2, CREAM],
    [-1.2, 1.2, 1.35, 1.7, CREAM], [-2.7, 0.95, 1.1, 1.4, PALE], [-4, 0.7, 0.85, 1.3, CREAM], [-5.2, 0.45, 0.6, 1.2, PALE],
  ];
  for (const [z, w, h, l, tone] of body) {
    solid.box(HOME, 0, 0, z, w, h, l, tone, FLAT);
    solid.box(HOME, 0, 0.02, z, w + 0.06, h * 0.22, l - 0.04, SLATE, FLAT);
  }
  for (let k = 0; k < 4; k++) solid.box(tilt(HOME, 0, 0, 4.2, (k * Math.PI) / 4), 0, 0, 0, 1.8, 0.28, 0.45, DARK, FLAT);
  /* The propeller and its hub. */
  solid.box(HOME, 0, 0, 4.95, 0.4, 0.4, 0.5, DARK, FLAT);
  whirl(solid, HOME, 0, 0, 5.16, 1.8, 1);
  /* Two open seats, each with a little windshield and someone in it. */
  for (const z of [1.1, -0.5]) {
    solid.box(HOME, 0, 0.78, z, 0.95, 0.12, 0.95, DARK, FLAT);
    solid.box(ramp(HOME, 0, 0.98, z + 0.55, 0.5), 0, 0, 0, 0.8, 0.4, 0.06, SAND, FLAT);
    solid.box(HOME, 0, 1.0, z - 0.05, 0.36, 0.42, 0.36, SLATE, FLAT);
  }
  /* The wings. The top one sits forward of the lower one and is a little longer. */
  const top = 2.35;
  const low = -0.5;
  for (const s of [-1, 1]) {
    for (const [y, span, z] of [[top, 6.9, 2.3], [low, 6.2, 1.75]] as const) {
      const W = tilt(HOME, 0, y, z, s * 0.035);
      solid.box(W, (s * span) / 2, 0, 0, span, 0.17, 1.75, y > 0 ? CREAM : PALE, FLAT);
      solid.box(W, (s * span) / 2, 0.02, 0.9, span, 0.24, 0.2, SAND, FLAT);
      solid.box(W, s * (span - 0.6), 0, 0, 0.7, 0.21, 1.8, SLATE, FLAT);
      solid.box(W, s * (span * 0.68), -0.01, -0.98, span * 0.5, 0.12, 0.3, DUSK, FLAT);
      glow.box(W, s * (span + 0.08), 0, 0.3, 0.18, 0.2, 0.36, WARM, FLAT);
    }
    for (const x of [2.6, 5.1]) {
      const dy = x * 0.035;
      for (const e of [-0.55, 0.55]) bar(solid, HOME, [s * x, low + dy, 1.75 + e], [s * x, top + dy, 2.3 + e], 0.12, SLATE);
    }
    /* Flying wires, crossed between the posts. */
    bar(solid, HOME, [s * 2.6, low + 0.1, 1.8], [s * 5.1, top + 0.15, 2.3], 0.05, DUSK);
    bar(solid, HOME, [s * 5.1, low + 0.15, 1.8], [s * 2.6, top + 0.1, 2.3], 0.05, DUSK);
    bar(solid, HOME, [s * 0.65, low + 0.1, 1.8], [s * 2.6, top + 0.1, 2.3], 0.05, DUSK);
    for (const z of [1.7, 2.9]) bar(solid, HOME, [s * 0.5, 0.7, z], [s * 0.75, top, z], 0.1, SLATE);
    /* A float each side, blunt at the front with its nose turned up, and a step in its keel. */
    const F = sub(HOME, s * 1.55, -2.35, 0.9);
    solid.box(F, 0, 0, 0.4, 0.78, 0.6, 5, CREAM, FLAT);
    solid.box(F, 0, 0.02, 0.4, 0.84, 0.14, 5.04, SLATE, FLAT);
    solid.box(ramp(F, 0, 0.12, 3.2, 0.32), 0, 0, 0, 0.7, 0.46, 1.1, PALE, FLAT);
    solid.box(F, 0, 0.1, -2.9, 0.6, 0.36, 1.7, PALE, FLAT);
    solid.box(F, 0, -0.38, 1.3, 0.34, 0.2, 2.8, DUSK, FLAT);
    solid.box(F, 0, 0, -3.85, 0.08, 0.6, 0.34, SLATE, FLAT);
    for (const z of [-1, 1.7]) {
      bar(solid, F, [0, 0.3, z], [-s * 0.95, 1.75, z - 0.1], 0.13, SLATE);
      bar(solid, F, [0, 0.3, z], [-s * 0.95, 1.75, z + (z > 0 ? -1.3 : 1.3)], 0.07, DUSK);
    }
    /* The tailplane and its hinged edge. */
    solid.box(HOME, s * 1.3, 0.22, -5, 2.4, 0.13, 1.1, CREAM, FLAT);
    solid.box(HOME, s * 1.3, 0.22, -5.75, 2.2, 0.1, 0.4, SLATE, FLAT);
  }
  for (const z of [-0.6, 2.6]) solid.box(HOME, 0, -2.3, z, 3.1, 0.12, 0.12, SLATE, FLAT);
  for (let k = 0; k < 4; k++) solid.box(HOME, 0, 0.55 + k * 0.42, -5.15 - k * 0.14, 0.14, 0.43, 1.3 - k * 0.2, k === 3 ? SLATE : CREAM, FLAT);
  solid.box(HOME, 0, 0.95, -6, 0.1, 1.5, 0.44, SLATE, FLAT);
  glow.box(HOME, 0, 0.3, -6.1, 0.2, 0.2, 0.24, WARM, FLAT);
}

/* ------------------------------------------------------------------ */

/** Where the wings of the birds in a bunch are, one after the other, from -1 right down to 1 straight up. No two neighbors match. */
const BEATS = [1, -0.75, 0.3, -1, 0.7, -0.2, 0.95, -0.5, 0.1];

/**
 * One bird: a plump body, a head, a fanned tail, and wings that are broad where they
 * leave the body. The outer half of a wing sweeps back to a point. With `beat` up, both
 * halves are raised. On the way down the inner half leads and the tip trails.
 * A flapping bird flies nose up, which also shows its spread wings to whoever looks from below.
 * `roll` is how far it leans into its turn. `reach` is how long the wings are, and a pigeon's are short.
 */
function bird(solid: Build, x: number, y: number, z: number, beat: number, roll: number, size: number, tone: string, dim: string, reach = 1) {
  const f = ramp(tilt(HOME, x, y, z, roll), 0, 0, 0, -0.38);
  const s = size;
  solid.box(ramp(f, 0, 0, 0, 0.08), 0, 0, 0.08 * s, 0.3 * s, 0.28 * s, 0.52 * s, tone, FLAT);
  solid.box(f, 0, 0, -0.26 * s, 0.2 * s, 0.19 * s, 0.3 * s, tone, FLAT);
  solid.box(f, 0, 0.09 * s, 0.43 * s, 0.18 * s, 0.19 * s, 0.24 * s, dim, FLAT);
  for (const e of [-1, 1]) {
    solid.box(sub(f, 0, 0.03 * s, -0.34 * s, -e * 0.24), 0, e * 0.012 * s, -0.2 * s, 0.2 * s, 0.04 * s, 0.42 * s, dim, FLAT);
    const In = tilt(f, e * 0.08 * s, 0.08 * s, 0.08 * s, e * (0.2 + beat * 0.72));
    solid.box(In, e * 0.28 * reach * s, 0, -0.02 * s, 0.6 * reach * s, 0.08 * s, 0.46 * s, tone, FLAT);
    const Out = sub(tilt(In, e * 0.54 * reach * s, 0, 0.06 * s, e * (beat > 0 ? 0.1 : 0.45) * beat), 0, 0, 0, e * 0.42);
    solid.box(Out, e * 0.36 * reach * s, 0, -0.03 * s, 0.76 * reach * s, 0.06 * s, 0.29 * s, dim, FLAT);
  }
}

/** Birds wheeling together: a loose bunch, each a little higher or lower than the next. `wide` is how far apart they keep. */
function bunch(solid: Build, n: number, size: number, tones: [string, string][], seed: number, wide = 1.45, reach = 1) {
  const r = dice(seed);
  for (let k = 0; k < n; k++) {
    /* Steps of the golden angle spread them evenly without rows. */
    const a = k * 2.4;
    const out = wide * size * Math.sqrt(k + 0.4);
    const [tone, dim] = tones[k % tones.length]!;
    bird(solid, Math.sin(a) * out, (((k * 5) % n) / n - 0.5) * 2.8 * size, Math.cos(a) * out, BEATS[k % BEATS.length]!, (r() - 0.5) * 0.9, size * (0.88 + r() * 0.24), tone, dim, reach);
  }
}

/** A gull, gliding on long bent wings with dark tips. */
function gull(solid: Build, x: number, y: number, z: number, s: number, roll: number) {
  const f = tilt(HOME, x, y, z, roll);
  solid.box(f, 0, 0, 0.04 * s, 0.24 * s, 0.24 * s, 0.86 * s, CREAM, FLAT);
  solid.box(f, 0, 0.07 * s, 0.56 * s, 0.19 * s, 0.19 * s, 0.26 * s, CREAM, FLAT);
  solid.box(f, 0, 0.04 * s, 0.77 * s, 0.07 * s, 0.07 * s, 0.2 * s, SLATE, FLAT);
  solid.box(f, 0, 0.03 * s, -0.56 * s, 0.32 * s, 0.05 * s, 0.42 * s, PALE, FLAT);
  for (const e of [-1, 1]) {
    /* The inner wing reaches forward to the wrist, and the outer one sweeps back from it. */
    const a = sub(tilt(f, e * 0.08 * s, 0.08 * s, 0.1 * s, e * 0.34), 0, 0, 0, -e * 0.2);
    solid.box(a, e * 0.42 * s, 0, 0, 0.88 * s, 0.055 * s, 0.34 * s, PALE, FLAT);
    const b = sub(tilt(a, e * 0.8 * s, 0, 0.03 * s, -e * 0.44), 0, 0, 0, e * 0.5);
    solid.box(b, e * 0.5 * s, 0, 0, 1.04 * s, 0.05 * s, 0.22 * s, PALE, FLAT);
    solid.box(b, e * 1.16 * s, 0, -0.02 * s, 0.4 * s, 0.045 * s, 0.14 * s, DARK, FLAT);
  }
}

/* ------------------------------------------------------------------ */

/** Someone flying a kite: feet on the ground at the middle, leaning back a little against the pull. Hands back where the string leaves the reel. */
function flyer(solid: Build, coat: string, hat: string): Spot {
  for (const s of [-1, 1]) {
    solid.box(HOME, s * 0.17, 0.28, 0.12 * s, 0.24, 1, 0.26, DARK, FLAT);
    bar(solid, HOME, [s * 0.36, 1.45, 0], [s * 0.12, 1.4, 0.62], 0.17, coat);
  }
  const lean = ramp(HOME, 0, 1.16, 0, -0.12);
  solid.box(lean, 0, 0, 0, 0.66, 0.9, 0.4, coat, FLAT);
  solid.box(lean, 0, -0.4, 0, 0.74, 0.24, 0.48, coat, FLAT);
  solid.box(lean, 0, 0.66, 0, 0.34, 0.38, 0.34, CREAM, FLAT);
  solid.box(lean, 0, 0.88, 0, 0.46, 0.16, 0.46, hat, FLAT);
  solid.box(HOME, 0, 1.4, 0.7, 0.42, 0.24, 0.24, SLATE, FLAT);
  return [0, 1.45, 0.8];
}

/** The string from the reel up to the kite. It sags a little, so it leaves the hand low and reaches the kite steeply. */
function string(solid: Build, hand: Spot, kite: Spot, sag: number) {
  const n = 9;
  const at = (k: number): Spot => {
    const u = k / n;
    const w = 4 * u * (1 - u) * sag;
    return [hand[0] + (kite[0] - hand[0]) * u, hand[1] + (kite[1] - hand[1]) * u - w, hand[2] + (kite[2] - hand[2]) * u];
  };
  for (let k = 0; k < n; k++) bar(solid, HOME, at(k), at(k + 1), 0.055, SAND);
}

/** A diamond kite with a long tail of bows. `high` and `far` are where it flies, from the feet of whoever holds it. */
function diamond(solid: Build, high: number, far: number) {
  string(solid, flyer(solid, DUSK, CREAM), [0, high - 0.6, far - 0.5], 3.4);
  const K = ramp(HOME, 0, high, far, 0.5);
  /* The cloth, in rows cut to the shape: widest above the middle. Each half is its own color, and they change over at the cross spar. */
  const [up, down, half] = [2.1, 4, 2];
  const n = 11;
  for (let k = 0; k < n; k++) {
    const y = -down + ((k + 0.5) * (up + down)) / n;
    const w = half * (y > 0 ? 1 - y / up : 1 + y / down);
    for (const s of [-1, 1]) solid.box(K, (s * w) / 2, y, 0, w, (up + down) / n + 0.01, 0.07, s > 0 === y > 0 ? CREAM : SLATE, FLAT);
  }
  /* The spars, and the cord round the edge. */
  bar(solid, K, [0, -down, -0.08], [0, up, -0.08], 0.13, DARK);
  bar(solid, K, [-half, 0, -0.1], [half, 0, -0.1], 0.13, DARK);
  for (const s of [-1, 1]) {
    bar(solid, K, [0, up, 0], [s * half, 0, 0], 0.15, SAND);
    bar(solid, K, [s * half, 0, 0], [0, -down, 0], 0.15, SAND);
    bar(solid, K, [0, s > 0 ? 1.2 : -1.6, -0.1], [0, -0.35, -1.1], 0.05, SAND);
  }
  /* The tail streams away downwind and wanders as it goes. */
  const tail = (k: number): Spot => [Math.sin(k * 0.75) * 0.16 * k, high - 3.5 - k * 0.72 + 0.03 * k * k, far - 2 + k * 0.62];
  for (let k = 0; k < 9; k++) {
    bar(solid, HOME, tail(k), tail(k + 1), 0.07, SAND);
    const [x, y, z] = tail(k + 1);
    for (const e of [-0.45, 0.45]) solid.box(tilt(HOME, x, y, z, e + k * 0.4), 0, 0, 0, 1, 0.2, 0.08, k % 2 ? CREAM : SLATE, FLAT);
  }
}

/** A box kite: four stout sticks with a band of cloth round each end, and crossed sticks that hold it square. */
function boxkite(solid: Build, high: number, far: number) {
  string(solid, flyer(solid, SAND, SLATE), [0, high - 1.5, far - 0.6], 2.6);
  const K = sub(ramp(HOME, 0, high, far, 0.62), 0, 0, 0, Math.PI / 4);
  const w = 2.2;
  for (const y of [-1.75, 1.75]) {
    for (let q = 0; q < 4; q++) {
      const S = sub(K, 0, y, 0, (q * Math.PI) / 2);
      solid.box(S, 0, 0, w / 2, w, 1.5, 0.06, q % 2 ? CREAM : SAND, FLAT);
      solid.box(S, 0, 0, w / 2 + 0.01, w + 0.02, 0.34, 0.08, SLATE, FLAT);
    }
    for (const s of [-1, 1]) bar(solid, K, [-w / 2, y, (-s * w) / 2], [w / 2, y, (s * w) / 2], 0.16, DARK);
  }
  for (const a of [-1, 1]) for (const c of [-1, 1]) solid.box(K, (a * w) / 2, 0, (c * w) / 2, 0.28, 5.5, 0.28, DARK, FLAT);
}

/* ------------------------------------------------------------------ */

export function air(site: Site) {
  /* The airship goes back and forth over the water ahead of the first stop, low enough that a phone shows all of it under its header. It is dark on the bright band of the sky there. The rail runs well below it. */
  site.mover(small(0.27, airship), loop([[-17, 21.7, -57], [-13, 21.7, -53], [-7, 21.7, -52], [-1, 21.7, -53], [3, 21.7, -57], [-1, 21.7, -61], [-7, 21.7, -62], [-13, 21.7, -61]], 0.8, 0.13));

  /* The seaplane circles past the end of the line. From the fifth and sixth stops it crosses the sun. From the last one it is above the picture. */
  site.mover(seaplane, loop([[-43, 36, -536], [-36, 35, -550], [-14, 35, -556], [8, 36, -550], [14, 37, -536], [4, 36, -522], [-18, 36, -518], [-37, 36, -522]], 6, 0.9));

  /* Two balloons, each low over the water to the left, where the sky is open. One is striped from crown to mouth and is for the Cinch stop. The other has a pattern that winds round it and is for Glacwell. */
  site.mover(small(0.7, (s, g) => balloon(s, g, 4.8, (_, k) => (k % 2 ? CREAM : SLATE), DUSK, 3)), drift(-31, 21.5, -131, 2, 2.5, 150, 0.5));
  site.mover(small(0.7, (s, g) => balloon(s, g, 4.8, (i, k) => ((k + i) % 4 === 0 ? SLATE : (k + i) % 4 === 1 ? DUSK : CREAM), SLATE, 8)), drift(-34, 16.5, -325, 2, 2.5, 140, 0.5));

  /* Birds. Each bunch is on a small round so it is nearly always in the picture at its stop. At the first stop they are dark on the bright band of sky, left of the airship. */
  site.mover((s) => bunch(s, 6, 0.8, [[INK, INK]], 11), loop([[-18.5, 20.9, -27], [-16.5, 21.1, -24], [-14.5, 21, -25], [-14.5, 20.8, -30], [-17, 20.8, -31]], 1.8, 0.1));
  /* Pigeons over the roofs of the street in Dumbo, pale against the steel of the bridge. */
  site.mover((s) => bunch(s, 7, 1, [[CREAM, CREAM], [CREAM, PALE]], 23, 1.4, 0.85), loop([[6.5, 17.6, -238], [9, 17.8, -234.5], [12, 17.6, -235], [12.5, 17.4, -239], [10, 17.4, -241.5], [7.5, 17.4, -241]], 2));
  /* Dark birds on the clear left half of the sun at the integrations stop: four, and larger, so they stand off the steel beside them. They go away from the eye and come back, so they keep off the pylon. */
  site.mover((s) => bunch(s, 4, 1, [[INK, INK]], 31, 0.6), loop([[-14, 11.8, -375], [-14.9, 12.2, -379], [-16.3, 13.1, -386], [-17.5, 13.9, -392], [-16.9, 13.9, -393], [-15.4, 13.1, -387], [-14.1, 12.2, -380]], 1.4));
  /* The same on the big sun at the last stop. */
  site.mover((s) => bunch(s, 7, 0.7, [[INK, INK]], 47), loop([[-9.5, 9.8, -508], [-6.5, 10.1, -506], [-4.5, 10.2, -510], [-6.5, 10.2, -515], [-9.5, 9.8, -514]], 1.8));

  /* Three gulls gliding over the lamps of the pier at MetaOrtho, in the gap between the houses. */
  site.mover(
    (s) => {
      gull(s, 0, 0, 1, 0.7, 0.12);
      gull(s, 1.9, 0.9, -1.6, 0.62, -0.2);
      gull(s, -1.6, -0.5, -2.2, 0.58, 0.3);
    },
    loop([[-3, 13.4, -157], [0.5, 13.7, -154.5], [3.5, 13.5, -158], [2.5, 13.2, -164], [-1.5, 13.2, -164]], 2),
  );

  /* Two kites, flown from the promenade by the last stop. Each flyer stands on its paving, between two lamps, on the far side of the bandstand, so both strings lead away from its dome and pass between the lamps. A boot reaches 0.22 below the middle of the person. */
  const prom = frame(along(6, 31), 55);
  prom.o.y = WATER + 3.42 + 0.22;
  site.mover((s) => diamond(s, 37, 44), tether(point(prom, -4.2, 0, 12.2), -0.7, 0.28, 40, 6));
  site.mover((s) => boxkite(s, 36, 38), tether(point(prom, -4.2, 0, 23.4), -0.4, 0.18, 34, 30));
}
