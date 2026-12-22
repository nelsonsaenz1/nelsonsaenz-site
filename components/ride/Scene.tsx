"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { center, curve, LEN, R, ringAt, RINGS, stops, UP, WATER } from "@/lib/ride";
import { live, stickers } from "./stickers";

/**
 * One rail over still water, drawn the way an old console would draw it: a small
 * picture scaled up with hard pixels, a sky in flat bands, three tones of shade.
 * The sky is a formula, so the water reflects it exactly and its colors can change
 * from level to level.
 */

const SUN = new THREE.Vector3(-0.22, 0.13, -1).normalize();
const CREAM = "#e9dcc0";
const FRAME = "#a8997c";
/** Half the distance between the two rails, and how far below the marble's middle they run, so the marble rests on top of them. */
const GAUGE = 0.3;
const DROP = Math.sqrt((R + 0.08) ** 2 - GAUGE ** 2);
const sky = {
  uTop: { value: new THREE.Color(stops[0]!.top) },
  uHorizon: { value: new THREE.Color(stops[0]!.horizon) },
  uGlow: { value: new THREE.Color(stops[0]!.accent) },
  uDeep: { value: new THREE.Color(stops[0]!.deep) },
  uSun: { value: SUN },
  uTime: { value: 0 },
  /** The angle one drawn pixel covers, so a star can be exactly one pixel. */
  uPx: { value: 0.003 },
};
const palette = stops.map((s) => ({ top: new THREE.Color(s.top), horizon: new THREE.Color(s.horizon), deep: new THREE.Color(s.deep), accent: new THREE.Color(s.accent) }));
/** Where the marble is, eased toward where the page has scrolled to. */
const rig = { p: 0 };

/** Three steps of light and nothing in between. */
const TONES = new THREE.DataTexture(new Uint8Array([118, 188, 255]), 3, 1, THREE.RedFormat);
TONES.minFilter = TONES.magFilter = THREE.NearestFilter;
TONES.needsUpdate = true;
const toon = (color: string) => <meshToonMaterial color={color} gradientMap={TONES} />;

const SKY = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uDeep; uniform vec3 uSun;
  /* An ordered dither, 4 by 4, from the pixel's own position. */
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  /* Blend two colors the way the eye reads them, so a light color does not swamp a dark one. */
  vec3 blend(vec3 a, vec3 b, float k) { return pow(mix(pow(a, vec3(0.4545)), pow(b, vec3(0.4545)), k), vec3(2.2)); }
  uniform float uTime; uniform float uPx;
  /* Stars: about one pixel each, fixed in the sky, blinking slowly. */
  float stars(vec3 d) {
    vec2 a = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 70.0;
    vec2 cell = floor(a);
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 o = vec2(fract(h * 13.7), fract(h * 91.3)) * 0.6 + 0.2;
    vec2 off = abs(a - cell - o);
    float on = step(0.962, h) * step(max(off.x, off.y), uPx * 70.0 * 0.52);
    return on * step(0.22, fract(h * 57.0 + uTime * (0.12 + 0.3 * fract(h * 7.0))));
  }
  /* Every few seconds one star falls: a short streak that crosses the sky and is gone. */
  float shoot(vec3 d) {
    float n = floor(uTime / 9.0);
    float s = fract(uTime / 9.0) / 0.07;
    if (s > 1.0) return 0.0;
    float h = fract(sin(n * 91.7) * 43758.5453);
    vec2 a = vec2(atan(d.x, -d.z), d.y);
    vec2 dir = normalize(vec2(h > 0.5 ? 1.0 : -1.0, -0.4));
    vec2 head = vec2(atan(uSun.x, -uSun.z) + (h - 0.5) * 1.1, 0.15 + 0.06 * fract(h * 9.0)) + dir * s * 0.24;
    vec2 rel = a - head;
    float along = dot(rel, -dir);
    float across = abs(rel.x * dir.y - rel.y * dir.x);
    return step(0.0, along) * step(along, 0.08 * (1.0 - s * 0.5)) * step(across, uPx * 0.8);
  }
  /* Flat bands from the horizon up, with a thin dithered seam where two meet, and a low sun cut by gaps. */
  vec3 sky(vec3 d, vec2 px) {
    float t = pow(smoothstep(-0.01, 0.23, d.y), 0.85);
    float q = floor(t * 6.0 + 0.5 + (bayer4(px) - 0.5) * 0.3) / 6.0;
    vec3 c = blend(uHorizon, uTop, clamp(q, 0.0, 1.0));
    float r = 0.1;
    float y = (d.y - uSun.y) / r;
    float gap = step(y, 0.1) * step(fract(y * 3.5), 0.16 + 0.34 * clamp(-y, 0.0, 1.0));
    float disc = step(length(d - uSun), r) * step(0.0, dot(d, uSun)) * (1.0 - gap);
    c = mix(c, uGlow, stars(d) * step(0.45, q) * (1.0 - disc) * 0.85);
    c = mix(c, vec3(1.0), shoot(d) * step(0.0, d.y));
    return mix(c, uGlow, disc);
  }
