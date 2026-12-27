"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { center, curve, LEN, pace, pop, R, rng, stops, unpace, UP, WATER } from "@/lib/ride";
import { dress } from "./kit";
import { DROP, GAUGE, railPosts, shot, site, socket } from "./layout";
import type { Place } from "./places";
import { FOG, MARBLE_FRAG, PLACE_FRAG, PLACE_VERT, SKY_FRAG, U, WATER_FRAG, WORLD_VERT } from "./shaders";
import { live, stickers } from "./stickers";

/**
 * One rail over still water, through eight small places, drawn the way an old
 * console would draw it: a small picture scaled up with hard pixels, a sky in flat
 * bands, three tones of shade.
 *
 * There is one driver. Everything in the scene is worked out fresh each frame from
 * two numbers: how far the marble is along the rail (rig.p) and the clock (rig.t).
 * Nothing remembers the frame before, so scrolling backwards plays the ride
 * backwards exactly, and any frame can be drawn on its own.
 */

const CREAM = "#e9dcc0";
const FRAME = "#a8997c";
const WHITE = "#fbf6ec";
const FIREWORKS = ["#ffc857", "#ff7a59", "#fbf6ec", "#7fe3d2", "#ff9ecb"];
const palette = stops.map((s) => ({ top: new THREE.Color(s.top), horizon: new THREE.Color(s.horizon), deep: new THREE.Color(s.deep), accent: new THREE.Color(s.accent) }));

const rig = {
  /** Where the marble is, eased toward where the page has scrolled to. */
  p: 0,
  /** Seconds on the one clock that everything idle reads. */
  t: 0,
  /** In capture mode the page sets both numbers and asks for one frame at a time. */
  capture: false,
  seek: 0,
  /** Jump straight to the scroll position on the next frame instead of rolling there. */
  snap: true,
  /** How many screen pixels one drawn pixel covers. */
  px: 3,
};

/** One material for the rail and every place, so they are lit and fogged the same way. */
const placeMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PLACE_VERT, fragmentShader: PLACE_FRAG });
/* The sky, the water and the marble are made here too, not as <shaderMaterial uniforms={U}>: that copies each uniform, so the clock would stop for them. */
const skyMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: WORLD_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false });
const waterMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: WORLD_VERT, fragmentShader: WATER_FRAG });
const marbleMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: WORLD_VERT, fragmentShader: MARBLE_FRAG });

function Sky() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} scale={900} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 24]} />
      <primitive object={skyMat} attach="material" />
    </mesh>
  );
}

function Water() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => ref.current?.position.set(camera.position.x, WATER, camera.position.z));
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} frustumCulled={false}>
      <planeGeometry args={[3000, 3000]} />
      <primitive object={waterMat} attach="material" />
    </mesh>
  );
}

/** Two rails, the ties between them and the stilts that carry them, built once. */
function Rail() {
  const { left, right, ties, posts, tie, post } = useMemo(() => {
    const n = 900;
    const a: THREE.Vector3[] = [];
    const b: THREE.Vector3[] = [];
    const tieM: THREE.Matrix4[] = [];
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const basis = new THREE.Matrix4();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t).normalize();
      const base = p.clone().addScaledVector(up, -DROP);
      a.push(base.clone().addScaledVector(side, -GAUGE));
      b.push(base.clone().addScaledVector(side, GAUGE));
      if (i % 4 === 0) {
        basis.makeBasis(side, up, t.clone().negate());
        q.setFromRotationMatrix(basis);
        tieM.push(new THREE.Matrix4().compose(base.clone().addScaledVector(up, -0.13), q, new THREE.Vector3(1, 1, 1)));
      }
    }
    const postM = railPosts().map((p) => {
      const h = p.top - p.water + 1;
      return new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.top - h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1));
    });
    /* The rails are a shade under the marble's white and the frame below them is darker again, so the marble reads as the brightest thing on the track. */
    return {
      left: dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), n, 0.09, 4), CREAM),
      right: dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), n, 0.09, 4), CREAM),
      ties: tieM,
      posts: postM,
      tie: dress(new THREE.BoxGeometry(0.84, 0.08, 0.14), FRAME),
      post: dress(new THREE.BoxGeometry(0.16, 1, 0.16), FRAME),
    };
  }, []);
  const tieRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    ties.forEach((m, i) => tieRef.current?.setMatrixAt(i, m));
    posts.forEach((m, i) => postRef.current?.setMatrixAt(i, m));
    if (tieRef.current) tieRef.current.instanceMatrix.needsUpdate = true;
    if (postRef.current) postRef.current.instanceMatrix.needsUpdate = true;
  }, [ties, posts]);
  return (
    <group>
      <mesh geometry={left} material={placeMat} frustumCulled={false} />
      <mesh geometry={right} material={placeMat} frustumCulled={false} />
      <instancedMesh ref={tieRef} args={[tie, placeMat, ties.length]} frustumCulled={false} />
      <instancedMesh ref={postRef} args={[post, placeMat, posts.length]} frustumCulled={false} />
    </group>
  );
}

