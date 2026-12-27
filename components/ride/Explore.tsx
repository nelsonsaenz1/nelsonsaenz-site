"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { BackSide, CatmullRomCurve3, Color, CustomBlending, Euler, MathUtils, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, type BufferGeometry, type DirectionalLight, type FogExp2, type Mesh, type PerspectiveCamera } from "three";
import { curve, LEN, stops, UP, WATER } from "@/lib/ride";
import { live } from "./signs";
import "./explore.css";

/**
 * Explore: leave the rail and fly round the world.
 * `ExploreRig` goes inside the canvas and moves the camera while `live.explore`
 * is true. `ExploreUI` goes over the picture, inside `.ride-view`, and holds the
 * button that turns it on and off, the controls, and the sheet of glass that is
 * dragged to look round. The two talk through `fly`.
 * A visitor can fly by hand, pick a place from the list and be flown there, or
 * take the tour. `PLACES` and `TOUR` hold every position.
 * While `live.explore` is true the ride leaves the camera alone, the keys and the
 * marble's hop are off, and `.ride` carries `data-explore`.
 *
 * `?explore=x,y,z,yaw,pitch` in the address starts out flying at that spot, to
 * check a view. The angles are in degrees. Yaw 0 looks the way the marble travels
 * and turns to the right. Pitch is up from level.
 */

type Three = readonly [number, number, number];
/** Somewhere to be flown to: where the camera ends up and what it looks at, in world numbers. A phone sees a narrow slice, so it may stand somewhere else. `level` is the stop whose colors the view wears. */
type Place = { name: string; level: number; at: Three; look: Three; tall?: readonly [at: Three, look: Three] };

/**
 * The places to go, in the order the list shows them: the eight stops, then the
 * sights that the rail never comes near. The sights are big things seen from far
 * enough off that a box moved here or there does not spoil the view.
 */
const PLACES: readonly Place[] = [
  { name: "Start", level: 0, at: [18, 20, 16], look: [-4, 13, -30] },
  { name: "Cinch", level: 1, at: [-20, 16, -62], look: [4, 9, -108], tall: [[-16, 18, -50], [4, 10, -100]] },
  { name: "MetaOrtho", level: 2, at: [-21, 18, -119], look: [6, 5, -172] },
  { name: "Agents", level: 3, at: [5.4, 7.4, -211], look: [8.4, 7.7, -236], tall: [[6.2, 7.2, -209], [8.6, 7.6, -236]] },
  { name: "Glacwell", level: 4, at: [24, 16, -272], look: [0, 6, -305] },
  { name: "Integrations", level: 5, at: [-6.2, 7.6, -338], look: [-7.2, 2.6, -360], tall: [[-6, 7.6, -334], [-7.2, 3, -360]] },
  { name: "King & Co", level: 6, at: [-22, 16, -404], look: [2, 5, -440] },
  { name: "Contact", level: 7, at: [3, 8.4, -478], look: [12, 3.6, -504], tall: [[5.8, 9.4, -472], [8.7, 3.4, -506]] },
  { name: "Old bridge", level: 1, at: [-60, 30, -30], look: [10, 74, -140], tall: [[24, 28, -24], [104, 84, -140]] },
  { name: "Port", level: 4, at: [62, 20, -178], look: [142, 19, -218], tall: [[62, 20, -178], [142, 22, -210]] },
  { name: "New bridge", level: 6, at: [60, 26, -300], look: [-20, 74, -412], tall: [[50, 30, -296], [-60, 88, -412]] },
  { name: "Big wheel", level: 7, at: [-26, 20, -440], look: [-68, 16, -478] },
  { name: "Coaster", level: 7, at: [22, 24, -492], look: [66, 8, -520] },
  { name: "Round window", level: 7, at: [96, 146, -600], look: [148, 128, -706], tall: [[56, 148, -572], [148, 128, -704]] },
  { name: "Lantern", level: 7, at: [-66, 240, -716], look: [12, 270, -900] },
  { name: "Fold", level: 7, at: [-30, 262, -990], look: [270, 190, -1290] },
];
/** How many of those are stops. */
const STOPS = 8;

/**
 * The tour: the camera flies through every `at` in one line, looking along the
 * line that joins every `look`. `name` is what the page calls that stretch. It
 * goes down the river under both bridges, through the round window, round the
 * lantern and out to where the city folds up.
 */
const TOUR: readonly { name: string; at: Three; look: Three }[] = [
  { name: "Start", at: [20, 24, 24], look: [-4, 14, -40] },
  { name: "Old bridge", at: [36, 33, -36], look: [0, 72, -140] },
  { name: "Old bridge", at: [33, 41, -122], look: [70, 52, -250] },
  { name: "Port", at: [42, 58, -190], look: [180, 30, -258] },
  { name: "Port", at: [40, 55, -262], look: [150, 36, -352] },
  { name: "New bridge", at: [34, 40, -335], look: [-20, 72, -420] },
  { name: "Big wheel", at: [8, 38, -400], look: [-62, 20, -482] },
  { name: "Big wheel", at: [-20, 31, -440], look: [-46, 16, -530] },
  { name: "Coaster", at: [-8, 25, -468], look: [58, 8, -492] },
  { name: "Coaster", at: [16, 24, -488], look: [68, 9, -498] },
  { name: "Coaster", at: [20, 44, -514], look: [74, 13, -508] },
  { name: "Round window", at: [32, 100, -546], look: [126, 98, -650] },
  { name: "Round window", at: [62, 146, -574], look: [146, 129, -696] },
  { name: "Round window", at: [112, 148, -622], look: [152, 129, -712] },
  { name: "Round window", at: [150, 134, -700], look: [150, 146, -800] },
  { name: "Lantern", at: [126, 190, -768], look: [10, 262, -900] },
  { name: "Lantern", at: [10, 238, -752], look: [0, 272, -900] },
  { name: "Lantern", at: [-98, 256, -800], look: [0, 272, -900] },
  { name: "Fold", at: [-112, 264, -910], look: [150, 210, -1190] },
  { name: "Fold", at: [-30, 262, -990], look: [270, 190, -1290] },
];
/** How fast the tour goes, in units a second. */
const CRUISE = 19;

/** Units a second, and the same with the fast key held. */
const SPEED = 40;
const FAST = 120;
/** How fast the J, L, I and K keys turn the view, in radians a second. */
const TURN = 1.2;
const RAD = Math.PI / 180;
const TILT = 80 * RAD;
/** As far as the camera may go: over the water, under the top of the sky, and inside the edge of the city. */
const LOW = new Vector3(-560, -4.6, -1560);
const HIGH = new Vector3(560, 420, 260);
/** How far from each of those the flight begins to slow, so nobody hits a wall of air. */
const SOFT = new Vector3(60, 14, 60);
/** The way the light falls when the ride has not set it yet: down, ahead and to the right, as it does at the first stop. */
const LIGHT = new Vector3(10.2, -15.9, -14.5).normalize();
/** Half the width and height of the ground that shadows cover (the light's own camera in `Scene.tsx`). */
const SHADE = [52, 46] as const;

