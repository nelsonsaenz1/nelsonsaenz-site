"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { bank, curve, LEN, R, stops, UP, WATER } from "@/lib/ride";
import { Check } from "./Check";
import { dev } from "./dev";
import { ExploreRig } from "./Explore";
import { Fireworks, Places, Signs } from "./Places";
import { live } from "./signs";
import { HAZE, hazed, mist, palette, rig, SEA, sky, SKY, TONES } from "./state";

/**
 * One rail over still water, drawn at the screen's full sharpness. The light is
 * flat, in three tones, like a drawing, and it casts real shadows, so a window
 * sits back in its wall and a cornice throws a line under itself. The sky is a
 * formula, so the water reflects it exactly and its colors can change from level
 * to level. The places along the rail are in `Places.tsx`.
 */

const CREAM = "#e9dcc0";
const FRAME = "#a8997c";
/** Half the distance between the two rails, and how far below the marble's middle they run, so the marble rests on top of them. */
const GAUGE = 0.3;
const DROP = Math.sqrt((R + 0.08) ** 2 - GAUGE ** 2);
const toon = (color: string, mirror = false) => <primitive object={hazed(new THREE.MeshToonMaterial({ color, gradientMap: TONES }), mirror)} attach="material" />;
const FORWARD = new THREE.Vector3(0, 0, 1);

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
    <mesh ref={ref} scale={900} frustumCulled={false} renderOrder={-4}>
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

/**
 * The water. It is drawn before everything but the sky, and does not mark how
 * near it is, so reflections can lie in it: each one is the real thing again,
 * upside down under the surface, drawn after the real world (see `Part` in
 * `Places.tsx` and `City.tsx`). Nothing real is drawn below the surface.
 */