`;
const WORLD = /* glsl */ `
  varying vec3 vW; varying vec3 vN; varying vec3 vO;
  void main() {
    vO = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

function Sky() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} scale={900} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={sky}
        vertexShader={WORLD}
        fragmentShader={`${SKY}
          varying vec3 vO;
          void main() {
            gl_FragColor = vec4(sky(normalize(vO), gl_FragCoord.xy), 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

function Water() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => ref.current?.position.set(camera.position.x, WATER, camera.position.z));
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} frustumCulled={false}>
      <planeGeometry args={[3000, 3000]} />
      <shaderMaterial
        uniforms={sky}
        vertexShader={WORLD}
        fragmentShader={`${SKY}
          varying vec3 vW;
          void main() {
            vec3 toEye = cameraPosition - vW;
            float d = length(toEye);
            vec3 V = toEye / d;
            /* A mirror, with each row of pixels slid a little sideways. */
            vec3 Rf = reflect(-V, vec3(0.0, 1.0, 0.0));
            Rf.x += sin(floor(gl_FragCoord.y) * 0.9 + uTime * 1.2) * 0.018;
            vec3 c = blend(uDeep, sky(normalize(Rf), gl_FragCoord.xy), 0.4);
            /* Glints: short dashes on the surface that blink on and off. */
            vec2 cell = floor(vec2(vW.x * 0.3, vW.z * 1.2));
            float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
            float on = step(0.972, h) * step(0.5, fract(h * 37.0 + uTime * 0.3)) * smoothstep(110.0, 24.0, d);
            c = mix(c, uGlow, on * 0.7);
            /* Far water steps toward the horizon's color. */
            float f = 1.0 - exp(-d * 0.0034);
            f = floor(f * 5.0 + 0.5 + (bayer4(gl_FragCoord.xy) - 0.5) * 0.22) / 5.0;
            gl_FragColor = vec4(blend(c, blend(uHorizon, uDeep, 0.6), clamp(f, 0.0, 1.0)), 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

/** Two rails, the ties between them and the stilts that carry them, built once. */
function Rail() {
  const { left, right, ties, posts } = useMemo(() => {
    const n = 900;
    const a: THREE.Vector3[] = [];
    const b: THREE.Vector3[] = [];
    const tieM: THREE.Matrix4[] = [];
    const postM: THREE.Matrix4[] = [];
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const basis = new THREE.Matrix4();
    const drop = DROP;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t).normalize();
      const base = p.clone().addScaledVector(up, -drop);
      a.push(base.clone().addScaledVector(side, -GAUGE));
      b.push(base.clone().addScaledVector(side, GAUGE));
      if (i % 4 === 0) {
        basis.makeBasis(side, up, t.clone().negate());
        q.setFromRotationMatrix(basis);
        tieM.push(new THREE.Matrix4().compose(base.clone().addScaledVector(up, -0.13), q, new THREE.Vector3(1, 1, 1)));
      }
      if (i % 36 === 18) {
        const h = base.y - WATER + 1;
        postM.push(new THREE.Matrix4().compose(new THREE.Vector3(base.x, base.y - h / 2 - 0.1, base.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
      }
    }
    return {
      left: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), n * 2, 0.09, 4),
      right: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), n * 2, 0.09, 4),
      ties: tieM,
      posts: postM,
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
  /* The rails are a shade under the marble's white and the frame below them is darker again, so the marble reads as the brightest thing on the track. */
  const mat = toon(CREAM);
  const frame = toon(FRAME);
  return (
    <group>
      <mesh geometry={left}>{mat}</mesh>
      <mesh geometry={right}>{mat}</mesh>
      <instancedMesh ref={tieRef} args={[undefined, undefined, ties.length]} frustumCulled={false}>
        <boxGeometry args={[0.84, 0.08, 0.14]} />
        {frame}
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]} frustumCulled={false}>
        <boxGeometry args={[0.14, 1, 0.14]} />
        {frame}
      </instancedMesh>
    </group>
  );
}

/** A group that sits beside a stop, a little ahead of where the marble rests, turned to face the rider. */
function Beside({ stop, out = 5, lift = 3, children }: { stop: number; out?: number; lift?: number; children: ReactNode }) {
  /* A tall screen sees a narrow slice of the world, so the object moves in over the rail and shrinks to fit. */
  const tall = useThree((s) => s.size.width < s.size.height * 0.8);
  const { position, quaternion } = useMemo(() => {
    const u = Math.min(1, center(stop) + 0.034);
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const side = new THREE.Vector3().crossVectors(t, UP).normalize();
    const position = p.clone().addScaledVector(side, tall ? out * 0.4 : out).addScaledVector(UP, tall ? lift - 1.3 : lift);
    const eye = curve.getPointAt(Math.max(0, center(stop) - 0.025)).addScaledVector(UP, 1.9).addScaledVector(side, -1.2);
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, position, UP));
    return { position, quaternion };
  }, [stop, out, lift, tall]);
  return (
    <group position={position} quaternion={quaternion} scale={tall ? 0.6 : 1}>
      {children}
    </group>
  );
}