type Spot = { at: Vector3; yaw: number; pitch: number };
/** What the camera has been asked to fly to by itself: one spot, or the whole tour. */
type Goal = { kind: "spot"; to: Spot; place: number; cut: boolean } | { kind: "tour" };

/** What the page's controls ask for, and what the camera is doing about it. */
const fly = {
  /** "back" is the short flight home, after the visitor has asked for the ride again. */
  mode: "off" as "off" | "fly" | "back",
  /** Where the address asked to start. */
  start: null as Spot | null,
  /** The view is where the visitor has dragged to. The camera follows it. */
  yaw: 0,
  pitch: 0,
  keys: new Set<string>(),
  /** The square pad on a touch screen: right and forward, each from -1 to 1. */
  stick: { x: 0, y: 0 },
  /** The two small buttons: 1 up, -1 down. */
  lift: 0,
  /** Where the camera is flying itself to, if it is. Any key, drag or touch clears it. */
  goal: null as Goal | null,
  /** Called when a flight ends by itself. */
  landed: null as ((place: number) => void) | null,
  /** Called with the nearest place, how many squares of speed to light, and the stop whose colors are up, when any of them changes. */
  say: null as ((name: string, pace: number, level: number) => void) | null,
  /** Counts each time the visitor sets off, so the camera knows to start from where it is. */
  trip: 0,
  /** True while there is a camera to move. */
  rig: false,
  /** Called when that changes, so the button is only there while it works. */
  told: null as ((up: boolean) => void) | null,
};

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const rest = () => {
  fly.keys.clear();
  fly.stick.x = fly.stick.y = fly.lift = 0;
};
const held = (...codes: string[]) => (codes.some((c) => fly.keys.has(c)) ? 1 : 0);

/** The numbers after ?explore= in the address. */
function asked(): Spot | null {
  const raw = new URLSearchParams(location.search).get("explore");
  const n = (raw ?? "").split(",").map(Number);
  if (!raw || n.length < 3 || !n.every(Number.isFinite)) return null;
  return { at: new Vector3(n[0], n[1], n[2]).clamp(LOW, HIGH), yaw: (n[3] ?? 0) * RAD, pitch: MathUtils.clamp((n[4] ?? 0) * RAD, -TILT, TILT) };
}

/** The yaw and pitch of a direction one unit long. */
const heading = (d: Vector3) => ({ yaw: Math.atan2(d.x, -d.z), pitch: MathUtils.clamp(Math.asin(MathUtils.clamp(d.y, -1, 1)), -TILT, TILT) });

const spot = (at: Three, look: Three): Spot => {
  const a = new Vector3(...at);
  return { at: a, ...heading(new Vector3(...look).sub(a).normalize()) };
};
/** The short way round from one angle to another. */
const round = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** A step from 0 to 1 that starts and ends at rest. */
const ease = (x: number) => MathUtils.smootherstep(x, 0, 1);

/**
 * Where there is something to fly into. The world is cut into cubes, and a cube
 * that any wall, roof or deck passes through is marked. It is worked out from the
 * boxes themselves the first time it is needed, so it is right whatever is built.
 */
const CUBE = 6;
const SPAN = [203, 75, 318] as const;
const FROM = [-608, -8, -1604] as const;
function solidity(shapes: BufferGeometry[]) {
  const full = new Uint8Array(SPAN[0] * SPAN[1] * SPAN[2]);
  const cell = (x: number, y: number, z: number) => {
    const i = Math.floor((x - FROM[0]) / CUBE);
    const j = Math.floor((y - FROM[1]) / CUBE);
    const k = Math.floor((z - FROM[2]) / CUBE);
    return i < 0 || j < 0 || k < 0 || i >= SPAN[0] || j >= SPAN[1] || k >= SPAN[2] ? -1 : (k * SPAN[1] + j) * SPAN[0] + i;
  };
  for (const g of shapes) {
    const p = g.getAttribute("position").array;
    /* Every face is four corners in a row, going round it. */
    for (let v = 0; v + 11 < p.length; v += 12) {
      const [ax, ay, az] = [p[v]!, p[v + 1]!, p[v + 2]!];
      const [ux, uy, uz] = [p[v + 3]! - ax, p[v + 4]! - ay, p[v + 5]! - az];
      const [wx, wy, wz] = [p[v + 9]! - ax, p[v + 10]! - ay, p[v + 11]! - az];
      const m = Math.ceil((Math.abs(ux) + Math.abs(uy) + Math.abs(uz)) / 5) || 1;
      const n = Math.ceil((Math.abs(wx) + Math.abs(wy) + Math.abs(wz)) / 5) || 1;
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
          const [a, b] = [(i + 0.5) / m, (j + 0.5) / n];
          const c = cell(ax + ux * a + wx * b, ay + uy * a + wy * b, az + uz * a + wz * b);
          if (c >= 0) full[c] = 1;
        }
      }
    }
  }
  /** Whether anything stands within a few units of a point. */
  return (p: Vector3, room = 5) => {
    for (const [x, y, z] of [[0, 0, 0], [room, 0, 0], [-room, 0, 0], [0, room, 0], [0, -room, 0], [0, 0, room], [0, 0, -room]] as const) {
      const c = cell(p.x + x, p.y + y, p.z + z);
      if (c >= 0 && full[c]) return true;
    }
    return false;
  };
}

/** A way through the air: up, along and down. `hop` is how far it rises, and `bow` how far it swings out to one side. */
type Course = { from: Vector3; to: Vector3; hop: number; bow: Vector3; far: number };
/** Where a course is at `u`, from 0 to 1. The rise comes first and the fall last, with the distance covered between them. */
function along(c: Course, u: number, out: Vector3) {
  const k = ease(u);
  out.lerpVectors(c.from, c.to, k);
  out.y += c.hop * MathUtils.smootherstep(u, 0, 0.42) * (1 - MathUtils.smootherstep(u, 0.58, 1));
  return out.addScaledVector(c.bow, Math.sin(Math.PI * k) ** 2);
}
/** Tries low and straight first, then higher and wider, and takes the first way that meets nothing. If every way meets something it takes the one that meets least. */
function plot(from: Vector3, to: Vector3, meets: (p: Vector3) => boolean): Course {
  const far = from.distanceTo(to);
  const side = new Vector3(to.z - from.z, 0, from.x - to.x).normalize();
  const p = new Vector3();
  let best: Course | null = null;
  let least = Infinity;
  for (const hop of [far * 0.04, far * 0.08 + 3, far * 0.12 + 8, 30, 42, 55, 70, 90, 110, 140, 175, 215, 260, 310, 370]) {
    if (Math.max(from.y, to.y) + hop > HIGH.y + 40 || hop > far + 60) continue;
    for (const swing of [0, 0.1, -0.1, 0.22, -0.22, 0.36, -0.36, 0.55, -0.55]) {
      const c = { from, to, hop, bow: side.clone().multiplyScalar(swing * far), far };
      let price = hop + Math.abs(swing) * far * 0.6;
      const n = Math.ceil(far / 5) + 12;
      for (let i = 1; i < n && price < least; i++) {
        along(c, i / n, p);
        /* Both ends are open air already, or the visitor could not be there. */
        if (p.distanceTo(from) < 14 || p.distanceTo(to) < 14) continue;
        if (Math.abs(p.x) > HIGH.x || p.y > HIGH.y + 12 || p.y < LOW.y) price += 400;
        else if (meets(p)) price += 200;
      }
      if (price < least) {
        least = price;
        best = c;
      }
    }
  }
  return best ?? { from, to, hop: 60, bow: new Vector3(), far };
}