/** The places are a separate download, fetched once the first picture is up. Each is one mesh. */
function Places({ onBuilt }: { onBuilt: () => void }) {
  const [places, setPlaces] = useState<Place[] | null>(null);
  useEffect(() => {
    let on = true;
    void import("./places").then((m) => {
      if (!on) return;
      const b = m.build();
      U.uLamp.value.copy(b.lamp);
      U.uFloe.value.copy(b.floe);
      setPlaces(b.places);
    });
    return () => {
      on = false;
    };
  }, []);
  useEffect(() => {
    if (places) onBuilt();
  }, [places, onBuilt]);
  return <>{places?.map((p) => <mesh key={p.name} name={p.name} geometry={p.geometry} material={placeMat} />)}</>;
}

/* ---------- Logos ---------- */

/** The size a logo is drawn at before the scene places it. */
const BASE = 240;
type M3 = number[];
const adj = (m: M3): M3 => [m[4]! * m[8]! - m[5]! * m[7]!, m[2]! * m[7]! - m[1]! * m[8]!, m[1]! * m[5]! - m[2]! * m[4]!, m[5]! * m[6]! - m[3]! * m[8]!, m[0]! * m[8]! - m[2]! * m[6]!, m[2]! * m[3]! - m[0]! * m[5]!, m[3]! * m[7]! - m[4]! * m[6]!, m[1]! * m[6]! - m[0]! * m[7]!, m[0]! * m[4]! - m[1]! * m[3]!];
const mul = (a: M3, b: M3): M3 => {
  const c = Array<number>(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) c[3 * i + j]! += a[3 * i + k]! * b[3 * k + j]!;
  return c;
};
const mulv = (m: M3, v: number[]) => [m[0]! * v[0]! + m[1]! * v[1]! + m[2]! * v[2]!, m[3]! * v[0]! + m[4]! * v[1]! + m[5]! * v[2]!, m[6]! * v[0]! + m[7]! * v[1]! + m[8]! * v[2]!];
const basisTo = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number) => {
  const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1];
  const v = mulv(adj(m), [x4, y4, 1]);
  return mul(m, [v[0]!, 0, 0, 0, v[1]!, 0, 0, 0, v[2]!]);
};
const FROM = adj(basisTo(0, 0, BASE, 0, 0, BASE, BASE, BASE));
/** The sizes of block a logo is drawn in while it resolves, coarse to fine. */
const MOSAIC = [80, 40, 20];

/**
 * Puts each logo on its sign. A sign is a flat square in the world, so its four
 * corners are projected to the screen and the page element is stretched onto them,
 * which gives it true perspective while its edges stay sharp. A logo folds with
 * its sign, and resolves from flat blocks as the marble arrives.
 */
