"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { center, curve, LEN, R, ringAt, RINGS, stops, UP, WATER } from "@/lib/ride";
import { blocked, mix } from "./kit";
import { boards, GATE, WARM, world } from "./world";
import { City } from "./City";
import { live, signs, UNIT } from "./signs";
import { paint } from "./signart";
import { dev } from "./dev";
import { CLEAR, FADE, HAZE, hazed, rig, sky, SKY, surfaced, TONES } from "./state";

/**
 * Draws the places and the few things in them that move. Each moving thing has
 * one job and they take turns, so nothing on the ride competes with the marble.
 */

/* Shared by every mesh of a kind. All fade into the sky with distance, and the first two draw what each box is made of. */
const LIT = surfaced(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TONES }));
const BRIGHT = surfaced(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), true);
/* The same two for a reflection in the water. */
const LIT_UNDER = surfaced(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TONES }), false, true);
const BRIGHT_UNDER = surfaced(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), true, true);
const GLOW = hazed(new THREE.MeshBasicMaterial({ toneMapped: false }));
const GOLD = hazed(new THREE.MeshToonMaterial({ color: stops[6]!.horizon, gradientMap: TONES }));
const lit = <primitive object={LIT} attach="material" />;
const bright = <primitive object={BRIGHT} attach="material" />;
const glow = <primitive object={GLOW} attach="material" />;

/** The screens at the Cinch stop: lines of code drawn as bars, moving up one line a second. */
function Screens() {
  const c = stops[1]!;
  const uniforms = useMemo(
    () => ({
      uA: { value: new THREE.Color(c.accent) },
      uB: { value: new THREE.Color(c.horizon) },
      uC: { value: new THREE.Color(mix(c.top, c.horizon, 0.4)) },
      uBack: { value: new THREE.Color(mix(c.deep, "#000000", 0.3)) },
      ...sky,
    }),
    [c],
  );
  return (
    <mesh geometry={world().screens} frustumCulled={false}>
      <shaderMaterial
        side={THREE.DoubleSide}
        uniforms={uniforms}
        vertexShader={`
          attribute vec3 color;
          varying vec2 vUv; varying vec3 vMark; varying vec3 vW;
          void main() {
            vUv = uv;
            vMark = color;
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`}
        fragmentShader={`
          uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uBack;
          varying vec2 vUv; varying vec3 vMark; varying vec3 vW;
          ${SKY}
          ${FADE}
          float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
          void main() {
            /* Each line is an indent, then a few words with gaps between them. Some lines are empty. */
            /* A small screen gets small type: 26 letters across whatever its width. */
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
            /* Too far off to read, the lines run together into an even grey. */
            on = mix(on, 0.2, smoothstep(0.4, 1.3, max(fwidth(y), fwidth(vUv.x * cols))));
            vec3 ink = hash(line) < 0.2 ? uC : (hash(line * 1.7 + word) < 0.3 ? uB : uA);
            gl_FragColor = vec4(mix(uBack, ink, on), 1.0);
            #include <colorspace_fragment>
            gl_FragColor.rgb = fade(gl_FragColor.rgb, vW, gl_FragCoord.xy);
          }`}
      />
    </mesh>
  );
}

/**
 * The lamps. 28 stand along the MetaOrtho pier, one per biomarker. They come on
 * one by one when the marble arrives, and stay on as it rolls past them. Three
 * more hang over the Cinch billboard and come on as the marble gets close.
 */
