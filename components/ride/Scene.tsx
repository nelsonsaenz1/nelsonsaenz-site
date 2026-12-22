"use client";

import { RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { center, curve, LEN, R, ringAt, RINGS, stops, UP, WATER } from "@/lib/ride";

/**
 * One rail over still water, drawn the way an old console would draw it: a small
 * picture scaled up with hard pixels, a sky in flat bands, three tones of shade.
 * The sky is a formula, so the water reflects it exactly and its colors can change
 * from level to level.
 */

const SUN = new THREE.Vector3(-0.22, 0.13, -1).normalize();
const CREAM = "#f2e8d5";
const sky = {
  uTop: { value: new THREE.Color(stops[0]!.top) },
  uHorizon: { value: new THREE.Color(stops[0]!.horizon) },
  uGlow: { value: new THREE.Color(stops[0]!.accent) },
  uDeep: { value: new THREE.Color(stops[0]!.deep) },
  uSun: { value: SUN },
  uTime: { value: 0 },
};
const palette = stops.map((s) => ({ top: new THREE.Color(s.top), horizon: new THREE.Color(s.horizon), deep: new THREE.Color(s.deep), accent: new THREE.Color(s.accent) }));
/** Where the marble is, eased toward where the page has scrolled to. */
const rig = { p: 0 };

/** Three steps of light and nothing in between. */
const TONES = new THREE.DataTexture(new Uint8Array([118, 188, 255]), 3, 1, THREE.RedFormat);
TONES.minFilter = TONES.magFilter = THREE.NearestFilter;
TONES.needsUpdate = true;
const toon = (color: string) => <meshToonMaterial color={color} gradientMap={TONES} />;
/** A ball with flat faces, the way early 3D drew one. */
const facets = (radius: number) => {
  const g = new THREE.IcosahedronGeometry(radius, 1);
  g.computeVertexNormals();
  return g;
};
const BIG = facets(0.7);
const SMALL = facets(0.4);

const SKY = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uDeep; uniform vec3 uSun;
  /* An ordered dither, 4 by 4, from the pixel's own position. */
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  /* Blend two colors the way the eye reads them, so a light color does not swamp a dark one. */
  vec3 blend(vec3 a, vec3 b, float k) { return pow(mix(pow(a, vec3(0.4545)), pow(b, vec3(0.4545)), k), vec3(2.2)); }
  /* Flat bands from the horizon up, with a thin dithered seam where two meet, and a low sun cut by gaps. */
  vec3 sky(vec3 d, vec2 px) {
    float t = pow(smoothstep(-0.01, 0.23, d.y), 0.85);
    float q = floor(t * 6.0 + 0.5 + (bayer4(px) - 0.5) * 0.3) / 6.0;
    vec3 c = blend(uHorizon, uTop, clamp(q, 0.0, 1.0));
    float r = 0.1;
    float y = (d.y - uSun.y) / r;
    float gap = step(y, 0.1) * step(fract(y * 3.5), 0.16 + 0.34 * clamp(-y, 0.0, 1.0));
    float disc = step(length(d - uSun), r) * step(0.0, dot(d, uSun)) * (1.0 - gap);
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
          uniform float uTime; varying vec3 vW;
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
    const drop = Math.sqrt((R + 0.07) ** 2 - 0.35 ** 2);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t).normalize();
      const base = p.clone().addScaledVector(up, -drop);
      a.push(base.clone().addScaledVector(side, -0.35));
      b.push(base.clone().addScaledVector(side, 0.35));
      if (i % 4 === 0) {
        basis.makeBasis(side, up, t.clone().negate());
        q.setFromRotationMatrix(basis);
        tieM.push(new THREE.Matrix4().compose(base.clone().addScaledVector(up, -0.06), q, new THREE.Vector3(1, 1, 1)));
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
  const mat = toon(CREAM);
  return (
    <group>
      <mesh geometry={left}>{mat}</mesh>
      <mesh geometry={right}>{mat}</mesh>
      <instancedMesh ref={tieRef} args={[undefined, undefined, ties.length]} frustumCulled={false}>
        <boxGeometry args={[0.9, 0.07, 0.14]} />
        {mat}
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]} frustumCulled={false}>
        <boxGeometry args={[0.14, 1, 0.14]} />
        {mat}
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

/** Lets a thing bob gently so the still stops are not frozen. */
function Float({ children, speed = 0.5 }: { children: ReactNode; speed?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = Math.sin(clock.elapsedTime * speed) * 0.12;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * speed * 0.7) * 0.06;
  });
  return <group ref={ref}>{children}</group>;
}