function Stickers() {
  const v = useMemo(() => ({ c: [0, 1, 2, 3].map(() => new THREE.Vector3()), mid: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  const state = useMemo(() => stickers.map(() => ({ shown: false, filter: "" })), []);
  useEffect(() => {
    /* Three small filters that redraw an element as squares of one color each. */
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    svg.innerHTML = MOSAIC.map((s) => `<filter id="ride-mosaic-${s}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feFlood x="${s / 2 - 1}" y="${s / 2 - 1}" width="2" height="2"/><feComposite width="${s}" height="${s}"/><feTile result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/><feMorphology operator="dilate" radius="${s / 2}"/></filter>`).join("");
    document.body.appendChild(svg);
    return () => svg.remove();
  }, []);
  useFrame(({ camera, size }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const party = !rig.capture && performance.now() < live.party;
    /* The camera was moved earlier this frame, so bring its matrices up to date before measuring against it. */
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const perUnit = size.height / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const xs: number[] = [];
    stickers.forEach((s, i) => {
      const el = live.els[i];
      const st = state[i]!;
      if (!el) return;
      const hide = () => {
        /* Taken out of the page altogether: a hidden tile with a filter on it can still leave its blocks behind. */
        if (st.shown) {
          el.style.display = "none";
          el.style.visibility = "hidden";
        }
        st.shown = false;
      };
      if (rig.p < s.show[0] || rig.p > s.show[1]) return hide();
      /* The four corners: top left, top right, bottom left, bottom right. Then the fold, about the sign's hinge. */
      const h = (s.size / 2) * (party ? 1 + 0.08 * Math.abs(Math.sin(rig.t * 4 + i)) : 1);
      let far = 0;
      xs.length = 0;
      if (s.hinge) v.q.setFromAxisAngle(s.hinge.axis, s.hinge.angle * (1 - pop(rig.p, s.hinge.u0, s.hinge.u1)));
      for (let n = 0; n < 4; n++) {
        const c = v.c[n]!.copy(s.at).addScaledVector(s.right, n % 2 ? h : -h).addScaledVector(s.up, n < 2 ? h : -h);
        if (s.hinge) c.sub(s.hinge.pivot).applyQuaternion(v.q).add(s.hinge.pivot);
        c.applyMatrix4(cam.matrixWorldInverse);
        const depth = -c.z;
        if (depth < 0.6) return hide();
        far = Math.max(far, depth);
        xs.push(size.width / 2 + (c.x * perUnit) / depth, size.height / 2 - (c.y * perUnit) / depth);
      }
      /* Seen from behind or edge on, or off the screen, it is not drawn. */
      const area = (xs[2]! - xs[0]!) * (xs[5]! - xs[1]!) - (xs[3]! - xs[1]!) * (xs[4]! - xs[0]!);
      const minX = Math.min(xs[0]!, xs[2]!, xs[4]!, xs[6]!);
      const maxX = Math.max(xs[0]!, xs[2]!, xs[4]!, xs[6]!);
      const minY = Math.min(xs[1]!, xs[3]!, xs[5]!, xs[7]!);
      const maxY = Math.max(xs[1]!, xs[3]!, xs[5]!, xs[7]!);
      /* A logo thins out far away, and lets go as the camera passes it, so it never fills the screen. */
      const fade = Math.min(1, Math.max(0, 1.9 - far / 90), Math.max(0, (far - 5) / 3));
      if (area < 30 || fade <= 0.01 || maxX < 0 || minX > size.width || maxY < 0 || minY > size.height || maxX - minX > size.width * 1.2) return hide();
      /* Slide the whole logo onto the grid of drawn pixels, so it sits still against the picture behind it. */
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const dx = Math.round(cx / rig.px) * rig.px - cx;
      const dy = Math.round(cy / rig.px) * rig.px - cy;
      const t = mul(basisTo(xs[0]! + dx, xs[1]! + dy, xs[2]! + dx, xs[3]! + dy, xs[4]! + dx, xs[5]! + dy, xs[6]! + dx, xs[7]! + dy), FROM);
      const w = t[8]!;
      const f = (n: number) => (t[n]! / w).toFixed(6);
      el.style.transform = `matrix3d(${f(0)},${f(3)},0,${f(6)},${f(1)},${f(4)},0,${f(7)},0,0,1,0,${f(2)},${f(5)},0,1)`;
      el.style.opacity = (Math.round(fade * 6) / 6).toFixed(2);
      el.style.zIndex = String(2000 - Math.round(far * 4));
      /* Blocks first, then the mark itself. */
      const k = (rig.p - s.reveal) / 0.014;
      const filter = k >= 1 ? "" : `url(#ride-mosaic-${MOSAIC[Math.max(0, Math.min(2, Math.floor(k * 3)))]})`;
      if (filter !== st.filter) {
        el.style.filter = filter;
        st.filter = filter;
      }
      if (!st.shown) {
        el.style.transformOrigin = "0 0";
        el.style.margin = "0";
        el.style.display = "";
        el.style.visibility = "visible";
      }
      st.shown = true;
    });
  });
  return null;
}

/* ---------- Sparks ---------- */

type Burst = { count: number; speed: number; fall: number; life: number; size: number; colors: string[]; seed: number };
const SPARKS = 280;
/** The sign each stop's sparks fly from. */
const OWN = stops.map((_, i) => stickers.find((s) => s.stop === i && s.ring === undefined)?.at ?? null);

/**
 * Sparks: small squares that fly out from a point, fall and go out. Arrivals,
 * cables and fireworks all use them. Each spark's place is worked out from how old
 * its burst is, and a burst's age comes from the rail or the clock, so there is
 * nothing to remember between frames.
 */
function Sparks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color(), at: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: new THREE.Vector3(), side: new THREE.Vector3() }), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < SPARKS; i++) {
      mesh.setMatrixAt(i, tmp.m.makeScale(0, 0, 0));
      mesh.setColorAt(i, tmp.c);
    }
  }, [tmp]);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    let n = 0;
    const put = (x: number, y: number, z: number, size: number, color: string) => {
      if (n >= SPARKS) return;
      mesh.setMatrixAt(n, tmp.m.compose(tmp.p.set(x, y, z), tmp.q, tmp.s.setScalar(size)));
      mesh.setColorAt(n++, tmp.c.set(color));
    };
    const burst = (at: THREE.Vector3, age: number, b: Burst) => {
      if (age <= 0 || age >= b.life) return;
      const r = rng(b.seed);
      for (let j = 0; j < b.count; j++) {
        const z = r() * 2 - 1;
        const a = r() * Math.PI * 2;
        const sp = b.speed * (0.55 + r() * 0.45);
        const span = b.life * (0.6 + r() * 0.4);
        const color = b.colors[Math.floor(r() * b.colors.length)]!;
        if (age > span) continue;
        const flat = Math.sqrt(1 - z * z) * sp;
        /* A spark shrinks once near the end, then is gone. */
        put(at.x + Math.cos(a) * flat * age, at.y + (z * sp + b.speed * 0.25) * age - 0.5 * b.fall * age * age, at.z + Math.sin(a) * flat * age, age / span > 0.7 ? b.size * 0.55 : b.size, color);
      }
    };
    const p = rig.p;
    const t = rig.t;
    /* Arriving at a stop: its sign throws a few sparks over the last stretch of rail. */
    for (let i = 1; i < stops.length; i++) {
      const at = OWN[i];
      if (at) burst(at, ((p - (center(i) - 0.024)) / 0.02) * 0.9, { count: 16, speed: 4.2, fall: 7, life: 0.9, size: 0.13, colors: [stops[i]!.accent, WHITE, stops[i]!.horizon], seed: 100 + i });
    }
    /* A cable going in: a small puff. */
    for (let i = 0; i < 15; i++) {
      const s = socket(i);
      const age = ((p - s.plug) / 0.007) * 0.55;
      if (age > 0 && age < 0.55) burst(curve.getPointAt(s.u, tmp.at), age, { count: 6, speed: 3, fall: 5, life: 0.55, size: 0.1, colors: [stops[5]!.accent, WHITE], seed: 200 + i });
    }
    /* A hop: a puff where the marble lands. */
    if (!rig.capture) {
      const age = (performance.now() - live.hop - 420) / 1000;
      if (age > 0 && age < 0.45) burst(curve.getPointAt(Math.min(1, Math.max(0, p)), tmp.at).addScaledVector(UP, -R * 0.6), age, { count: 8, speed: 2.6, fall: 6, life: 0.45, size: 0.09, colors: [CREAM], seed: 7 });
    }
    /* At the end of the line, and in party mode, a rocket climbs out of the water every couple of seconds, leaves a trail and bursts. */
    const party = !rig.capture && performance.now() < live.party;
    if (p > center(stops.length - 1) - 0.028 || party) {
      const every = party ? 0.8 : 2.5;
      const base = Math.min(1, Math.max(0, party ? p : 1));
      curve.getPointAt(base, tmp.at);
      curve.getTangentAt(base, tmp.t);
      tmp.side.crossVectors(tmp.t, UP).normalize();
      for (let slot = Math.floor(t / every) - 2; slot <= Math.floor(t / every); slot++) {
        if (slot < 0) continue;
        const r = rng(9000 + slot);
        const t0 = (slot + r() * 0.5) * every;
        tmp.to.copy(tmp.at).addScaledVector(tmp.t, 40 + r() * 20).addScaledVector(tmp.side, (r() - 0.5) * 56).addScaledVector(UP, 3 + r() * 7);
        tmp.from.copy(tmp.to).setY(WATER);
        const color = FIREWORKS[Math.floor(r() * FIREWORKS.length)]!;
        const k = (t - t0) / 1.1;
        if (k <= 0) continue;
        if (k < 1) {
          /* It slows as it climbs, and leaves a spark behind every few hundredths of a second. */
          for (let j = 0; j < 12; j++) {
            const kb = k - j * 0.032;
            if (kb <= 0) break;
            const e = 1 - (1 - kb) ** 2;
            const age = j * 0.035;
            put(tmp.from.x + (tmp.to.x - tmp.from.x) * e, tmp.from.y + (tmp.to.y - tmp.from.y) * e - 0.75 * age * age, tmp.from.z + (tmp.to.z - tmp.from.z) * e, age > 0.3 ? 0.22 : 0.4, j % 2 ? color : WHITE);
          }
        } else burst(tmp.to, t - t0 - 1.1, { count: 26, speed: 7.5, fall: 3.2, life: 1.6, size: 0.62, colors: [color, WHITE], seed: 500 + slot });
      }
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, SPARKS]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} fog={false} />
    </instancedMesh>
  );
}