function Lamps({ tall }: { tall: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => [...world().lamps, ...boards(tall).lamps], [tall]);
  const pier = world().lamps.length;
  const st = useMemo(() => ({ n: 0, m: new THREE.Matrix4(), on: new THREE.Color(WARM), off: new THREE.Color(mix(stops[2]!.top, stops[2]!.horizon, 0.4)), dim: new THREE.Color(mix(stops[1]!.deep, stops[1]!.horizon, 0.35)) }), []);
  useLayoutEffect(() => {
    spots.forEach((s, i) => ref.current?.setMatrixAt(i, st.m.makeTranslation(s.at.x, s.at.y, s.at.z)));
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [spots, st]);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    let passed = 0;
    for (let i = 0; i < pier; i++) if (rig.p >= spots[i]!.u) passed++;
    if (rig.p < center(2) - 0.06) st.n = 0;
    const chase = rig.here === 2 ? Math.floor((clock.elapsedTime - rig.arrived) * 7) : 0;
    st.n = Math.min(pier, Math.max(st.n, passed, chase));
    /* A visitor flying round has not ridden in, so the pier is found lit and its board reads all 28. */
    if (live.explore) st.n = pier;
    live.lit = st.n;
    const near = rig.p > center(1) - 45 / LEN;
    for (let i = 0; i < spots.length; i++) mesh.setColorAt(i, i < pier ? (i < st.n ? st.on : st.off) : near ? st.on : st.dim);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} frustumCulled={false}>
      <boxGeometry args={[0.24, 0.34, 0.24]} />
      {glow}
    </instancedMesh>
  );
}

const FORWARD = new THREE.Vector3(0, 0, 1);

/**
 * Fifteen hoops, one per outside service, each with a cable from its sign post.
 * The cables plug in one by one when the marble arrives, and a hoop stays lit
 * once it is plugged in.
 */
function Hoops({ tall }: { tall: boolean }) {
  const hoops = useRef<THREE.InstancedMesh>(null);
  const wires = useRef<THREE.InstancedMesh>(null);
  const cables = useMemo(() => boards(tall).cables, [tall]);
  const st = useMemo(
    () => ({
      n: 0,
      k: Array.from({ length: RINGS }, () => 0),
      now: new THREE.Color(),
      dim: new THREE.Color(stops[5]!.horizon).multiplyScalar(0.7),
      lit: new THREE.Color("#f4fff8"),
      wire: new THREE.Color(stops[5]!.accent),
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      dir: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      s: new THREE.Vector3(),
    }),
    [],
  );
  useLayoutEffect(() => {
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < RINGS; i++) {
      const u = ringAt(i);
      st.q.setFromUnitVectors(FORWARD, curve.getTangentAt(u));
      hoops.current?.setMatrixAt(i, st.m.compose(curve.getPointAt(u), st.q, one));
      wires.current?.setColorAt(i, st.wire);
    }
    if (hoops.current) hoops.current.instanceMatrix.needsUpdate = true;
  }, [st]);
  useFrame(({ clock }, delta) => {
    const mesh = hoops.current;
    const wire = wires.current;
    if (!mesh || !wire) return;
    let passed = 0;
    for (let i = 0; i < RINGS; i++) if (rig.p >= ringAt(i)) passed++;
    if (rig.p < center(5) - 0.06) st.n = 0;
    const chase = rig.here === 5 ? Math.floor((clock.elapsedTime - rig.arrived - 0.4) * 5) : 0;
    st.n = Math.min(RINGS, Math.max(st.n, passed, chase));
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 16);
    for (let i = 0; i < RINGS; i++) {
      st.k[i]! += ((i < st.n ? 1 : 0) - st.k[i]!) * ease;
      const k = st.k[i]!;
      const c = cables[i]!;
      const len = st.dir.subVectors(c.to, c.from).length();
      st.dir.normalize();
      st.q.setFromUnitVectors(FORWARD, st.dir);
      wire.setMatrixAt(i, st.m.compose(st.pos.copy(c.from).addScaledVector(st.dir, (len * k) / 2), st.q, st.s.set(1, 1, Math.max(0.0001, len * k))));
      const near = Math.max(0, 1 - Math.abs(ringAt(i) - rig.p) / 0.006);
      mesh.setColorAt(i, st.now.copy(st.dim).lerp(st.lit, Math.max(near, k * 0.7)));
    }
    wire.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={hoops} args={[undefined, undefined, RINGS]} frustumCulled={false}>
        <torusGeometry args={[1.25, 0.055, 10, 64]} />
        {glow}
      </instancedMesh>
      <instancedMesh ref={wires} args={[undefined, undefined, RINGS]} frustumCulled={false}>
        <boxGeometry args={[0.09, 0.09, 1]} />
        {glow}
      </instancedMesh>
    </>
  );
}