/** The tour as two smooth lines: the one the camera flies and the one it looks along. */
const tour = () => {
  const at = new CatmullRomCurve3(TOUR.map((t) => new Vector3(...t.at)), false, "centripetal");
  const look = new CatmullRomCurve3(TOUR.map((t) => new Vector3(...t.look)), false, "catmullrom", 0.5);
  at.arcLengthDivisions = 600;
  return { at, look, long: at.getLength() };
};

/** Which way the tour looks after a distance flown. It is the average of the way just behind and just ahead, so the view never jerks from one sight to the next. */
function facing(line: ReturnType<typeof tour>, flown: number) {
  const sum = new Vector3();
  const at = new Vector3();
  const look = new Vector3();
  for (let k = -3; k <= 3; k++) {
    const u = line.at.getUtoTmapping(MathUtils.clamp(flown + k * 7, 0, line.long) / line.long, 0);
    sum.add(line.look.getPoint(u, look).sub(line.at.getPoint(u, at)).normalize());
  }
  return heading(sum.normalize());
}

/** Where the ride's own camera belongs, and what it looks at. The same sums as `Marble` in `Scene.tsx`. If the two drift apart, the last step of the way home is a small glide and nothing worse. */
function seat(wide: boolean, eye: Vector3, aim: Vector3) {
  const p = MathUtils.clamp(live.p, 0, 1);
  const ball = curve.getPointAt(p);
  const t = curve.getTangentAt(p);
  const side = new Vector3().crossVectors(t, UP).normalize();
  const open = 1 - MathUtils.smoothstep(p, 0, 0.05);
  eye.copy(ball).addScaledVector(t, -(wide ? 8.5 : 10.5) - open * 6).addScaledVector(UP, (wide ? 1.9 : 2.2) + open * 1.2).addScaledVector(side, wide ? -1.2 : 0);
  const rise = (wide ? 1.5 : 0) * (1 - MathUtils.smoothstep(Math.abs(p * 7 - 3), 0.04, 0.3));
  aim.copy(ball).addScaledVector(t, 7).addScaledVector(side, wide ? -2.5 : 0).addScaledVector(UP, (wide ? 0.2 : -2.6) + rise);
}

/**
 * The camera. The page draws its first words before the 3D code has arrived, and
 * this file is part of that first load, so the 3D library and the scene's shaders are
 * not named at the top.
 * `ExploreRig` asks for them once the canvas is up, when they are already in hand.
 */