/* ---------- Slow life ---------- */

const BIRDS = 9;
const PUFFS = 6;
const SPECKS = 26;
const LIFE = BIRDS * 2 + PUFFS * 2 + SPECKS;

/**
 * Three kinds of slow life, so a resting frame is never frozen: birds circling in
 * loose groups, smoke from two chimneys, and specks drifting on the air. No two
 * move in step. All of it is one instanced mesh.
 */
function Ambient() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const set = useMemo(() => {
    const r = rng(31);
    const flocks = [site(0).at(9, 13, -34), site(2).at(-12, 12, -22), site(3).at(8, 20, -44), site(6).at(-9, 12, -14)];
    const S3 = site(3);
    const S4 = site(4);
    return {
      birds: Array.from({ length: BIRDS }, (_, i) => ({ c: flocks[i % flocks.length]!, r: 6 + r() * 9, w: (0.16 + r() * 0.14) * (i % 2 ? 1 : -1), ph: r() * 6.28, h: r() * 4 })),
      chimneys: [
        { at: S3.at(-7.4, 15.2, -18.1), u0: center(3) - 0.085, u1: S3.uz(-15.6) + 0.06 },
        { at: S4.at(-3, 7.8, -18.2), u0: center(4) - 0.062, u1: 9 },
      ],
      specks: Array.from({ length: SPECKS }, () => ({ x: r() * 44, y: r() * 9, z: r() * 44, vx: (r() - 0.5) * 0.5, vy: (r() - 0.3) * 0.16, vz: (r() - 0.5) * 0.5, ph: r() * 6.28 })),
    };
  }, []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color(), e: new THREE.Euler(), o: new THREE.Vector3() }), []);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = rig.t;
    /* Wings beat twelve times a second, like a sprite. */
    const t12 = Math.floor(t * 12) / 12;
    let n = 0;
    const put = (color: THREE.Color) => {
      mesh.setMatrixAt(n, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      mesh.setColorAt(n++, color);
    };
    const ink = tmp.c.copy(U.uDeep.value).lerp(U.uTop.value, 0.4);
    set.birds.forEach((b) => {
      const a = b.ph + t * b.w;
      const flap = Math.sin(t12 * 7 + b.ph) * 0.6;
      const yaw = -a + (b.w > 0 ? 0 : Math.PI);
      for (const wing of [-1, 1]) {
        tmp.q.setFromEuler(tmp.e.set(0, yaw, wing * flap, "YXZ"));
        tmp.o.set(wing * 0.42, 0, 0).applyQuaternion(tmp.q);
        tmp.p.set(b.c.x + Math.cos(a) * b.r, b.c.y + b.h + Math.sin(a * 2 + b.ph) * 1.2, b.c.z + Math.sin(a) * b.r).add(tmp.o);
        tmp.s.set(0.9, 0.09, 0.4);
        put(ink);
      }
    });
    tmp.q.identity();
    set.chimneys.forEach((ch, ci) => {
      const up = pop(rig.p, ch.u0, ch.u1) > 0.9;
      for (let j = 0; j < PUFFS; j++) {
        const a = (t * 0.13 + j / PUFFS + ci * 0.37) % 1;
        tmp.p.set(ch.at.x + a * a * 3.2 + Math.sin(a * 5 + j) * 0.3, ch.at.y + a * 5.5, ch.at.z + a * 1.1);
        tmp.s.setScalar(up && a < 0.94 ? 0.45 + a * 0.9 : 0);
        put(tmp.c.copy(U.uGlow.value).lerp(U.uFog.value, 0.35 + a * 0.6));
      }
    });
    /* Specks wrap around the marble, so there are always some near and they stay fixed in the world as it rolls by. */
    curve.getPointAt(Math.min(1, Math.max(0, rig.p)), tmp.o);
    const wrap = (v: number, c: number, w: number) => c + ((((v - c) % w) + w * 1.5) % w) - w / 2;
    set.specks.forEach((s) => {
      tmp.p.set(wrap(s.x + s.vx * t, tmp.o.x, 44), tmp.o.y - 2 + ((s.y + s.vy * t + Math.sin(t * 0.4 + s.ph) * 0.4) % 9 + 9) % 9, wrap(s.z + s.vz * t, tmp.o.z, 44));
      tmp.s.setScalar(0.1);
      put(tmp.c.copy(U.uGlow.value));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, LIFE]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/* ---------- The driver ---------- */

const FORWARD = new THREE.Vector3(0, 0, 1);

/** The marble and the camera that follows it. This runs first each frame and sets the two numbers everything else reads. */
function Marble({ progress, wide }: { progress: RefObject<number>; wide: RefObject<boolean> }) {
  const ball = useRef<THREE.Mesh>(null);
  const edge = useRef<THREE.Mesh>(null);
  const shade = useRef<THREE.Mesh>(null);
  const v = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), side: new THREE.Vector3(), axis: new THREE.Vector3(), eye: new THREE.Vector3(), look: new THREE.Vector3(), hop: new THREE.Vector3() }), []);
  useFrame(({ camera, scene, clock, gl }, delta) => {
    /* Easing by real elapsed time lands in the same place at any frame rate, so a slow device still arrives on time. */
    const dt = Math.min(delta, 1);
    const want = pace(progress.current);
    if (rig.capture) rig.p = rig.seek;
    else if (rig.snap) rig.p = want;
    else rig.p += (want - rig.p) * (1 - Math.exp(-dt * 2.2));
    rig.snap = false;
    rig.t = clock.elapsedTime;
    const p = Math.min(1, Math.max(0, rig.p));
    curve.getPointAt(p, v.p);
    curve.getTangentAt(p, v.t);
    v.side.crossVectors(v.t, UP).normalize();

    /* A hop: up and back down in under half a second. */
    const air = rig.capture ? -1 : (performance.now() - live.hop) / 420;
    const lift = air > 0 && air < 1 ? 4 * air * (1 - air) * 1.5 : 0;
    v.hop.copy(v.p).addScaledVector(UP, lift);
    if (ball.current) {
      /* The marble has rolled by exactly the distance it has come. */
      ball.current.position.copy(v.hop);
      v.axis.crossVectors(UP, v.t).normalize();
      ball.current.quaternion.setFromAxisAngle(v.axis, (p * LEN) / R);
    }
    edge.current?.position.copy(v.hop);
    /* Its shadow stays on the rails, and shrinks while the marble is in the air. */
    if (shade.current) {
      v.axis.crossVectors(v.side, v.t).normalize();
      shade.current.position.copy(v.p).addScaledVector(v.axis, -(DROP - 0.1));
      shade.current.quaternion.setFromUnitVectors(FORWARD, v.axis);
      shade.current.scale.setScalar(1 - lift * 0.35);
    }

    /* The camera is a function of where the marble is and nothing else: behind it, low, off to one side, looking a little ahead. While the marble rests, it does not move at all. */
    shot(p, wide.current, v.eye, v.look);
    camera.position.copy(v.eye);
    camera.lookAt(v.look);

    /* Each level holds its colors at a stop and changes to the next one in between. */
    const f = p * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    let mix = THREE.MathUtils.smoothstep(f - i, 0.22, 0.78);
    let a = palette[i]!;
    let b = palette[i + 1]!;
    /* Party mode: the sky runs through every level's colors. */
    if (!rig.capture && performance.now() < live.party) {
      const beat = rig.t * 1.4;
      a = palette[Math.floor(beat) % palette.length]!;
      b = palette[(Math.floor(beat) + 1) % palette.length]!;
      mix = THREE.MathUtils.smoothstep(beat % 1, 0.3, 0.7);
    }
    U.uTop.value.copy(a.top).lerp(b.top, mix);
    U.uHorizon.value.copy(a.horizon).lerp(b.horizon, mix);
    U.uGlow.value.copy(a.accent).lerp(b.accent, mix);
    U.uDeep.value.copy(a.deep).lerp(b.deep, mix);
    /* The fog is the horizon's color, cooled a little by the water. */
    U.uFog.value.copy(U.uHorizon.value).lerp(U.uDeep.value, 0.3);
    U.uTime.value = rig.t;
    U.uP.value = rig.p;
    U.uPx.value = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180 / gl.domElement.height;
    if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(U.uFog.value);
  });
  return (
    <>
      <mesh ref={shade}>
        <circleGeometry args={[0.5, 20]} />
        <meshBasicMaterial color="#0b0a1c" transparent opacity={0.45} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      {/* A dark shell a little larger than the marble gives it a drawn outline. */}
      <mesh ref={edge} scale={1.09}>
        <sphereGeometry args={[R, 24, 16]} />
        <meshBasicMaterial color="#0b0a1c" side={THREE.BackSide} toneMapped={false} fog={false} />
      </mesh>
      <mesh ref={ball}>
        <sphereGeometry args={[R, 40, 28]} />
        <primitive object={marbleMat} attach="material" />
      </mesh>
    </>
  );
}