/** Cinch, as its app icon: three discs on a cream tile, in the icon's own colors. */
function CinchMark() {
  const disc = (x: number, y: number, z: number, color: string) => (
    <mesh position={[x, y, z]}>
      <circleGeometry args={[0.79, 40]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
  return (
    <Beside stop={1} out={4.3} lift={2.9}>
      <Float>
        <RoundedBox args={[4.5, 4.5, 0.4]} radius={0.2} smoothness={2} scale={0.86}>
          {toon("#f5f3ee")}
        </RoundedBox>
        {disc(-0.48, 0.42, 0.19, "#1a1a17")}
        {disc(0.48, 0.4, 0.2, "#cbbba5")}
        {disc(0, -0.51, 0.21, "#6e2b2b")}
      </Float>
    </Beside>
  );
}

/** MetaOrtho, as its monogram: the logo's own outline, given some depth. */
function MetaOrthoMark() {
  const svg = useLoader(SVGLoader, "/logos/metaortho-navy.svg");
  const shape = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(svg.paths.flatMap((p) => p.toShapes()), { depth: 70, bevelEnabled: false, curveSegments: 8 });
    g.center();
    g.computeBoundingBox();
    const k = 5.4 / (g.boundingBox!.max.x - g.boundingBox!.min.x);
    g.scale(k, k, k);
    return g;
  }, [svg]);
  return (
    <Beside stop={2} out={4.6} lift={3.2}>
      <Float speed={0.4}>
        {/* An SVG counts down the page, so the shape is turned over to stand upright. */}
        <mesh geometry={shape} rotation-x={Math.PI}>
          {toon("#f1e7d0")}
        </mesh>
      </Float>
    </Beside>
  );
}

/** Four agents: one in the middle and three it hands work to. */
function Crew() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.25;
  });
  return (
    <Beside stop={3} lift={3.2}>
      <group ref={ref} rotation-x={0.35}>
        <mesh geometry={BIG}>
          {toon(stops[3]!.top)}
        </mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation-y={(i / 3) * Math.PI * 2}>
            <mesh position={[1.9, 0, 0]} geometry={SMALL}>
              {toon(CREAM)}
            </mesh>
            <mesh position={[0.95, 0, 0]} rotation-z={Math.PI / 2}>
              <boxGeometry args={[0.07, 1.0, 0.07]} />
              {toon(CREAM)}
            </mesh>
          </group>
        ))}
      </group>
    </Beside>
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

/** The marble, the camera that follows it, and the light, all driven from one place each frame. */
function Marble({ progress, wide }: { progress: RefObject<number>; wide: RefObject<boolean> }) {
  const ball = useRef<THREE.Mesh>(null);
  const edge = useRef<THREE.Mesh>(null);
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
      first: true,
    }),
    [],
  );
  useFrame(({ camera, scene, clock }, delta) => {
    /* Easing by real elapsed time lands in the same place at any frame rate, so a slow device still arrives on time. */
    const dt = Math.min(delta, 1);
    const before = rig.p;
    rig.p += (progress.current - rig.p) * (1 - Math.exp(-dt * 2.2));
    const p = Math.min(1, Math.max(0, rig.p));
    curve.getPointAt(p, v.p);
    curve.getTangentAt(p, v.t);
    v.side.crossVectors(v.t, UP).normalize();

    /* The marble rolls by exactly the distance it travels. */
    if (ball.current) {
      ball.current.position.copy(v.p);
      v.axis.crossVectors(UP, v.t).normalize();
      ball.current.quaternion.premultiply(v.q.setFromAxisAngle(v.axis, ((rig.p - before) * LEN) / R));
    }
    edge.current?.position.copy(v.p);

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
    const mix = THREE.MathUtils.smoothstep(f - i, 0.22, 0.78);
    const a = palette[i]!;
    const b = palette[i + 1]!;
    sky.uTop.value.copy(a.top).lerp(b.top, mix);
    sky.uHorizon.value.copy(a.horizon).lerp(b.horizon, mix);
    sky.uGlow.value.copy(a.accent).lerp(b.accent, mix);
    sky.uDeep.value.copy(a.deep).lerp(b.deep, mix);
    sky.uTime.value = clock.elapsedTime;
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
      <CinchMark />
      <Suspense fallback={null}>
        <MetaOrthoMark />
      </Suspense>
      <Crew />
      <Ice />
      <Hoops />
      <Gate />
    </Canvas>
  );
}