/** Glacwell: a block of ice. */
function Ice() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => ref.current?.rotation.set(0.3, clock.elapsedTime * 0.2, 0.15));
  return (
    <Beside stop={4} lift={3.1}>
      <mesh ref={ref}>
        <icosahedronGeometry args={[1.6, 0]} />
        {toon(stops[4]!.horizon)}
      </mesh>
    </Beside>
  );
}

/** Fifteen hoops, one per outside service. Each brightens as the marble goes through it. */
function Hoops() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tones = useMemo(() => ({ now: new THREE.Color(), dim: new THREE.Color(stops[5]!.horizon).multiplyScalar(0.7), lit: new THREE.Color("#f4fff8") }), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const z = new THREE.Vector3(0, 0, 1);
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < RINGS; i++) {
      const u = ringAt(i);
      q.setFromUnitVectors(z, curve.getTangentAt(u));
      ref.current?.setMatrixAt(i, m.compose(curve.getPointAt(u), q, one));
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < RINGS; i++) {
      const near = Math.max(0, 1 - Math.abs(ringAt(i) - rig.p) / 0.006);
      mesh.setColorAt(i, tones.now.copy(tones.dim).lerp(tones.lit, near));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, RINGS]} frustumCulled={false}>
      <torusGeometry args={[1.25, 0.055, 4, 28]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/** King & Company: one tall gate the rail runs through. */
function Gate() {
  const { position, quaternion } = useMemo(() => {
    const u = center(6) + 0.012;
    return { position: curve.getPointAt(u), quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(u)) };
  }, []);
  return (
    <mesh position={position} quaternion={quaternion}>
      <torusGeometry args={[3.2, 0.17, 4, 40]} />
      {toon(stops[6]!.horizon)}
    </mesh>
  );
}