type Hooks = { __ready?: boolean; __seek?: (p: number, t?: number) => Promise<void>; __stats?: () => { calls: number; triangles: number } };
const frames = (n: number) => new Promise<void>((done) => {
  const step = () => (n-- > 0 ? requestAnimationFrame(step) : done());
  step();
});

/**
 * Capture mode (?capture=1), for rendering a video from the real scene. The page
 * stops drawing by itself. `window.__seek(p, t)` places everything for rail
 * progress p (0 to 1) and clock time t in seconds, draws exactly one frame, and
 * resolves once that frame is on screen. The same p and t always give the same
 * picture. `window.__ready` turns true when the places are built and compiled.
 */
function Capture({ on, built }: { on: boolean; built: boolean }) {
  const advance = useThree((s) => s.advance);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const w = window as unknown as Hooks;
    w.__stats = () => ({ calls: gl.info.render.calls, triangles: gl.info.render.triangles });
    if (!built) {
      w.__ready = false;
      return;
    }
    if (!on) {
      w.__ready = true;
      return;
    }
    w.__seek = async (p, t) => {
      rig.seek = Math.min(1, Math.max(0, p));
      /* The page follows, so the card and the colors behind it match the frame. */
      const el = document.querySelector<HTMLElement>(".ride");
      if (el) scrollTo({ top: el.offsetTop + unpace(rig.seek) * (el.offsetHeight - innerHeight), behavior: "instant" });
      await frames(2);
      advance(t ?? rig.seek * 240);
      await frames(2);
    };
    advance(0);
    /* The picture fades in over 600 ms. It is ready when that is done. */
    const id = setTimeout(() => {
      w.__ready = true;
    }, 1000);
    return () => {
      clearTimeout(id);
      delete w.__seek;
    };
  }, [on, built, advance, gl]);
  return null;
}