const makeRig = ({ useFrame }: typeof import("@react-three/fiber"), { mist, palette, SKY, sky }: typeof import("./state"), { boards, world }: typeof import("./world"), { city }: typeof import("./towers")) =>
  function Rig() {
    const far = useRef<Mesh>(null);
    /*
     * The far sea's paint. `uOn` brings it in, from 0 to 1. It lies over the
     * water as a thin coat: clear up close, where the water draws itself, and
     * solid past the edge of the sheet. From high up it adds what a flat color
     * lacks: long swells, glints, a broken path of light under the sun, and a few
     * boats with their lamps on. The material is made here and not as an element,
     * because the canvas library copies an element's plain numbers, and then
     * changing them here would do nothing.
     */
    const sea = useMemo(
      () =>
        new ShaderMaterial({
          side: BackSide,
          depthWrite: false,
          /* Mixed over the water by hand. Marked transparent, it would be drawn after the city and over it. */
          blending: CustomBlending,
          blendSrcAlpha: OneFactor,
          blendDstAlpha: OneMinusSrcAlphaFactor,
          uniforms: { ...sky, uOn: { value: 0 } },
          vertexShader: "varying vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `${SKY}
            uniform float uOn; varying vec3 vO;
            float at2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
            /* Dashes lying on the water in a grid of cells, one size of cell at a time. \`few\` is the share left empty, \`px\` how much water one pixel covers. */
            float dashes(vec2 P, vec2 size, float few, vec2 px) {
              vec2 g = P / size;
              g.x += at2(vec2(floor(g.y), size.y)) * 7.0;
              vec2 cell = floor(g);
              float h = at2(cell + size.y);
              vec2 off = abs(fract(g) - 0.5);
              vec2 half2 = vec2(0.16 + 0.26 * fract(h * 71.0), 0.13);
              vec2 w = px / size;
              vec2 in2 = 1.0 - smoothstep(half2 - w * 0.5, half2 + w * 0.5, off);
              return in2.x * in2.y * step(few, h) * smoothstep(0.1, 0.4, abs(fract(h * 37.0 + uTime * 0.09) - 0.5) * 2.0);
            }
            void main() {
              vec3 d = normalize(vO);
              float w = fwidth(d.y);
              float under = 1.0 - smoothstep(-w, w, d.y);
              if (under <= 0.0) discard;
              float high = cameraPosition.y - ${WATER.toFixed(1)};
              float far = high / max(-d.y, 0.00001);
              vec3 flat3 = offing(-d.y);
              vec3 c = flat3;
              float cover = smoothstep(1000.0, 1420.0, far);
              float show = smoothstep(18.0, 70.0, high) * smoothstep(90.0, 260.0, far);
              if (show > 0.0 && far < 9000.0) {
                vec2 P = cameraPosition.xz + d.xz * far;
                float eye = uPx / 1.5;
                vec2 px = vec2(eye * far, eye * far * far / high);
                /* The cells grow with distance, each size giving way to the next, so a dash is about as big on the screen wherever it lies. */
                float level = log2(far / 70.0);
                float l = floor(level);
                float k = smoothstep(0.0, 1.0, fract(level));
                float s = exp2(l);
                float fine = 1.0 - smoothstep(0.5, 1.6, px.y / (1.6 * s));
                float thin = exp(-far / 1700.0);
                /* The swell: long bands a shade lighter or darker than the water. */
                float dark = mix(dashes(P, vec2(26.0, 4.4) * s, 0.45, px), dashes(P, vec2(52.0, 8.8) * s, 0.45, px), k);
                float pale = mix(dashes(P + 91.0, vec2(17.0, 3.1) * s, 0.55, px), dashes(P + 91.0, vec2(34.0, 6.2) * s, 0.55, px), k);
                float a = 0.42 * dark * thin;
                c = mix(c, uDeep, a);
                cover = max(cover, a > 0.0 ? 1.0 - (1.0 - cover) * (1.0 - a) : cover);
                /* Light on it. It gathers under the sun into a path that is wider near by. */
                float turn = atan(d.x * uSun.z - d.z * uSun.x, d.x * uSun.x + d.z * uSun.z);
                float wide = 0.055 + 0.1 * smoothstep(0.02, 0.5, -d.y);
                float path = exp(-turn * turn / (wide * wide));
                float few = mix(0.93, 0.2, path);
                float lit = mix(dashes(P + 37.0, vec2(6.0, 1.6) * s, few, px), dashes(P + 37.0, vec2(12.0, 3.2) * s, few, px), k) * mix(0.4, 1.0, fine);
                float shine = max(lit * mix(0.5 * thin, 0.85, path), 0.3 * path * exp(-far / 5000.0) * (1.0 - fine));
                vec3 light = blend(uHorizon, uGlow, 0.35 + 0.65 * path);
                float b = max(shine, 0.26 * pale * thin);
                /* A few boats a long way out, each a lamp and the streak it leaves on the water. */
                vec2 plot = floor(P / 130.0);
                float h = at2(plot + 5.0);
                vec2 Q = (plot + 0.25 + 0.5 * vec2(fract(h * 17.0), fract(h * 53.0))) * 130.0;
                vec3 to = normalize(vec3(Q.x, ${WATER.toFixed(1)}, Q.y) - cameraPosition);
                vec2 gap = vec2(dot(d - to, normalize(vec3(-d.z, 0.0, d.x))), d.y - to.y) / uPx;
                float lamp = 1.0 - smoothstep(1.0, 1.7, length(gap));
                float streak = (1.0 - smoothstep(0.4, 1.0, abs(gap.x))) * step(gap.y, 0.0) * smoothstep(-11.0, 0.0, gap.y) * smoothstep(-0.2, 0.2, sin(gap.y * 2.2)) * 0.45;
                float boat = step(0.7, h) * max(lamp, streak) * smoothstep(3200.0, 1500.0, far);
                light = mix(light, uGlow, step(b, boat));
                b = max(b, boat) * show;
                cover = 1.0 - (1.0 - cover) * (1.0 - b);
                c = mix(c, light, b / max(cover, 0.001));
              }
              gl_FragColor = vec4(c, cover * under * uOn);
              #include <colorspace_fragment>
            }`,
        }),
      [],
    );
    useEffect(() => () => sea.dispose(), [sea]);
    const shown = sea.uniforms.uOn!;
    const v = useRef({
      trip: 0,
      yaw: 0,
      pitch: 0,
      speed: new Vector3(),
      want: new Vector3(),
      ahead: new Vector3(),
      side: new Vector3(),
      turn: new Euler(0, 0, 0, "YXZ"),
      eye: new Vector3(),
      aim: new Vector3(),
      to: new Vector3(),
      /* A flight the camera makes by itself, home included: its way, how long it takes, how much of it is done, and which way it faced and will face. */
      goal: null as Goal | null,
      course: null as Course | null,
      span: 0,
      gone: 0,
      yaw0: 0,
      pitch0: 0,
      /* The tour: its two lines, and how many units of it are flown. Before that it flies to where the tour begins. */
      line: null as ReturnType<typeof tour> | null,
      flown: -1,
      ramp: 0,
      meets: null as ReturnType<typeof solidity> | null,
      /* What the page was last told, and what it was worked out from. */
      last: new Vector3(),
      went: new Vector3(),
      rate: 0,
      place: -1,
      pace: -1,
      level: -1,
      /* The colors now up, once the visitor has left the ride. */
      tones: null as { top: Color; horizon: Color; glow: Color; deep: Color } | null,
      /* The light. */
      lamp: null as DirectionalLight | null,
      sun: LIGHT.clone(),
      across: new Vector3(),
      up: new Vector3(),
      spot: new Vector3(),
      ridden: false,
      /* How far every sign's stretch of rail is widened now, from 0 to 1, and the signs it was done to with the stretch each one had. */
      open: 0,
      tall: false,
      signs: new Map<{ from: number; to: number }, readonly [number, number]>(),
    }).current;

    /**
     * The signs. Each one shows only while the marble is on its own stretch of the
     * rail. A visitor flies to places the marble is not at, and would find blank
     * boards there. So the stretches grow to cover the whole rail while flying, and
     * shrink back on the way home. The mist and the walls still hide a sign as before.
     */
    const reveal = (k: number, tall: boolean) => {
      if (k === v.open && (k === 0 || tall === v.tall)) return;
      v.open = k;
      v.tall = tall;
      for (const p of Object.values(boards(tall).planes)) if (!v.signs.has(p)) v.signs.set(p, [p.from, p.to]);
      for (const [p, [from, to]] of v.signs) {
        p.from = from - k * 1.2;
        p.to = to + k * 1.2;
      }
      if (k === 0) v.signs.clear();
    };

    useEffect(
      () => () => {
        reveal(0, v.tall);
        fly.rig = false;
        fly.told?.(false);
      },
      [],
    );

    /** Sets out for a spot by itself. */
    const depart = (from: Vector3, to: Vector3) => {
      v.meets ??= solidity([city().geometry, ...world().parts.map((p) => p.geometry), boards(v.tall).solid]);
      v.course = plot(from.clone(), to.clone(), v.meets);
      v.span = MathUtils.clamp(1.5 + v.course.far / 260, 2, 4);
      v.gone = 0;
      v.yaw0 = v.yaw;
      v.pitch0 = v.pitch;
    };
    /** Takes the camera one step along its course, turning it to face a spot's way as it goes. On a long way it leans toward where it is going. */
    const step = (cam: PerspectiveCamera, dt: number, face: { yaw: number; pitch: number }) => {
      const c = v.course!;
      v.gone = Math.min(1, v.gone + dt / v.span);
      along(c, v.gone, cam.position);
      const k = ease(v.gone);
      const turn = round(v.yaw0, face.yaw);
      const lean = MathUtils.clamp(round(v.yaw0 + turn / 2, Math.atan2(c.to.x - c.from.x, c.from.z - c.to.z)), -1.4, 1.4);
      const long = MathUtils.smoothstep(c.far, 80, 400) * Math.sin(Math.PI * k) ** 2;
      v.yaw = v.yaw0 + turn * k + lean * long * 0.6;
      v.pitch = v.pitch0 + (face.pitch - v.pitch0) * k - long * 0.12;
      cam.quaternion.setFromEuler(v.turn.set(v.pitch, -v.yaw, 0));
    };
    /** Works out the nearest place and the speed, and tells the page if either has changed. */
    const report = (at: Vector3, dt: number) => {
      v.went.subVectors(at, v.last).divideScalar(Math.max(dt, 0.001));
      v.last.copy(at);
      v.rate += (Math.min(v.went.length(), 400) - v.rate) * (1 - Math.exp(-dt * 6));
      const pace = Math.min(8, Math.round(8 * Math.sqrt(v.rate / FAST)));
      let place = v.place;
      const off = (i: number) => {
        const p = PLACES[i]!;
        const [a, b] = v.tall && p.tall ? p.tall : [p.at, p.look];
        return Math.min(Math.hypot(a[0] - at.x, a[1] - at.y, a[2] - at.z), Math.hypot(b[0] - at.x, b[1] - at.y, b[2] - at.z));
      };
      if (fly.goal?.kind === "spot") place = fly.goal.place;
      else if (fly.goal?.kind === "tour" && v.line && v.flown >= 0) {
        const t = v.line.at.getUtoTmapping(v.flown / v.line.long, 0) * (TOUR.length - 1);
        place = PLACES.findIndex((p) => p.name === TOUR[Math.min(TOUR.length - 1, Math.round(t))]!.name);
      } else if (!fly.goal) PLACES.forEach((_, i) => { if (place < 0 || off(i) < off(place) - 6) place = i; });
      /* Near a place the sky is that place's. Between places it goes by how far down the river the camera is, as on the ride. */
      const level = place >= 0 && (fly.goal || off(place) < 40) ? PLACES[place]!.level : MathUtils.clamp(Math.floor((-at.z / LEN) * (stops.length - 1) + 0.3), 0, stops.length - 1);
      if (place === v.place && pace === v.pace && level === v.level) return;
      v.place = place;
      v.pace = pace;
      v.level = level;
      fly.say?.(PLACES[place]?.name ?? "", pace, level);
    };

    /* This runs before everything else in the frame, so the sky, the water and the signs are all placed for the camera as it is now. */
    useFrame(({ camera, size }, delta) => {
      /* The first frame is the first moment there is a camera to fly. */
      if (!fly.rig) {
        fly.rig = true;
        fly.told?.(true);
      }
      const tall = size.width <= size.height;
      if (far.current) far.current.visible = fly.mode !== "off";
      if (fly.mode === "off") {
        v.ridden = true;
        v.tones = null;
        shown.value = 0;
        reveal(0, tall);
        return;
      }
      const dt = Math.min(delta, 0.1);
      const still = calm();
      const cam = camera as PerspectiveCamera;

      if (v.trip !== fly.trip) {
        v.trip = fly.trip;
        live.explore = true;
        v.speed.set(0, 0, 0);
        v.course = v.goal = null;
        v.place = v.pace = v.level = -1;
        v.rate = 0;
        if (fly.start) {
          cam.position.copy(fly.start.at);
          fly.yaw = fly.start.yaw;
          fly.pitch = fly.start.pitch;
          fly.start = null;
        } else {
          /* Set off from the view already on the screen. If the ride has not drawn one yet, use the view it would have. */
          if (!v.ridden) {
            seat(size.width > size.height, v.eye, v.aim);
            cam.position.copy(v.eye);
            cam.lookAt(v.aim);
          }
          cam.getWorldDirection(v.ahead);
          Object.assign(fly, heading(v.ahead));
        }
        v.yaw = fly.yaw;
        v.pitch = fly.pitch;
        v.last.copy(cam.position);
      }

      if (fly.mode === "back") {
        /* Home again, turning to face down the rail on the way. */
        seat(size.width > size.height, v.eye, v.aim);
        if (v.goal || !v.course) {
          v.goal = null;
          depart(cam.position, v.eye);
          v.span = MathUtils.clamp(v.course!.far / 260, 0.7, 3.4);
        }
        if (still) v.gone = 1;
        /* The page can be scrolled again by now, so the seat may have moved since the flight began. */
        v.course!.to.copy(v.eye);
        step(cam, dt, heading(v.ahead.subVectors(v.aim, v.eye).normalize()));
        shown.value = Math.min(shown.value, 1 - v.gone);
        reveal(shown.value, tall);
        far.current?.position.copy(cam.position);
        if (v.gone >= 1) {
          v.course = null;
          fly.mode = "off";
          live.explore = false;
        }
        return;
      }

      /* A new place was picked, or the tour began, or the visitor took the camera back. */
      if (fly.goal !== v.goal) {
        /* Taken back in the middle of a flight, the camera coasts to a stop, slowly enough to stay near where it was. */
        if (!fly.goal && !still) v.speed.copy(v.went).clampLength(0, 24);
        v.goal = fly.goal;
        v.course = null;
        v.flown = -1;
        const g = v.goal;
        if (g) v.speed.set(0, 0, 0);
        if (g?.kind === "spot") {
          if (g.cut) {
            cam.position.copy(g.to.at);
            v.yaw = g.to.yaw;
            v.pitch = g.to.pitch;
            v.last.copy(cam.position);
          } else depart(cam.position, g.to.at);
        } else if (g) {
          v.line ??= tour();
          depart(cam.position, v.line.at.getPoint(0, v.to));
        }
      }
      const g = v.goal;
      if (g) {
        shown.value = still ? 1 : Math.min(1, shown.value + dt / 0.8);
        reveal(shown.value, tall);
        let over = false;
        if (g.kind === "spot") {
          if (v.course) step(cam, dt, g.to);
          else cam.quaternion.setFromEuler(v.turn.set(v.pitch, -v.yaw, 0));
          over = !v.course || v.gone >= 1;
        } else if (v.line) {
          const line = v.line;
          if (v.flown < 0) {
            step(cam, dt, facing(line, 0));
            if (v.gone >= 1) v.flown = v.ramp = 0;
          } else {
            /* One steady speed, with a gentle start and a gentle end. */
            v.ramp = Math.min(1, v.ramp + dt / 2.5);
            const pace = Math.min(MathUtils.smoothstep(v.ramp, 0, 1), Math.sqrt((line.long - v.flown) / 45) + 0.03);
            v.flown = Math.min(line.long, v.flown + CRUISE * pace * dt);
            line.at.getPoint(line.at.getUtoTmapping(v.flown / line.long, 0), cam.position);
            const face = facing(line, v.flown);
            v.yaw += round(v.yaw, face.yaw);
            v.pitch = face.pitch;
            cam.quaternion.setFromEuler(v.turn.set(v.pitch, -v.yaw, 0));
            over = v.flown >= line.long;
          }
        }
        fly.yaw = v.yaw;
        fly.pitch = v.pitch;
        report(cam.position, dt);
        if (over) {
          fly.goal = v.goal = null;
          v.course = null;
          fly.landed?.(v.place);
        }
        far.current?.position.copy(cam.position);
        return;
      }

      /* Look. The keys turn the view as a drag does. */
      fly.yaw += (held("KeyL") - held("KeyJ")) * TURN * dt;
      fly.pitch = MathUtils.clamp(fly.pitch + (held("KeyI") - held("KeyK")) * TURN * dt, -TILT, TILT);
      const soft = still ? 1 : 1 - Math.exp(-dt * 22);
      v.yaw += (fly.yaw - v.yaw) * soft;
      v.pitch += (fly.pitch - v.pitch) * soft;
      cam.quaternion.setFromEuler(v.turn.set(v.pitch, -v.yaw, 0));

      /* Move. Forward is the way the view points, up and down included. */
      v.ahead.set(0, 0, -1).applyQuaternion(cam.quaternion);
      v.side.set(1, 0, 0).applyQuaternion(cam.quaternion);
      const right = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft") + fly.stick.x;
      const on = held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown") + fly.stick.y;
      const rise = held("KeyE", "Space") - held("KeyQ") + fly.lift;
      v.want.set(0, 0, 0).addScaledVector(v.ahead, on).addScaledVector(v.side, right).addScaledVector(UP, rise);
      const push = Math.min(1, v.want.length());
      /* The pad is slow near its middle and fast at its rim. The keys have Shift for that. */
      const rim = Math.max(Math.abs(fly.stick.x), Math.abs(fly.stick.y));
      const top = held("ShiftLeft", "ShiftRight") ? FAST : MathUtils.lerp(SPEED, FAST, MathUtils.smoothstep(rim, 0.75, 1));
      if (push > 0) v.want.normalize().multiplyScalar(push * top);
      v.speed.lerp(v.want, still ? 1 : 1 - Math.exp(-dt * 5));
      /* Near the edge of the world, over the water and under the sky the way out grows slower and slower, and the camera slides along. */
      for (const a of ["x", "y", "z"] as const) {
        const room = v.speed[a] > 0 ? HIGH[a] - cam.position[a] : cam.position[a] - LOW[a];
        v.speed[a] *= MathUtils.clamp(room / SOFT[a], 0, 1) ** 0.5;
      }
      cam.position.addScaledVector(v.speed, dt);
      for (const a of ["x", "y", "z"] as const) {
        const kept = MathUtils.clamp(cam.position[a], LOW[a], HIGH[a]);
        if (kept !== cam.position[a]) v.speed[a] = 0;
        cam.position[a] = kept;
      }
      shown.value = still ? 1 : Math.min(1, shown.value + dt / 0.8);
      reveal(shown.value, tall);
      report(cam.position, dt);
      far.current?.position.copy(cam.position);
    }, -1);

    /**
     * The colors. On the ride they belong to the stop the marble is at. A visitor
     * who flies to another place finds that place's own sky over it. The ride
     * sets its colors earlier in every frame, so they come back by themselves.
     */
    useFrame(({ scene }, delta) => {
      const level = palette[v.level];
      if (!live.explore || !level || performance.now() < live.party) return;
      const now = [sky.uTop.value, sky.uHorizon.value, sky.uGlow.value, sky.uDeep.value] as const;
      const t = (v.tones ??= { top: now[0].clone(), horizon: now[1].clone(), glow: now[2].clone(), deep: now[3].clone() });
      if (fly.mode === "back") {
        const k = MathUtils.smoothstep(v.gone, 0, 1);
        now[0].lerpColors(t.top, now[0], k);
        now[1].lerpColors(t.horizon, now[1], k);
        now[2].lerpColors(t.glow, now[2], k);
        now[3].lerpColors(t.deep, now[3], k);
      } else {
        const k = calm() ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 1.7);
        now[0].copy(t.top.lerp(level.top, k));
        now[1].copy(t.horizon.lerp(level.horizon, k));
        now[2].copy(t.glow.lerp(level.accent, k));
        now[3].copy(t.deep.lerp(level.deep, k));
      }
      mist.copy(now[1]).lerp(now[3], 0.3);
      if (scene.fog) (scene.fog as FogExp2).color.copy(mist);
    });

    /**
     * The light. The ride aims it from its own camera to the marble, so from
     * anywhere else it would swing about, or shine up from the water. While
     * flying it keeps the angle it had on the ride, and the ground its shadows
     * cover goes where the visitor goes. The ride takes it back by itself.
     */
    useFrame(({ camera, scene }) => {
      v.lamp ??= (scene.getObjectByProperty("isDirectionalLight", true) as DirectionalLight | undefined) ?? null;
      const lamp = v.lamp;
      if (!lamp) return;
      if (!live.explore) {
        v.sun.subVectors(lamp.target.position, lamp.position).normalize();
        return;
      }
      v.ahead.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0);
      if (v.ahead.lengthSq() > 0) v.ahead.normalize();
      v.spot.copy(camera.position).addScaledVector(v.ahead, 34);
      v.spot.y = MathUtils.clamp(v.spot.y - 2, -5, 16);
      /* Moved in whole steps of the shadow picture, so the edges of shadows do not crawl. */
      v.across.crossVectors(UP, v.sun).normalize();
      v.up.crossVectors(v.sun, v.across);
      const a = v.spot.dot(v.across);
      const b = v.spot.dot(v.up);
      const sa = (SHADE[0] * 2) / 1024;
      const sb = (SHADE[1] * 2) / 1024;
      v.spot.addScaledVector(v.across, Math.round(a / sa) * sa - a).addScaledVector(v.up, Math.round(b / sb) * sb - b);
      lamp.target.position.copy(v.spot);
      lamp.position.copy(v.spot).addScaledVector(v.sun, -150);
      lamp.target.updateMatrixWorld();
    });
    /**
     * The far sea. The water is a square sheet that ends 1500 units out. From the
     * rail its edge is as good as the horizon, but from high up the edge drops into
     * view, crooked. So while flying, everything under the horizon that the sheet
     * does not reach is painted the color the water has by then, and from high up
     * the water in between gets its glints and swells. It is drawn after the water
     * and before everything that stands in it.
     */
    return (
      <mesh ref={far} visible={false} scale={890} frustumCulled={false} renderOrder={-2.9}>
        <sphereGeometry args={[1, 48, 12, 0, Math.PI * 2, Math.PI * 0.49, Math.PI * 0.51]} />
        <primitive object={sea} attach="material" />
      </mesh>
    );
  };

export function ExploreRig() {
  const [Rig, setRig] = useState<ComponentType | null>(null);
  useEffect(() => {
    let id = 0;
    let here = true;
    /* A download can fail on a poor connection. It is asked for again, a little later each time, since without it there is no button. */
    const fetchRig = (wait: number) => {
      Promise.all([import("@react-three/fiber"), import("./state"), import("./world"), import("./towers")]).then(
        ([lib, state, world, towers]) => here && setRig(() => makeRig(lib, state, world, towers)),
        () => {
          if (here) id = window.setTimeout(fetchRig, wait, Math.min(wait * 2, 30000));
        },
      );
    };
    fetchRig(1000);
    return () => {
      here = false;
      clearTimeout(id);
    };
  }, []);
  return Rig && <Rig />;
}

/** The keys that fly. The page must not also scroll or press things with them. */
const KEYS = /^(Key[WASDQEIJKL]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/;

/** A compass on a 16 by 16 grid, drawn in whole squares like the type. */
const Compass = () => (
  <svg viewBox="0 0 16 16" aria-hidden className="xp-icon">
    <path d="M4 0h8v2H4zM2 2h2v2H2zM12 2h2v2h-2zM0 4h2v8H0zM14 4h2v8h-2zM2 12h2v2H2zM12 12h2v2h-2zM4 14h8v2H4z" />
    <path d="M10 4h2v3h-1v2H9v2H7v1H4V9h1V7h2V5h3z" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden className="xp-icon">
    <path d="M7 3h2v2h2v2h2v2h2v2H1V9h2V7h2V5h2z" />
  </svg>
);

/** The square pad. The knob goes where the finger goes, and springs back when it is let go. */
function Stick() {
  const knob = useRef<HTMLElement>(null);
  const finger = useRef(-1);
  const put = (x: number, y: number) => {
    fly.stick.x = x;
    fly.stick.y = -y;
    if (knob.current) knob.current.style.translate = `${x * 100}% ${y * 100}%`;
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== finger.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    /* A third of the pad each way is as far as the knob travels. */
    const part = (n: number, from: number, across: number) => {
      const k = MathUtils.clamp((n - from - across / 2) / (across / 3), -1, 1);
      return Math.abs(k) < 0.12 ? 0 : k;
    };
    put(part(e.clientX, r.left, r.width), part(e.clientY, r.top, r.height));
  };
  const drop = (e: ReactPointerEvent) => {
    if (e.pointerId !== finger.current) return;
    finger.current = -1;
    put(0, 0);
  };
  return (
    <div
      className="xp-stick"
      aria-hidden
      onPointerDown={(e) => {
        if (finger.current >= 0) return;
        finger.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      onLostPointerCapture={drop}
    >
      <i ref={knob} />
    </div>
  );
}

/** Up or down for as long as it is held, by a finger or by a key. */
function Lift({ way, label }: { way: 1 | -1; label: string }) {
  const go = () => {
    fly.lift = way;
  };
  const stop = () => {
    if (fly.lift === way) fly.lift = 0;
  };
  const press = (e: ReactKeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") go();
  };
  return (
    <button type="button" className="btn xp-lift" data-way={way} aria-label={label} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); go(); }} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onKeyDown={press} onKeyUp={stop} onBlur={stop}>
      <Arrow />
    </button>
  );
}

/** One half of the list: a heading, and a button for each place. */
function Group({ title, places, from, here, go }: { title: string; places: readonly Place[]; from: number; here: number; go: (i: number) => void }) {
  return (
    <div className="xp-group" role="group" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {places.map((p, i) => (
          <li key={p.name}>
            <button type="button" className="xp-go cursor-pointer" aria-current={here === from + i ? "location" : undefined} onClick={() => go(from + i)}>
              {p.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ExploreUI() {
  const root = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLButtonElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const drag = useRef({ id: -1, x: 0, y: 0 });
  const flown = useRef(false);
  /* When a key or a touch last ended the tour, so the same press on the Tour button does not start it again. */
  const ended = useRef(-1e9);
  const steps = useRef(0);
  const [on, setOn] = useState(false);
  const [touch, setTouch] = useState(false);
  /* True once there is a camera to fly. Until then there is no button, since it would do nothing. */
  const [up, setUp] = useState(false);
  /* The ride's card, on a phone. The button stands on top of it there. */
  const [shelf, setShelf] = useState<HTMLElement | null>(null);
  const [list, setList] = useState(false);
  const [touring, setTouring] = useState(false);
  const riding = useRef(false);
  /* Where the visitor is, and how fast they are going. The camera says when it changes. */
  const [here, setHere] = useState({ place: -1, pace: 0 });
  /* Read out by a screen reader when a flight ends. */
  const [news, setNews] = useState("");
  /* The hint to drag goes once it has been done. */
  const [dragged, setDragged] = useState(false);

  const leave = () => setOn(false);
  const tourIs = (is: boolean) => {
    riding.current = is;
    setTouring(is);
  };
  /** Once the camera has arrived the list folds away, so nothing covers the view. If the focus was in it, the focus goes to the button that opens it again. */
  const close = () => {
    if (root.current?.querySelector(".xp-list")?.contains(document.activeElement)) root.current.querySelector<HTMLElement>(".xp-open")?.focus({ preventScroll: true });
    setList(false);
  };
  /** Gives the camera back to the visitor, where it is. */
  const take = () => {
    clearTimeout(steps.current);
    fade.current?.removeAttribute("data-on");
    fly.goal = null;
    if (!riding.current) return;
    ended.current = performance.now();
    tourIs(false);
  };
  /** With reduced motion nothing flies. The picture fades out, the camera is moved, and the picture fades in. */
  const cut = (to: Spot, place: number, then?: () => void) => {
    clearTimeout(steps.current);
    fade.current?.setAttribute("data-on", "");
    steps.current = window.setTimeout(() => {
      fly.goal = { kind: "spot", to, place, cut: true };
      steps.current = window.setTimeout(() => {
        fade.current?.removeAttribute("data-on");
        then?.();
      }, 120);
    }, 260);
  };
  /** Where to stand to see a place on this shape of screen. */
  const seen = (i: number) => {
    const p = PLACES[i]!;
    return p.tall && innerWidth <= innerHeight ? spot(...p.tall) : spot(p.at, p.look);
  };
  const go = (i: number) => {
    take();
    if (calm()) cut(seen(i), i);
    else fly.goal = { kind: "spot", to: seen(i), place: i, cut: false };
  };
  const start = () => {
    if (performance.now() - ended.current < 400) return;
    if (riding.current) return take();
    rest();
    tourIs(true);
    if (!calm()) {
      fly.goal = { kind: "tour" };
      return;
    }
    const views = [...new Set(TOUR.map((t) => t.name))].map((n) => PLACES.findIndex((p) => p.name === n));
    const view = (k: number) => {
      const i = views[k];
      if (i === undefined) return tourIs(false);
      cut(seen(i), i, () => {
        steps.current = window.setTimeout(view, 6000, k + 1);
      });
    };
    view(0);
  };

  /* Everything that is true only while flying is set here and undone here. */
  useEffect(() => {
    if (!on) return;
    flown.current = true;
    rest();
    fly.goal = null;
    fly.trip++;
    fly.mode = "fly";
    setNews("");
    /* A big screen has room for the list from the start. On a phone it would lie where the thumbs go, so it waits to be asked for. */
    setList(!matchMedia("(pointer: coarse)").matches && innerWidth >= 768);
    /* If the ride is driving itself, it would go on scrolling the page behind the flight. It stops for a press of the mouse, so a visitor who came in by the keyboard sends it one. */
    dispatchEvent(new MouseEvent("mousedown"));
    /* The ride keeps the camera until there is something here to take it. */
    live.explore = fly.rig;
    const ride = root.current?.closest<HTMLElement>(".ride");
    ride?.setAttribute("data-explore", "");
    /* The words and buttons wear the colors of the sky they are under. */
    fly.say = (name, pace, level) => {
      setHere({ place: PLACES.findIndex((p) => p.name === name), pace });
      const s = stops[level];
      if (!ride || !s) return;
      ride.style.setProperty("--tint", s.top);
      ride.style.setProperty("--glow", s.horizon);
      ride.style.setProperty("--hue", s.accent);
    };
    fly.landed = (place) => {
      if (riding.current && calm()) return;
      setNews(PLACES[place]?.name ?? "");
      tourIs(false);
      close();
    };
    /* The ride is driven by the page's scroll, so the page is held still. The scroll bar's place is kept, or the picture would change width. */
    const html = document.documentElement;
    const was = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter, over: html.style.overscrollBehavior };
    html.style.overflow = "hidden";
    if (innerWidth > html.clientWidth) html.style.scrollbarGutter = "stable";
    html.style.overscrollBehavior = "none";
    glass.current?.focus({ preventScroll: true });

    const down = (e: KeyboardEvent) => {
      /* A shortcut of the browser's own. Letters let go during one are never reported, so forget what was held. */
      if (e.metaKey || e.ctrlKey || e.altKey) return rest();
      if (riding.current) {
        take();
        if (e.key === "Escape") return;
      }
      if (e.key === "Escape") return leave();
      if (!KEYS.test(e.code)) return;
      const on = e.target instanceof Element ? e.target : null;
      /* Space still presses a button or a link that has the focus. */
      if (e.code === "Space" && on?.closest("a, button")) return;
      e.preventDefault();
      /* In the list the arrows step from place to place. */
      const items = [...(on?.closest(".xp-list")?.querySelectorAll<HTMLElement>(".xp-go") ?? [])];
      if (items.length && e.code.startsWith("Arrow")) {
        const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -STOPS, ArrowRight: STOPS }[e.code] ?? 0;
        items[items.indexOf(on as HTMLElement) + by]?.focus();
        return;
      }
      take();
      fly.keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => fly.keys.delete(e.code);
    /* A touch or a press anywhere ends the tour. The buttons over the picture then do what they say. */
    const press = (e: Event) => {
      const on = e.target as Element;
      if (on.closest(".xp-glass, .xp-stick, .xp-lifts") || (riding.current && !on.closest(".xp-tour"))) take();
    };
    /* Safari may still try to scroll or zoom under a finger, whatever the page has said. The list has to scroll. */
    const hold = (e: Event) => {
      if (e.cancelable && !(e.target as Element).closest?.(".xp-list")) e.preventDefault();
    };
    const view = root.current?.parentElement;
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", rest);
    document.addEventListener("visibilitychange", rest);
    view?.addEventListener("pointerdown", press, true);
    view?.addEventListener("wheel", hold, { passive: false });
    view?.addEventListener("touchmove", hold, { passive: false });
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", rest);
      document.removeEventListener("visibilitychange", rest);
      view?.removeEventListener("pointerdown", press, true);
      view?.removeEventListener("wheel", hold);
      view?.removeEventListener("touchmove", hold);
      rest();
      take();
      fly.say = fly.landed = null;
      for (const c of ["--tint", "--glow", "--hue"]) ride?.style.removeProperty(c);
      /* A spot from the address is used once or not at all. */
      fly.start = null;
      drag.current.id = -1;
      html.style.overflow = was.overflow;
      html.style.scrollbarGutter = was.gutter;
      html.style.overscrollBehavior = was.over;
      ride?.removeAttribute("data-explore");
      /* The camera flies itself home, and hands over when it gets there. */
      if (fly.rig) fly.mode = "back";
      else {
        fly.mode = "off";
        live.explore = false;
      }
    };
  }, [on]);

  /* Back on the ride, the focus returns to the button that was pressed. */
  useEffect(() => {
    if (!on && flown.current) door.current?.focus({ preventScroll: true });
  }, [on]);

  /* This comes last, so that leaving the page puts everything back after the effect above has let go. */
  useEffect(() => {
    setTouch(matchMedia("(pointer: coarse)").matches);
    fly.start = asked();
    /* A start asked for in the address waits for the camera, so the controls never come up over the ride's own view. */
    fly.told = (is) => {
      setUp(is);
      if (is && fly.start) setOn(true);
      if (!is) setOn(false);
    };
    if (fly.rig) fly.told(true);
    return () => {
      fly.told = null;
      fly.start = null;
      fly.mode = "off";
      live.explore = false;
    };
  }, []);

  /* A phone has no free corner. The boards pass behind the strip under the header, and the row of stops fills the bottom edge. The one place no board stands is just over the card, on the left, so the button goes there. It rises and falls with the card and steps aside with it between levels. */
  useEffect(() => {
    const small = matchMedia("(max-width: 48rem)");
    const fit = () => setShelf(small.matches ? (root.current?.closest(".ride")?.querySelector<HTMLElement>(".ride-card") ?? null) : null);
    fit();
    small.addEventListener("change", fit);
    return () => small.removeEventListener("change", fit);
  }, []);

  const way = (
    <button ref={door} type="button" className="btn xp-door cursor-pointer" onClick={() => setOn(true)}>
      <Compass />
      Explore
    </button>
  );

  const look = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (e.pointerId !== d.id) return;
    /* The world is pulled along with the pointer. A finger has less room than a mouse, so it turns the view further. */
    const k = (e.pointerType === "touch" ? 0.22 : 0.12) * RAD;
    fly.yaw -= (e.clientX - d.x) * k;
    fly.pitch = MathUtils.clamp(fly.pitch + (e.clientY - d.y) * k, -TILT, TILT);
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const letGo = (e: ReactPointerEvent) => {
    if (e.pointerId !== drag.current.id) return;
    drag.current.id = -1;
    setDragged(true);
    glass.current?.removeAttribute("data-held");
  };

  return (
    <div ref={root} className="xp" data-touch={touch || undefined} data-list={list || undefined} data-tour={touring || undefined}>
      {up && !on && (shelf ? createPortal(<div className="xp">{way}</div>, shelf) : way)}
      {on && (
        <>
          <div
            ref={glass}
            className="xp-glass"
            tabIndex={-1}
            role="application"
            aria-label="The world. W A S D to move, I J K L to look, Q and E for down and up, Escape for the ride. Tab for places to go."
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              if (drag.current.id >= 0 || e.button > 0) return;
              if (e.pointerType === "touch") setTouch(true);
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.setAttribute("data-held", "");
            }}
            onPointerMove={look}
            onPointerUp={letGo}
            onPointerCancel={letGo}
            onLostPointerCapture={letGo}
          />
          <div ref={fade} className="xp-fade" aria-hidden />
          <div className="xp-here" aria-hidden>
            <span>{PLACES[here.place]?.name}</span>
            <i data-pace={here.pace}>
              {Array.from({ length: 8 }, (_, i) => (
                <b key={i} data-on={i < here.pace || undefined} />
              ))}
            </i>
          </div>
          <p role="status" className="sr-only">
            {news}
          </p>
          <section className="xp-panel" aria-label="Explore">
            <div className="xp-bar">
              <button type="button" className="btn xp-back cursor-pointer" aria-keyshortcuts="Escape" onClick={leave}>
                <span>
                  <i>Back to </i>the ride
                </span>
              </button>
              <button type="button" className="btn xp-open cursor-pointer" aria-expanded={list} aria-controls="xp-list" onClick={() => setList((l) => !l)}>
                Places
              </button>
              <button type="button" className="btn btn-solid xp-tour cursor-pointer" onClick={start}>
                {touring ? "Stop" : "Tour"}
              </button>
            </div>
            <div id="xp-list" className="xp-list" hidden={!list}>
              <Group title="Stops" places={PLACES.slice(0, STOPS)} from={0} here={here.place} go={go} />
              <Group title="Sights" places={PLACES.slice(STOPS)} from={STOPS} here={here.place} go={go} />
            </div>
          </section>
          {touch ? (
            <>
              <Stick />
              {!dragged && <p className="xp-tip">Drag to look</p>}
              <div className="xp-lifts">
                <Lift way={1} label="Up" />
                <Lift way={-1} label="Down" />
              </div>
            </>
          ) : (
            <dl className="xp-keys">
              <div>
                <dt>Look</dt>
                <dd>Drag</dd>
              </div>
              <div>
                <dt>Move</dt>
                <dd>W A S D</dd>
              </div>
              <div>
                <dt>Down, up</dt>
                <dd>Q E</dd>
              </div>
              <div>
                <dt>Faster</dt>
                <dd>Shift</dd>
              </div>
            </dl>
          )}
        </>
      )}
    </div>
  );
}
