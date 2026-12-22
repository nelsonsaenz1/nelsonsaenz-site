"use client";

import { PerformanceMonitor, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { center, curve, LEN, R, ringAt, RINGS, stops, UP, WATER } from "@/lib/ride";

/**
 * One rail over still water at dusk. The sky is a formula, so the marble and
 * the water reflect it exactly and its colors can drift from stop to stop.
 */

const SUN = new THREE.Vector3(-0.22, 0.13, -1).normalize();
const WHITE = new THREE.Color("#ffffff");
const CREAM = "#f2e8d5";
const sky = {
  uTop: { value: new THREE.Color(stops[0]!.top) },
  uHorizon: { value: new THREE.Color(stops[0]!.horizon) },
  uGlow: { value: new THREE.Color(stops[0]!.accent) },
  uSun: { value: SUN },
  uTime: { value: 0 },
};
const band = { value: new THREE.Color(stops[0]!.accent) };
const palette = stops.map((s) => ({ top: new THREE.Color(s.top), horizon: new THREE.Color(s.horizon), accent: new THREE.Color(s.accent) }));
/** Where the marble is, eased toward where the page has scrolled to. */
const rig = { p: 0 };

const SKY = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uSun;
  vec3 sky(vec3 d) {
    vec3 c = mix(uHorizon, uTop, pow(smoothstep(-0.02, 0.34, d.y), 0.75));
    float s = max(dot(d, uSun), 0.0);
    c += uGlow * (pow(s, 48.0) * 0.55 + pow(s, 7.0) * 0.2);
    return mix(c, uTop * 0.5, smoothstep(0.0, -0.3, d.y));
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
            gl_FragColor = vec4(sky(normalize(vO)), 1.0);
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
            float amp = 0.035 / (1.0 + d * 0.03);
            vec3 N = normalize(vec3(
              sin(vW.x * 0.8 + uTime * 0.5) * cos(vW.z * 0.6 - uTime * 0.35) * amp,
              1.0,
              cos(vW.x * 0.5 - uTime * 0.4) * sin(vW.z * 1.1 + uTime * 0.3) * amp));
            vec3 Rf = reflect(-V, N);
            Rf.y = abs(Rf.y);
            float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
            vec3 c = mix(uTop * 0.42, sky(Rf), 0.28 + 0.72 * fres);
            vec3 far = sky(normalize(vec3(-V.x, 0.015, -V.z)));
            gl_FragColor = vec4(mix(c, far, 1.0 - exp(-d * 0.0045)), 1.0);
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
      left: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), n * 2, 0.07, 8),
      right: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), n * 2, 0.07, 8),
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
  const mat = <meshStandardMaterial color={CREAM} roughness={0.5} metalness={0.15} />;
  return (
    <group>
      <mesh geometry={left}>{mat}</mesh>
      <mesh geometry={right}>{mat}</mesh>
      <instancedMesh ref={tieRef} args={[undefined, undefined, ties.length]} frustumCulled={false}>
        <boxGeometry args={[0.84, 0.045, 0.09]} />
        {mat}
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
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

/** The two products, shown as they look: the Cinch app and the MetaOrtho site. */
function Screens() {
  const [phone, web] = useTexture(["/cinch/phone-today.webp", "/metaortho/home.jpg"]);
  return (
    <>
      <Beside stop={1} lift={3.3}>
        <Float>
          <mesh>
            <planeGeometry args={[3.4, 3.4 * (1219 / 760)]} />
            <meshBasicMaterial map={phone} transparent alphaTest={0.02} toneMapped={false} />
          </mesh>
        </Float>
      </Beside>
      <Beside stop={2} out={4.4} lift={3.2}>
        <Float speed={0.4}>
          <RoundedBox args={[5.8, 3.7, 0.12]} radius={0.06} smoothness={3} position={[0, 0, -0.08]}>
            <meshStandardMaterial color="#0d1a22" roughness={0.6} />
          </RoundedBox>
          <mesh>
            <planeGeometry args={[5.55, 5.55 * (900 / 1440)]} />
            <meshBasicMaterial map={web} toneMapped={false} />
          </mesh>
        </Float>
      </Beside>
    </>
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
        <mesh>
          <sphereGeometry args={[0.62, 32, 20]} />
          <meshStandardMaterial color={stops[3]!.accent} roughness={0.25} metalness={0.3} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation-y={(i / 3) * Math.PI * 2}>
            <mesh position={[1.9, 0, 0]}>
              <sphereGeometry args={[0.36, 24, 16]} />
              <meshStandardMaterial color={CREAM} roughness={0.3} metalness={0.2} />
            </mesh>
            <mesh position={[0.95, 0, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.025, 0.025, 1.1, 6]} />
              <meshStandardMaterial color={CREAM} roughness={0.5} />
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
        <meshStandardMaterial color={stops[4]!.accent} roughness={0.12} metalness={0.35} flatShading />
      </mesh>
    </Beside>
  );
}

/** Fifteen hoops, one per outside service. Each brightens as the marble goes through it. */
function Hoops() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tones = useMemo(() => ({ now: new THREE.Color(), dim: new THREE.Color(stops[5]!.accent).multiplyScalar(0.55), lit: new THREE.Color("#fff6dc") }), []);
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
      <torusGeometry args={[1.25, 0.032, 8, 56]} />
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
      <torusGeometry args={[3.2, 0.11, 12, 80]} />
      <meshStandardMaterial color={stops[6]!.accent} roughness={0.3} metalness={0.5} />
    </mesh>
  );
}

