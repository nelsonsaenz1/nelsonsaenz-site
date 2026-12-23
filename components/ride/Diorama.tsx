"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { BufferGeometry, Color, DirectionalLight, Group, InstancedMesh, PerspectiveCamera, Vector3 } from "three";
import type { Block } from "./kit";
import { A } from "@/components/Link";
import "./diorama.css";

/**
 * One place from the ride, on its own, as a model on a table. It turns slowly,
 * and a visitor can take hold of it. The page part is at the bottom of this
 * file. The 3D part is loaded by `load`, and only when the stage is near the
 * screen, so a page that is never scrolled this far pays nothing for it.
 */

type Place = "cinch" | "metaortho" | "dumbo";

const PLACES: Record<Place, { stop: number; hash: string; name: string; shows: string }> = {
  cinch: { stop: 1, hash: "cinch", name: "The Cinch stop", shows: "a desk with two screens of code, a row of tall slabs of code, and a stone gate with a phone on it" },
  metaortho: { stop: 2, hash: "metaortho", name: "The MetaOrtho pier", shows: "a timber pier over water with 28 lamps along it and a small clinic at the end" },
  dumbo: { stop: 3, hash: "agents", name: "The agents street in Dumbo", shows: "a cobbled street between brick warehouses, an office at the end of it, and a bridge behind" },
};

/**
 * The numbers pinned to each model. Every one is already printed on the page the
 * model stands on, or on the ride's scoreboard (`cards` in `Ride.tsx`), and every
 * one is about a thing the place was built to show. `spots` finds the thing. A
 * pin whose thing cannot be found is left out. `span` is how many units of the
 * world fill the height of the frame once the pin is picked.
 */
type Pin = { id: string; n: string; words: string; span: number };
const PINS: Record<Place, Pin[]> = {
  cinch: [
    { id: "code", n: "290,000", words: "lines of code", span: 17 },
    { id: "tables", n: "63", words: "database tables", span: 7 },
    { id: "engineer", n: "1", words: "engineer", span: 8 },
    { id: "migrations", n: "123", words: "migrations", span: 11 },
    { id: "plan", n: "~10 ms", words: "to plan an outfit", span: 22 },
    { id: "ratings", n: "5.0", words: "first six ratings", span: 15 },
  ],
  metaortho: [
    { id: "biomarkers", n: "28", words: "biomarkers", span: 16 },
    { id: "systems", n: "6", words: "body systems", span: 13 },
    { id: "score", n: "1", words: "score, 0 to 100", span: 10 },
    { id: "tiers", n: "3", words: "risk tiers", span: 7 },
    { id: "physicians", n: "2", words: "physicians", span: 6.5 },
  ],
  dumbo: [
    { id: "setup", n: "Minutes", words: "project setup", span: 10 },
    { id: "agents", n: "4", words: "agents", span: 9 },
    { id: "skills", n: "4", words: "skills in production", span: 9 },
    { id: "clock", n: "24/7", words: "running", span: 8 },
  ],
};

/** The three parts of a pin on the page: its words, the dot on its spot, and the line between them. The scene moves them. */
type Mark = { label: HTMLElement | null; dot: HTMLElement | null; line: SVGLineElement | null };

/** Where the visitor's hand has put the model. The page writes it and the scene follows it. Angles are in radians. `pin` is the pin that was picked, or -1, `glide` is true while the model is on its way there, and `home` is how it stands when nothing is picked. */
type Hand = {
  yaw: number;
  pitch: number;
  zoom: number;
  spin: number;
  held: boolean;
  paused: boolean;
  over: boolean;
  rest: number;
  pin: number;
  glide: boolean;
  home: { pitch: number; zoom: number };
  marks: Mark[];
  wake: () => void;
};

const RAD = Math.PI / 180;
const LOW = 8 * RAD;
const HIGH = 55 * RAD;
const NEAREST = 3;
/** How fast it turns by itself: once round in about 70 seconds. */
const TURN = 0.09;
/** How far to each side of end on it swings on a tall stage. */
const SWING = 0.36;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

type Paint = (pen: CanvasRenderingContext2D, w: number, h: number) => Promise<void>;
const picture = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};
/** The page's pixel face, ready to draw with at a size. */
const face = async (size: number) => {
  const font = `500 ${size}px ${getComputedStyle(document.querySelector(".dio-cap") ?? document.body).fontFamily}`;
  await document.fonts.load(font);
  return font;
};
/** What is on each sign, the same as on the ride. See `signs.ts`. */
const SIGNS: Record<string, Paint> = {
  "cinch-tile": async (pen, w, h) => pen.drawImage(await picture("/cinch/icon.png"), 0, 0, w, h),
  appstore: async (pen, w, h) => {
    pen.font = await face(h * 0.72);
    pen.fillStyle = "#0b0a1c";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.letterSpacing = `${h * 0.07}px`;
    pen.fillText("APP STORE", w / 2, h * 0.54);
  },
  metaortho: async (pen, w, h) => {
    const logo = await picture("/logos/metaortho-navy.svg");
    pen.fillStyle = "#e9dcc0";
    pen.fillRect(0, 0, w, h);
    /* The mark is 658 wide and 367 high. */
    const wide = Math.min(w * 0.82, (h * 0.8 * 658) / 367);
    const tall = (wide * 367) / 658;
    pen.drawImage(logo, (w - wide) / 2, (h - tall) / 2, wide, tall);
  },
  officehours: async (pen, w, h) => {
    const logo = await picture("/logos/officehours.svg");
    pen.font = await face(h * 0.44);
    const back = pen.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    back.addColorStop(0, "#1c2470");
    back.addColorStop(0.78, "#0b0a1c");
    pen.fillStyle = back;
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = "#4d6dff";
    pen.lineWidth = h * 0.04;
    pen.strokeRect(h * 0.02, h * 0.02, w - h * 0.04, h - h * 0.04);
    pen.letterSpacing = `${h * 0.025}px`;
    pen.textBaseline = "middle";
    const text = "OFFICE HOURS";
    const tall = h * 0.64;
    const wide = tall * (logo.naturalWidth / logo.naturalHeight || 1);
    const gap = h * 0.2;
    const left = (w - wide - gap - pen.measureText(text).width) / 2;
    pen.drawImage(logo, left, (h - tall) / 2, wide, tall);
    pen.fillStyle = "#f4f1ff";
    pen.shadowColor = "#7f97ff";
    pen.shadowBlur = h * 0.12;
    pen.fillText(text, left + wide + gap, h * 0.52);
  },
};

type StageProps = { place: Place; hand: RefObject<Hand>; run: boolean; still: boolean; tall: boolean; onReady: () => void };

