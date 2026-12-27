"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { curve, LEN, stops, UP } from "@/lib/ride";
import { ledger } from "./kit";
import { city } from "./towers";
import { world } from "./world";

/**
 * The checker, on only with `?check` in the address. It writes down, for every
 * piece of the world, how many boxes it has, where it reaches to, and every box
 * of it that stands in the tunnel the camera and the marble need. The tunnel runs
 * the length of the rail and 18 units back from its start: from 2.1 left of the
 * rail to 1.7 right of it, and from just above the ties to 3.2 over the marble's
 * middle. That is the marble, both cameras (a wide screen's sits 1.2 left and
 * 1.9 up, a phone's is centered and 2.2 up), and room round them.
 * The answer goes into the page as JSON in `<pre id="ride-check">`.
 */

const LEFT = -2.1;
const RIGHT = 1.7;
const FLOOR = -0.5;
const ROOF = 3.2;
const STEP = 0.5;
const BACK = 18;

type Sample = { p: THREE.Vector3; t: THREE.Vector3; s: THREE.Vector3; d: number };

function samples(): Sample[] {
  const out: Sample[] = [];
  const p0 = curve.getPointAt(0);
  const t0 = curve.getTangentAt(0);
  for (let d = -BACK; d <= LEN; d += STEP) {
    const u = Math.max(0, d / LEN);
    const p = d < 0 ? p0.clone().addScaledVector(t0, d) : curve.getPointAt(u);
    const t = d < 0 ? t0.clone() : curve.getTangentAt(u);
    const flat = new THREE.Vector3(t.x, 0, t.z).normalize();
    out.push({ p, t: flat, s: new THREE.Vector3(-flat.z, 0, flat.x), d });
  }
  return out;
}

/** A distance along the rail as a stop and the units past it, the way `along(stop, d)` takes it. */
const where = (d: number) => {
  const per = LEN / (stops.length - 1);
  const stop = Math.min(stops.length - 1, Math.max(0, Math.round(d / per - 0.35)));
  return { stop, d: Math.round((d - stop * per) * 10) / 10 };
};

function run() {
  const w = world();
  const all = ledger.all ?? [];
  const rail = samples();
  const v = new THREE.Vector3();
  const rel = new THREE.Vector3();
  type Hit = { stop: number; d: number; out: number; lift: number; size: number[] };
  const hits: Record<string, Hit[]> = {};
  const count: Record<string, number> = {};
  const reach: Record<string, { d: [number, number]; out: [number, number]; lift: [number, number] }> = {};
  /* Where a point is against the rail: how far along, how far out to the right, and how far above the marble's middle. */
  const place = (pt: THREE.Vector3, near: number) => {
    let best = near;
    let bd = Infinity;
    for (let i = Math.max(0, near - 24); i <= Math.min(rail.length - 1, near + 24); i++) {
      const s = rail[i]!;
      const a = Math.abs(rel.subVectors(pt, s.p).dot(s.t));
      if (a < bd) {
        bd = a;
        best = i;
      }
    }
    const s = rail[best]!;
    rel.subVectors(pt, s.p);
    return { i: best, off: bd, out: rel.dot(s.s), lift: rel.dot(UP), d: s.d };
  };
  for (const b of all) {
    const name = b.name.replace(/:mover$/, "");
    if (b.name.endsWith(":mover")) continue;
    /* The nearest place on the rail, found coarsely first. */
    let near = 0;
    let nd = Infinity;
    for (let i = 0; i < rail.length; i += 8) {
      const d2 = rail[i]!.p.distanceToSquared(b.c);
      if (d2 < nd) {
        nd = d2;
        near = i;
      }
    }
    const mid = place(b.c, near);
    const r = (reach[name] ??= { d: [Infinity, -Infinity], out: [Infinity, -Infinity], lift: [Infinity, -Infinity] });
    r.d = [Math.min(r.d[0], mid.d - b.reach), Math.max(r.d[1], mid.d + b.reach)];
    r.out = [Math.min(r.out[0], mid.out - b.reach), Math.max(r.out[1], mid.out + b.reach)];
    r.lift = [Math.min(r.lift[0], mid.lift - b.reach), Math.max(r.lift[1], mid.lift + b.reach)];
    count[name] = (count[name] ?? 0) + 1;
    if (Math.sqrt(nd) > b.reach + 12) continue;
    /* Points of the box to try: its corners, and a line of points down its longest side. */
    let hit = false;
    const inside = (pt: THREE.Vector3) => {
      const q = place(pt, mid.i);
      return q.off < STEP && q.out > LEFT && q.out < RIGHT && q.lift > FLOOR && q.lift < ROOF;
    };
    const long = b.half.indexOf(Math.max(...b.half));
    const n = Math.min(200, Math.ceil((b.half[long]! * 2) / 0.4));
    for (let k = 0; k <= n && !hit; k++) hit = inside(v.copy(b.c).addScaledVector(b.axes[long]!, (k / Math.max(1, n)) * 2 * b.half[long]! - b.half[long]!));
    for (let k = 0; k < 8 && !hit; k++) {
      v.copy(b.c);
      for (let a = 0; a < 3; a++) v.addScaledVector(b.axes[a]!, (k >> a) & 1 ? b.half[a]! : -b.half[a]!);
      hit = inside(v);
    }
    /* And points of the tunnel to try against the box, for a box big enough to swallow them. */
    for (let i = Math.max(0, mid.i - 40); i <= Math.min(rail.length - 1, mid.i + 40) && !hit; i += 2) {
      const s = rail[i]!;
      for (const o of [LEFT + 0.1, -1, 0, 0.9, RIGHT - 0.1]) {
        for (const l of [FLOOR + 0.1, 0.5, 1.4, 2.3, ROOF - 0.1]) {
          rel.copy(s.p).addScaledVector(s.s, o).addScaledVector(UP, l).sub(b.c);
          if (b.axes.every((a, j) => Math.abs(rel.dot(a)) < b.half[j]!)) hit = true;
        }
      }
    }
    if (hit) (hits[name] ??= []).push({ ...where(mid.d), out: Math.round(mid.out * 10) / 10, lift: Math.round(mid.lift * 10) / 10, size: b.half.map((h) => Math.round(h * 20) / 10) });
  }
  const round = (n: number) => Math.round(n * 10) / 10;
  const pieces = [...w.tally, ...city().tally].map((t) => {
    const r = reach[t.name];
    return {
      ...t,
      from: r ? where(r.d[0]) : undefined,
      to: r ? where(r.d[1]) : undefined,
      out: r ? r.out.map(round) : undefined,
      lift: r ? r.lift.map(round) : undefined,
      inTunnel: hits[t.name]?.length ?? 0,
      tunnel: hits[t.name]?.slice(0, 30),
    };
  });
  return { boxes: w.boxes, cityBoxes: city().boxes, movers: w.movers.length, pieces };
}

export function Check() {
  useEffect(() => {
    const pre = document.createElement("pre");
    pre.id = "ride-check";
    pre.hidden = true;
    try {
      pre.textContent = JSON.stringify(run());
    } catch (e) {
      pre.textContent = JSON.stringify({ error: String(e) });
    }
    document.body.append(pre);
    return () => pre.remove();
  }, []);
  return null;
}