/** The marble, the camera that follows it, and the light, all driven from one place each frame. */
function Marble({ progress, wide }: { progress: RefObject<number>; wide: RefObject<boolean> }) {
  const ball = useRef<THREE.Mesh>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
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

    /* The sky holds its color at a stop and drifts to the next one in between. */
    const f = p * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    const mix = THREE.MathUtils.smoothstep(f - i, 0.22, 0.78);
    const a = palette[i]!;
    const b = palette[i + 1]!;
    sky.uTop.value.copy(a.top).lerp(b.top, mix);
    sky.uHorizon.value.copy(a.horizon).lerp(b.horizon, mix);
    sky.uGlow.value.copy(a.accent).lerp(b.accent, mix);
    sky.uTime.value = clock.elapsedTime;
    band.value.copy(sky.uGlow.value);
    if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(sky.uHorizon.value).lerp(sky.uTop.value, 0.35);
    hemi.current?.color.copy(sky.uHorizon.value);
    hemi.current?.groundColor.copy(sky.uTop.value);
    sun.current?.color.copy(sky.uGlow.value).lerp(WHITE, 0.4);
  });
  return (
    <>
      <hemisphereLight ref={hemi} intensity={1.5} />
      <directionalLight ref={sun} position={[SUN.x * 40, SUN.y * 40 + 14, SUN.z * 40]} intensity={1.5} />
      <directionalLight position={[6, 12, 10]} intensity={0.5} />
      <mesh ref={ball}>
        <sphereGeometry args={[R, 64, 40]} />
        <shaderMaterial
          uniforms={{ ...sky, uBand: band }}
          vertexShader={WORLD}
          fragmentShader={`${SKY}
            uniform vec3 uBand; varying vec3 vW; varying vec3 vN; varying vec3 vO;
            void main() {
              vec3 N = normalize(vN);
              vec3 V = normalize(cameraPosition - vW);
              vec3 Rf = reflect(-V, N);
              float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
              float stripe = smoothstep(0.21, 0.17, abs(vO.y));
              vec3 body = mix(vec3(0.97, 0.94, 0.88), uTop * 0.9, stripe);
              float lit = 0.55 + 0.3 * max(dot(N, uSun), 0.0) + 0.15 * N.y;
              float mirror = mix(0.66, 1.0, fres) * (1.0 - stripe * 0.5);
              vec3 c = mix(body * lit, sky(Rf), mirror);
              c += uGlow * pow(max(dot(Rf, uSun), 0.0), 140.0) * 1.1;
              gl_FragColor = vec4(c, 1.0);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
    </>
  );
}

export default function Scene({ progress, wide, lite, onReady }: { progress: RefObject<number>; wide: RefObject<boolean>; lite: boolean; onReady: () => void }) {
  /* Draw a little softer when the frame rate stays low, and go back up when it recovers. After a second drop, stay soft.
     The first seconds are ignored, because shaders compile then and every machine is slow. */
  const [sharp, setSharp] = useState(true);
  const born = useRef(0);
  const drops = useRef(0);
  const isSharp = useRef(true);
  const soften = () => {
    if (!isSharp.current || !born.current || performance.now() - born.current < 6000) return;
    drops.current++;
    isSharp.current = false;
    setSharp(false);
  };
  const sharpen = () => {
    if (isSharp.current || drops.current > 1) return;
    isSharp.current = true;
    setSharp(true);
  };
  return (
    <Canvas
      flat
      dpr={[1, sharp ? (lite ? 1.5 : 2) : 1.25]}
      camera={{ fov: 42, near: 0.1, far: 2000, position: [0, 24, 14] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={() => {
        born.current = performance.now();
        requestAnimationFrame(onReady);
      }}
    >
      <PerformanceMonitor bounds={() => [38, 55]} onDecline={soften} onIncline={sharpen} />
      <fogExp2 attach="fog" args={[stops[0]!.horizon, 0.0075]} />
      <Sky />
      <Water />
      <Rail />
      <Marble progress={progress} wide={wide} />
      <Suspense fallback={null}>
        <Screens />
      </Suspense>
      <Crew />
      <Ice />
      <Hoops />
      <Gate />
    </Canvas>
  );
}