/** Brings in three.js and the world, and makes the component that draws a place with them. */
async function load() {
  const [THREE, { Canvas, useFrame, useThree }, ride, kit, state, { piece, WARM, CREAM }, parts, { cinch }, { dumbo }] = await Promise.all([
    import("three"),
    import("@react-three/fiber"),
    import("@/lib/ride"),
    import("./kit"),
    import("./state"),
    import("./world"),
    import("./parts"),
    import("./places/cinch"),
    import("./places/dumbo"),
  ]);
  const { along, bank, curve, R, stops, UP, WATER } = ride;
  const { hazed, palette, SEA, sky, SKY, surfaced, TONES } = state;
  const { mix } = kit;

  /* The same two materials the ride uses for its boxes. See `Places.tsx`. */
  const LIT = surfaced(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TONES }));
  const BRIGHT = surfaced(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), true);
  const LAMP = hazed(new THREE.MeshBasicMaterial({ color: WARM, toneMapped: false }));
  const RAIL = hazed(new THREE.MeshToonMaterial({ color: CREAM, gradientMap: TONES }));
  const FRAME = hazed(new THREE.MeshToonMaterial({ color: "#a8997c", gradientMap: TONES }));
  /* The same boxes upside down under the water, for the reflection. They are drawn only where the water is. */
  const LIT_UNDER = surfaced(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TONES }), false, true);
  const BRIGHT_UNDER = surfaced(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), true, true);
  for (const m of [LIT_UNDER, BRIGHT_UNDER]) Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });

  /** A color pushed part of the way from white to the pure hue of another. For tinting light. */
  const tint = (hex: string, k: number) => {
    const c = new THREE.Color(hex);
    return new THREE.Color(1, 1, 1).lerp(c.multiplyScalar(1 / Math.max(c.r, c.g, c.b)), k);
  };
  /** The light on each model. The lamp is warm, and the shade is the color of the level's sky, so a dark side is never plain gray. */
  const LIGHT: Record<Place, { sun: Color; shade: Color; strong: number; soft: number; deep: string }> = {
    cinch: { sun: tint(WARM, 0.25), shade: tint(stops[1]!.top, 0.32), strong: 2.6, soft: 2, deep: mix(stops[1]!.top, "#a03a38", 0.4) },
    metaortho: { sun: tint(WARM, 0.12), shade: tint(stops[2]!.horizon, 0.42), strong: 1.75, soft: 1.6, deep: mix(stops[2]!.top, stops[2]!.horizon, 0.4) },
    dumbo: { sun: tint(WARM, 0.2), shade: tint(stops[3]!.horizon, 0.2), strong: 2, soft: 1.7, deep: mix(stops[3]!.top, stops[3]!.horizon, 0.12) },
  };
  const GAUGE = 0.3;
  const DROP = Math.sqrt((R + 0.08) ** 2 - GAUGE ** 2);

  /** The block of ground the model is cut to, measured along the rail from the stop and out to each side of it. */
  type Cut = { o: Vector3; x: Vector3; z: Vector3; x0: number; x1: number; z0: number; z1: number; bare?: (across: number, along: number, y: number) => boolean; bodies?: Body[] };
  /** The body of a building: its middle, the size and direction of each side, and its color. */
  type Body = { mid: Vector3; sides: Vector3[]; color: string };

  /**
   * Cuts a mesh of boxes to a block of ground, the way a model is sawn off at
   * the edge of its board. A box that is all outside goes. A box that crosses
   * the edge is shortened along its longest side, so its end is closed.
   * Every box is 24 corners and 36 index entries, one after the other.
   */
  function saw(g: BufferGeometry, c: Cut) {
    const pos = g.getAttribute("position").array as Float32Array;
    const idx = g.getIndex()!.array;
    const col = g.getAttribute("color");
    const face = g.getAttribute("face").array;
    const keep: number[] = [];
    const planes = [
      [c.x, 1, c.x1],
      [c.x, -1, -c.x0],
      [c.z, 1, c.z1],
      [c.z, -1, -c.z0],
    ] as const;
    const past = (o: number, [n, s, d]: (typeof planes)[number]) => s * ((pos[o]! - c.o.x) * n.x + (pos[o + 1]! - c.o.y) * n.y + (pos[o + 2]! - c.o.z) * n.z) - d;
    for (let b = 0; b * 24 < pos.length / 3; b++) {
      const at = b * 72;
      /* The middle of the box. */
      const mid = [0, 1, 2].map((k) => {
        let sum = 0;
        for (let v = 0; v < 24; v++) sum += pos[at + v * 3 + k]!;
        return sum / 24;
      });
      const [mx, my, mz] = [mid[0]! - c.o.x, mid[1]! - c.o.y, mid[2]! - c.o.z];
      let gone = !!c.bare?.(mx * c.x.x + mz * c.x.z, mx * c.z.x + mz * c.z.z, my);
      if (gone) continue;
      /* A plain box over five units every way is the body of a building. Each corner carries the size of its face. */
      const big = Math.min(face[b * 96 + 2]!, face[b * 96 + 3]!, face[b * 96 + 34]!, face[b * 96 + 35]!) > 5;
      if (c.bodies && big && my + face[b * 96 + 3]! / 2 > 0) {
        const sides = [0, 1, 2].map((a) => new THREE.Vector3(...[0, 1, 2].map((k) => [4, 5, 6, 7].reduce((sum, v) => sum + pos[at + (a * 8 + v) * 3 + k]! / 4, -mid[k]!))));
        c.bodies.push({ mid: new THREE.Vector3(...mid), sides, color: `#${new THREE.Color(col.getX(b * 24), col.getY(b * 24), col.getZ(b * 24)).getHexString()}` });
      }
      for (const p of planes) {
        const d = Array.from({ length: 24 }, (_, v) => past(at + v * 3, p));
        const out = d.filter((q) => q > 0.001).length;
        if (!out) continue;
        if (out === 24) {
          gone = true;
          break;
        }
        /* The longest of the three half sides, from the middle of the box to the middle of a face. */
        let long = [0, 0, 0];
        let most = 0;
        for (let a = 0; a < 3; a++) {
          const side = [0, 1, 2].map((k) => {
            let sum = 0;
            for (let v = 0; v < 4; v++) sum += pos[at + (a * 8 + 4 + v) * 3 + k]!;
            return sum / 4 - mid[k]!;
          });
          const len = Math.hypot(...side);
          if (len > most) [most, long] = [len, side];
        }
        const slope = p[1] * (long[0]! * p[0].x + long[1]! * p[0].y + long[2]! * p[0].z);
        const middle = p[1] * (mx * p[0].x + my * p[0].y + mz * p[0].z) - p[2];
        /* A box that only leans over the edge is kept or dropped whole, by where its middle is. */
        if (Math.abs(slope) < most * 0.35) {
          if (middle > 0) {
            gone = true;
            break;
          }
          continue;
        }
        /* Hardly any of it would be left. A short bar goes sooner, or its stub would hang in the air. */
        if (Math.max(...d) > Math.abs(slope) * (most < 4 ? 1.2 : 1.85)) {
          gone = true;
          break;
        }
        const e = Math.sign(slope);
        for (let v = 0; v < 24; v++) {
          if (d[v]! <= 0) continue;
          const t = Math.min(2, d[v]! / Math.abs(slope)) * e;
          for (let k = 0; k < 3; k++) pos[at + v * 3 + k]! -= long[k]! * t;
        }
      }
      if (!gone) for (let k = 0; k < 36; k++) keep.push(idx[b * 36 + k]!);
    }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(keep), 1));
  }

  /** The stretch of the ride's rail that crosses the block: two rails, the ties, and the posts under them. The same steps as `Rail` in `Scene.tsx`, so everything lands where it does on the ride. */
  function track(c: Cut) {
    const n = 900;
    const fine = 8;
    const left: Vector3[] = [];
    const right: Vector3[] = [];
    const ties: InstanceType<typeof THREE.Matrix4>[] = [];
    const posts: InstanceType<typeof THREE.Matrix4>[] = [];
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const flat = new THREE.Vector3();
    const rel = new THREE.Vector3();
    const basis = new THREE.Matrix4();
    const one = new THREE.Vector3(1, 1, 1);
    let was = false;
    for (let j = 0; j <= n * fine; j++) {
      const u = j / (n * fine);
      const p = curve.getPointAt(u);
      const z = rel.subVectors(p, c.o).dot(c.z);
      const on = z > c.z0 + 0.02 && z < c.z1 - 0.02;
      const whole = j % fine === 0;
      /* The first and last fine step on the block end the rail right at its edge. */
      if (!on || (!whole && was && rel.add(curve.getTangentAt(u).multiplyScalar(0.08)).dot(c.z) < c.z1 - 0.02)) {
        was = on;
        continue;
      }
      was = true;
      const t = curve.getTangentAt(u);
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t).normalize();
      const lean = bank(u);
      flat.copy(side);
      side.multiplyScalar(Math.cos(lean)).addScaledVector(up, -Math.sin(lean));
      up.multiplyScalar(Math.cos(lean)).addScaledVector(flat, Math.sin(lean));
      const base = p.clone().addScaledVector(up, -DROP);
      left.push(base.clone().addScaledVector(side, -GAUGE));
      right.push(base.clone().addScaledVector(side, GAUGE));
      if (!whole) continue;
      const i = j / fine;
      if (i % 4 === 0) {
        basis.makeBasis(side, up, t.clone().negate());
        ties.push(new THREE.Matrix4().compose(base.clone().addScaledVector(up, -0.13), new THREE.Quaternion().setFromRotationMatrix(basis), one));
      }
      if (i % 36 === 18) {
        const h = base.y - WATER + 1;
        posts.push(new THREE.Matrix4().compose(new THREE.Vector3(base.x, base.y - h / 2 - 0.1, base.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
      }
    }
    const tube = (q: Vector3[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), q.length * 2, 0.09, 10);
    return { left: tube(left), right: tube(right), ties, posts };
  }

  /** The backs of the street's front row. On the ride nobody sees them, so they are plain. With the row behind them gone they show, so they get floors of windows like the fronts, and the office gets the outside of its side windows. */
  function backs(bodies: Body[], c: Cut, stop: number, office: Slab | null) {
    const solid = new kit.Build();
    const glow = new kit.Build();
    const level = stops[stop]!;
    const look = (wall: string) => ({ wall, pier: mix(wall, CREAM, 0.12), stone: mix(level.horizon, CREAM, 0.42), dark: mix(level.deep, level.top, 0.5), metal: mix(level.deep, "#0b0a1c", 0.45) });
    bodies.forEach((b, i) => {
      const up = b.sides.find((q) => Math.abs(q.y) > 0.9 * q.length());
      const flat = b.sides.filter((q) => q !== up).sort((m, n) => Math.abs(n.clone().normalize().dot(c.x)) - Math.abs(m.clone().normalize().dot(c.x)));
      const [out, long] = [flat[0]!.clone(), flat[1]!];
      if (!up) return;
      if (out.dot(b.mid.clone().sub(c.o)) < 0) out.negate();
      const floors = Math.max(1, Math.round((up.length() * 2 - 3.4) / 2.7));
      const z = out.clone().normalize().negate();
      const F = { o: b.mid.clone().add(out).setY(b.mid.y + up.length() - 3.4 - floors * 2.7), x: new THREE.Vector3(-z.z, 0, z.x), y: UP.clone(), z };
      parts.facade(solid, glow, F, long.length() * 2, { bays: 4, floors, rate: 0.4, seed: 211 + i * 13, doors: ["gate", "wall", "door", "wall"], accent: level.accent }, look(b.color));
    });
    if (office) {
      const F = { o: office.mid, x: office.x, y: UP.clone(), z: office.z };
      for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) parts.pane(solid, glow, kit.sub(F, s * (office.w - 0.2), -5.9, z, s * -parts.HALF), 2.3, 3.2, true, 40 + z, look(level.top), true);
    }
    return { solid: solid.geometry(), glow: glow.geometry() };
  }

  /* ---------- Finding things in a place by what they are ---------- */

  type Box = { mid: Vector3; size: [number, number, number]; g: BufferGeometry; b: number };
  /** Every box of a mesh, with its size. Each corner carries the size of its face, so nothing has to be measured. */
  function boxes(g: BufferGeometry): Box[] {
    const pos = g.getAttribute("position").array;
    const face = g.getAttribute("face").array;
    return Array.from({ length: pos.length / 72 }, (_, b) => {
      const mid = new THREE.Vector3();
      /* Two corners across from each other on opposite faces: the average of the first face and the second. */
      for (let v = 0; v < 8; v++) mid.set(mid.x + pos[(b * 24 + v) * 3]! / 8, mid.y + pos[(b * 24 + v) * 3 + 1]! / 8, mid.z + pos[(b * 24 + v) * 3 + 2]! / 8);
      return { mid, size: [face[(b * 24 + 8) * 4 + 2]!, face[b * 96 + 3]!, face[b * 96 + 2]!], g, b };
    });
  }
  /** From the middle of a box to the middle of one of its sides. */
  function reachOf({ g, b, mid }: Box, a: number) {
    const pos = g.getAttribute("position");
    const to = new THREE.Vector3();
    for (let v = 4; v < 8; v++) {
      const i = b * 24 + a * 8 + v;
      to.x += pos.getX(i) / 4;
      to.y += pos.getY(i) / 4;
      to.z += pos.getZ(i) / 4;
    }
    return to.sub(mid);
  }
  const middleOf = (list: { mid: Vector3 }[]) => list.reduce((sum, q) => sum.add(q.mid), new THREE.Vector3()).divideScalar(list.length);
  const spread = (list: Box[]) => {
    const m = middleOf(list);
    return Math.max(...list.map((q) => q.mid.distanceTo(m)));
  };
  /**
   * The things a place holds a certain number of: boxes of one size, exactly `n`
   * of them. If more than one size fits, the ones that stand closest together.
   * This is how the 63 drawers are found wherever the cabinet stands, and if
   * somebody builds 62, the pin that says 63 goes away.
   */
  function counted(list: Box[], n: number, like: (size: [number, number, number]) => boolean = () => true): Box[] | null {
    const sizes = new Map<string, Box[]>();
    for (const q of list) {
      if (!like(q.size)) continue;
      const key = q.size.map((v) => v.toFixed(3)).join();
      const same = sizes.get(key);
      if (same) same.push(q);
      else sizes.set(key, [q]);
    }
    const fits = [...sizes.values()].filter((q) => q.length === n).map((q) => ({ q, r: spread(q) }));
    fits.sort((a, b) => a.r - b.r);
    return fits[0]?.q ?? null;
  }

  /** The roof of the one room that can be opened: the middle of the slab, its two directions, and half its size each way. */
  type Slab = { mid: Vector3; x: Vector3; z: Vector3; w: number; d: number };
  function roofOf(list: Box[], least: number, most: number, by: Vector3 | undefined): Slab | null {
    if (!by) return null;
    /* Flat slabs of the right size close to something that is known to belong to the building, and the highest of those. */
    const flat = list.filter(({ size: [w, h, d], mid }) => h < 0.6 && Math.min(w, d) > least && Math.max(w, d) < most && Math.hypot(mid.x - by.x, mid.z - by.z) < most / 1.5);
    const top = flat.sort((a, b) => b.mid.y - a.mid.y)[0];
    if (!top) return null;
    return { mid: top.mid.clone(), x: reachOf(top, 0).normalize(), z: reachOf(top, 2).normalize(), w: top.size[0] / 2, d: top.size[2] / 2 };
  }
  /** Whether a box comes away with the roof: what lies on it, and what hangs from it inside the walls, down to `under` below it. */
  const lidded = (r: Slab, under: number) => (q: Box) => {
    const rel = q.mid.clone().sub(r.mid);
    const [x, z] = [Math.abs(rel.dot(r.x)), Math.abs(rel.dot(r.z))];
    /* A thing that stands on the roof may reach out past its edge, as the gauge does. */
    if (rel.y > 0 && rel.y < 6 && x < r.w + 1 && z < r.d + 0.6) return true;
    if (x > r.w + 0.3 || z > r.d + 0.3 || rel.y > 6) return false;
    const low = rel.y - Math.abs(reachOf(q, 0).y) - Math.abs(reachOf(q, 1).y) - Math.abs(reachOf(q, 2).y);
    return low > -0.4 || (x < r.w - 1.2 && z < r.d - 1.2 && low > -under);
  };

  /** The clinic's two glass walls and the posts that carry its roof, with what hangs between them. They go up with the roof, so nothing stands between the visitor and the room. The floor they stood on stays. */
  const glazing = (r: Slab, ground: number) => (q: Box) => {
    const rel = q.mid.clone().sub(r.mid);
    const [x, y, z] = [rel.dot(r.x), q.mid.y - ground, rel.dot(r.z)];
    const [w, h, d] = q.size;
    if (rel.y > 0 || Math.abs(x) > r.w || Math.abs(z) > r.d) return false;
    /* The strings of bulbs, and the iron shoe under each post. */
    if (x < -3.3 && (y > 2.2 || (x > -3.9 && y > 0.05 && y < 0.15 && w === d && w < 0.26))) return true;
    if (y < 0.23) return false;
    /* A curtain, and the rods it hangs from. */
    const tall = Math.abs(reachOf(q, 1).y);
    if (Math.abs(x) < r.w - 1.05 && Math.abs(z) < r.d - 1.35 && ((tall > 0.95 && y + tall > 2.4 && y - tall > 0.3) || (tall > 0.4 && y - tall > 2.3))) return true;
    if (h > 3 && (z < -4.4 || x < -3.3)) return true;
    return (Math.abs(z + 4) < 0.25 && Math.abs(x) < 3.2) || (Math.abs(x + 2.8) < 0.25 && Math.abs(z) < 4.2);
  };

  /** A place on the model that a pin points at, and the side it is best seen from. `room` is set when it is inside the room with the roof that lifts. The dot stands `rise` units over that place and `px` page pixels over that, so it never covers what it points at. `sign` names the sign it points at, if it is one. */
  type Spot = { at: Vector3; face: Vector3; pitch: number; rise?: number; px?: number; sign?: string; room?: boolean };
  /** Finds what each pin points at. Everything here is looked up in what the place built, so it stays right when a place is moved about. */
  function spots(place: Place, p: ReturnType<typeof piece>, solid: Box[], glow: Box[], planes: Parameters<typeof dumbo>[2], roof: Slab | null, z: Vector3, x: Vector3): Record<string, Spot | undefined> {
    const back = z.clone().negate();
    /* The boxes that stand under the roof that lifts. */
    const inside = (list: Box[]) => list.filter((q) => {
      if (!roof) return false;
      const rel = q.mid.clone().sub(roof.mid);
      return Math.abs(rel.dot(roof.x)) < roof.w && Math.abs(rel.dot(roof.z)) < roof.d && rel.y < 0;
    });
    const spot = (at: Vector3 | undefined | null, up = 0, out = 0.3, pitch = 0.35, face = back): Spot | undefined => at ? { at: at.clone().addScaledVector(UP, up).addScaledVector(face, out), face, pitch } : undefined;
    /* Which way a flat thing looks. All of them were built to be read by somebody coming down the rail. */
    const front = (q: Box) => {
      const n = reachOf(q, 2).setY(0).normalize();
      return n.dot(back) < 0 ? n.negate() : n;
    };
    const facing = (q: Vector3) => {
      const n = q.clone().setY(0).normalize();
      return n.dot(back) < 0 ? n.negate() : n;
    };
    /* The view is of the middle of the sign. The dot is over its top edge, so it never covers a word or a logo. */
    const sign = (id: string, pitch: number): Spot | undefined => {
      const q = planes[id];
      const s = q && spot(q.at, 0, 0.3, pitch, facing(new THREE.Vector3().crossVectors(q.x, q.y)));
      return s && { ...s, rise: q.h / 2, px: 15, sign: id };
    };
    if (place === "cinch") {
      /* The sheets the code is drawn on. Six corners each, and each corner carries the size of its sheet. */
      const pos = p.screens.getAttribute("position");
      const size = p.screens.getAttribute("color");
      const sheets = Array.from({ length: pos.count / 6 }, (_, i) => {
        const mid = new THREE.Vector3(pos.getX(i * 6) + pos.getX(i * 6 + 2), pos.getY(i * 6) + pos.getY(i * 6 + 2), pos.getZ(i * 6) + pos.getZ(i * 6 + 2)).multiplyScalar(0.5);
        return { mid, w: size.getY(i * 6), h: size.getZ(i * 6) };
      });
      const slabs = sheets.filter((q) => q.h > 3);
      const desk = sheets.filter((q) => q.h <= 3);
      /* One from the middle of the row on the left, whose code faces the way the model is first seen from. */
      const row = middleOf(slabs).dot(x);
      const first = slabs.length === 29 ? slabs.filter((q) => q.mid.dot(x) < row).toSorted((a, b) => a.mid.dot(z) - b.mid.dot(z))[6] : undefined;
      const drawers = counted(solid, 63);
      const lights = counted(glow, 123)?.toSorted((a, b) => a.mid.dot(z) - b.mid.dot(z));
      return {
        /* The dot is over the top of its slab, or from end on the slab in front would hide it. */
        code: first && { ...spot(first.mid, first.h * 0.3, 0.4, 0.3)!, rise: first.h * 0.2 + 0.7 },
        tables: drawers ? spot(middleOf(drawers), 0.4, 0.5, 0.3, front(drawers[0]!)) : undefined,
        engineer: desk.length ? spot(middleOf(desk), 0.35, 0.3, 0.45) : undefined,
        migrations: spot(lights?.[14]?.mid, 0.1, 0, 0.6),
        plan: sign("cinch-tile", 0.16),
        ratings: sign("appstore", 0.2),
      };
    }
    if (place === "metaortho") {
      const all = p.lamps.toSorted((a, b) => a.u - b.u);
      /* The lamps stand in sections, with a longer step where a new one begins. A pair of stone markers stands in the middle of each longer step. */
      const steps = all.slice(1).map((l, i) => l.u - all[i]!.u);
      const usual = steps.toSorted((a, b) => a - b)[Math.floor(steps.length / 2)] ?? 0;
      const breaks = steps.flatMap((s, i) => (s > usual * 1.8 ? [i] : []));
      const k = breaks[2];
      let marker: Vector3 | null = null;
      if (breaks.length === 5 && k !== undefined) {
        const a = all[k]!;
        const u = (a.u + all[k + 1]!.u) / 2;
        const f = kit.frame(u);
        const out = Math.abs(a.at.clone().sub(curve.getPointAt(a.u)).dot(kit.frame(a.u).x));
        marker = kit.point(f, out, 0, 0).setY(a.at.y);
      }
      const band = counted(glow, 30);
      /* The third of the band that ends at the top score. */
      const right = band && kit.frame(along(2, 50)).x;
      const top = band && right && band.toSorted((a, b) => b.mid.dot(right) - a.mid.dot(right)).slice(0, 5);
      const seats = counted(inside(solid), 2, ([w, h, d]) => w > 0.55 && w < 0.85 && d > 0.55 && d < 0.8 && h > 0.08 && h < 0.24);
      return {
        biomarkers: all.length === 28 ? spot(all[7]?.at, 0.2, 0, 0.4) : undefined,
        systems: spot(marker, 0.1, 0, 0.4),
        score: band ? { ...spot(middleOf(band), -0.2, 0.4, 0.22, front(band[0]!))!, rise: 1.75, px: 10 } : undefined,
        tiers: top ? spot(middleOf(top), 0, 0.3, 0.22, front(top[0]!)) : undefined,
        physicians: seats ? { ...spot(middleOf(seats), 0.4, 0, 0.55, front(seats[0]!))!, rise: 1.1, px: 8, room: true } : undefined,
      };
    }
    /* In the office: two lit eyes on each of four robots, four squares in a row on a board, and the marks round a clock. */
    const eyes = counted(inside(glow), 8, ([w, h, d]) => w < 0.12 && h < 0.12 && d < 0.05);
    const four = counted(inside(glow), 4, ([w, h, d]) => w > 0.2 && w < 0.4 && Math.abs(w - h) < 0.01 && d < 0.05);
    const marks = counted(inside(solid), 20, ([w, h, d]) => w < 0.04 && h < 0.08 && d < 0.04);
    return {
      setup: sign("officehours", 0.4),
      agents: eyes ? { ...spot(middleOf(eyes), 0.2, 0, 0.85)!, room: true } : undefined,
      skills: four ? { ...spot(middleOf(four), 0.4, 0.2, 0.7)!, room: true } : undefined,
      clock: marks ? { ...spot(middleOf(marks), 0, 0.2, 0.7)!, rise: 0.5, px: 15, room: true } : undefined,
    };
  }

  /** A builder that builds nothing. A place run with it only says where its signs lie. */
  class Blank extends kit.Build {
    override box() {}
    override pile() {}
  }

  /** Where the signs lie on a place, and what is on each. `piece` does not hand these over, and a sign with nothing on it looks unfinished. */
  function signs(place: Place) {
    const none = new Blank();
    const planes: Parameters<typeof dumbo>[2] = {};
    if (place === "cinch") cinch(none, none, new kit.Sheets(), planes);
    if (place === "dumbo") dumbo(none, none, planes);
    const list = Object.entries(planes).flatMap(([id, q]) => {
      const paint = SIGNS[id];
      if (!paint) return [];
      const basis = new THREE.Matrix4().makeBasis(q.x, q.y, new THREE.Vector3().crossVectors(q.x, q.y));
      return [{ id, paint, w: q.w, h: q.h, at: q.at, x: q.x, y: q.y, turn: new THREE.Quaternion().setFromRotationMatrix(basis), lid: false }];
    });
    return { list, planes };
  }

  /** The boxes of a builder added to the end of a mesh of boxes. */
  function join(g: BufferGeometry, more: BufferGeometry) {
    const n = g.getAttribute("position").count;
    for (const name of Object.keys(g.attributes)) {
      const [a, b] = [g.getAttribute(name), more.getAttribute(name)];
      const all = new (a.array.constructor as new (n: number) => Float32Array)(a.array.length + b.array.length);
      all.set(a.array);
      all.set(b.array, a.array.length);
      g.setAttribute(name, new THREE.BufferAttribute(all, a.itemSize, a.normalized));
    }
    const idx = [g.getIndex()!.array, more.getIndex()!.array] as const;
    const all = new Uint32Array(idx[0].length + idx[1].length);
    all.set(idx[0]);
    idx[1].forEach((v, i) => (all[idx[0].length + i] = v + n));
    g.setIndex(new THREE.BufferAttribute(all, 1));
  }

  /** The MetaOrtho mark, on a board that stands on the clinic's roof beside the gauge. On the ride it is on a board beside the rail, which is not part of the pier. */
  function nameboard(p: ReturnType<typeof piece>, r: Slab): ReturnType<typeof signs>["list"][number] {
    const c = stops[2]!;
    const [solid, glow] = [new kit.Build(), new kit.Build()];
    const [timber, iron] = [mix(c.top, c.horizon, 0.5), mix(c.deep, "#0b0a1c", 0.4)];
    const F = kit.sub({ o: r.mid, x: r.x, y: UP.clone(), z: r.z }, 1.55, 0, 3.45);
    const [w, h, mid] = [3.9, 2.3, 1.85];
    solid.box(F, 0, mid, 0, w, h, 0.12, iron, kit.FLAT);
    for (const s of [-1, 1]) {
      solid.box(F, 0, mid + s * (h / 2 + 0.05), 0, w + 0.24, 0.12, 0.24, timber);
      solid.box(F, s * (w / 2 + 0.05), mid, 0, 0.12, h, 0.24, timber);
      solid.box(F, s * 1.4, mid / 2 + 0.5, 0.18, 0.16, mid + 0.9, 0.16, timber);
      solid.box(F, s * 1.4, 0.11, 0.18, 0.34, 0.1, 0.34, iron, kit.FLAT);
      parts.rod(solid, kit.point(F, s * 1.4, 2.4, 0.24), kit.point(F, s * 1.4, 0.1, 1.5), 0.09, iron);
      solid.box(F, s * 1.4, 0.11, 1.5, 0.3, 0.1, 0.3, iron, kit.FLAT);
    }
    for (const y of [1.2, 2.5]) solid.box(F, 0, y, 0.12, w - 0.3, 0.1, 0.1, iron, kit.FLAT);
    /* Three lamps on arms over the top edge. */
    for (const x of [-1.3, 0, 1.3]) {
      parts.rod(solid, kit.point(F, x, mid + h / 2 + 0.08, 0.05), kit.point(F, x, mid + h / 2 + 0.34, -0.42), 0.05, iron);
      solid.box(F, x, mid + h / 2 + 0.33, -0.46, 0.3, 0.07, 0.2, iron, kit.FLAT);
      glow.box(F, x, mid + h / 2 + 0.28, -0.46, 0.22, 0.05, 0.13, WARM, kit.FLAT);
    }
    join(p.solid, solid.geometry());
    join(p.glow, glow.geometry());
    const basis = new THREE.Matrix4().makeBasis(F.x, F.y, new THREE.Vector3().crossVectors(F.x, F.y));
    return { id: "metaortho", paint: SIGNS.metaortho!, w, h, at: kit.point(F, 0, mid, -0.08), x: F.x, y: F.y, turn: new THREE.Quaternion().setFromRotationMatrix(basis), lid: true };
  }

  /** One sign, painted once at a size that stays sharp when the model is close. The marks are the real files, drawn as they are. */
  function Sign({ s, onPaint }: { s: ReturnType<typeof signs>["list"][number]; onPaint: () => void }) {
    const [map, setMap] = useState<InstanceType<typeof THREE.CanvasTexture> | null>(null);
    useEffect(() => {
      let live = true;
      let made: InstanceType<typeof THREE.CanvasTexture> | null = null;
      const el = document.createElement("canvas");
      el.width = Math.round(s.w * 128);
      el.height = Math.round(s.h * 128);
      const pen = el.getContext("2d");
      if (!pen) return;
      s.paint(pen, el.width, el.height).then(
        () => {
          if (!live) return;
          made = new THREE.CanvasTexture(el);
          made.colorSpace = THREE.SRGBColorSpace;
          made.anisotropy = 8;
          setMap(made);
          onPaint();
        },
        () => {},
      );
      return () => {
        live = false;
        made?.dispose();
      };
    }, [s, onPaint]);
    if (!map) return null;
    return (
      <mesh position={s.at} quaternion={s.turn}>
        <planeGeometry args={[s.w, s.h]} />
        <meshBasicMaterial map={map} transparent toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    );
  }

  /** How far the water is brought up. The places stand so high on their stilts and sea walls that those would be most of the model. In the scene it is the place that is let down, so the water stays at the height the ride's own shaders know. */
  const RISE: Record<Place, number> = { cinch: 10.5, metaortho: 10, dumbo: 4.5 };

  /** How deep the block of water is, and how thick the board under it. */
  const DEEP = 2.4;
  const BOARD = 1.3;
  const LIP = 0.9;

  function make(place: Place) {
    const { stop } = PLACES[place];
    const p = piece(place);
    const sea = WATER + RISE[place];
    /* Looked up before anything is cut, while the place is whole. */
    let whole = { solid: boxes(p.solid), glow: boxes(p.glow) };
    const { list, planes } = signs(place);
    /* The office is the building with the Office Hours sign on it, and the clinic is the one with the round gauge. */
    const gauge = place === "metaortho" ? counted(whole.glow, 30) : null;
    const roof = place === "dumbo" ? roofOf(whole.solid, 12, 30, planes.officehours?.at) : gauge ? roofOf(whole.solid, 7, 11, middleOf(gauge)) : null;
    if (place === "metaortho" && roof) {
      list.push(nameboard(p, roof));
      whole = { solid: boxes(p.solid), glow: boxes(p.glow) };
      /* The two lit walls of the clinic are made for a rider who passes them at a distance. Seen whole from above they would be the brightest thing here, so they are turned down. */
      const [ink, dim, c] = [p.glow.getAttribute("color"), new THREE.Color(stops[2]!.horizon), new THREE.Color()];
      for (const q of whole.glow) {
        const [, n, m] = [...q.size].sort((a, b) => a - b);
        if (n! * m! < 9) continue;
        for (let v = q.b * 24; v < q.b * 24 + 24; v++) {
          c.fromBufferAttribute(ink, v).lerp(dim, 0.62);
          ink.setXYZ(v, c.r, c.g, c.b);
        }
      }
    }
    /* Anything that pokes out through the face of a sign is set back behind it, as the top stone of the office's arch does. */
    for (const s of list) {
      const n = new THREE.Vector3().crossVectors(s.x, s.y);
      const pos = p.solid.getAttribute("position").array as Float32Array;
      for (const q of whole.solid) {
        const rel = q.mid.clone().sub(s.at);
        const reach = (d: Vector3) => [0, 1, 2].reduce((sum, a) => sum + Math.abs(reachOf(q, a).dot(d)), 0);
        if (rel.length() > s.w || Math.abs(rel.dot(s.x)) > s.w * 0.45) continue;
        const out = rel.dot(n) + reach(n);
        if (out < 0.005 || out > 0.6 || rel.dot(n) - reach(n) > 0 || Math.abs(rel.dot(s.y)) - reach(s.y) > s.h * 0.44) continue;
        for (let v = q.b * 72; v < q.b * 72 + 72; v++) pos[v]! -= (out + 0.22) * n.getComponent(v % 3);
      }
    }
    /* The rail bends, so the block lies along the straight line from one end of the place to the other. */
    const f = kit.frame(along(stop, 0));
    f.z.subVectors(curve.getPointAt(along(stop, place === "dumbo" ? 44 : 58)), curve.getPointAt(along(stop, place === "dumbo" ? -8 : 4))).setY(0).normalize();
    f.x.set(-f.z.z, 0, f.z.x);
    const o = curve.getPointAt(along(stop, 0));
    const cut: Cut = { o, x: f.x, z: f.z, x0: 0, x1: 0, z0: -3, z1: 3 };
    /* The street keeps its front row on each side, the office, and the tower of the bridge. The taller row a block back would hide them, so it is left off. Both rows follow the rail, so they are told apart by how far out from the rail they stand. */
    if (place === "dumbo") {
      const [z0, z1] = [-14, 64.5];
      const bend = Array.from({ length: 100 }, (_, i) => {
        const q = curve.getPointAt(along(stop, z0 - 2 + (i / 99) * (z1 - z0 + 6))).sub(o);
        return { across: q.dot(f.x), down: q.dot(f.z) };
      });
      const rail = (down: number) => (bend.find((q) => q.down >= down) ?? bend[99]!).across;
      const sway = bend.map((q) => q.across);
      Object.assign(cut, { x0: Math.min(...sway) - 16, x1: Math.max(...sway) + 16, z0, z1 });
      cut.bare = (across, down, y) => Math.abs(across - rail(down)) > 15.2 && down < 42 && y > -2.5;
      cut.bodies = [];
    }
    else {
      const a = p.solid.getAttribute("position").array;
      for (let i = 0; i < a.length; i += 3) {
        const [x, y, z] = [a[i]! - o.x, a[i + 1]!, a[i + 2]! - o.z];
        if (y < sea + 0.4) continue;
        const across = x * f.x.x + z * f.x.z;
        const down = x * f.z.x + z * f.z.z;
        cut.x0 = Math.min(cut.x0, across);
        cut.x1 = Math.max(cut.x1, across);
        cut.z0 = Math.min(cut.z0, down);
        cut.z1 = Math.max(cut.z1, down);
      }
      cut.z0 -= 1.5;
      cut.z1 += 1.5;
    }
    const found = spots(place, p, whole.solid, whole.glow, planes, roof, f.z, f.x);
    /* The roof that lifts is its own mesh: the same corners, with its own share of the boxes. */
    /* The clinic stands on one wide pad. Heights in the room are taken from its foot. */
    const pad = roof && place === "metaortho" ? whole.solid.filter((q) => q.size[1] < 0.2 && q.size[0] > 6 && q.size[2] > 8 && q.mid.y < roof.mid.y - 3 && q.mid.distanceTo(roof.mid) < 6).sort((a, b) => a.mid.y - b.mid.y)[0] : undefined;
    const ground = pad ? pad.mid.y - 0.07 : (roof?.mid.y ?? 0) - 3.73;
    const hung = place === "dumbo" ? 4.1 : (roof?.mid.y ?? 0) - ground - 2.34;
    const lifts = roof && ((q: Box) => lidded(roof, hung)(q) || (place === "metaortho" && glazing(roof, ground)(q)));
    const loose = lifts ? { solid: whole.solid.map(lifts), glow: whole.glow.map(lifts) } : null;
    saw(p.solid, cut);
    const bodies = cut.bodies ?? [];
    cut.bodies = undefined;
    saw(p.glow, cut);
    const more = bodies.length ? backs(bodies, cut, stop, roof) : null;
    const part = (g: BufferGeometry, off?: boolean[]) => {
      const idx = g.getIndex()!.array;
      const [stay, go]: [number[], number[]] = [[], []];
      for (let i = 0; i < idx.length; i++) (off?.[Math.floor(idx[i]! / 24)] ? go : stay).push(idx[i]!);
      const lid = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) lid.setAttribute(name, g.getAttribute(name));
      lid.setIndex(new THREE.BufferAttribute(new Uint32Array(go), 1));
      if (go.length) g.setIndex(new THREE.BufferAttribute(new Uint32Array(stay), 1));
      return lid;
    };

    /* The points that stick out furthest, one for each of many directions. The camera is set back just far enough to hold these, so it never has to look at every corner. */
    /* A strip of water shows all the way round what is cut. */
    const w = cut.x1 - cut.x0 + 3;
    const d = cut.z1 - cut.z0 + (place === "dumbo" ? 1.6 : 0);
    /* From here on, heights are as the scene has them, with the place let down so its water is at `WATER`. */
    const down = RISE[place];
    const middle = o.clone().addScaledVector(f.x, (cut.x0 + cut.x1) / 2).addScaledVector(f.z, (cut.z0 + cut.z1) / 2).setY(WATER);
    const rim: Vector3[] = [];
    const pos = p.solid.getAttribute("position").array;
    const idx = p.solid.getIndex()!.array;
    for (const tip of [0, 0.35, 0.7, 1.1, 1.5]) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const [dx, dy, dz] = [Math.cos(a) * Math.cos(tip), Math.sin(tip), Math.sin(a) * Math.cos(tip)];
        let best = -Infinity;
        let at = 0;
        for (let i = 0; i < idx.length; i += 6) {
          for (const e of [0, 1, 2, 4]) {
            const v = idx[i + e]! * 3;
            const s = pos[v]! * dx + pos[v + 1]! * dy + pos[v + 2]! * dz;
            if (s > best) [best, at] = [s, v];
          }
        }
        rim.push(new THREE.Vector3(pos[at]!, Math.max(WATER, pos[at + 1]! - down), pos[at + 2]!));
      }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [0, -DEEP - BOARD]) rim.push(middle.clone().addScaledVector(f.x, a * (w / 2 + LIP)).addScaledVector(f.z, b * (d / 2 + LIP)).setY(WATER + y));
    const reach = Math.max(...rim.map((q) => q.distanceTo(middle)));

    /* Turns a box so its sides lie along the block's. */
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.x, UP, f.z.clone().negate()));

    /* The boxes big enough to hide a pin, and to push its words up out of the way. */
    const kept = new Set<number>();
    for (let i = 0; i < idx.length; i += 36) kept.add(Math.floor(idx[i]! / 24));
    type Wall = Block & { lid: boolean };
    const walls: Wall[] = [];
    /** A box as it stands in the scene. The saw may have shortened it, so its middle and sides are taken again. */
    const block = (q: Box, lid: boolean): Wall => {
      const at = q.g.getAttribute("position").array;
      const c = new THREE.Vector3();
      for (let v = 0; v < 8; v++) for (let k = 0; k < 3; k++) c.setComponent(k, c.getComponent(k) + at[(q.b * 24 + v) * 3 + k]! / 8);
      const axes = [0, 1, 2].map((a) => reachOf({ ...q, mid: c }, a));
      const half = axes.map((a, i) => a.length() || q.size[i]! / 2);
      c.y -= down;
      return { c, axes: axes.map((a) => a.normalize()), half, reach: Math.hypot(...half), lid };
    };
    for (const q of whole.solid) {
      if (!kept.has(q.b) || [...q.size].sort((a, b) => a - b)[1]! < 1.1) continue;
      const w = block(q, !!loose?.solid[q.b]);
      if (w.c.y + w.half[1]! >= WATER) walls.push(w);
    }

    /* The signs as they lie in the scene, and for each one everything in front of it, down to a wire. The view of a sign is chosen so none of that crosses it. */
    const faces = list.map((s) => {
      const n = new THREE.Vector3().crossVectors(s.x, s.y);
      const at = s.at.clone().setY(s.at.y - down);
      const front = whole.solid.filter((q) => {
        const rel = q.mid.clone().sub(s.at);
        const far = rel.dot(n);
        return kept.has(q.b) && far > 0.2 && far < 60 && Math.abs(rel.dot(s.x)) < 6 + far && rel.y > -s.h * 2;
      });
      const points = Array.from({ length: 45 }, (_, i) => at.clone().addScaledVector(n, 0.12).addScaledVector(s.x, (((i % 9) - 4) / 9) * s.w).addScaledVector(s.y, ((Math.floor(i / 9) - 2) / 5) * s.h));
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at.clone().addScaledVector(s.x, (a! * s.w) / 2).addScaledVector(s.y, (b! * s.h) / 2));
      return { id: s.id, points, corners, front: front.map((q) => {
        const w = block(q, false);
        /* A wire is counted a little thicker than it is, or it would slip between the points that are looked at. */
        return { ...w, half: w.half.map((x) => Math.max(x, 0.13)), reach: w.reach + 0.2 };
      }) };
    });

    /* The top of the model over each square of ground two units on a side, so the words can keep above it. */
    const tops = new Map<string, { at: Vector3; lid: boolean }>();
    for (const q of whole.solid) {
      if (!kept.has(q.b)) continue;
      const half = [0, 1, 2].map((a) => reachOf(q, a));
      const high = Math.abs(half[0]!.y) + Math.abs(half[1]!.y) + Math.abs(half[2]!.y);
      const off = !!loose?.solid[q.b];
      const [n, k] = [0, 2].map((a) => Math.min(20, Math.ceil(half[a]!.length())));
      for (let i = 0; i <= n!; i++) for (let j = 0; j <= k!; j++) {
        const c = q.mid.clone().addScaledVector(half[0]!, (i / n!) * 2 - 1).addScaledVector(half[2]!, (j / k!) * 2 - 1);
        c.y = q.mid.y + high - down;
        const rel = c.clone().sub(middle);
        if (c.y < WATER || Math.abs(rel.dot(f.x)) > w / 2 || Math.abs(rel.dot(f.z)) > d / 2) continue;
        const key = `${Math.round(c.x / 2)},${Math.round(c.z / 2)},${off}`;
        const was = tops.get(key);
        if (!was || was.at.y < c.y) tops.set(key, { at: c, lid: off });
      }
    }

    /* A soft ring of light round every lit thing: where it is, how big, and its color. */
    const [at, big, ink]: [number[], number[], number[]] = [[], [], []];
    const lights = new Set<number>();
    const lit = p.glow.getIndex()!.array;
    for (let i = 0; i < lit.length; i += 36) lights.add(Math.floor(lit[i]! / 24));
    const col = p.glow.getAttribute("color");
    for (const q of whole.glow) {
      if (!lights.has(q.b) || loose?.glow[q.b]) continue;
      const [, n, m] = [...q.size].sort((a, b) => a - b);
      const size = Math.sqrt(n! * m!);
      const c = [0, 1, 2].map((k) => col.getComponent(q.b * 24, k));
      const bright = c[0]! * 0.3 + c[1]! * 0.6 + c[2]! * 0.1;
      if (size < 0.07 || bright < 0.35 || q.mid.y < sea) continue;
      at.push(q.mid.x, q.mid.y, q.mid.z);
      big.push(Math.min(7, 0.7 + size * 2.6));
      /* A wide lit wall is seen for itself and needs no ring. */
      const k = bright * Math.min(1, 0.35 + size * 0.5) * (size > 2.4 ? 0.12 : place === "metaortho" ? 0.7 : 1);
      ink.push(...c.map((v) => v * k));
    }
    for (const l of p.lamps) {
      at.push(l.at.x, l.at.y, l.at.z);
      big.push(3.4);
      ink.push(1, 0.78, 0.4);
    }
    const halo = new THREE.BufferGeometry();
    halo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    halo.setAttribute("big", new THREE.Float32BufferAttribute(big, 1));
    halo.setAttribute("ink", new THREE.Float32BufferAttribute(ink, 3));

    const lid = { solid: part(p.solid, loose?.solid), glow: part(p.glow, loose?.glow) };
    /* Where each pin's spot is, in the order of the pins. One in the closed room waits on the roof over it. */
    const pins = PINS[place].map(({ id, span }) => {
      const q = found[id];
      if (!q || (q.room && !roof)) return null;
      const spot = q.at.clone();
      spot.y -= down;
      /* One that stands on the roof goes away with it. */
      const rel = roof ? q.at.clone().sub(roof.mid) : null;
      const rides = !!roof && !!rel && !q.room && rel.y > 0 && Math.abs(rel.dot(roof.x)) < roof.w + 0.6 && Math.abs(rel.dot(roof.z)) < roof.d + 0.6;
      const rise = q.rise ?? 0;
      return { at: spot, rise, px: q.px ?? 0, sign: faces.find((s) => s.id === q.sign), rides, face: q.face, pitch: q.pitch, room: !!q.room, span, over: q.room && roof ? roof.mid.y - down + 0.5 - spot.y - rise : 0 };
    });
    /* What moves in the scene without React: how far the place has come up out of the water, and how far the roof is lifted. */
    const now = { grown: 0, lift: 0 };
    return { ...p, more, lid, halo, pins, walls, faces, now, down, place, signs: list, stop, f, w, d, middle, rim, reach, turn, tops: [...tops.values()], ball: curve.getPointAt(along(stop, 0)), rail: track(cut) };
  }
  type Model = ReturnType<typeof make>;
  /* Kept, so coming back to a page does not build its place again. */
  const made: Partial<Record<Place, Model>> = {};

  /** Lines of code on the Cinch screens, moving up one line a second. The same drawing as `Screens` in `Places.tsx`. */
  function Screens({ geometry }: { geometry: BufferGeometry }) {
    const uniforms = useMemo(() => {
      const c = stops[1]!;
      return { uA: { value: new THREE.Color(mix(c.accent, WARM, 0.5)) }, uB: { value: new THREE.Color(c.horizon) }, uC: { value: new THREE.Color(mix(c.top, c.horizon, 0.4)) }, uBack: { value: new THREE.Color(mix(c.deep, "#000000", 0.3)) }, uTime: sky.uTime };
    }, []);
    return (
      <mesh geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          side={THREE.DoubleSide}
          uniforms={uniforms}
          vertexShader={`
            attribute vec3 color;
            varying vec2 vUv; varying vec3 vMark;
            void main() { vUv = uv; vMark = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`
            uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uBack; uniform float uTime;
            varying vec2 vUv; varying vec3 vMark;
            float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
            void main() {
              /* The slabs are read from far off here, so their type is bigger than on the ride. */
              float cw = vMark.z > 3.0 ? vMark.y / 15.0 : vMark.y / 26.0;
              float rows = floor(vMark.z / (cw * 2.0));
              float cols = floor(vMark.y / cw);
              float y = (1.0 - vUv.y) * rows;
              float line = floor(y) + floor(uTime) + vMark.x * 40.0;
              float col = floor(vUv.x * cols);
              float indent = 2.0 + floor(hash(line) * 4.0) * 2.0;
              float len = 6.0 + floor(hash(line + 0.5) * 26.0);
              float wide = 3.0 + floor(hash(line + 0.2) * 4.0);
              float word = floor((col - indent) / wide);
              float on = step(indent, col) * step(col, indent + len) * step(col, cols - 3.0)
                * step(0.3, fract(y)) * step(fract(y), 0.72)
                * step(0.5, mod(col - indent, wide)) * step(0.16, hash(line * 3.1 + word)) * step(0.14, hash(line + 0.7));
              on = mix(on, vMark.z > 3.0 ? 0.62 : 0.3, smoothstep(0.4, 1.3, max(fwidth(y), fwidth(vUv.x * cols))));
              float afar = smoothstep(0.4, 1.3, max(fwidth(y), fwidth(vUv.x * cols)));
              vec3 ink = hash(line) < 0.2 ? uC : (hash(line * 1.7 + word) < 0.3 ? uB : uA);
              gl_FragColor = vec4(mix(uBack, mix(ink, uA, afar), on), 1.0);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
    );
  }

  /** The block of water the place stands in, on its board. Its top is the ride's own water, a mirror of the level's sky, with the model's shadow laid over it. Nothing else is drawn where the water is but the reflection. */
  function Base({ m }: { m: Model }) {
    const c = stops[m.stop]!;
    const mats = useMemo(() => {
      const water = new THREE.ShaderMaterial({
        uniforms: sky,
        vertexShader: "varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
        fragmentShader: `varying vec3 vAt; ${SKY} ${SEA}
          void main() {
            vec3 c = sea(vAt, gl_FragCoord.xy);
            /* Low swells in two flat tones, and short dashes of light that blink. */
            float swell = sin(vAt.z * 0.9 + sin(vAt.x * 0.35 + uTime * 0.3) * 1.6 + uTime * 0.5) + sin(vAt.x * 0.5 - vAt.z * 0.4 - uTime * 0.35);
            c *= 0.94 + 0.16 * smoothstep(0.75, 0.85, swell);
            vec2 g = vAt.xz * vec2(0.5, 1.7);
            float h = fract(sin(dot(floor(g), vec2(12.9898, 78.233))) * 43758.5453);
            vec2 q = abs(fract(g) - 0.5);
            c = mix(c, uGlow, 0.7 * step(0.955, h) * step(0.45, fract(h * 37.0 + uTime * 0.2)) * step(q.x, 0.42) * step(q.y, 0.13));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
        depthWrite: false,
        stencilWrite: true,
        stencilRef: 1,
        stencilZPass: THREE.ReplaceStencilOp,
      });
      const shadow = new THREE.ShadowMaterial({ color: mix(c.deep, "#000000", 0.4), opacity: 0.42 });
      const dry = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc };
      const toon = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: TONES, ...dry });
      return { water, shadow, side: toon(mix(c.deep, c.top, 0.8)), board: toon(mix(c.horizon, CREAM, 0.45)), edge: new THREE.MeshBasicMaterial({ color: c.accent, toneMapped: false, ...dry }) };
    }, [c]);
    const at = (y: number) => m.middle.clone().setY(WATER + y);
    const flat = useMemo(() => m.turn.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)), [m]);
    return (
      <>
        <mesh position={at(0)} quaternion={flat} material={mats.water} renderOrder={-3}>
          <planeGeometry args={[m.w, m.d]} />
        </mesh>
        <mesh position={at(0.01)} quaternion={flat} material={mats.shadow} receiveShadow>
          <planeGeometry args={[m.w, m.d]} />
        </mesh>
        <mesh position={at(-DEEP / 2 - 0.02)} quaternion={m.turn} material={mats.side} receiveShadow>
          <boxGeometry args={[m.w, DEEP, m.d]} />
        </mesh>
        {/* The line of light where the water meets the edge of the block. */}
        <mesh position={at(-0.09)} quaternion={m.turn} material={mats.edge}>
          <boxGeometry args={[m.w + 0.06, 0.13, m.d + 0.06]} />
        </mesh>
        <mesh position={at(-DEEP - BOARD / 2)} quaternion={m.turn} material={mats.board} receiveShadow>
          <boxGeometry args={[m.w + LIP * 2, BOARD, m.d + LIP * 2]} />
        </mesh>
      </>
    );
  }

  /** The light round every lamp, window and sign, laid over the picture so it only ever adds. Each is a soft disc brought a little toward the eye, so the wall it hangs on does not cut it in half. */
  function Halo({ m }: { m: Model }) {
    const material = useMemo(
      () =>
        new THREE.ShaderMaterial({
          uniforms: { uPx: { value: 900 }, uOn: { value: 0 } },
          vertexShader: `
            attribute float big; attribute vec3 ink; uniform float uPx; varying vec3 vInk;
            void main() {
              vec4 p = modelViewMatrix * vec4(position, 1.0);
              p.xyz *= 1.0 - (0.5 + big * 0.2) / length(p.xyz);
              vInk = ink;
              gl_Position = projectionMatrix * p;
              gl_PointSize = big * uPx * projectionMatrix[1][1] * 0.5 / -p.z;
            }`,
          fragmentShader: `
            uniform float uOn; varying vec3 vInk;
            void main() {
              float d = 1.0 - min(1.0, length(gl_PointCoord - 0.5) * 2.0);
              gl_FragColor = vec4(vInk * d * d * (0.3 + 0.4 * d) * uOn, 0.0);
            }`,
          depthWrite: false,
          transparent: true,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
        }),
      [],
    );
    useFrame(({ gl }) => {
      material.uniforms.uPx!.value = gl.domElement.height;
      material.uniforms.uOn!.value = clamp(m.now.grown * 2 - 1, 0, 1) * (1 - 0.65 * m.now.lift);
    });
    return <points geometry={m.halo} material={material} frustumCulled={false} renderOrder={5} />;
  }

  /** The roof that comes off, in both the model and its reflection. */
  function Lid({ m, under, children }: { m: Model; under?: boolean; children?: ReactNode }) {
    const ref = useRef<Group>(null);
    useFrame(() => {
      if (!ref.current) return;
      const t = m.now.lift;
      ref.current.position.y = 34 * t * t;
      ref.current.visible = t < 0.97;
    });
    return (
      <group ref={ref}>
        <mesh geometry={m.lid.solid} material={under ? LIT_UNDER : LIT} castShadow={!under} receiveShadow={!under} frustumCulled={false} renderOrder={under ? -2 : 0} />
        <mesh geometry={m.lid.glow} material={under ? BRIGHT_UNDER : BRIGHT} frustumCulled={false} renderOrder={under ? -2 : 0} />
        {children}
      </group>
    );
  }

  /** Copies of one shape, each with its own place. */
  function Many({ at, size, material, cast = true }: { at: InstanceType<typeof THREE.Matrix4>[]; size: [number, number, number]; material: InstanceType<typeof THREE.Material>; cast?: boolean }) {
    const ref = useRef<InstancedMesh>(null);
    useLayoutEffect(() => {
      at.forEach((q, i) => ref.current?.setMatrixAt(i, q));
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    }, [at]);
    return (
      <instancedMesh ref={ref} args={[undefined, undefined, at.length]} material={material} frustumCulled={false} castShadow={cast} receiveShadow={cast}>
        <boxGeometry args={size} />
      </instancedMesh>
    );
  }

  /** The marble, at rest on the rail where it stops on the ride. */
  function Marble({ at, band }: { at: Vector3; band: Color }) {
    return (
      <group position={at}>
        <mesh scale={1.09}>
          <sphereGeometry args={[R, 32, 24]} />
          <meshBasicMaterial color="#0b0a1c" side={THREE.BackSide} toneMapped={false} />
        </mesh>
        <mesh castShadow>
          <sphereGeometry args={[R, 48, 32]} />
          <meshToonMaterial color="#fbf6ec" gradientMap={TONES} />
        </mesh>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[R - 0.02, 0.09, 8, 48]} />
          <meshToonMaterial color={band} gradientMap={TONES} />
        </mesh>
      </group>
    );
  }

  /** The camera goes round the model, and the lamp goes with it, up and to the left, so the side in view is always lit. With a pin picked it goes round that spot instead, and closer. */
  function Turntable({ m, hand, still, map, tall, onReady }: { m: Model; hand: RefObject<Hand>; still: boolean; map: number; tall: boolean; onReady: () => void }) {
    const lamp = useRef<DirectionalLight>(null);
    const invalidate = useThree((s) => s.invalidate);
    const drawn = useRef(0);
    const v = useMemo(
      () => ({
        yaw: hand.current.yaw,
        pitch: hand.current.pitch,
        zoom: hand.current.zoom,
        pin: -1,
        near: 0,
        span: 10,
        spot: m.middle.clone(),
        back: new THREE.Vector3(),
        side: new THREE.Vector3(),
        up: new THREE.Vector3(),
        aim: new THREE.Vector3(),
        rel: new THREE.Vector3(),
        sun: new THREE.Vector3(),
        look: 0,
        way: 1,
        /* The top of the model across the frame, in columns, in page pixels. */
        crest: new Float32Array(48),
        seen: m.pins.map(() => false),
        /* The order the words stand in from left to right, by pin. */
        order: [] as number[],
        /* On a tall stage: where each plate hangs from its dot, as a number in `HANG`. */
        hang: m.pins.map(() => 0),
        tag: m.pins.map(() => ({ x: 0, y: 0, sx: 0, sy: 0, on: false })),
      }),
      [hand, m],
    );
    useEffect(() => {
      const h = hand.current;
      h.wake = invalidate;
      return () => {
        h.wake = () => {};
      };
    }, [hand, invalidate]);

    const around = (yaw: number, pitch: number, to: Vector3) => to.copy(m.f.z).multiplyScalar(-Math.cos(yaw) * Math.cos(pitch)).addScaledVector(m.f.x, Math.sin(yaw) * Math.cos(pitch)).addScaledVector(UP, Math.sin(pitch));
    /** Where a pin's dot is now. One in the closed room sits on the roof and goes down into the room as the roof comes off. */
    const spotOf = (i: number, to: Vector3) => {
      const q = m.pins[i]!;
      return to.copy(q.at).addScaledVector(UP, q.rise + q.over * (1 - m.now.lift));
    };
    const clear = (from: Vector3, to: Vector3, open: boolean) => !m.walls.some((w) => !(open && w.lid) && kit.blocked(w, from, to));

    /** The view of a spot that is nearest to straight on and has nothing in the way. */
    const best = (i: number, yaw: number, away: number): [number, number] => {
      const q = m.pins[i]!;
      const face = Math.atan2(q.face.dot(m.f.x), -q.face.dot(m.f.z));
      let least = Infinity;
      let pick: [number, number] = [face, q.pitch];
      const [dir, end] = [new THREE.Vector3(), new THREE.Vector3()];
      for (let a = -8; a <= 8; a++) {
        for (const pitch of [0.16, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, HIGH]) {
          const turn = face + a * 0.2;
          end.copy(q.at).addScaledVector(around(turn, pitch, dir), q.sign ? away : 80);
          const hidden = q.sign ? q.sign.points.filter((p) => q.sign!.front.some((w) => kit.blocked(w, p, end))).length : 0;
          const cost = Math.abs(a) * 0.2 + Math.abs(pitch - q.pitch) * 1.3 + hidden + (clear(q.at, end, q.room) ? 0 : 10) + Math.abs(Math.sin((turn - yaw) / 2)) * 0.12;
          if (cost < least) [least, pick] = [cost, [turn, pitch]];
        }
      }
      return pick;
    };

    /** Puts the words, the dots and the lines where they belong on the page. */
    const place = (cam: PerspectiveCamera, w: number, h: number, dt: number) => {
      const marks = hand.current.marks;
      const flat = (q: Vector3) => {
        v.rel.copy(q).project(cam);
        return [((v.rel.x + 1) / 2) * w, ((1 - v.rel.y) / 2) * h] as const;
      };
      const cols = v.crest.length;
      /* Ten times a second is often enough to ask what hides what. */
      if ((v.look -= dt) <= 0 || still) {
        v.look = 0.1;
        m.pins.forEach((q, i) => (v.seen[i] = !!q && !(q.rides && m.now.lift > 0.1) && clear(spotOf(i, v.sun), cam.position, q.room)));
        v.crest.fill(h);
        for (const b of m.tops) {
          if (b.lid && m.now.lift > 0.5) continue;
          const [x, y] = flat(b.at);
          const c = Math.floor((x / w) * cols);
          for (let k = Math.max(0, c); k <= Math.min(cols - 1, c + 1); k++) v.crest[k] = Math.min(v.crest[k]!, y);
        }
      }
      const picked = hand.current.pin;
      const up = m.now.grown >= 1;
      const dots = m.pins.map((q, i) => {
        if (!q) return null;
        const [x, y] = flat(spotOf(i, v.sun));
        return { x, y: y - q.px, seen: v.seen[i]! };
      });
      if (picked < 0) {
        /* Dots that would lie on one another are set side by side. */
        const near = dots.flatMap((q) => (q?.seen ? [q] : []));
        for (let n = 0; n < 6; n++) near.forEach((a, i) => near.slice(i + 1).forEach((b) => {
          const [dx, dy] = [b.x - a.x || 0.01, b.y - a.y];
          const far = Math.hypot(dx, dy);
          const by = Math.max(0, 22 - far) / 2 / far;
          a.x -= dx * by;
          a.y -= dy * by;
          b.x += dx * by;
          b.y += dy * by;
        }));
      } else {
        /* Up close, a dot that would lie on a sign or on the picked dot is left out. */
        const zones = m.faces.map((s) => s.corners.map((q) => flat(q)));
        const own = dots[picked];
        dots.forEach((q, i) => {
          if (!q || i === picked) return;
          const on = zones.some((z) => q.x > Math.min(...z.map((c) => c[0])) - 14 && q.x < Math.max(...z.map((c) => c[0])) + 14 && q.y > Math.min(...z.map((c) => c[1])) - 14 && q.y < Math.max(...z.map((c) => c[1])) + 14);
          if (on || (own && Math.hypot(q.x - own.x, q.y - own.y) < 26)) q.seen = false;
        });
      }
      const list = m.pins.flatMap((q, i) => {
        const mark = marks[i];
        /* A pin whose thing was not found is not there at all, not even for the Tab key. */
        if (!q && mark?.label) mark.label.style.display = "none";
        const spot = dots[i];
        if (!q || !spot || !mark?.label || !mark.dot || !mark.line) return [];
        const { x: sx, y: sy } = spot;
        /* Up close only the picked one keeps its words. The rest are dots to go on to. */
        const dot = up && (i === picked || (spot.seen && sx > 8 && sx < w - 8 && sy > 8 && sy < h - 8));
        const words = dot && (picked < 0 || i === picked);
        mark.dot.dataset.on = String(dot);
        mark.dot.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        for (const el of [mark.label, mark.line]) el.dataset.on = String(words);
        const t = v.tag[i]!;
        t.sx = sx;
        t.sy = sy;
        if (!words) {
          t.on = false;
          /* Words that are out of sight can still be reached with the Tab key, so they wait by their spot. */
          mark.label.style.transform = `translate(${clamp(sx - mark.label.offsetWidth / 2, 8, w - mark.label.offsetWidth - 8).toFixed(1)}px, ${clamp(sy - 60, 8, h - 50).toFixed(1)}px)`;
          return [];
        }
        return [{ i, t, mark, w: mark.label.offsetWidth, h: mark.label.offsetHeight, x: 0, y: 0 }];
      });
      type Tag = (typeof list)[number];
      type Line = readonly [number, number, number, number];
      const side = ([a, b, c, d]: Line, x: number, y: number) => Math.sign((c - a) * (y - b) - (d - b) * (x - a));
      const cross = (p: Line, q: Line) => side(p, q[0], q[1]) !== side(p, q[2], q[3]) && side(q, p[0], p[1]) !== side(q, p[2], p[3]);
      /** Whether a line runs over a plate, or within a few pixels of it. */
      const over = (e: Line, q: Tag) => cross(e, [q.x - 4, q.y - 4, q.x + q.w + 4, q.y + q.h + 4]) || cross(e, [q.x + q.w + 4, q.y - 4, q.x - 4, q.y + q.h + 4]);
      const lineOf = (q: Tag): Line => [clamp(q.t.sx, q.x + 6, q.x + q.w - 6), clamp(q.t.sy, q.y, q.y + q.h), q.t.sx, q.t.sy];
      /** How near a line comes to another plate's dot. */
      const miss = (e: Line, q: Tag) => {
        const [ax, ay] = [e[2] - e[0], e[3] - e[1]];
        const t = clamp(((q.t.sx - e[0]) * ax + (q.t.sy - e[1]) * ay) / (ax * ax + ay * ay || 1), 0, 1);
        return Math.hypot(e[0] + ax * t - q.t.sx, e[1] + ay * t - q.t.sy);
      };
      const gap = 8;
      const total = list.reduce((sum, q) => sum + q.w + gap, gap);
      const rows = Math.max(1, Math.min(3, Math.ceil(total / w)));
      /** Gives each plate its place, for one order from left to right. */
      const lay = (order: Tag[]) => {
        for (let r = 0; r < rows; r++) {
          const row = rows === 1 ? order : order.filter((_, k) => k % rows === r);
          /* Each wants to be right over its dot. Those that would overlap stand side by side as one group, with the group over the middle of its dots. */
          const groups: { x: number; w: number; n: number }[] = [];
          for (const q of row) {
            let g = { x: q.t.sx - q.w / 2, w: q.w, n: 1 };
            for (let b = groups.at(-1); b && b.x + b.w + gap > g.x; b = groups.at(-1)) {
              groups.pop();
              g = { x: (b.x * b.n + (g.x - b.w - gap) * g.n) / (b.n + g.n), w: b.w + gap + g.w, n: b.n + g.n };
            }
            groups.push(g);
          }
          let k = 0;
          for (const g of groups) for (let n = 0, x = g.x; n < g.n; n++, k++) {
            row[k]!.x = x;
            x += row[k]!.w + gap;
          }
          for (let k = 0, end = gap; k < row.length; k++) end = (row[k]!.x = Math.max(row[k]!.x, end)) + row[k]!.w + gap;
          for (let k = row.length - 1, end = w - gap; k >= 0; k--) end = (row[k]!.x = Math.min(row[k]!.x, end - row[k]!.w)) - gap;
          for (const q of row) {
            q.y = gap + r * (q.h + 7);
            if (rows > 1) continue;
            let top = q.t.sy - 18;
            for (let c = Math.max(0, Math.floor((q.x / w) * cols)); c <= Math.min(cols - 1, Math.floor(((q.x + q.w) / w) * cols)); c++) top = Math.min(top, v.crest[c]!);
            q.y = clamp(Math.max(top - q.h - 14, q.t.sy - q.h - 210), gap, h - q.h - gap);
            /* Up close there is no getting above everything, only above the thing itself. */
            if (picked >= 0) {
              q.y = Math.max(gap, q.t.sy - h * 0.25 - q.h);
              /* It goes over the top of a sign that is in its way. */
              for (const s of m.faces) {
                const z = s.corners.map((p) => flat(p));
                const [l, r, t, b] = [Math.min(...z.map((p) => p[0])), Math.max(...z.map((p) => p[0])), Math.min(...z.map((p) => p[1])), Math.max(...z.map((p) => p[1]))];
                if (q.x < r + 6 && q.x + q.w > l - 6 && q.y < b + 6 && q.y + q.h > t - 6) q.y = Math.max(gap, t - q.h - 12);
              }
            }
          }
        }
      };
      /** How bad an order is: how long its lines are, and above all how many of them cross each other or run over another plate. */
      const cost = (order: Tag[]) => {
        lay(order);
        let sum = 0;
        const ends = order.map(lineOf);
        ends.forEach((e, i) => {
          sum += Math.hypot(e[2] - e[0], e[3] - e[1]);
          order.forEach((q, j) => {
            if (i === j) return;
            /* A line that runs over another dot reads as that dot's line. */
            if (miss(e, q) < 11) sum += 600;
            if (j > i && cross(e, ends[j]!)) sum += 2000;
            if (over(e, q)) sum += 2000;
          });
        });
        return sum;
      };
      if (tall && picked < 0) {
        /* A narrow stage has no room for a row of plates over the model, so each hangs close to its own dot. The nearest spot is taken that is clear of the other plates, dots, lines and signs. */
        const hang = (q: Tag, k: number) => {
          const [a, far] = [(k % 16) * (Math.PI / 8), 16 + Math.floor(k / 16) * 17];
          const [dx, dy] = [Math.sin(a), -Math.cos(a)];
          q.x = q.t.sx + dx * (far + q.w / 2) - q.w / 2;
          q.y = q.t.sy + dy * (far + q.h / 2) - q.h / 2;
          return far + (1 + dy) * 14;
        };
        for (const q of list) hang(q, v.hang[q.i]!);
        if (v.look === 0.1) {
          const zones = m.faces.map((s) => s.corners.map((q) => flat(q)));
          const covers = (q: Tag, x: number, y: number, by: number) => x > q.x - by && x < q.x + q.w + by && y > q.y - by && y < q.y + q.h + by;
          for (let round = 0; round < 3; round++) for (const q of list) {
            let [least, pick] = [Infinity, v.hang[q.i]!];
            for (let k = 0; k < 128; k++) {
              let sum = hang(q, k) - (k === v.hang[q.i] ? 14 : 0);
              if (sum >= least) continue;
              if (q.x < gap || q.y < gap || q.x + q.w > w - gap || q.y + q.h > h - gap || (q.x + q.w > w - 70 && q.y + q.h > h - 70)) sum += 9000;
              /* Better on the sky than on the model. */
              const top = v.crest[clamp(Math.floor(((q.x + q.w / 2) / w) * cols), 0, cols - 1)]!;
              if (q.y + q.h > top) sum += 24;
              if (zones.some((z) => z.some(([x, y]) => covers(q, x, y, 6)) || covers(q, (z[0]![0] + z[2]![0]) / 2, (z[0]![1] + z[2]![1]) / 2, 10))) sum += 300;
              const e = lineOf(q);
              for (const o of list) {
                if (covers(q, o.t.sx, o.t.sy, 10)) sum += 1500;
                if (o === q) continue;
                if (q.x < o.x + o.w + 5 && o.x < q.x + q.w + 5 && q.y < o.y + o.h + 5 && o.y < q.y + q.h + 5) sum += 3000;
                const l = lineOf(o);
                if (cross(e, l) || over(e, o) || over(l, q)) sum += 2000;
                if (miss(e, o) < 11) sum += 600;
              }
              if (sum < least) [least, pick] = [sum, k];
            }
            v.hang[q.i] = pick;
            hang(q, pick);
          }
        }
      } else {
        list.sort((a, b) => v.order.indexOf(a.i) - v.order.indexOf(b.i));
        if (list.length > 1 && (v.look === 0.1 || list.some((q) => !v.order.includes(q.i)))) {
          const known = list.every((q) => v.order.includes(q.i));
          /* The order in use is kept unless another is clearly better, so the plates do not hop about. */
          let least = known ? cost(list) - 40 : Infinity;
          let pick = [...list];
          const start = [...list].sort((a, b) => a.t.sx - b.t.sx);
          const first = cost(start);
          if (first < least) [least, pick] = [first, start];
          /* With six plates there are 720 orders. They are only tried when lines cross. */
          const turn = (done: Tag[], left: Tag[]) => {
            if (!left.length) {
              const c = cost(done);
              if (c < least) [least, pick] = [c, done];
            } else left.forEach((q, i) => turn([...done, q], left.filter((_, j) => j !== i)));
          };
          if (least > 560) turn([], start);
          v.order = pick.map((q) => q.i);
          list.sort((a, b) => v.order.indexOf(a.i) - v.order.indexOf(b.i));
        }
        lay(list);
      }
      for (const q of list) {
        const t = q.t;
        const e = t.on && !still ? 1 - Math.exp(-dt * 7) : 1;
        t.x += (q.x - t.x) * e;
        t.y += (q.y - t.y) * e;
        t.on = true;
        q.mark.label!.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px)`;
        const line = q.mark.line!;
        line.setAttribute("x1", clamp(t.sx, t.x + 6, t.x + q.w - 6).toFixed(1));
        line.setAttribute("y1", clamp(t.sy, t.y, t.y + q.h).toFixed(1));
        line.setAttribute("x2", t.sx.toFixed(1));
        line.setAttribute("y2", t.sy.toFixed(1));
      }
    };

    useFrame(({ camera, size }, delta) => {
      const h = hand.current;
      const cam = camera as PerspectiveCamera;
      const dt = Math.min(delta, 0.05);
      /* The third frame starts once two are on the canvas. Only then is there something to show. */
      if (drawn.current < 3 && ++drawn.current === 3) onReady();
      if (still && drawn.current < 3) invalidate();
      if (!still) sky.uTime.value += dt;
      /* The place comes up out of the water once the water is there to come out of. */
      if (still) m.now.grown = 1;
      else if (drawn.current >= 3 && m.now.grown < 1) m.now.grown = Math.min(1, m.now.grown + dt / 1.5);

      if (h.pin !== v.pin) {
        v.pin = h.pin;
        const q = m.pins[h.pin];
        if (q) {
          /* How far off the camera will stand. The same sum as `close` below. */
          const away = (q.span / 2 / Math.tan((cam.fov * RAD) / 2)) * Math.max(1, (size.height / size.width) * 1.1);
          const [yaw, pitch] = best(h.pin, h.yaw, away);
          /* The short way round. */
          h.yaw += Math.atan2(Math.sin(yaw - h.yaw), Math.cos(yaw - h.yaw));
          h.pitch = pitch;
          h.zoom = 1;
          if (v.near < 0.02) {
            v.spot.copy(q.at);
            v.span = q.span;
          }
        } else {
          h.pitch = h.home.pitch;
          h.zoom = h.home.zoom;
        }
        h.spin = 0;
        h.glide = true;
      }
      const q = m.pins[v.pin];
      /* Let go, and it runs on a little, then eases back into its own slow turn. */
      if (!h.held) {
        /* On a tall stage it swings to and fro about end on, since a long model seen from the side is only a thin strip there. */
        const off = h.yaw - Math.PI * Math.round(h.yaw / Math.PI);
        if (tall && Math.abs(off) > SWING) v.way = -Math.sign(off);
        const own = still || h.paused || h.over || q || performance.now() < h.rest ? 0 : TURN * (tall ? v.way * 0.6 : 1);
        h.spin += (own - h.spin) * (1 - Math.exp(-dt * 2));
        h.yaw += h.spin * dt;
      }
      const slow = still ? 1 : 1 - Math.exp(-dt * 3.4);
      const k = still ? 1 : h.glide ? slow : 1 - Math.exp(-dt * 14);
      v.yaw += (h.yaw - v.yaw) * k;
      v.pitch += (h.pitch - v.pitch) * k;
      v.zoom += (h.zoom - v.zoom) * k;
      if (Math.abs(h.yaw - v.yaw) + Math.abs(h.pitch - v.pitch) + Math.abs(h.zoom - v.zoom) < 0.004) h.glide = false;
      v.near += ((q ? 1 : 0) - v.near) * slow;
      m.now.lift += ((q?.room ? 1 : 0) - m.now.lift) * slow;
      if (q) {
        v.spot.lerp(q.at, slow);
        v.span += (q.span - v.span) * slow;
      }
      if (still && Math.abs(h.spin) > 0.0005) invalidate();

      around(v.yaw, v.pitch, v.back);
      v.side.crossVectors(UP, v.back).normalize();
      v.up.crossVectors(v.back, v.side);
      /* As far back as it takes to hold every point of the rim, with room over it for the pins. The aim is raised or lowered until the space above and below fits. */
      const half = Math.tan((cam.fov * RAD) / 2);
      const over = half * (1 - (2 * (tall ? 56 : 50)) / size.height);
      const under = half * (1 - (2 * (tall ? 16 : 22)) / size.height);
      const tx = half * 0.96 * (size.width / size.height);
      let lo = -m.reach;
      let hi = m.reach;
      let far = 0;
      for (let n = 0; n < 14; n++) {
        const s = (lo + hi) / 2;
        let above = 0;
        let below = 0;
        far = 0;
        for (const p of m.rim) {
          v.rel.subVectors(p, m.middle);
          const z = v.rel.dot(v.back);
          const y = v.rel.dot(v.up) - s;
          above = Math.max(above, z + y / over);
          below = Math.max(below, z - y / under);
          far = Math.max(far, z + Math.abs(v.rel.dot(v.side)) / tx);
        }
        far = Math.max(far, above, below);
        if (above > below) lo = s;
        else hi = s;
      }
      v.aim.copy(m.middle).addScaledVector(v.up, (lo + hi) / 2);
      v.aim.lerp(v.spot, v.near);
      const close = (v.span / 2 / half) * Math.max(1, (size.height / size.width) * 1.1);
      cam.position.copy(v.aim).addScaledVector(v.back, (far + (close - far) * v.near) / v.zoom);
      cam.lookAt(v.aim);
      cam.updateMatrixWorld();

      if (lamp.current) {
        around(v.yaw - 0.85, 0.82, v.sun);
        lamp.current.target.position.copy(m.middle);
        lamp.current.position.copy(m.middle).addScaledVector(v.sun, m.reach * 2);
        lamp.current.target.updateMatrixWorld();
      }
      place(cam, size.width, size.height, dt);
    });
    const r = m.reach * 1.02;
    const light = LIGHT[m.place];
    return (
      <>
        <ambientLight color={light.shade} intensity={light.soft} />
        <directionalLight ref={lamp} color={light.sun} intensity={light.strong} castShadow={map > 0} shadow-mapSize={[map || 1024, map || 1024]} shadow-bias={-0.0004} shadow-normalBias={0.035}>
          <orthographicCamera attach="shadow-camera" args={[-r, r, r, -r, m.reach * 0.5, m.reach * 3.5]} />
        </directionalLight>
      </>
    );
  }

  /** The place itself, let down so its water is the scene's, and grown up out of that water when it first shows. `under` is its reflection. */
  function Standing({ m, under, children }: { m: Model; under?: boolean; children: ReactNode }) {
    const ref = useRef<Group>(null);
    useFrame(() => {
      if (!ref.current) return;
      const t = 1 - (1 - m.now.grown) ** 3;
      const s = Math.max(0.001, t) * (under ? -1 : 1);
      ref.current.scale.y = s;
      ref.current.position.y = WATER - WATER * s;
    });
    return (
      <group ref={ref}>
        <group position-y={-m.down}>{children}</group>
      </group>
    );
  }

  return function Stage({ place, hand, run, still, tall, onReady }: StageProps) {
    const m = useMemo(() => (made[place] ??= make(place)), [place]);
    const lamps = useMemo(() => m.lamps.map((l) => new THREE.Matrix4().makeTranslation(l.at.x, l.at.y, l.at.z)), [m]);
    const wake = useCallback(() => hand.current.wake(), [hand]);
    /* The ride remembers when a device could not keep up with it. The same steps apply here. */
    const light = useMemo(() => Math.min(2, Number(localStorage.getItem("ride-light")) || 0), []);
    /* The materials take their level from shared colors, and fade into mist with distance. Here there is one level and no mist. */
    useLayoutEffect(() => {
      const c = palette[m.stop]!;
      sky.uTop.value.copy(c.top);
      sky.uHorizon.value.copy(c.horizon);
      sky.uGlow.value.copy(c.accent);
      sky.uDeep.value.set(LIGHT[place].deep);
      sky.uAir.value = 0;
      return () => {
        sky.uAir.value = 1;
      };
    }, [m, place]);
    const mirror = light === 0 && !tall;
    return (
      <Canvas
        flat
        shadows="soft"
        frameloop={run ? (still ? "demand" : "always") : "never"}
        dpr={[1, light === 0 ? 2 : light === 1 ? 1.5 : 1]}
        camera={{ fov: 26, near: 5, far: 1200 }}
        gl={{ antialias: true, alpha: true, stencil: true, powerPreference: "high-performance" }}
      >
        <Turntable m={m} hand={hand} still={still} tall={tall} map={light === 2 ? 0 : light === 1 || tall ? 2048 : 4096} onReady={onReady} />
        <Base m={m} />
        {mirror && (
          <Standing m={m} under>
            <mesh geometry={m.solid} material={LIT_UNDER} frustumCulled={false} renderOrder={-2} />
            <mesh geometry={m.glow} material={BRIGHT_UNDER} frustumCulled={false} renderOrder={-2} />
            {m.more && <mesh geometry={m.more.solid} material={LIT_UNDER} frustumCulled={false} renderOrder={-2} />}
            {m.more && <mesh geometry={m.more.glow} material={BRIGHT_UNDER} frustumCulled={false} renderOrder={-2} />}
            <Lid m={m} under />
          </Standing>
        )}
        <Standing m={m}>
          <mesh geometry={m.solid} material={LIT} castShadow receiveShadow frustumCulled={false} />
          <mesh geometry={m.glow} material={BRIGHT} frustumCulled={false} />
          <Lid m={m}>{m.signs.map((s) => s.lid && <Sign key={s.id} s={s} onPaint={wake} />)}</Lid>
          {m.more && <mesh geometry={m.more.solid} material={LIT} castShadow receiveShadow frustumCulled={false} />}
          {m.more && <mesh geometry={m.more.glow} material={BRIGHT} frustumCulled={false} />}
          {place === "cinch" && <Screens geometry={m.screens} />}
          {lamps.length > 0 && <Many at={lamps} size={[0.24, 0.34, 0.24]} material={LAMP} cast={false} />}
          <mesh geometry={m.rail.left} material={RAIL} castShadow receiveShadow frustumCulled={false} />
          <mesh geometry={m.rail.right} material={RAIL} castShadow receiveShadow frustumCulled={false} />
          <Many at={m.rail.ties} size={[0.84, 0.08, 0.14]} material={FRAME} />
          <Many at={m.rail.posts} size={[0.14, 1, 0.14]} material={FRAME} />
          {m.signs.map((s) => !s.lid && <Sign key={s.id} s={s} onPaint={wake} />)}
          <Marble at={m.ball} band={palette[m.stop]!.top} />
          <Halo m={m} />
        </Standing>
      </Canvas>
    );
  };
}

/* If the 3D part cannot be loaded, the frame stays and the rest of the page is untouched. */
const Stage = dynamic(() => load().catch(() => (_: StageProps) => null), { ssr: false });

/** Safari reports a pinch on a trackpad with its own event. */
type Pinch = Event & { scale: number };

/** The angle each place is first seen from: to the right of the marble's way, and above. */
const START: Record<Place, [yaw: number, pitch: number]> = { cinch: [0.62, 0.42], metaortho: [0.32, 0.55], dumbo: [0.42, 0.55] };
/** The same on a tall stage: closer to end on and from higher up, so the model fills more of the frame. */
const TALL: Record<Place, [yaw: number, pitch: number]> = { cinch: [0.1, 0.6], metaortho: [-0.1, 0.62], dumbo: [0.1, 0.62] };

/** How close each model starts. At 1 the whole board fits at every angle. */
const NEAR: Record<Place, number> = { cinch: 1, metaortho: 1.03, dumbo: 1 };

/** Straight strokes for the drawing that holds the place of each model until it comes: the same place from the side, in a frame 320 wide and 180 high. */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const SKETCH: Record<Place, string> = {
  cinch: [
    "M30 128H290M30 133H290M20 158H300",
    ...range(9).map((i) => `M${38 + i * 30} 133V158`),
    ...range(15).map((i) => box(92 + i * 8.6, 98, 5, 30)),
    box(236, 86, 30, 42) + box(244, 98, 14, 30) + box(234, 80, 34, 6) + box(239, 26, 24, 54),
    ...range(12).map((i) => box(242 + (i % 3) * 6.6, 31 + Math.floor(i / 3) * 11, 4.6, 4.6)),
    "M52 128V116H76V128M56 116V106H72V116" + box(80, 108, 8, 20),
  ].join(""),
  metaortho: [
    "M20 118H300M20 122H300M12 158H308",
    ...range(15).map((i) => `M${26 + i * 19} 122V158`),
    ...range(28).map((i) => `M${44 + i * 6.2} 118V108${box(42.8 + i * 6.2, 104, 2.4, 4)}`),
    box(236, 92, 50, 26) + box(230, 88, 62, 4) + "M248 92V118M260 92V118M272 92V118",
    "M240 76a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M249 76l5 -5M249 85V88",
    "M24 118V102H38V118M21 102L31 94L41 102",
  ].join(""),
  dumbo: [
    "M20 140H300M12 158H308M20 140V158M300 140V158",
    ...range(3).map((i) => box(30 + i * 44, 84 - i * 6, 40, 56 + i * 6)),
    ...range(36).map((i) => box(35 + (i % 12) * 11, 92 + Math.floor(i / 12) * 14, 5, 8)),
    box(166, 98, 56, 42) + "M184 140V122a10 10 0 0 1 20 0V140" + box(178, 103, 32, 8),
    "M250 140V24M256 140V24M280 140V24M286 140V24M248 24H288M250 60H286M250 96H286M256 24L280 60M280 24L256 60M256 60L280 96M280 60L256 96M222 86H308M222 90H308M222 78Q240 60 250 24M286 24Q296 60 308 74",
  ].join(""),
};

export default function Diorama({ place }: { place: Place }) {
  const { hash, name, shows } = PLACES[place];
  const view = useRef<HTMLDivElement>(null);
  const hand = useRef<Hand>({ yaw: START[place][0], pitch: START[place][1], zoom: NEAR[place], spin: 0, held: false, paused: false, over: false, rest: 0, pin: -1, glide: false, home: { pitch: START[place][1], zoom: NEAR[place] }, marks: PINS[place].map(() => ({ label: null, dot: null, line: null })), wake: () => {} });
  /** The fingers or the mouse on the stage, where each was last seen, and when. */
  const down = useRef(new Map<number, { x: number; y: number; t: number }>());
  /** How far the hand has gone since it came down. A press that goes nowhere is a click. */
  const gone = useRef(0);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [ready, setReady] = useState(false);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [can, setCan] = useState(true);
  const [still, setStill] = useState(false);
  const [tall, setTall] = useState(false);
  const [picked, setPicked] = useState(-1);

  /** Goes to a pin, or back out to the whole model. Picking the same one again goes back out. */
  const pick = (i: number) => {
    const next = i === hand.current.pin ? -1 : i;
    hand.current.pin = next;
    hand.current.rest = performance.now() + 1200;
    setPicked(next);
    hand.current.wake();
  };

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    if (!window.WebGL2RenderingContext) return setCan(false);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = matchMedia("(max-width: 48rem)");
    const read = () => {
      setStill(calm.matches);
      setTall(narrow.matches);
    };
    read();
    if (narrow.matches) Object.assign(hand.current, { yaw: TALL[place][0], pitch: TALL[place][1], zoom: 1, home: { pitch: TALL[place][1], zoom: 1 } });
    calm.addEventListener("change", read);
    narrow.addEventListener("change", read);
    /* The first watcher loads the model just before it is needed. The second stops the drawing when it is off the screen. */
    const soon = new IntersectionObserver(([e]) => e?.isIntersecting && (setNear(true), soon.disconnect()), { rootMargin: "300px 0px" });
    const now = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting));
    soon.observe(el);
    now.observe(el);

    /* A plain wheel is the page's. A pinch on a trackpad arrives as a wheel with ctrl held. These are added by hand because React's own cannot stop the browser's zoom. */
    const zoom = (by: number) => {
      hand.current.zoom = clamp(hand.current.zoom * by, 1, NEAREST);
      hand.current.wake();
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom(Math.exp(-clamp(e.deltaY, -60, 60) * 0.008));
    };
    let was = 1;
    const pinch = (e: Event) => {
      e.preventDefault();
      const s = (e as Pinch).scale;
      if (e.type === "gesturechange" && !down.current.size) zoom(s / was);
      was = e.type === "gesturestart" ? 1 : s;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("gesturestart", pinch);
    el.addEventListener("gesturechange", pinch);
    return () => {
      calm.removeEventListener("change", read);
      narrow.removeEventListener("change", read);
      soon.disconnect();
      now.disconnect();
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("gesturestart", pinch);
      el.removeEventListener("gesturechange", pinch);
    };
  }, [place]);

  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    down.current.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    gone.current = down.current.size > 1 ? 99 : 0;
    hand.current.held = true;
    hand.current.spin = 0;
    setHeld(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const was = down.current.get(e.pointerId);
    if (!was) return;
    const h = hand.current;
    const [dx, dy, dt] = [e.clientX - was.x, e.clientY - was.y, Math.max(1, e.timeStamp - was.t)];
    const other = [...down.current].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      /* Two fingers: the space between them is the zoom. */
      const before = Math.hypot(was.x - other.x, was.y - other.y);
      h.zoom = clamp((h.zoom * Math.hypot(e.clientX - other.x, e.clientY - other.y)) / Math.max(20, before), 1, NEAREST);
      h.spin = 0;
    } else {
      /* A drag across the whole stage is a little over half a turn. Closer in, it turns less for the same drag. */
      const by = 3.6 / e.currentTarget.clientWidth / Math.sqrt(h.zoom);
      h.yaw -= dx * by;
      h.pitch = clamp(h.pitch + dy * by * 0.8, LOW, HIGH);
      h.spin = h.spin * 0.6 + clamp((-dx * by * 1000) / dt, -2.5, 2.5) * 0.4;
    }
    gone.current += Math.abs(dx) + Math.abs(dy);
    if (gone.current > 6) h.glide = false;
    Object.assign(was, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    h.wake();
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    const was = down.current.get(e.pointerId);
    if (!was) return;
    down.current.delete(e.pointerId);
    if (down.current.size) return;
    const h = hand.current;
    h.held = false;
    /* Held still before letting go: it stays there a moment and does not fly off. */
    if (e.timeStamp - was.t > 80) h.spin = 0;
    h.rest = performance.now() + 900;
    setHeld(false);
    /* A click on the model itself steps back out from a pin. */
    if (e.type === "pointerup" && gone.current < 6 && h.pin >= 0) pick(h.pin);
    h.wake();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const h = hand.current;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowLeft") h.yaw += 0.22;
    else if (e.key === "ArrowRight") h.yaw -= 0.22;
    else if (e.key === "ArrowUp") h.pitch = clamp(h.pitch + 0.1, LOW, HIGH);
    else if (e.key === "ArrowDown") h.pitch = clamp(h.pitch - 0.1, LOW, HIGH);
    else if (e.key === "+" || e.key === "=") h.zoom = clamp(h.zoom * 1.2, 1, NEAREST);
    else if (e.key === "-") h.zoom = clamp(h.zoom / 1.2, 1, NEAREST);
    else return;
    e.preventDefault();
    h.glide = false;
    h.spin = 0;
    h.rest = performance.now() + 1800;
    h.wake();
  };

  const pins = PINS[place];
  return (
    <section
      className="dio wrap"
      data-place={place}
      aria-label={`${name} as a model`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && picked >= 0) pick(picked);
      }}
    >
      <div className="dio-stage" data-ready={ready} data-picked={picked >= 0}>
        {/* The level's sky and a drawing of the place. They are on the page from the first paint, and the model comes in over them. */}
        <div className="dio-sky" aria-hidden />
        <svg className="dio-sketch" viewBox="0 0 320 180" aria-hidden>
          <path d={SKETCH[place]} vectorEffect="non-scaling-stroke" />
        </svg>
        <div
          ref={view}
          className="dio-view"
          data-held={held}
          role="application"
          tabIndex={0}
          aria-label={`A 3D model of ${shows}. The arrow keys turn it. Plus and minus zoom.`}
          onPointerDown={press}
          onPointerMove={move}
          onPointerUp={lift}
          onPointerCancel={lift}
          onKeyDown={key}
        >
          <div className="dio-canvas" data-ready={ready}>
            {near && can && <Stage place={place} hand={hand} run={seen} still={still} tall={tall} onReady={() => setReady(true)} />}
          </div>
        </div>
        {ready && (
          <div className="dio-pins">
            <svg aria-hidden>
              {pins.map((p, i) => (
                <line key={p.id} data-on="false" ref={(el) => void (hand.current.marks[i]!.line = el)} />
              ))}
            </svg>
            {pins.map((p, i) => (
              <span key={p.id} className="dio-dot" data-on="false" data-picked={picked === i} aria-hidden ref={(el) => void (hand.current.marks[i]!.dot = el)} onClick={() => pick(i)} />
            ))}
            {pins.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className="dio-pin"
                aria-label={`${p.n} ${p.words}`}
                data-on="false"
                aria-pressed={picked === i}
                ref={(el) => void (hand.current.marks[i]!.label = el)}
                onClick={() => pick(i)}
                onPointerEnter={(e) => (hand.current.over = e.pointerType === "mouse")}
                onPointerLeave={() => (hand.current.over = false)}
              >
                <b>{p.n}</b> <span>{p.words}</span>
              </button>
            ))}
          </div>
        )}
        {can && (
          <button
            type="button"
            className="dio-pause"
            aria-label={paused ? "Let the model turn" : "Stop the model turning"}
            onClick={() => {
              hand.current.paused = !paused;
              setPaused(!paused);
            }}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              {paused ? <path d="M5 2.8v10.4L13 8z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
            </svg>
          </button>
        )}
      </div>
      <p className="dio-cap">
        <span>{name} on the ride.{can && " Drag to turn. Pick a number."}</span>
        <A href={`/#${hash}`}>Ride through it</A>
      </p>
    </section>
  );
}