/** King & Company: the gold ring in the finish gate. */
function Gate() {
  const { position, quaternion } = useMemo(() => ({ position: curve.getPointAt(GATE), quaternion: new THREE.Quaternion().setFromUnitVectors(FORWARD, curve.getTangentAt(GATE)) }), []);
  return (
    <mesh position={position} quaternion={quaternion}>
      <torusGeometry args={[3.2, 0.17, 12, 96]} />
      <primitive object={GOLD} attach="material" />
    </mesh>
  );
}

/** A train crosses the Manhattan Bridge, and then the bridge is empty for a while. */
/* If the street the train belongs to could not be built, there is no train. */
function Train() {
  return world().train ? <TrainOn /> : null;
}

function TrainOn() {
  const ref = useRef<THREE.Group>(null);
  const t = world().train!;
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const k = (clock.elapsedTime % 30) / 21;
    g.visible = k < 1;
    g.position.lerpVectors(t.from, t.to, k);
  });
  return (
    <group ref={ref}>
      <mesh geometry={t.cars} castShadow>{lit}</mesh>
      <mesh geometry={t.lit}>{bright}</mesh>
    </group>
  );
}

/** Everything that moves on its own: boats, a blimp, birds. Each follows its own path and turns to face the way it is going. */
function Movers({ mirror }: { mirror: boolean }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const under = useRef<(THREE.Group | null)[]>([]);
  const movers = world().movers;
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3() }), []);
  useFrame(({ clock }) => {
    movers.forEach((m, i) => {
      const g = refs.current[i];
      if (!g) return;
      m.where(clock.elapsedTime, v.a);
      m.where(clock.elapsedTime + 0.1, v.b);
      g.position.copy(v.a);
      v.b.sub(v.a);
      /* Built nose toward -z, so this turns the nose along the way it moves. Standing still, it keeps the way it faced. */
      if (v.b.x * v.b.x + v.b.z * v.b.z > 1e-8) g.rotation.y = Math.atan2(-v.b.x, -v.b.z);
      /* Its reflection is the same thing upside down, as far below the water as it is above. */
      const u = under.current[i];
      if (u) {
        u.position.set(v.a.x, 2 * WATER - v.a.y, v.a.z);
        u.rotation.y = g.rotation.y;
      }
    });
  });
  return (
    <>
      {movers.map((m, i) => (
        <group key={i}>
          <group ref={(g) => { refs.current[i] = g; }}>
            <mesh geometry={m.shape.solid} frustumCulled={false}>{lit}</mesh>
            <mesh geometry={m.shape.glow} frustumCulled={false}>{bright}</mesh>
          </group>
          {mirror && (
            <group ref={(g) => { under.current[i] = g; }} scale-y={-1}>
              <mesh geometry={m.shape.solid} material={LIT_UNDER} frustumCulled={false} renderOrder={1} />
              <mesh geometry={m.shape.glow} material={BRIGHT_UNDER} frustumCulled={false} renderOrder={1} />
            </group>
          )}
        </group>
      ))}
    </>
  );
}

/** Glacwell's three robots. They take turns, five seconds each: one looks out from the roof, one climbs to the sign, one carries a crate. */
/* If the shop the robots belong to could not be built, there are no robots. */
function Robots() {
  return world().robots ? <RobotsOn /> : null;
}