function Water() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => ref.current?.position.set(camera.position.x, WATER, camera.position.z));
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} frustumCulled={false} renderOrder={-3}>
      <planeGeometry args={[3000, 3000]} />
      <shaderMaterial
        uniforms={sky}
        depthWrite={false}
        vertexShader={WORLD}
        fragmentShader={`${SKY}${SEA}
          varying vec3 vW;
          void main() {
            gl_FragColor = vec4(sea(vW, gl_FragCoord.xy), 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

/** Two rails, the ties between them and the stilts that carry them, built once. */
function Rail({ mirror }: { mirror: boolean }) {
  const { left, right, ties, posts } = useMemo(() => {
    const n = 900;
    const a: THREE.Vector3[] = [];
    const b: THREE.Vector3[] = [];
    const tieM: THREE.Matrix4[] = [];
    const postM: THREE.Matrix4[] = [];
    const side = new THREE.Vector3();
    const flat = new THREE.Vector3();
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
      /* The track leans into each turn, as a real one does. */
      const lean = bank(u);
      flat.copy(side);
      side.multiplyScalar(Math.cos(lean)).addScaledVector(up, -Math.sin(lean));
      up.multiplyScalar(Math.cos(lean)).addScaledVector(flat, Math.sin(lean));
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
      left: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), n * 2, 0.09, 10),
      right: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), n * 2, 0.09, 10),
      ties: tieM,
      posts: postM,
    };
  }, []);
  const tieRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const tieUnder = useRef<THREE.InstancedMesh>(null);
  const postUnder = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    for (const mesh of [tieRef.current, tieUnder.current]) {
      if (!mesh) continue;
      ties.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const mesh of [postRef.current, postUnder.current]) {
      if (!mesh) continue;
      posts.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [ties, posts, mirror]);
  /* The rails are a shade under the marble's white and the frame below them is darker again, so the marble reads as the brightest thing on the track. */
  const mat = toon(CREAM);
  const frame = toon(FRAME);
  const matUnder = toon(CREAM, true);
  const frameUnder = toon(FRAME, true);
  return (
    <group>
      <mesh geometry={left} castShadow receiveShadow>{mat}</mesh>
      <mesh geometry={right} castShadow receiveShadow>{mat}</mesh>
      <instancedMesh ref={tieRef} args={[undefined, undefined, ties.length]} frustumCulled={false} castShadow receiveShadow>
        <boxGeometry args={[0.84, 0.08, 0.14]} />
        {frame}
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]} frustumCulled={false} castShadow receiveShadow>
        <boxGeometry args={[0.14, 1, 0.14]} />
        {frame}
      </instancedMesh>
      {/* The rail's reflection in the water: the same shapes upside down under the surface. */}
      {mirror && (
        <group position-y={2 * WATER} scale-y={-1}>
          <mesh geometry={left} renderOrder={1}>{matUnder}</mesh>
          <mesh geometry={right} renderOrder={1}>{matUnder}</mesh>
          <instancedMesh ref={tieUnder} args={[undefined, undefined, ties.length]} frustumCulled={false} renderOrder={1}>
            <boxGeometry args={[0.84, 0.08, 0.14]} />
            {frameUnder}
          </instancedMesh>
          <instancedMesh ref={postUnder} args={[undefined, undefined, posts.length]} frustumCulled={false} renderOrder={1}>
            <boxGeometry args={[0.14, 1, 0.14]} />
            {frameUnder}
          </instancedMesh>
        </group>
      )}
    </group>
  );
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
/** The fastest the marble rolls when it is scrolled, in units of rail a second. A stop is about 69 units from the next. */
const TOP = 12;

function Marble({ progress, wide, shadows }: { progress: RefObject<number>; wide: RefObject<boolean>; shadows: number }) {
  const ball = useRef<THREE.Mesh>(null);
  const edge = useRef<THREE.Mesh>(null);
  const shade = useRef<THREE.Mesh>(null);
  const lamp = useRef<THREE.DirectionalLight>(null);
  const v = useMemo(
    () => ({
      p: new THREE.Vector3(),
      t: new THREE.Vector3(),
      side: new THREE.Vector3(),
      sun: new THREE.Vector3(),
      axis: new THREE.Vector3(),
      eye: new THREE.Vector3(),
      look: new THREE.Vector3(),
      aim: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      hop: new THREE.Vector3(),
      up: false,
      first: true,
      began: -1,
      still: typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    }),
    [],
  );
  useFrame(({ camera, scene, clock, gl }, delta) => {
    /* Easing by real elapsed time lands in the same place at any frame rate, so a slow device still arrives on time. */
    const dt = Math.min(delta, 1);
    const before = rig.p;
    /* The marble has a top speed, so a hard flick of the wheel cannot throw it past a stop. A jump to a stop is let through. */
    const gap = progress.current - rig.p;
    const most = ((live.rush >= 0 ? 400 : TOP) / LEN) * dt;
    rig.p += Math.max(-most, Math.min(most, gap * (1 - Math.exp(-dt * 2.2))));
    if (live.rush >= 0 && Math.abs(live.rush - rig.p) < 0.004) live.rush = -1;
    if (dev.pin >= 0) rig.p = dev.pin;
    live.p = rig.p;
    live.on = true;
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
    live.ball.copy(v.hop);
    /* Which stop the marble is resting at, and since when. The places use it to time what they do. */
    const at = p * (stops.length - 1);
    const here = Math.abs(at - Math.round(at)) < 0.2 ? Math.round(at) : -1;
    if (here !== rig.here) {
      rig.here = here;
      rig.arrived = clock.elapsedTime;
    }
    if (ball.current) {
      ball.current.position.copy(v.hop);
      v.axis.crossVectors(UP, v.t).normalize();
      ball.current.quaternion.premultiply(v.q.setFromAxisAngle(v.axis, ((rig.p - before) * LEN) / R));
    }
    edge.current?.position.copy(v.hop);
    /* Its shadow stays on the rails, and shrinks while the marble is in the air. */
    if (shade.current) {
      v.axis.crossVectors(v.side, v.t).normalize();
      const lean = bank(p);
      v.axis.multiplyScalar(Math.cos(lean)).addScaledVector(v.side, Math.sin(lean));
      shade.current.position.copy(v.p).addScaledVector(v.axis, -(DROP - 0.1));
      shade.current.quaternion.setFromUnitVectors(FORWARD, v.axis);
      shade.current.scale.setScalar(1 - lift * 0.35);
    }

    /* The camera trails behind and a little to the left, so the marble sits right of the words. It opens high and settles in. */
    const w = wide.current;
    /* A phone sees a narrow slice of the world, so there the lens is wider and the camera a little closer. */
    const cam = camera as THREE.PerspectiveCamera;
    const fov = w ? 42 : 54;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const open = 1 - THREE.MathUtils.smoothstep(p, 0, 0.05);
    v.eye.copy(v.p).addScaledVector(v.t, -(w ? 8.5 : 10.5) - open * 6).addScaledVector(UP, (w ? 1.9 : 2.2) + open * 1.2).addScaledVector(v.side, w ? -1.2 : 0);
    /* In Dumbo the camera looks up a little, to take in the bridge over the rooftops. A phone already sees that high. */
    const rise =
      (w ? 1.5 : 0) * (1 - THREE.MathUtils.smoothstep(Math.abs(p * (stops.length - 1) - 3), 0.04, 0.3)) +
      /* At the start it looks up too: the sun and the skyline are the picture, not the planks. */
      (w ? 1.7 : 1.1) * (1 - THREE.MathUtils.smoothstep(p * (stops.length - 1), 0.02, 0.3));
    v.look.copy(v.p).addScaledVector(v.t, 7).addScaledVector(v.side, w ? -2.5 : 0).addScaledVector(UP, (w ? 0.2 : -2.6) + rise);
    /* The opening shot. For its first seconds the camera looks up at the skyline and the bridge over it, then tilts down to the marble. Not for a visitor who asked for less motion, and not once the ride is under way. */
    if (v.began < 0) v.began = clock.elapsedTime;
    const opening = v.still || dev.on || live.explore || p > 0.01 ? 0 : 1 - THREE.MathUtils.smootherstep(clock.elapsedTime - v.began, 0.9, 4.8);
    v.look.addScaledVector(UP, opening * (w ? 7 : 6));
    const k = v.first ? 1 : 1 - Math.exp(-dt * 3.2);
    v.first = false;
    /* While the visitor is off exploring, the camera is theirs. The aim is kept up to date so the view comes back cleanly. */
    if (!live.explore) camera.position.lerp(v.eye, k);
    v.aim.lerp(v.look, k);
    if (!live.explore) camera.lookAt(v.aim);
    if (dev.eye) {
      camera.position.copy(dev.eye);
      camera.lookAt(dev.look);
    }

    /* Each level holds its colors at a stop and changes to the next one in between. */
    const f = p * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    let mix = THREE.MathUtils.smoothstep(f - i, 0.56, 0.9);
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
    sky.uPx.value = (((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180 / gl.domElement.clientHeight) * 1.5;
    mist.copy(sky.uHorizon.value).lerp(sky.uDeep.value, 0.3);
    if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(mist);
    /* The light rides with the camera, up and to the left, so every object is shaded the same way wherever the rail turns. Its shadows cover the stretch of the world around the marble. */
    if (lamp.current) {
      v.sun.copy(v.p).addScaledVector(v.t, 6).sub(camera.position).addScaledVector(UP, -14).addScaledVector(v.side, 9).normalize();
      lamp.current.target.position.copy(v.p).addScaledVector(v.t, 26);
      lamp.current.position.copy(lamp.current.target.position).addScaledVector(v.sun, -150);
      lamp.current.target.updateMatrixWorld();
    }
  });
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight ref={lamp} intensity={1.75} castShadow={shadows > 0} shadow-mapSize={[shadows || 1024, shadows || 1024]} shadow-bias={-0.0004} shadow-normalBias={0.035}>
        <orthographicCamera attach="shadow-camera" args={[-52, 52, 46, -46, 20, 320]} />
      </directionalLight>
      <mesh ref={shade}>
        <circleGeometry args={[0.5, 20]} />
        <meshBasicMaterial color="#0b0a1c" transparent opacity={0.45} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      {/* A dark shell a little larger than the marble gives it a drawn outline. */}
      <mesh ref={edge} scale={1.09}>
        <sphereGeometry args={[R, 48, 32]} />
        <meshBasicMaterial color="#0b0a1c" side={THREE.BackSide} toneMapped={false} fog={false} />
      </mesh>
      <mesh ref={ball} castShadow>
        <sphereGeometry args={[R, 64, 40]} />
        <shaderMaterial
          uniforms={sky}
          vertexShader={WORLD}
          fragmentShader={`${SKY}
            varying vec3 vN; varying vec3 vO;
            void main() {
              /* Lit from the camera's upper left, with a rim of sky on the dark side and one point of shine. */
              vec3 N = normalize(mat3(viewMatrix) * normalize(vN));
              float l = dot(N, normalize(vec3(-0.45, 0.7, 0.55)));
              float tone = mix(0.56, 1.0, smoothstep(-0.25, 0.75, l));
              float stripe = 1.0 - smoothstep(0.17, 0.2, abs(vO.y));
              vec3 body = mix(vec3(0.97, 0.94, 0.88), uTop, stripe);
              vec3 c = body * tone;
              c += uHorizon * 0.22 * pow(1.0 - max(N.z, 0.0), 3.0);
              c = mix(c, vec3(1.0), smoothstep(0.955, 0.985, dot(N, normalize(vec3(-0.5, 0.62, 0.6)))));
              gl_FragColor = vec4(c, 1.0);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
    </>
  );
}

