"use client";

import { Billboard, Edges, PerformanceMonitor, RoundedBox, Stars, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Suspense, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { integrations } from "@/lib/content";
import { BROWSER, FUNNEL, GATES, LOOP, PAD, PHONE, TOWER, WIRES, BEAT, beatT, camera as keys, curve, span, stops, wireAt, type Load } from "@/lib/ride";

const hot = (hex: string, gain = 2.6) => new THREE.Color(hex).multiplyScalar(gain);
const smooth = (x: number) => x * x * (3 - 2 * x);

/** Rail color follows the stop the track is passing through, blended at the joins. */
function railColor(t: number, out: THREE.Color) {
  const a = new THREE.Color();
  out.set(stops[0]!.color);
  for (const s of stops) {
    const from = span[s.id][0];
    const k = THREE.MathUtils.smoothstep(t, from - 0.012, from + 0.012);
    out.lerp(a.set(s.color), k);
  }
  return out;
}

/** A chrome look painted once onto a small canvas, so the marble needs no lights or reflections. */
function matcap() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const base = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  base.addColorStop(0, "#3b3b46");
  base.addColorStop(0.55, "#101016");
  base.addColorStop(0.86, "#6d6d7c");
  base.addColorStop(1, "#e9e9f2");
  x.fillStyle = base;
  x.fillRect(0, 0, 256, 256);
  const hi = x.createRadialGradient(92, 78, 2, 92, 78, 70);
  hi.addColorStop(0, "#ffffff");
  hi.addColorStop(0.25, "#dcdcea");
  hi.addColorStop(1, "#ffffff00");
  x.fillStyle = hi;
  x.fillRect(0, 0, 256, 256);
  const low = x.createRadialGradient(170, 190, 2, 170, 190, 60);
  low.addColorStop(0, "#a78bfaaa");
  low.addColorStop(1, "#a78bfa00");
  x.fillStyle = low;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Track() {
  const rails = useMemo(() => {
    const N = 2600;
    const frames = curve.computeFrenetFrames(N, false);
    const up = new THREE.Vector3(0, 1, 0);
    const make = (side: number) => {
      const p: THREE.Vector3[] = [];
      for (let i = 0; i <= N; i++) {
        const c = curve.getPoint(i / N);
        const tan = frames.tangents[i]!;
        const right = new THREE.Vector3().crossVectors(tan, up);
        if (right.lengthSq() < 0.02) right.copy(frames.binormals[i]!);
        right.normalize();
        const down = new THREE.Vector3().crossVectors(tan, right).normalize();
        p.push(c.clone().addScaledVector(right, side * 0.3).addScaledVector(down, down.y > 0 ? -0.26 : 0.26));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), N, 0.035, 5, false);
      const col = new Float32Array(geo.attributes.position!.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i <= N; i++) {
        railColor(i / N, c).multiplyScalar(2.4);
        for (let j = 0; j <= 5; j++) c.toArray(col, (i * 6 + j) * 3);
      }
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      return geo;
    };
    return [make(-1), make(1)];
  }, []);

  return (
    <>
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Marble({ progress, pov }: { progress: RefObject<number>; pov: RefObject<boolean> }) {
  const ball = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const { camera } = useThree();
  const t = useRef(0);
  const chrome = useMemo(matcap, []);
  const tail = useMemo(() => Array.from({ length: 14 }, () => 0), []);
  const tailRefs = useRef<(THREE.Mesh | null)[]>([]);
  const v = useMemo(() => ({ p: new THREE.Vector3(), cam: new THREE.Vector3(), look: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3(), speed: 0, mix: 0, c: new THREE.Color(), first: true }), []);

  useFrame(({ pointer }, dt) => {
    const k = 1 - Math.exp(-dt * 5);
    const before = t.current;
    t.current = v.first ? progress.current : THREE.MathUtils.lerp(t.current, progress.current, k);
    const tt = THREE.MathUtils.clamp(t.current, 0, 1);
    curve.getPoint(tt, v.p);
    ball.current?.position.copy(v.p);
    if (ball.current) ball.current.rotation.x -= dt * 6;
    /* A tail of fading lights on the track just behind the marble. */
    tailRefs.current.forEach((m, i) => {
      if (!m) return;
      curve.getPoint(Math.max(0, tt - (i + 1) * 0.0011), m.position);
      m.scale.setScalar((1 - i / 16) * (1 - v.mix) + 0.0001);
    });
    if (light.current) {
      light.current.position.copy(v.p);
      light.current.color.copy(railColor(tt, v.c));
    }

    let i = 0;
    while (i < keys.length - 2 && tt > keys[i + 1]!.t) i++;
    const A = keys[i]!;
    const B = keys[i + 1]!;
    const s = smooth(THREE.MathUtils.clamp((tt - A.t) / (B.t - A.t || 1), 0, 1));
    v.cam.set(...A.pos).lerp(v.b.set(...B.pos), s);
    v.look.copy(v.p).lerp(A.focus ?? v.p, A.w ?? 0);
    v.a.copy(v.p).lerp(B.focus ?? v.p, B.w ?? 0);
    v.look.lerp(v.a, s);
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.aspect < 0.9) v.cam.sub(v.look).multiplyScalar(1.55).add(v.look);

    /* Chase cam: sit on the track just behind the marble and look down the rails. */
    v.mix = THREE.MathUtils.lerp(v.mix, pov.current ? 1 : 0, 1 - Math.exp(-dt * 4));
    if (v.mix > 0.001) {
      curve.getTangent(tt, v.tan);
      curve.getPoint(Math.max(0, tt - 0.006), v.a).addScaledVector(v.tan, -1.2);
      v.a.y += 1.5;
      v.cam.lerp(v.a, v.mix);
      curve.getPoint(Math.min(1, tt + 0.008), v.b);
      v.look.lerp(v.b, v.mix);
    }

    /* The pointer leans the camera a little, and speed widens the lens. */
    v.right.subVectors(v.look, v.cam).cross(camera.up).normalize();
    v.cam.addScaledVector(v.right, pointer.x * 1.1 * (1 - v.mix * 0.6));
    v.cam.y += pointer.y * 0.7 * (1 - v.mix * 0.6);
    v.speed = THREE.MathUtils.lerp(v.speed, Math.abs(t.current - before) / Math.max(dt, 0.001), 1 - Math.exp(-dt * 6));
    const fov = 46 + v.mix * 22 + Math.min(16, v.speed * 260);
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, fov, 1 - Math.exp(-dt * 5));
      cam.updateProjectionMatrix();
    }
    if (v.first) {
      camera.position.copy(v.cam);
      v.first = false;
    } else camera.position.lerp(v.cam, 1 - Math.exp(-dt * (3.2 + v.mix * 5)));
    camera.lookAt(v.look);
  });

  return (
    <>
      <mesh ref={ball}>
        <sphereGeometry args={[0.36, 48, 48]} />
        <meshMatcapMaterial matcap={chrome} />
      </mesh>
      {tail.map((_, i) => (
        <mesh key={i} ref={(m) => { tailRefs.current[i] = m; }}>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5 * (1 - i / tail.length)} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
      <pointLight ref={light} intensity={60} distance={16} decay={2} />
    </>
  );
}

function Screen({ url, w, h }: { url: string; w: number; h: number }) {
  const map = useTexture(url);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return (
    <mesh position={[0, 0, 0.23]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

const SCREENS = [1, 2, 3, 4, 5, 6].map((n) => `/cinch/screen-${n}.jpg`);

function Phone({ progress }: { progress: RefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  const face = useRef<THREE.MeshBasicMaterial>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const maps = useTexture(SCREENS);
  useMemo(() => maps.forEach((m) => { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; }), [maps]);
  useFrame(({ clock }) => {
    if (g.current) g.current.position.y = PHONE.y + Math.sin(clock.elapsedTime * 0.8) * 0.15;
    /* One screen per sixth of the orbit. */
    const [from, to] = span.cinch;
    const f = THREE.MathUtils.clamp((progress.current - from) / (to - from), 0, 0.999);
    const next = maps[Math.floor(f * maps.length)]!;
    if (face.current && face.current.map !== next) face.current.map = next;
    ring.current?.color.set("#a78bfa").multiplyScalar(1.6 + lit[BEAT.phone]! * 5);
  });
  return (
    <group ref={g} position={PHONE} rotation={[0, 0.22, 0]}>
      <RoundedBox args={[4.7, 9.9, 0.42]} radius={0.5} smoothness={6}>
        <meshLambertMaterial color="#17171c" />
      </RoundedBox>
      <mesh position={[0, 0, 0.23]}>
        <planeGeometry args={[4.3, 9.35]} />
        <meshBasicMaterial ref={face} map={maps[0]} toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -5.6, 0]}>
        <torusGeometry args={[6.5, 0.02, 8, 120]} />
        <meshBasicMaterial ref={ring} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Loop() {
  return (
    <>
      <group position={BROWSER} rotation={[0, 0.95, 0]}>
        <RoundedBox args={[12.6, 8.1, 0.36]} radius={0.3} smoothness={4}>
          <meshLambertMaterial color="#17171c" />
        </RoundedBox>
        <Screen url="/metaortho/home.jpg" w={12.1} h={7.56} />
      </group>
      {/* The 0 to 100 score, drawn as a dial the loop runs inside. */}
      <group position={LOOP} rotation={[0, Math.PI / 2, 0]}>
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.7, 0.06, 0.06]} />
              <meshBasicMaterial color={hot("#2dd4bf", i % 7 === 0 ? 3 : 1.2)} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

/** The network the agents work in: nodes, links, and messages moving along the links. */
function Mesh() {
  const { nodes, links, line } = useMemo(() => {
    const nodes: THREE.Vector3[] = [];
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1;
      nodes.push(new THREE.Vector3(side * (5.5 + ((i * 37) % 7)), 8 + ((i * 53) % 11), -92 - i * 2.1));
    }
    const links: [number, number][] = [];
    nodes.forEach((_, i) => {
      if (i + 1 < nodes.length) links.push([i, i + 1]);
      if (i + 2 < nodes.length) links.push([i, i + 2]);
      if (i % 3 === 0 && i + 5 < nodes.length) links.push([i, i + 5]);
    });
    const line = new THREE.BufferGeometry().setFromPoints(links.flatMap(([a, b]) => [nodes[a]!, nodes[b]!]));
    return { nodes, links, line };
  }, []);
  const pulses = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    pulses.current.forEach((m, i) => {
      if (!m) return;
      const [a, b] = links[(i * 3) % links.length]!;
      const f = (clock.elapsedTime * 0.45 + i * 0.37) % 1;
      m.position.lerpVectors(nodes[a]!, nodes[b]!, f);
    });
  });
  return (
    <>
      <lineSegments geometry={line}>
        <lineBasicMaterial color={hot("#fbbf24", 0.5)} transparent opacity={0.45} toneMapped={false} />
      </lineSegments>
      {nodes.map((n, i) => (
        <mesh key={i} position={n}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshBasicMaterial color={hot(i % 4 === 0 ? "#fb7185" : i % 4 === 2 ? "#60a5fa" : "#fbbf24", 2)} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} ref={(m) => { pulses.current[i] = m; }}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshBasicMaterial color={hot("#ffffff", 3)} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/** Three more lights join the marble and weave through the gates: the agents. */
function Agents({ progress }: { progress: RefObject<number> }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const [from, to] = span.agents;
  const p = useMemo(() => new THREE.Vector3(), []);
  const colors = ["#fbbf24", "#fb7185", "#60a5fa"];
  const gates = useRef<(THREE.Mesh | null)[]>([]);
  const amber = useMemo(() => new THREE.Color("#fbbf24"), []);
  useFrame(({ clock }) => {
    /* A gate swells and flares when a marble goes through it. */
    gates.current.forEach((m, i) => {
      if (!m) return;
      const k = lit[BEAT.gate + i]!;
      m.scale.setScalar(1 + k * 0.16);
      (m.material as THREE.MeshBasicMaterial).color.copy(amber).multiplyScalar(1.8 + k * 3.4);
    });
    const t = progress.current;
    const inside = THREE.MathUtils.smoothstep(t, from - 0.02, from + 0.01) * (1 - THREE.MathUtils.smoothstep(t, to - 0.01, to + 0.02));
    refs.current.forEach((m, i) => {
      if (!m) return;
      const lead = (i + 1) * 0.006;
      curve.getPoint(THREE.MathUtils.clamp(t + lead, 0, 1), p);
      const ph = clock.elapsedTime * 2.2 + i * 2.1;
      m.position.set(p.x + Math.cos(ph) * 1.1 * inside, p.y + 0.6 + Math.sin(ph) * 0.7 * inside, p.z);
      m.scale.setScalar(0.001 + inside);
    });
  });
  return (
    <>
      {colors.map((c, i) => (
        <mesh key={c} ref={(m) => { refs.current[i] = m; }}>
          <sphereGeometry args={[0.2, 24, 24]} />
          <meshBasicMaterial color={hot(c, 3)} toneMapped={false} />
        </mesh>
      ))}
      {GATES.map((g, i) => (
        <mesh key={i} ref={(m) => { gates.current[i] = m; }} position={[g[0], g[1] + 0.3, g[2]]} rotation={[0, i % 2 ? 0.5 : -0.5, 0]}>
          <torusGeometry args={[2.3, 0.06, 12, 80]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Funnel() {
  const shards = useMemo(
    () => Array.from({ length: 26 }, (_, i) => {
      const a = i * 2.4;
      const r = 9.5 + ((i * 37) % 10) * 0.45;
      return { p: [Math.cos(a) * r, 11 - ((i * 53) % 12), Math.sin(a) * r] as [number, number, number], s: 0.25 + ((i * 17) % 10) * 0.05, r: a };
    }),
    [],
  );
  const g = useRef<THREE.Group>(null);
  const rim = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => {
    const k = lit[BEAT.funnel]!;
    if (g.current) g.current.rotation.y += dt * (0.05 + k * 0.5);
    rim.current?.color.set("#7dd3fc").multiplyScalar(2.4 + k * 4);
  });
  return (
    <group position={[FUNNEL.x, 0, FUNNEL.z]}>
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[9.2, 1.5, 10.5, 72, 14, true]} />
        <meshBasicMaterial color={hot("#7dd3fc", 0.55)} wireframe transparent opacity={0.22} toneMapped={false} />
      </mesh>
      <mesh position={[0, 10.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[9.2, 0.07, 10, 140]} />
        <meshBasicMaterial ref={rim} toneMapped={false} />
      </mesh>
      <group ref={g}>
        {shards.map((s, i) => (
          <mesh key={i} position={s.p} rotation={[s.r, s.r * 1.7, 0]} scale={s.s}>
            <octahedronGeometry args={[1, 0]} />
            <meshLambertMaterial color="#dff3ff" emissive="#7dd3fc" emissiveIntensity={0.3} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** How many requests are waiting in line at each gate while it is down. */
const held = new Uint16Array(WIRES);
/** How far back from a down gate the request in a given place in line waits. The line packs tighter as it grows. */
const lineUp = (place: number) => 0.6 + 7 * (1 - Math.exp(-place * 0.06));

/** How brightly each beat is lit. A marble passing sets it to 1 and it fades. */
const lit = new Float32Array(beatT.length);

/** The lead marble sets off beats too, in either direction. This also fades them all, once a frame. */
function Beats({ progress, load }: { progress: RefObject<number>; load: RefObject<Load> }) {
  const prev = useRef(0);
  useFrame((_, dt) => {
    const now = progress.current;
    const lo = Math.min(prev.current, now);
    const hi = Math.max(prev.current, now);
    prev.current = now;
    const fade = Math.exp(-dt * 0.8);
    /* A broken gate comes back by itself, and lights when it does. */
    const down = load.current.down;
    for (let g = 0; g < WIRES; g++) {
      if (down[g]! <= 0) continue;
      down[g] = Math.max(0, down[g]! - dt);
      if (down[g] === 0) {
        held[g] = 0;
        lit[g] = 1;
        load.current.onBeat?.(g);
      }
    }
    for (let b = 0; b < beatT.length; b++) {
      lit[b]! *= fade;
      if (hi > lo && lo <= beatT[b]! && beatT[b]! <= hi && hi - lo < 0.2) {
        lit[b] = 1;
        load.current.onBeat?.(b);
      }
    }
  });
  return null;
}

/** Distance along the track, 0 to 1, for a point given as t. */
function uOfT(t: number) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (curve.getUtoTmapping(mid, 0) < t) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The requests. Each one is a marble dropped on the track a little behind the lead marble.
 * Speed comes from height alone, as if it had rolled from the top, so they slow on climbs and run on drops.
 */
function Swarm({ progress, load, max }: { progress: RefObject<number>; load: RefObject<Load>; max: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const sim = useMemo(() => ({ s: new Float32Array(max), v: new Float32Array(max), t: new Float32Array(max), on: new Uint8Array(max), wait: new Uint8Array(max), place: new Uint16Array(max), gateS: beatT.slice(0, WIRES).map((t) => uOfT(t) * curve.getLength()), L: curve.getLength(), gap: 0, m: new THREE.Matrix4(), p: new THREE.Vector3(), c: new THREE.Color() }), [max]);

  useLayoutEffect(() => {
    const im = mesh.current;
    if (!im) return;
    sim.m.makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) {
      im.setMatrixAt(i, sim.m);
      im.setColorAt(i, sim.c.set("#ffffff"));
    }
    im.instanceMatrix.needsUpdate = true;
  }, [max, sim]);

  useFrame((_, raw) => {
    const im = mesh.current;
    if (!im) return;
    const dt = Math.min(raw, 0.05);
    const q = load.current;
    sim.gap -= dt;
    if (q.queue > 0 && sim.gap <= 0) {
      const i = sim.on.indexOf(0);
      if (i >= 0) {
        sim.s[i] = Math.max(0, uOfT(progress.current) * sim.L - 20 - Math.random() * 5);
        sim.v[i] = 14;
        sim.t[i] = -1;
        sim.wait[i] = 0;
        sim.on[i] = 1;
        q.queue--;
      }
      sim.gap = 0.07;
    }
    let flying = 0;
    for (let i = 0; i < max; i++) {
      if (!sim.on[i]) continue;
      const before = sim.s[i]!;
      if (sim.wait[i]) {
        /* Waiting at a down gate: close up to its place in line, and go when the gate is back. */
        const g = sim.wait[i]! - 1;
        if (q.down[g]! > 0) {
          sim.s[i] = Math.min(before + 10 * dt, sim.gateS[g]! - lineUp(sim.place[i]!));
        } else {
          sim.wait[i] = 0;
          sim.v[i] = 6 + Math.random() * 6;
        }
      } else {
        sim.s[i] = before + sim.v[i]! * dt;
        for (let g = 0; g < WIRES; g++) {
          if (q.down[g]! <= 0) continue;
          const stop = sim.gateS[g]! - lineUp(held[g]!);
          if (before < sim.gateS[g]! - 0.5 && sim.s[i]! >= stop) {
            sim.s[i] = Math.max(before, stop);
            sim.wait[i] = g + 1;
            sim.place[i] = held[g]!;
            held[g]!++;
            q.retried++;
            break;
          }
        }
      }
      const u = sim.s[i]! / sim.L;
      if (u >= 1) {
        sim.on[i] = 0;
        q.served++;
        lit[BEAT.pad] = 1;
        q.onBeat?.(BEAT.pad);
        im.setMatrixAt(i, sim.m.makeScale(0, 0, 0));
        continue;
      }
      const t = curve.getUtoTmapping(u, 0);
      curve.getPoint(t, sim.p);
      const want = THREE.MathUtils.clamp(Math.sqrt(12 * Math.max(0, 41 - sim.p.y)), 8, 26);
      if (!sim.wait[i]) sim.v[i]! += (want - sim.v[i]!) * Math.min(1, dt * 3);
      const prev = sim.t[i]!;
      for (let b = 0; b < beatT.length - 1; b++) {
        if (prev < beatT[b]! && t >= beatT[b]! && prev >= 0) {
          lit[b] = 1;
          q.onBeat?.(b);
        }
      }
      sim.t[i] = t;
      const grow = Math.min(1, (1 - u) * 60);
      im.setMatrixAt(i, sim.m.makeScale(grow, grow, grow).setPosition(sim.p));
      im.setColorAt(i, sim.wait[i] ? sim.c.set("#fb7185").multiplyScalar(1.6) : railColor(t, sim.c).multiplyScalar(2.4));
      flying++;
    }
    q.flying = flying;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, max]} frustumCulled={false}>
      <sphereGeometry args={[0.2, 14, 14]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/** A name plate drawn onto a canvas, so the scene needs no font files. */
function plate(name: string, where: string) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 176;
  const x = c.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  let size = 60;
  do {
    x.font = `600 ${size}px ${family}`;
    size -= 2;
  } while (x.measureText(name).width > 620 && size > 26);
  x.fillStyle = "#ffffff";
  x.textBaseline = "alphabetic";
  x.fillText(name, 4, 84);
  x.font = `500 34px ${family}`;
  x.fillStyle = "#86efac";
  x.fillText(where, 4, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const ROWS = [2.3, 3.8, 5.3];

/** The switchboard: one gate per outside service. A gate lights when a marble passes through it. */
function Switchboard({ load }: { load: RefObject<Load> }) {
  const plates = useMemo(() => integrations.slice(0, WIRES).map(([name, , where]) => plate(name, where)), []);
  const rings = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const names = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const wires = useRef<(THREE.LineBasicMaterial | null)[]>([]);
  const lines = useMemo(
    () => Array.from({ length: WIRES }, (_, i) => {
      const row = ROWS[i % 3]!;
      return new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, Math.sign(row) * 1.45, 0), new THREE.Vector3(-3.4, row - Math.sign(row) * 0.5, 0)]);
    }),
    [],
  );
  const state = useMemo(() => ({ base: new THREE.Color("#86efac"), bad: new THREE.Color("#fb7185") }), []);
  useFrame(({ clock }) => {
    for (let g = 0; g < WIRES; g++) {
      if (load.current.down[g]! > 0) {
        /* Down: the gate and its name pulse red until it comes back. */
        const pulse = 1.2 + Math.sin(clock.elapsedTime * 9) * 0.6;
        rings.current[g]?.color.copy(state.bad).multiplyScalar(pulse);
        wires.current[g]?.color.copy(state.bad).multiplyScalar(pulse * 0.6);
        const n = names.current[g];
        if (n) n.opacity = 1;
        continue;
      }
      const k = lit[g]!;
      rings.current[g]?.color.copy(state.base).multiplyScalar(0.35 + k * 3);
      wires.current[g]?.color.copy(state.base).multiplyScalar(0.25 + k * 2);
      const n = names.current[g];
      if (n) n.opacity = 0.42 + k * 0.58;
    }
  });
  return (
    <>
      {Array.from({ length: WIRES }, (_, i) => {
        const row = ROWS[i % 3]!;
        return (
          <group key={i} position={wireAt(i)}>
            {/* An unseen block around the gate, so it is easy to click. Clicking a gate breaks it. */}
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                load.current.breakGate?.(i);
              }}
              onPointerOver={() => { document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { document.body.style.cursor = ""; }}
            >
              <boxGeometry args={[3, 3, 1.4]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <torusGeometry args={[1.5, 0.035, 6, 4]} />
              <meshBasicMaterial ref={(m) => { rings.current[i] = m; }} toneMapped={false} />
            </mesh>
            <lineSegments geometry={lines[i]}>
              <lineBasicMaterial ref={(m) => { wires.current[i] = m; }} toneMapped={false} />
            </lineSegments>
            <Billboard position={[-3.4, row, 0]}>
              <mesh position={[-1.9, 0, 0]}>
                <planeGeometry args={[4.2, 1.155]} />
                <meshBasicMaterial ref={(m) => { names.current[i] = m; }} map={plates[i]} transparent depthWrite={false} toneMapped={false} />
              </mesh>
            </Billboard>
          </group>
        );
      })}
    </>
  );
}

function Tower() {
  const slabs: [number, number, number][] = [[0, 26, 0], [4.2, 17, -2.5], [-3.6, 12, -3.5]];
  return (
    <group position={TOWER}>
      {slabs.map(([x, h, z], i) => (
        <mesh key={i} position={[x, h / 2 - 3, z]}>
          <boxGeometry args={[3.2, h, 3.2]} />
          <meshLambertMaterial color="#111116" />
          <Edges threshold={15} color={hot("#f5d490", 2.2)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Pad() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const k = lit[BEAT.pad]!;
    g.current?.children.forEach((c, i) => c.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.4 - i * 0.6) * 0.035 + k * 0.05 * (i + 1)));
  });
  return (
    <group ref={g} position={PAD} rotation={[-Math.PI / 2, 0, 0]}>
      {[1.1, 2.2, 3.6, 5.4].map((r, i) => (
        <mesh key={r}>
          <torusGeometry args={[r, 0.035, 8, 120]} />
          <meshBasicMaterial color={hot("#ffffff", 2.4 - i * 0.45)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** [image, width, height] for the wall behind the landing pad. */
const WALL: [string, number, number][] = [
  ["/metaortho/portal.jpg", 5.6, 3.5],
  ["/cinch/screen-2.jpg", 2.1, 4.57],
  ["/metaortho/home.jpg", 5.6, 3.5],
  ["/cinch/web.jpg", 4.6, 4],
  ["/metaortho/book.jpg", 5.2, 3.83],
  ["/cinch/screen-5.jpg", 2.1, 4.57],
  ["/metaortho/pricing.jpg", 4.4, 4.06],
];

/** Real screens from the products, standing in an arc behind the landing pad. */
function Wall() {
  const maps = useTexture(WALL.map((w) => w[0]));
  useMemo(() => maps.forEach((m) => { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; }), [maps]);
  const R = 13;
  return (
    <group position={[PAD.x, PAD.y, PAD.z]}>
      {WALL.map(([url, w, h], i) => {
        const a = ((i - (WALL.length - 1) / 2) / (WALL.length - 1)) * 2.3;
        return (
          <group key={url} position={[Math.sin(a) * R, 1.5, -Math.cos(a) * R]} rotation={[0, -a, 0]}>
            <mesh position={[0, 0, -0.06]}>
              <planeGeometry args={[w + 0.24, h + 0.24]} />
              <meshBasicMaterial color="#1c1c22" />
            </mesh>
            <mesh>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={maps[i]} color="#b9b9c4" toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Launch() {
  return (
    <group position={[0, 40, 5]}>
      {[1.3, 2.1].map((r, i) => (
        <mesh key={r} rotation={[0.25 * i, 0, 0]}>
          <torusGeometry args={[r, 0.03, 8, 100]} />
          <meshBasicMaterial color={hot("#ffffff", 2 - i * 0.6)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function Scene({ progress, pov, lite, load, onReady }: { progress: RefObject<number>; pov: RefObject<boolean>; lite: boolean; load: RefObject<Load>; onReady: () => void }) {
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
    <Canvas dpr={[1, sharp ? (lite ? 1.5 : 1.75) : 1.25]} camera={{ fov: 46, near: 0.1, far: 400, position: [0, 42.5, 17] }} gl={{ antialias: !lite, powerPreference: "high-performance" }} onCreated={() => {
      born.current = performance.now();
      requestAnimationFrame(onReady);
    }}>
      <PerformanceMonitor bounds={() => [38, 55]} onDecline={soften} onIncline={sharpen} />
      <color attach="background" args={["#040407"]} />
      <fog attach="fog" args={["#040407", 38, 160]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 12, 8]} intensity={1.6} />
      <group position={[0, 15, -135]}>
        <Stars radius={170} depth={60} count={lite ? 3000 : 6500} factor={6} saturation={0} fade speed={0.6} />
      </group>
      <Track />
      <Launch />
      <Phone progress={progress} />
      <Loop />
      <Agents progress={progress} />
      <Mesh />
      <Funnel />
      <Switchboard load={load} />
      <Tower />
      <Pad />
      <Suspense fallback={null}>
        <Wall />
      </Suspense>
      <Beats progress={progress} load={load} />
      <Swarm progress={progress} load={load} max={lite ? 90 : 260} />
      <Marble progress={progress} pov={pov} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={lite ? 0.8 : 1.05} luminanceThreshold={1} luminanceSmoothing={0.25} radius={0.72} />
        <Vignette eskil={false} offset={0.22} darkness={0.82} />
      </EffectComposer>
    </Canvas>
  );
}