/** The size a logo is drawn at before the scene scales it. */
const BASE = 240;
const FORWARD = new THREE.Vector3(0, 0, 1);
const WHITE = "#fbf6ec";
const FIREWORKS = ["#ffc857", "#ff7a59", "#fbf6ec", "#7fe3d2", "#ff9ecb"];

/**
 * Moves each logo to where its place in the world lands on the screen, and gives
 * it its moves: a slow bob when idle, a side-to-side dance while the marble rests
 * at its stop, a pop when the marble arrives, a hop as the marble passes its hoop.
 * It also sets off the sparks, since it already knows where everything is.
 */
function Stickers() {
  const v = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), side: new THREE.Vector3() }), []);
  const state = useMemo(() => stickers.map(() => ({ dance: 0, pop: -10, lit: false, shown: false })), []);
  const was = useRef({ here: -1, p: 0, next: 0 });
  const rockets = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t0: number; last: number; color: string }[]>([]);
  useFrame(({ camera, size, clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.1);
    const cam = camera as THREE.PerspectiveCamera;
    const tall = size.width < size.height * 0.8;
    const party = performance.now() < live.party;
    const f = rig.p * (stops.length - 1);
    const here = Math.abs(f - Math.round(f)) < 0.2 ? Math.round(f) : -1;
    const w = was.current;
    const pal = stops[Math.max(0, here)]!;

    /* Arriving at a stop: its logo pops and throws a few sparks. */
    if (here !== w.here) {
      if (here > 0) {
        const own = stickers.findIndex((s) => s.stop === here && s.ring === undefined);
        if (own >= 0) {
          state[own]!.pop = t;
          live.bursts.push({ at: (tall ? stickers[own]!.tall : stickers[own]!.at).clone(), count: 16, speed: 4.2, fall: 7, life: 0.9, size: 0.13, colors: [pal.accent, WHITE, pal.horizon] });
        }
      }
      w.here = here;
    }
    /* Going through a hoop: a small puff, like picking something up. */
    for (let i = 0; i < RINGS; i++) {
      const u = ringAt(i);
      if ((w.p - u) * (rig.p - u) < 0) live.bursts.push({ at: curve.getPointAt(u), count: 6, speed: 3, fall: 5, life: 0.55, size: 0.1, colors: [stops[5]!.accent, WHITE] });
    }
    w.p = rig.p;
    /* At the end of the line, and in party mode, a rocket climbs out of the water now and then, leaves a trail and bursts. */
    if ((here === stops.length - 1 || party) && t > w.next) {
      w.next = t + (party ? 0.6 : 1.9) + Math.random() * (party ? 0.4 : 1.2);
      const p = Math.min(1, Math.max(0, rig.p));
      curve.getPointAt(p, v.p);
      curve.getTangentAt(p, v.t);
      v.side.crossVectors(v.t, UP).normalize();
      const top = v.p.clone().addScaledVector(v.t, 40 + Math.random() * 20).addScaledVector(v.side, (Math.random() - 0.5) * 56).addScaledVector(UP, 3 + Math.random() * 7);
      rockets.current.push({ from: top.clone().setY(WATER), to: top, t0: t, last: 0, color: FIREWORKS[Math.floor(Math.random() * FIREWORKS.length)]! });
    }
    rockets.current = rockets.current.filter((r) => {
      const k = (t - r.t0) / 1.1;
      if (k >= 1) {
        live.bursts.push({ at: r.to, count: 26, speed: 7.5, fall: 3.2, life: 1.6, size: 0.62, colors: [r.color, WHITE] });
        return false;
      }
      /* It slows as it climbs, and drops a spark every few hundredths of a second. */
      if (t - r.last > 0.035) {
        r.last = t;
        live.bursts.push({ at: r.from.clone().lerp(r.to, 1 - (1 - k) ** 2), count: 1, speed: 0.5, fall: 1.5, life: 0.45, size: 0.4, colors: [WHITE, r.color] });
      }
      return true;
    });

    /* The camera was moved earlier this frame, so bring its matrices up to date before measuring against it. */
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const perUnit = size.height / (2 * Math.tan((cam.fov * Math.PI) / 360));

    stickers.forEach((s, i) => {
      const el = live.els[i];
      const st = state[i]!;
      if (!el) return;
      v.p.copy(tall ? s.tall : s.at).applyMatrix4(cam.matrixWorldInverse);
      const depth = -v.p.z;
      const px = ((tall && s.ring === undefined ? 0.6 : 1) * s.size * perUnit) / Math.max(depth, 0.01);
      const x = size.width / 2 + (v.p.x * perUnit) / depth;
      const y = size.height / 2 - (v.p.y * perUnit) / depth;
      /* A logo thins out far away, and lets go as the camera passes it, so it never fills the screen. */
      const fade = Math.min(1, Math.max(0, 1.7 - depth / 90), Math.max(0, (depth - (s.ring === undefined ? 5 : 4)) / 3));
      if (depth < 1.5 || px < 5 || fade <= 0.01 || x < -px || x > size.width + px || y < -px || y > size.height + px) {
        if (st.shown) el.style.visibility = "hidden";
        st.shown = false;
        return;
      }
      let hop = 0;
      let tilt = 0;
      let grow = 1;
      let lit = false;
      const want = party || here === s.stop ? 1 : 0;
      st.dance += (want - st.dance) * (1 - Math.exp(-dt * 5));
      if (s.ring !== undefined && !party) {
        /* A hoop's logo hops as the marble goes through, and the row does a wave while the marble waits. */
        const near = Math.max(0, 1 - Math.abs(ringAt(s.ring) - rig.p) / 0.006);
        const wave = Math.max(0, Math.sin(t * 2.2 - s.ring * 0.6)) ** 10 * st.dance;
        const k = Math.max(near, wave);
        hop = k * 0.3 * px;
        grow = 1 + 0.25 * k;
        tilt = Math.sin(t * 0.6 + i) * 2;
        lit = k > 0.35;
      } else {
        /* Lean left, hop, lean right, hop. */
        const sway = Math.sin(Math.PI * t * 1.3 + i);
        const idle = Math.sin(t * 0.6 + i);
        hop = (Math.abs(sway) ** 0.8 * 0.05 * st.dance + (idle * 0.5 + 0.5) * 0.03 * (1 - st.dance)) * px;
        tilt = sway * 3 * st.dance + idle * 1.5 * (1 - st.dance);
        const since = t - st.pop;
        grow = 1 + 0.35 * Math.exp(-since * 5) * Math.cos(since * 13);
        lit = party;
      }
      const k = (px / BASE) * grow;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${(y - hop).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg) scale(${k.toFixed(4)})`;
      el.style.opacity = fade.toFixed(2);
      el.style.zIndex = String(2000 - Math.round(depth * 4));
      if (!st.shown) el.style.visibility = "visible";
      st.shown = true;
      if (lit !== st.lit) {
        el.toggleAttribute("data-lit", lit);
        st.lit = lit;
      }
    });
  });
  return null;
}

/** Sparks: small squares that fly out from a point, fall and go out. Used for arrivals, hoops and fireworks. */
const SPARKS = 260;
function Sparks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const parts = useMemo(() => Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, span: 1, size: 0, fall: 0, c: new THREE.Color() })), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), next: 0 }), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    tmp.m.makeScale(0, 0, 0);
    for (let i = 0; i < SPARKS; i++) {
      mesh.setMatrixAt(i, tmp.m);
      mesh.setColorAt(i, parts[i]!.c);
    }
  }, [parts, tmp]);
  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    for (let b = live.bursts.pop(); b; b = live.bursts.pop()) {
      for (let n = 0; n < b.count; n++) {
        const q = parts[tmp.next++ % SPARKS]!;
        q.p.copy(b.at);
        q.v.randomDirection().multiplyScalar(b.speed * (0.55 + Math.random() * 0.45));
        q.v.y += b.speed * 0.25;
        q.life = q.span = b.life * (0.6 + Math.random() * 0.4);
        q.size = b.size;
        q.fall = b.fall;
        q.c.set(b.colors[Math.floor(Math.random() * b.colors.length)]!);
      }
    }
    parts.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt;
        q.v.y -= q.fall * dt;
        q.p.addScaledVector(q.v, dt);
      }
      /* A spark shrinks once near the end, then is gone. */
      const size = q.life <= 0 ? 0 : q.life / q.span < 0.3 ? q.size * 0.55 : q.size;
      mesh.setMatrixAt(i, tmp.m.compose(q.p, tmp.q, tmp.s.setScalar(size)));
      mesh.setColorAt(i, q.c);
    });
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

/** The marble, the camera that follows it, and the light, all driven from one place each frame. */
function Marble({ progress, wide }: { progress: RefObject<number>; wide: RefObject<boolean> }) {
  const ball = useRef<THREE.Mesh>(null);
  const edge = useRef<THREE.Mesh>(null);
  const shade = useRef<THREE.Mesh>(null);
  const lamp = useRef<THREE.DirectionalLight>(null);
  const v = useMemo(
    () => ({
      p: new THREE.Vector3(),
      t: new THREE.Vector3(),
      side: new THREE.Vector3(),
      axis: new THREE.Vector3(),
      eye: new THREE.Vector3(),
      look: new THREE.Vector3(),
      aim: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      hop: new THREE.Vector3(),
      up: false,
      first: true,
    }),
    [],
  );
  useFrame(({ camera, scene, clock, gl }, delta) => {
    /* Easing by real elapsed time lands in the same place at any frame rate, so a slow device still arrives on time. */
    const dt = Math.min(delta, 1);
    const before = rig.p;
    rig.p += (progress.current - rig.p) * (1 - Math.exp(-dt * 2.2));
    const p = Math.min(1, Math.max(0, rig.p));
    curve.getPointAt(p, v.p);
    curve.getTangentAt(p, v.t);
    v.side.crossVectors(v.t, UP).normalize();

    /* The marble rolls by exactly the distance it travels. */
    /* A hop: up and back down in under half a second, with a puff where it lands. */
    const air = (performance.now() - live.hop) / 420;
    const lift = air > 0 && air < 1 ? 4 * air * (1 - air) * 1.5 : 0;
    if (v.up && air >= 1) live.bursts.push({ at: v.p.clone().addScaledVector(UP, -R * 0.6), count: 8, speed: 2.6, fall: 6, life: 0.45, size: 0.09, colors: [CREAM] });
    v.up = air > 0 && air < 1;
    v.hop.copy(v.p).addScaledVector(UP, lift);
    if (ball.current) {
      ball.current.position.copy(v.hop);
      v.axis.crossVectors(UP, v.t).normalize();
      ball.current.quaternion.premultiply(v.q.setFromAxisAngle(v.axis, ((rig.p - before) * LEN) / R));
    }
    edge.current?.position.copy(v.hop);
    /* Its shadow stays on the rails, and shrinks while the marble is in the air. */
    if (shade.current) {
      v.axis.crossVectors(v.side, v.t).normalize();
      shade.current.position.copy(v.p).addScaledVector(v.axis, -(DROP - 0.1));
      shade.current.quaternion.setFromUnitVectors(FORWARD, v.axis);
      shade.current.scale.setScalar(1 - lift * 0.35);
    }

    /* The camera trails behind and a little to the left, so the marble sits right of the words. It opens high and settles in. */
    const w = wide.current;
    const open = 1 - THREE.MathUtils.smoothstep(p, 0, 0.05);
    v.eye.copy(v.p).addScaledVector(v.t, -(w ? 8.5 : 12.5) - open * 6).addScaledVector(UP, (w ? 1.9 : 2.2) + open * 1.2).addScaledVector(v.side, w ? -1.2 : 0);
    v.look.copy(v.p).addScaledVector(v.t, 7).addScaledVector(v.side, w ? -2.5 : 0).addScaledVector(UP, w ? 0.2 : -2.6);
    const k = v.first ? 1 : 1 - Math.exp(-dt * 3.2);
    v.first = false;
    camera.position.lerp(v.eye, k);
    v.aim.lerp(v.look, k);
    camera.lookAt(v.aim);

    /* Each level holds its colors at a stop and changes to the next one in between. */
    const f = p * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    let mix = THREE.MathUtils.smoothstep(f - i, 0.22, 0.78);
    let a = palette[i]!;
    let b = palette[i + 1]!;
    /* Party mode: the sky runs through every level's colors. */
    if (performance.now() < live.party) {
      const beat = clock.elapsedTime * 1.4;
      a = palette[Math.floor(beat) % palette.length]!;
      b = palette[(Math.floor(beat) + 1) % palette.length]!;
      mix = THREE.MathUtils.smoothstep(beat % 1, 0.3, 0.7);
    }
    sky.uTop.value.copy(a.top).lerp(b.top, mix);
    sky.uHorizon.value.copy(a.horizon).lerp(b.horizon, mix);
    sky.uGlow.value.copy(a.accent).lerp(b.accent, mix);
    sky.uDeep.value.copy(a.deep).lerp(b.deep, mix);
    sky.uTime.value = clock.elapsedTime;
    sky.uPx.value = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180 / gl.domElement.height;
    if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(sky.uHorizon.value).lerp(sky.uDeep.value, 0.3);
    /* The light rides with the camera, up and to the left, so every object is shaded the same way wherever the rail turns. */
    if (lamp.current) {
      lamp.current.position.copy(camera.position).addScaledVector(UP, 14).addScaledVector(v.side, -9);
      lamp.current.target.position.copy(v.p).addScaledVector(v.t, 6);
      lamp.current.target.updateMatrixWorld();
    }
  });
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight ref={lamp} intensity={1.75} />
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
        <shaderMaterial
          uniforms={sky}
          vertexShader={WORLD}
          fragmentShader={`${SKY}
            varying vec3 vN; varying vec3 vO;
            void main() {
              /* Lit from the camera's upper left in three flat tones, with one square of shine. */
              vec3 N = normalize(mat3(viewMatrix) * normalize(vN));
              float l = dot(N, normalize(vec3(-0.45, 0.7, 0.55))) + (bayer4(gl_FragCoord.xy) - 0.5) * 0.1;
              float tone = l > 0.55 ? 1.0 : (l > 0.05 ? 0.8 : 0.58);
              vec3 body = mix(vec3(0.97, 0.94, 0.88), uTop, step(abs(vO.y), 0.19));
              vec3 c = body * tone;
              if (dot(N, normalize(vec3(-0.5, 0.62, 0.6))) > 0.97) c = vec3(1.0);
              gl_FragColor = vec4(c, 1.0);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
    </>
  );
}

export default function Scene({ progress, wide, onReady }: { progress: RefObject<number>; wide: RefObject<boolean>; onReady: () => void }) {
  /* The picture is drawn small and scaled up by a whole number, so every pixel stays a clean square: 2 on a phone, 3 on a laptop, 4 on a big screen. */
  const [px, setPx] = useState(3);
  useEffect(() => {
    const fit = () => setPx(Math.min(4, Math.max(2, Math.round(Math.sqrt(innerWidth * innerHeight) / 330))));
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);
  return (
    <Canvas flat dpr={1 / px} camera={{ fov: 42, near: 0.1, far: 2000, position: [0, 24, 14] }} gl={{ antialias: false, powerPreference: "high-performance" }} onCreated={() => requestAnimationFrame(onReady)}>
      <fogExp2 attach="fog" args={[stops[0]!.horizon, 0.0055]} />
      <Sky />
      <Water />
      <Rail />
      <Marble progress={progress} wide={wide} />
      <Stickers />
      <Sparks />
      <Ice />
      <Hoops />
      <Gate />
    </Canvas>
  );
}