/** Watches the frame rate. If the device cannot keep up, it asks for a lighter picture. */
function Pace({ onSlow }: { onSlow: () => void }) {
  const st = useRef({ t: 0, n: 0, slow: 0 });
  useFrame((_, delta) => {
    if (dev.on) return;
    const s = st.current;
    /* A tab in the background, or a window behind another, is given about one frame a second. That is the browser saving power, not a slow device, so it does not count. */
    if (document.hidden || !document.hasFocus() || delta > 0.5) {
      s.t = s.n = s.slow = 0;
      return;
    }
    s.t += delta;
    s.n++;
    if (s.t < 2.5) return;
    /* The first seconds are spent loading, so they do not count. */
    s.slow = s.n / s.t < 40 && performance.now() > 6000 ? s.slow + 1 : 0;
    s.t = s.n = 0;
    if (s.slow >= 2) {
      s.slow = 0;
      onSlow();
    }
  });
  return null;
}

export default function Scene({ progress, wide, onReady }: { progress: RefObject<number>; wide: RefObject<boolean>; onReady: () => void }) {
  /* The picture is drawn at the screen's own sharpness, up to two drawn pixels for each one on the page. A device that cannot keep up gets a lighter picture in two steps, and remembers it: first softer shadows and fewer pixels, then no shadows. */
  const [sharp, setSharp] = useState(1);
  const [light, setLight] = useState(0);
  const [tall, setTall] = useState(false);
  useEffect(() => {
    setLight(Math.min(2, Number(localStorage.getItem("ride-light")) || 0));
    const fit = () => {
      setSharp(Math.min(2, devicePixelRatio || 1));
      setTall(innerWidth <= innerHeight);
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);
  const slower = () =>
    setLight((e) => {
      const next = Math.min(2, e + 1);
      localStorage.setItem("ride-light", String(next));
      return next;
    });
  const dpr = light === 0 ? sharp : light === 1 ? Math.min(sharp, 1.5) : Math.min(sharp, 1);
  const shadows = light === 2 ? 0 : light === 1 || tall ? 2048 : 4096;
  return (
    <Canvas flat shadows="soft" dpr={dpr} camera={{ fov: 42, near: 0.1, far: 2000, position: [0, 24, 14] }} gl={{ antialias: true, powerPreference: "high-performance" }} onCreated={() => requestAnimationFrame(onReady)}>
      <fogExp2 attach="fog" args={[stops[0]!.horizon, HAZE]} />
      <Sky />
      <Water />
      <Rail mirror={light === 0} />
      <Marble progress={progress} wide={wide} shadows={shadows} />
      <Places tall={tall} mirror={light === 0} />
      <Signs tall={tall} />
      <Fireworks />
      <Sparks />
      <ExploreRig />
      <Pace onSlow={slower} />
      {dev.check && <Check />}
    </Canvas>
  );
}