export default function Scene({ progress, wide, onReady }: { progress: RefObject<number>; wide: RefObject<boolean>; onReady: () => void }) {
  /* The picture is drawn small and scaled up by a whole number, so every pixel stays a clean square: 2 on a phone, 3 on a laptop, 4 on a big screen. The device's own pixel ratio is ignored, which also caps the work. */
  const [px, setPx] = useState(3);
  const [built, setBuilt] = useState(false);
  const [awake, setAwake] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const flags = useMemo(() => new URLSearchParams(location.search), []);
  const capture = flags.get("capture") === "1";
  rig.capture = capture;
  rig.px = px;
  useEffect(() => {
    const fit = () => setPx(Math.min(4, Math.max(2, Math.round(Math.sqrt(innerWidth * innerHeight) / 330))));
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);
  useEffect(() => {
    /* ?hud=0 hides the words and buttons for a clean picture. ?logos=0 hides the logos too. */
    const hide = [flags.get("hud") === "0" ? ".ride-top, .ride-card, .ride-rail" : "", flags.get("logos") === "0" ? ".ride-stickers" : ""].filter(Boolean).join(", ");
    const style = document.createElement("style");
    if (hide) style.textContent = `${hide} { display: none !important; }`;
    document.head.appendChild(style);
    /* ?cam=hero opens on the Dumbo street. */
    const el = document.querySelector<HTMLElement>(".ride");
    if (flags.get("cam") === "hero" && el) {
      history.scrollRestoration = "manual";
      scrollTo({ top: el.offsetTop + center(3) * (el.offsetHeight - innerHeight), behavior: "instant" });
      rig.snap = true;
    }
    return () => style.remove();
  }, [flags]);
  useEffect(() => {
    /* Draw only while the picture can be seen: on screen, in a tab that is showing. */
    const el = wrap.current;
    if (!el) return;
    let seen = true;
    const update = () => setAwake(seen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  useEffect(() => {
    if (built) requestAnimationFrame(onReady);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [built]);
  const onBuilt = useMemo(() => () => setBuilt(true), []);
  return (
    <div ref={wrap} style={{ width: "100%", height: "100%" }}>
      <Canvas flat frameloop={capture || !awake ? "never" : "always"} dpr={1 / px} camera={{ fov: 42, near: 0.1, far: 2000, position: [0, 24, 14] }} gl={{ antialias: false, powerPreference: "high-performance" }}>
        <fogExp2 attach="fog" args={[stops[0]!.horizon, FOG]} />
        <Marble progress={progress} wide={wide} />
        <Sky />
        <Water />
        <Rail />
        <Places onBuilt={onBuilt} />
        <Stickers />
        <Sparks />
        <Ambient />
        <Capture on={capture} built={built} />
      </Canvas>
    </div>
  );
}