function RobotsOn() {
  const scout = useRef<THREE.Mesh>(null);
  const climber = useRef<THREE.Mesh>(null);
  const carrier = useRef<THREE.Mesh>(null);
  const r = world().robots!;
  const q = useMemo(() => new THREE.Quaternion(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 15;
    const turn = Math.floor(t / 5);
    const k = (t % 5) / 5;
    /* Out and back, slow at both ends. */
    const there = 0.5 - 0.5 * Math.cos(k * Math.PI * 2);
    if (scout.current) scout.current.rotation.y = turn === 0 ? Math.sin(k * Math.PI * 2) * 0.9 : 0;
    climber.current?.position.copy(r.climber.at).addScaledVector(UP, turn === 1 ? there * 1.3 : 0);
    if (carrier.current) {
      carrier.current.position.lerpVectors(r.carrier.from, r.carrier.to, turn === 2 ? there : 0);
      /* It faces the way it is going, and the front of the shop while it waits. */
      const side = turn === 2 ? (k < 0.5 ? 1 : -1) : 0;
      carrier.current.quaternion.slerp(side ? q.setFromUnitVectors(r.front, r.side.clone().multiplyScalar(side)) : q.identity(), 0.12);
    }
  });
  return (
    <>
      <mesh castShadow ref={scout} geometry={r.scout.geometry} position={r.scout.at}>{lit}</mesh>
      <mesh castShadow ref={climber} geometry={r.climber.geometry} position={r.climber.at}>{lit}</mesh>
      <mesh castShadow ref={carrier} geometry={r.carrier.geometry} position={r.carrier.from}>{lit}</mesh>
    </>
  );
}

/** How far off a glowing piece is still drawn. Lamps carry further through the mist than walls do. */
const SEEN = 340;

/**
 * How far off something is before the mist has all of it, by how high its top
 * stands over the eye. This is the mist in state.ts turned round: past this
 * distance less than one part in two hundred of the thing is left.
 */
const lost = (over: number) => {
  const k = THREE.MathUtils.smoothstep(over, 10, 62);
  return 2.3 / THREE.MathUtils.lerp(HAZE, CLEAR, k);
};

/** A reflection lies low on the water, where the mist is thickest. */
const MIRRORED = lost(0);

/** One square of one piece of the world, and its reflection in the water. Neither is drawn while all of it is lost in the mist. */
function Part({ part, mirror }: { part: ReturnType<typeof world>["parts"][number]; mirror: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const under = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    const ball = part.geometry.boundingSphere;
    if (!ref.current || !ball) return;
    const far = camera.position.distanceTo(ball.center) - ball.radius;
    /* What stands tall shows above the mist from much further off, so it is kept longer. */
    const reach = lost(ball.center.y + ball.radius - camera.position.y);
    ref.current.visible = far < (part.glow ? Math.max(SEEN, reach) : reach);
    /* Every square sits at the world's middle, so the renderer cannot tell near from far by itself. Near squares are drawn first, and what they cover is never shaded. */
    ref.current.renderOrder = Math.max(0, far) * 1e-4;
    if (under.current) {
      under.current.visible = far < MIRRORED;
      under.current.renderOrder = 1 + Math.max(0, far) * 1e-4;
    }
  });
  return (
    <>
      <mesh ref={ref} geometry={part.geometry} material={part.glow ? BRIGHT : LIT} castShadow={!part.glow} receiveShadow={!part.glow} />
      {/* The reflection is the same mesh upside down under the water, drawn after the real world so what a deck covers costs nothing. See Water in Scene.tsx. */}
      {mirror && <mesh ref={under} geometry={part.geometry} material={part.glow ? BRIGHT_UNDER : LIT_UNDER} position-y={2 * WATER} scale-y={-1} renderOrder={1} />}
    </>
  );
}

export function Places({ tall, mirror }: { tall: boolean; mirror: boolean }) {
  const w = world();
  const b = boards(tall);
  return (
    <>
      {w.parts.map((part) => (
        <Part key={part.key} part={part} mirror={mirror} />
      ))}
      <mesh geometry={b.solid} frustumCulled={false} castShadow receiveShadow>{lit}</mesh>
      <City />
      <Screens />
      <Lamps tall={tall} />
      <Hoops tall={tall} />
      <Gate />
      <Train />
      <Movers mirror={mirror} />
      <Robots />
    </>
  );
}

const smooth = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);

