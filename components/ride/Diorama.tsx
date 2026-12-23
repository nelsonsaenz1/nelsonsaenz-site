"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import type { BufferGeometry, Color, DirectionalLight, Group, InstancedMesh, PerspectiveCamera, Vector3 } from "three";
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

/** Where the visitor's hand has put the model. The page writes it and the scene follows it. Angles are in radians. */
type Hand = { yaw: number; pitch: number; zoom: number; spin: number; held: boolean; paused: boolean; rest: number; wake: () => void };

const RAD = Math.PI / 180;
const LOW = 8 * RAD;
const HIGH = 55 * RAD;
const NEAREST = 3;
/** How fast it turns by itself: once round in about 70 seconds. */
const TURN = 0.09;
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
  const { hazed, palette, sky, surfaced, TONES } = state;
  const { mix } = kit;

  /* The same two materials the ride uses for its boxes. See `Places.tsx`. */
  const LIT = surfaced(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TONES }));
  const BRIGHT = surfaced(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), true);
  const LAMP = hazed(new THREE.MeshBasicMaterial({ color: WARM, toneMapped: false }));
  const RAIL = hazed(new THREE.MeshToonMaterial({ color: CREAM, gradientMap: TONES }));
  const FRAME = hazed(new THREE.MeshToonMaterial({ color: "#a8997c", gradientMap: TONES }));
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
  function backs(bodies: Body[], c: Cut, stop: number) {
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
    const office = kit.frame(along(stop, 33), 0, parts.G - 0.1);
    for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) parts.pane(solid, glow, kit.sub(office, s * 9, 2.7, z, s * -parts.HALF), 2.3, 3.2, true, 40 + z, look(level.top), true);
    return { solid: solid.geometry(), glow: glow.geometry() };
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
    return Object.entries(planes).flatMap(([id, q]) => {
      const paint = SIGNS[id];
      if (!paint) return [];
      const basis = new THREE.Matrix4().makeBasis(q.x, q.y, new THREE.Vector3().crossVectors(q.x, q.y));
      return [{ id, paint, w: q.w, h: q.h, at: q.at, turn: new THREE.Quaternion().setFromRotationMatrix(basis) }];
    });
  }

  /** One sign, painted once at a size that stays sharp when the model is close. The marks are the real files, drawn as they are. */
  function Sign({ s, onPaint }: { s: ReturnType<typeof signs>[number]; onPaint: () => void }) {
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

  /** How far the water is brought up. Cinch stands so high on its stilts, and Dumbo on its sea wall, that they would be most of the model. */
  const RISE: Record<Place, number> = { cinch: 6, metaortho: 0, dumbo: 4 };

  /** How deep the block of water is, and how thick the board under it. */
  const DEEP = 2.4;
  const BOARD = 1.3;
  const LIP = 0.9;

  function make(place: Place) {
    const { stop } = PLACES[place];
    const p = piece(place);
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
        if (y < WATER) continue;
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
    saw(p.solid, cut);
    const bodies = cut.bodies ?? [];
    cut.bodies = undefined;
    saw(p.glow, cut);
    const more = bodies.length ? backs(bodies, cut, stop) : null;
    p.solid.computeBoundingSphere();
    p.glow.computeBoundingSphere();

    /* The points that stick out furthest, one for each of many directions. The camera is set back just far enough to hold these, so it never has to look at every corner. */
    const sea = WATER + RISE[place];
    /* A strip of water shows all the way round what is cut. */
    const w = cut.x1 - cut.x0 + 3;
    const d = cut.z1 - cut.z0 + (place === "dumbo" ? 1.6 : 0);
    const middle = o.clone().addScaledVector(f.x, (cut.x0 + cut.x1) / 2).addScaledVector(f.z, (cut.z0 + cut.z1) / 2).setY(sea);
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
        rim.push(new THREE.Vector3(pos[at]!, Math.max(sea, pos[at + 1]!), pos[at + 2]!));
      }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [0, -DEEP - BOARD]) rim.push(middle.clone().addScaledVector(f.x, a * (w / 2 + LIP)).addScaledVector(f.z, b * (d / 2 + LIP)).setY(sea + y));
    const reach = Math.max(...rim.map((q) => q.distanceTo(middle)));

    /* Turns a box so its sides lie along the block's. */
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.x, UP, f.z.clone().negate()));
    return { ...p, more, signs: signs(place), stop, f, w, d, middle, rim, reach, turn, ball: curve.getPointAt(along(stop, 0)), rail: track(cut) };
  }
  type Model = ReturnType<typeof make>;
  /* Kept, so coming back to a page does not build its place again. */
  const made: Partial<Record<Place, Model>> = {};

  /** Lines of code on the Cinch screens, moving up one line a second. The same drawing as `Screens` in `Places.tsx`. */
  function Screens({ geometry }: { geometry: BufferGeometry }) {
    const uniforms = useMemo(() => {
      const c = stops[1]!;
      return { uA: { value: new THREE.Color(c.accent) }, uB: { value: new THREE.Color(c.horizon) }, uC: { value: new THREE.Color(mix(c.top, c.horizon, 0.4)) }, uBack: { value: new THREE.Color(mix(c.deep, "#000000", 0.3)) }, uTime: sky.uTime };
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
              float cw = vMark.y < 3.0 ? vMark.y / 26.0 : 0.2;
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
              on = mix(on, 0.2, smoothstep(0.4, 1.3, max(fwidth(y), fwidth(vUv.x * cols))));
              vec3 ink = hash(line) < 0.2 ? uC : (hash(line * 1.7 + word) < 0.3 ? uB : uA);
              gl_FragColor = vec4(mix(uBack, ink, on), 1.0);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
    );
  }

  /** The block of water the place stands in, on its board. The water takes the model's shadow, and short glints blink on it. */
  function Base({ m }: { m: Model }) {
    const c = stops[m.stop]!;
    const mats = useMemo(() => {
      const water = new THREE.MeshToonMaterial({ color: mix(c.top, c.horizon, 0.1), gradientMap: TONES });
      water.onBeforeCompile = (s) => {
        s.uniforms.uTime = sky.uTime;
        s.uniforms.uGlint = { value: new THREE.Color(c.accent) };
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPond;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPond = position.xz;");
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec2 vPond; uniform float uTime; uniform vec3 uGlint;")
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            /* Low swells in two flat tones, then the glints. */
            float swell = sin(vPond.y * 0.9 + sin(vPond.x * 0.35 + uTime * 0.3) * 1.6 + uTime * 0.5) + sin(vPond.x * 0.5 - vPond.y * 0.4 - uTime * 0.35);
            diffuseColor.rgb *= 0.9 + 0.16 * smoothstep(0.75, 0.85, swell);
            vec2 g = vPond * vec2(0.55, 1.9);
            float h = fract(sin(dot(floor(g), vec2(12.9898, 78.233))) * 43758.5453);
            vec2 q = abs(fract(g) - 0.5);
            float dash = step(0.955, h) * step(0.45, fract(h * 37.0 + uTime * 0.2)) * step(q.x, 0.42) * step(q.y, 0.14);
            diffuseColor.rgb = mix(diffuseColor.rgb, uGlint, dash * 0.6);`,
          );
      };
      const toon = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: TONES });
      return { water, side: toon(mix(c.deep, c.top, 0.7)), board: toon(mix(c.horizon, CREAM, 0.45)) };
    }, [c]);
    const at = (y: number) => m.middle.clone().setY(m.middle.y + y);
    return (
      <>
        {/* The six sides of the block: only the top is water. */}
        <mesh position={at(-DEEP / 2)} quaternion={m.turn} material={[mats.side, mats.side, mats.water, mats.side, mats.side, mats.side]} receiveShadow>
          <boxGeometry args={[m.w, DEEP, m.d]} />
        </mesh>
        <mesh position={at(-DEEP - BOARD / 2)} quaternion={m.turn} material={mats.board} receiveShadow>
          <boxGeometry args={[m.w + LIP * 2, BOARD, m.d + LIP * 2]} />
        </mesh>
      </>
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

  /** The camera goes round the model, and the lamp goes with it, up and to the left, so the side in view is always lit. */
  function Turntable({ m, hand, still, map, onReady }: { m: Model; hand: RefObject<Hand>; still: boolean; map: number; onReady: () => void }) {
    const lamp = useRef<DirectionalLight>(null);
    const invalidate = useThree((s) => s.invalidate);
    const drawn = useRef(0);
    const v = useMemo(() => ({ yaw: hand.current.yaw, pitch: hand.current.pitch, zoom: hand.current.zoom, back: new THREE.Vector3(), side: new THREE.Vector3(), up: new THREE.Vector3(), aim: new THREE.Vector3(), rel: new THREE.Vector3(), sun: new THREE.Vector3() }), [hand]);
    useEffect(() => {
      const h = hand.current;
      h.wake = invalidate;
      return () => {
        h.wake = () => {};
      };
    }, [hand, invalidate]);
    useFrame(({ camera, size }, delta) => {
      const h = hand.current;
      const cam = camera as PerspectiveCamera;
      const dt = Math.min(delta, 0.05);
      /* The third frame starts once two are on the canvas. Only then is there something to show. */
      if (drawn.current < 3 && ++drawn.current === 3) onReady();
      if (still && drawn.current < 3) invalidate();
      if (!still) sky.uTime.value += dt;
      /* Let go, and it runs on a little, then eases back into its own slow turn. */
      if (!h.held) {
        const own = still || h.paused || performance.now() < h.rest ? 0 : TURN;
        h.spin += (own - h.spin) * (1 - Math.exp(-dt * 2));
        h.yaw += h.spin * dt;
      }
      const k = 1 - Math.exp(-dt * 14);
      v.yaw += (h.yaw - v.yaw) * k;
      v.pitch += (h.pitch - v.pitch) * k;
      v.zoom += (h.zoom - v.zoom) * k;
      if (still && Math.abs(h.yaw - v.yaw) + Math.abs(h.pitch - v.pitch) + Math.abs(h.zoom - v.zoom) + Math.abs(h.spin) > 0.0005) invalidate();

      const around = (yaw: number, pitch: number, to: Vector3) => to.copy(m.f.z).multiplyScalar(-Math.cos(yaw) * Math.cos(pitch)).addScaledVector(m.f.x, Math.sin(yaw) * Math.cos(pitch)).addScaledVector(UP, Math.sin(pitch));
      around(v.yaw, v.pitch, v.back);
      v.side.crossVectors(UP, v.back).normalize();
      v.up.crossVectors(v.back, v.side);
      /* As far back as it takes to hold every point of the rim, with a small margin. The aim is raised or lowered until the space above and below is even. */
      const ty = Math.tan((cam.fov * RAD) / 2) * 0.92;
      const tx = ty * (size.width / size.height);
      let lo = -m.reach;
      let hi = m.reach;
      let far = 0;
      for (let n = 0; n < 14; n++) {
        const s = (lo + hi) / 2;
        let above = 0;
        let below = 0;
        far = 0;
        for (const q of m.rim) {
          v.rel.subVectors(q, m.middle);
          const z = v.rel.dot(v.back);
          const y = v.rel.dot(v.up) - s;
          above = Math.max(above, z + y / ty);
          below = Math.max(below, z - y / ty);
          far = Math.max(far, z + Math.abs(v.rel.dot(v.side)) / tx);
        }
        far = Math.max(far, above, below);
        if (above > below) lo = s;
        else hi = s;
      }
      v.aim.copy(m.middle).addScaledVector(v.up, (lo + hi) / 2);
      cam.position.copy(v.aim).addScaledVector(v.back, far / v.zoom);
      cam.lookAt(v.aim);

      if (lamp.current) {
        around(v.yaw - 0.85, 0.82, v.sun);
        lamp.current.target.position.copy(m.middle);
        lamp.current.position.copy(m.middle).addScaledVector(v.sun, m.reach * 2);
        lamp.current.target.updateMatrixWorld();
      }
    });
    const r = m.reach * 1.02;
    return (
      <>
        <ambientLight intensity={1.5} />
        <directionalLight ref={lamp} intensity={1.75} castShadow={map > 0} shadow-mapSize={[map || 1024, map || 1024]} shadow-bias={-0.0004} shadow-normalBias={0.035}>
          <orthographicCamera attach="shadow-camera" args={[-r, r, r, -r, m.reach * 0.5, m.reach * 3.5]} />
        </directionalLight>
      </>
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
      sky.uDeep.value.copy(c.deep);
      sky.uAir.value = 0;
      return () => {
        sky.uAir.value = 1;
      };
    }, [m]);
    return (
      <Canvas
        flat
        shadows="soft"
        frameloop={run ? (still ? "demand" : "always") : "never"}
        dpr={[1, light === 0 ? 2 : light === 1 ? 1.5 : 1]}
        camera={{ fov: 26, near: 5, far: 1200 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Turntable m={m} hand={hand} still={still} map={light === 2 ? 0 : light === 1 || tall ? 2048 : 4096} onReady={onReady} />
        <Base m={m} />
        <mesh geometry={m.solid} material={LIT} castShadow receiveShadow />
        <mesh geometry={m.glow} material={BRIGHT} />
        {m.more && <mesh geometry={m.more.solid} material={LIT} castShadow receiveShadow />}
        {m.more && <mesh geometry={m.more.glow} material={BRIGHT} />}
        {place === "cinch" && <Screens geometry={m.screens} />}
        {lamps.length > 0 && <Many at={lamps} size={[0.24, 0.34, 0.24]} material={LAMP} cast={false} />}
        <mesh geometry={m.rail.left} material={RAIL} castShadow receiveShadow />
        <mesh geometry={m.rail.right} material={RAIL} castShadow receiveShadow />
        <Many at={m.rail.ties} size={[0.84, 0.08, 0.14]} material={FRAME} />
        <Many at={m.rail.posts} size={[0.14, 1, 0.14]} material={FRAME} />
        {m.signs.map((s) => (
          <Sign key={s.id} s={s} onPaint={wake} />
        ))}
        <Marble at={m.ball} band={palette[m.stop]!.top} />
      </Canvas>
    );
  };
}

/* If the 3D part cannot be loaded, the frame stays and the rest of the page is untouched. */
const Stage = dynamic(() => load().catch(() => (_: StageProps) => null), { ssr: false });

/** Safari reports a pinch on a trackpad with its own event. */
type Pinch = Event & { scale: number };

/** The angle each place is first seen from: to the right of the marble's way, and above. */
const START: Record<Place, [yaw: number, pitch: number]> = { cinch: [0.48, 0.5], metaortho: [0.75, 0.42], dumbo: [0.42, 0.58] };

/** How close each model starts. At 1 the whole board fits at every angle, which leaves the model small in its frame. */
const NEAR: Record<Place, number> = { cinch: 1.3, metaortho: 1.22, dumbo: 1.34 };

export default function Diorama({ place }: { place: Place }) {
  const { hash, name, shows } = PLACES[place];
  const view = useRef<HTMLDivElement>(null);
  const hand = useRef<Hand>({ yaw: START[place][0], pitch: START[place][1], zoom: NEAR[place], spin: 0, held: false, paused: false, rest: 0, wake: () => {} });
  /** The fingers or the mouse on the stage, where each was last seen, and when. */
  const down = useRef(new Map<number, { x: number; y: number; t: number }>());
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [ready, setReady] = useState(false);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [can, setCan] = useState(true);
  const [still, setStill] = useState(false);
  const [tall, setTall] = useState(false);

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
    /* A tall stage sees the model closer to end on and from higher up, so it fills more of the frame. */
    if (narrow.matches) Object.assign(hand.current, { yaw: START[place][0] * 0.45, pitch: 0.62 });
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
    h.spin = 0;
    h.rest = performance.now() + 1800;
    h.wake();
  };

  return (
    <section className="dio wrap" data-place={place} aria-label={`${name} as a model`}>
      <div className="dio-stage">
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
        <span>{name} on the ride.{can && " Drag to turn."}</span>
        <A href={`/#${hash}`}>Ride through it</A>
      </p>
    </section>
  );
}