/**
 * Lays every sign flat on its board. A sign is a page element, so it is drawn at
 * full sharpness. Each frame this works out, from the camera, the one matrix that
 * puts the element's four corners on the board's four corners, perspective and all.
 * A sign shows only while its board faces the camera, and fades with distance the
 * way the board itself does. Where the marble passes in front of a sign, a hole is
 * cut in the sign layer so the marble shows through.
 */
/** The material for a sign's painted face: the picture, thinned by the mist like the board it is on. `uShow` is how much of it shows. */
const face = (map: THREE.Texture) =>
  new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uShow: { value: 1 }, ...sky },
    transparent: true,
    depthWrite: false,
    /* The face lies on its board. This keeps the two from flickering through each other. */
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vW;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uShow;
      varying vec2 vUv; varying vec3 vW;
      ${SKY}
      ${FADE}
      void main() {
        vec4 t = texture2D(uMap, vUv);
        float a = t.a * uShow;
        if (a < 0.004) discard;
        gl_FragColor = vec4(t.rgb, a);
        #include <colorspace_fragment>
        gl_FragColor.rgb = fade(gl_FragColor.rgb, vW, gl_FragCoord.xy);
      }`,
  });
const SQUARE = new THREE.PlaneGeometry(1, 1);

export function Signs({ tall }: { tall: boolean }) {
  const planes = useMemo(() => boards(tall).planes, [tall]);
  /* Every sign's face is also painted on its board in the world, from its page element. The page element is sharper, so it is laid over the top when the board is near and wholly in view, and the painted face steps back. */
  const [faces, setFaces] = useState<(THREE.ShaderMaterial | null)[]>([]);
  const art = useRef<{ canvas: (HTMLCanvasElement | null)[]; busy: boolean; lit: number }>({ canvas: [], busy: false, lit: 0 });
  const max = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  useEffect(() => {
    let off = false;
    const made: THREE.ShaderMaterial[] = [];
    void Promise.all(
      signs.map(async (s, i) => {
        const el = live.els[i];
        if (!el) return null;
        try {
          const canvas = await paint(s, el, s.art.kind === "dial" ? live.lit : 0);
          if (off) return null;
          const map = new THREE.CanvasTexture(canvas);
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = Math.min(8, max);
          art.current.canvas[i] = canvas;
          const m = face(map);
          made.push(m);
          return m;
        } catch {
          /* A face that cannot be painted leaves its board to the page element alone, as before. */
          return null;
        }
      }),
    ).then((all) => {
      if (!off) setFaces(all);
    });
    return () => {
      off = true;
      for (const m of made) {
        (m.uniforms.uMap!.value as THREE.Texture).dispose();
        m.dispose();
      }
    };
  }, [max]);
  const spots = useMemo(
    () =>
      signs.map((s) => {
        const pl = planes[s.id];
        if (!pl) return null;
        const n = new THREE.Vector3().crossVectors(pl.x, pl.y).normalize();
        return {
          position: pl.at.clone().addScaledVector(n, 0.004),
          quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(pl.x, pl.y, n)),
          scale: new THREE.Vector3(pl.w, pl.h, 1),
        };
      }),
    [planes],
  );
  const blocks = useMemo(() => [...world().blocks, ...boards(tall).blocks], [tall]);
  const v = useMemo(
    () => ({
      pv: new THREE.Matrix4(),
      a: new THREE.Matrix4(),
      n: new THREE.Vector3(),
      x: new THREE.Vector3(),
      y: new THREE.Vector3(),
      o: new THREE.Vector3(),
      ball: new THREE.Vector4(),
      shown: signs.map(() => false),
      seen: signs.map(() => 0),
      over: signs.map(() => 0),
      to: new THREE.Vector3(),
      lit: -1,
      hole: "",
    }),
    [],
  );
  useFrame(({ camera, size }, delta) => {
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 12);
    /* The camera was moved earlier this frame, so bring its matrices up to date before measuring against it. */
    const cam = camera as THREE.PerspectiveCamera;
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    v.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const hw = size.width / 2;
    const hh = size.height / 2;

    /* Where the marble is on the screen, and how big. */
    v.ball.set(live.ball.x, live.ball.y, live.ball.z, 1).applyMatrix4(v.pv);
    const bx = (v.ball.x / v.ball.w + 1) * hw;
    const by = (1 - v.ball.y / v.ball.w) * hh;
    const br = (R * 1.09 * hh * cam.projectionMatrix.elements[5]!) / v.ball.w + 2;
    let behind = false;

    signs.forEach((s, i) => {
      const el = live.els[i];
      const pl = planes[s.id];
      v.over[i] = 0;
      if (!el || !pl) return;
      const hide = () => {
        if (v.shown[i]) el.style.visibility = "hidden";
        v.shown[i] = false;
        v.seen[i] = 0;
      };
      const edge = Math.min((rig.p - pl.from) / 0.004, (pl.to - rig.p) / 0.004);
      v.n.crossVectors(pl.x, pl.y);
      if (dev.painted || edge <= 0 || v.n.dot(v.o.subVectors(cam.position, pl.at)) <= 0) return hide();

      /* From the element's own pixels to the world, then through the camera to the screen. */
      const W = s.w * UNIT;
      const H = s.h * UNIT;
      v.x.copy(pl.x).multiplyScalar(pl.w / W);
      v.y.copy(pl.y).multiplyScalar(-pl.h / H);
      v.o.copy(pl.at).addScaledVector(pl.x, -pl.w / 2).addScaledVector(pl.y, pl.h / 2);
      v.a.set(v.x.x, v.y.x, v.n.x, v.o.x, v.x.y, v.y.y, v.n.y, v.o.y, v.x.z, v.y.z, v.n.z, v.o.z, 0, 0, 0, 1).premultiply(v.pv);
      const e = v.a.elements;
      /* Rows of the finished matrix: across, down and depth, for the element's x, its y, and its corner. */
      const X = [(e[0]! + e[3]!) * hw, (e[4]! + e[7]!) * hw, (e[12]! + e[15]!) * hw];
      const Y = [(e[3]! - e[1]!) * hh, (e[7]! - e[5]!) * hh, (e[15]! - e[13]!) * hh];
      const D = [e[3]!, e[7]!, e[15]!];
      /* Any corner behind the camera, or the whole thing off the screen: not drawn. */
      let lo = Infinity;
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]] as const) {
        const d = D[0]! * cx + D[1]! * cy + D[2]!;
        lo = Math.min(lo, d);
        const px = (X[0]! * cx + X[1]! * cy + X[2]!) / d;
        const py = (Y[0]! * cx + Y[1]! * cy + Y[2]!) / d;
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
      }
      if (lo < 0.2 || x1 < 0 || x0 > size.width || y1 < 0 || y0 > size.height || x1 - x0 < 6) return hide();
      /* On a phone the header has a solid backing. A sign that would sit behind it is left out, or a corner of it shows between the buttons. */
      if (tall && (y0 + y1) / 2 < 60) return hide();
      const depth = (D[0]! * W + D[1]! * H) / 2 + D[2]!;
      const fog = 1 - Math.exp(-((HAZE * depth) ** 2));
      if (fog > 0.72) return hide();
      /* A sign is a page element, so the world cannot cover it. If a wall stands between the camera and any part of the sign, the sign waits until it is clear. */
      let clear = true;
      look: for (const [cx, cy] of [[0, 0], [-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]] as const) {
        v.to.copy(pl.at).addScaledVector(pl.x, cx * pl.w).addScaledVector(pl.y, cy * pl.h).addScaledVector(v.n, 0.12);
        for (const b of blocks) {
          if (b.c.distanceToSquared(v.to) > (b.reach + depth) ** 2) continue;
          if (blocked(b, cam.position, v.to)) {
            clear = false;
            break look;
          }
        }
      }
      v.seen[i]! += ((clear ? 1 : 0) - v.seen[i]!) * ease;
      const fade = Math.min(1, edge) * (1 - smooth(fog, 0.3, 0.72)) * v.seen[i]!;
      if (fade <= 0.01) {
        if (v.shown[i]) el.style.visibility = "hidden";
        v.shown[i] = false;
        return;
      }
      if (depth > v.ball.w && x0 < bx + br && x1 > bx - br && y0 < by + br && y1 > by - br) behind = true;

      const k = 1 / D[2]!;
      const f = (n: number) => +(n * k).toFixed(7);
      el.style.transform = `matrix3d(${f(X[0]!)},${f(Y[0]!)},0,${f(D[0]!)},${f(X[1]!)},${f(Y[1]!)},0,${f(D[1]!)},0,0,1,0,${f(X[2]!)},${f(Y[2]!)},0,1)`;
      el.style.opacity = fade.toFixed(2);
      v.over[i] = fade;
      el.style.zIndex = String(4000 - Math.round(depth * 4));
      if (!v.shown[i]) el.style.visibility = "visible";
      v.shown[i] = true;
      /* The dial on the MetaOrtho board fills as the pier's lamps come on. */
      if (s.art.kind === "dial" && v.lit !== live.lit) {
        v.lit = live.lit;
        el.style.setProperty("--lit", String(live.lit));
        const n = el.querySelector("b");
        if (n) n.textContent = String(live.lit);
      }
    });

    /* The painted face stays whole until the page element is half in, then steps back, so the logo never thins while one takes over from the other. */
    faces.forEach((m, i) => {
      if (m) m.uniforms.uShow!.value = Math.min(1, 2 * (1 - v.over[i]!));
    });
    /* The dial's painted face keeps count with the lamps too. */
    const a = art.current;
    if (a.lit !== live.lit && !a.busy) {
      const i = signs.findIndex((s) => s.art.kind === "dial");
      const el = live.els[i];
      const canvas = a.canvas[i];
      const m = faces[i];
      if (el && canvas && m) {
        const lit = live.lit;
        a.busy = true;
        void paint(signs[i]!, el, lit, canvas)
          .then(() => {
            (m.uniforms.uMap!.value as THREE.Texture).needsUpdate = true;
            a.lit = lit;
          })
          .finally(() => {
            a.busy = false;
          });
      }
    }

    const hole = behind ? `radial-gradient(circle at ${bx.toFixed(1)}px ${by.toFixed(1)}px, transparent ${br.toFixed(1)}px, #000 ${(br + 0.5).toFixed(1)}px)` : "none";
    if (hole !== v.hole && live.layer) {
      live.layer.style.maskImage = hole;
      live.layer.style.setProperty("-webkit-mask-image", hole);
      v.hole = hole;
    }
  });
  return (
    <>
      {signs.map((s, i) => {
        const at = spots[i];
        const m = faces[i];
        return at && m ? <mesh key={s.id} geometry={SQUARE} material={m} position={at.position} quaternion={at.quaternion} scale={at.scale} renderOrder={2} /> : null;
      })}
    </>
  );
}

const WHITE = "#fbf6ec";
const FIREWORKS = ["#ffc857", "#ff7a59", "#fbf6ec", "#7fe3d2", "#ff9ecb"];

/** Sets off the sparks: a puff as the marble goes through a hoop, and at the end of the line, rockets that climb out of the water, leave a trail and burst. */
export function Fireworks() {
  const v = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), side: new THREE.Vector3(), was: 0, next: 0 }), []);
  const rockets = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t0: number; last: number; color: string }[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const party = performance.now() < live.party;
    for (let i = 0; i < RINGS; i++) {
      const u = ringAt(i);
      if ((v.was - u) * (rig.p - u) < 0) live.bursts.push({ at: curve.getPointAt(u), count: 6, speed: 3, fall: 5, life: 0.55, size: 0.1, colors: [stops[5]!.accent, WHITE] });
    }
    v.was = rig.p;
    if ((rig.here === stops.length - 1 || party) && t > v.next) {
      v.next = t + (party ? 0.6 : 1.9) + Math.random() * (party ? 0.4 : 1.2);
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
  });
  return null;
}
