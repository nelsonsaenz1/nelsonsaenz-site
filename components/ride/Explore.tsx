"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ComponentType, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { BackSide, Euler, MathUtils, ShaderMaterial, Vector3, type DirectionalLight, type Mesh, type PerspectiveCamera } from "three";
import { curve, UP } from "@/lib/ride";
import { live } from "./signs";
import "./explore.css";

/**
 * Explore: leave the rail and fly round the world.
 * `ExploreRig` goes inside the canvas and moves the camera while `live.explore`
 * is true. `ExploreUI` goes over the picture, inside `.ride-view`, and holds the
 * button that turns it on and off, the controls, and the sheet of glass that is
 * dragged to look round. The two talk through `fly`.
 * While `live.explore` is true the ride leaves the camera alone, the keys and the
 * marble's hop are off, and `.ride` carries `data-explore`.
 *
 * `?explore=x,y,z,yaw,pitch` in the address starts out flying at that spot, to
 * check a view. The angles are in degrees. Yaw 0 looks the way the marble travels
 * and turns to the right. Pitch is up from level.
 */

/** Units a second, and the same with the fast key held. */
const SPEED = 40;
const FAST = 120;
/** How fast the J, L, I and K keys turn the view, in radians a second. */
const TURN = 1.2;
const RAD = Math.PI / 180;
const TILT = 80 * RAD;
/** As far as the camera may go: over the water, under the top of the sky, and inside the edge of the city. */
const LOW = new Vector3(-560, -5, -1560);
const HIGH = new Vector3(560, 420, 260);
/** The way the light falls when the ride has not set it yet: down, ahead and to the right, as it does at the first stop. */
const LIGHT = new Vector3(10.2, -15.9, -14.5).normalize();
/** Half the width and height of the ground that shadows cover (the light's own camera in `Scene.tsx`). */
const SHADE = [52, 46] as const;

type Spot = { at: Vector3; yaw: number; pitch: number };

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
const makeRig = ({ useFrame }: typeof import("@react-three/fiber"), { SKY, sky }: typeof import("./state"), { boards }: typeof import("./world")) =>
  function Rig() {
    const far = useRef<Mesh>(null);
    /* The far sea's paint. `uOn` brings it in, from 0 to 1. The material is made here and not as an element, because the canvas library copies an element's plain numbers, and then changing them here would do nothing. */
    const sea = useMemo(
      () =>
        new ShaderMaterial({
          side: BackSide,
          depthWrite: false,
          uniforms: { ...sky, uOn: { value: 0 } },
          vertexShader: "varying vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `${SKY}
            uniform float uOn; varying vec3 vO;
            void main() {
              vec3 d = normalize(vO);
              float w = fwidth(d.y);
              float under = 1.0 - smoothstep(-w, w, d.y);
              gl_FragColor = vec4(blend(sky(d, gl_FragCoord.xy), blend(uHorizon, uDeep, 0.6), under * uOn), 1.0);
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
      /* The way home: where it began, how long it takes, and how much of it is done. */
      from: new Vector3(),
      eye: new Vector3(),
      aim: new Vector3(),
      span: 0,
      gone: 0,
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
        v.span = 0;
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
      }

      if (fly.mode === "back") {
        /* Home again: over the roofs in one low arc, turning to face down the rail on the way. */
        seat(size.width > size.height, v.eye, v.aim);
        if (!v.span) {
          v.from.copy(cam.position);
          v.span = MathUtils.clamp(v.from.distanceTo(v.eye) / 260, 0.7, 2.6);
          v.gone = still ? 1 : 0;
        }
        v.gone = Math.min(1, v.gone + dt / v.span);
        shown.value = Math.min(shown.value, 1 - v.gone);
        reveal(shown.value, tall);
        far.current?.position.copy(cam.position);
        const k = MathUtils.smootherstep(v.gone, 0, 1);
        const way = v.from.distanceTo(v.eye);
        /* The view turns the short way round and stays level the whole time. */
        const face = heading(v.ahead.subVectors(v.aim, v.eye).normalize());
        const round = Math.atan2(Math.sin(face.yaw - v.yaw), Math.cos(face.yaw - v.yaw));
        cam.quaternion.setFromEuler(v.turn.set(v.pitch + (face.pitch - v.pitch) * k, -(v.yaw + round * k), 0));
        cam.position.lerpVectors(v.from, v.eye, k).addScaledVector(UP, Math.sin(Math.PI * k) * Math.min(90, Math.max(0, way - 20) * 0.22));
        if (v.gone >= 1) {
          fly.mode = "off";
          live.explore = false;
        }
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
      cam.position.addScaledVector(v.speed, dt);
      /* At the edge of the world the camera slides along it. */
      for (const a of ["x", "y", "z"] as const) {
        const kept = MathUtils.clamp(cam.position[a], LOW[a], HIGH[a]);
        if (kept !== cam.position[a]) v.speed[a] = 0;
        cam.position[a] = kept;
      }
      shown.value = still ? 1 : Math.min(1, shown.value + dt / 0.8);
      reveal(shown.value, tall);
      far.current?.position.copy(cam.position);
    }, -1);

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
     * does not reach is painted the color the water has by then. It is drawn after
     * the sky and before the water.
     */
    return (
      <mesh ref={far} visible={false} scale={890} frustumCulled={false} renderOrder={-3.5}>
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
      Promise.all([import("@react-three/fiber"), import("./state"), import("./world")]).then(
        ([lib, state, world]) => here && setRig(() => makeRig(lib, state, world)),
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

export function ExploreUI() {
  const root = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLButtonElement>(null);
  const drag = useRef({ id: -1, x: 0, y: 0 });
  const flown = useRef(false);
  const [on, setOn] = useState(false);
  const [touch, setTouch] = useState(false);
  /* True once there is a camera to fly. Until then there is no button, since it would do nothing. */
  const [up, setUp] = useState(false);
  /* The ride's card, on a phone. The button stands on top of it there. */
  const [shelf, setShelf] = useState<HTMLElement | null>(null);

  const leave = () => setOn(false);

  /* Everything that is true only while flying is set here and undone here. */
  useEffect(() => {
    if (!on) return;
    flown.current = true;
    rest();
    fly.trip++;
    fly.mode = "fly";
    /* If the ride is driving itself, it would go on scrolling the page behind the flight. It stops for a press of the mouse, so a visitor who came in by the keyboard sends it one. */
    dispatchEvent(new MouseEvent("mousedown"));
    /* The ride keeps the camera until there is something here to take it. */
    live.explore = fly.rig;
    const ride = root.current?.closest<HTMLElement>(".ride");
    ride?.setAttribute("data-explore", "");
    /* The ride is driven by the page's scroll, so the page is held still. The scroll bar's place is kept, or the picture would change width. */
    const html = document.documentElement;
    const was = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter, over: html.style.overscrollBehavior };
    html.style.overflow = "hidden";
    if (innerWidth > html.clientWidth) html.style.scrollbarGutter = "stable";
    html.style.overscrollBehavior = "none";
    glass.current?.focus({ preventScroll: true });

    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") return leave();
      /* A shortcut of the browser's own. Letters let go during one are never reported, so forget what was held. */
      if (e.metaKey || e.ctrlKey || e.altKey) return rest();
      if (!KEYS.test(e.code)) return;
      /* Space still presses a button or a link that has the focus. */
      if (e.code === "Space" && e.target instanceof Element && e.target.closest("a, button")) return;
      e.preventDefault();
      fly.keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => fly.keys.delete(e.code);
    /* Safari may still try to scroll or zoom under a finger, whatever the page has said. */
    const hold = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };
    const view = root.current?.parentElement;
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", rest);
    document.addEventListener("visibilitychange", rest);
    view?.addEventListener("wheel", hold, { passive: false });
    view?.addEventListener("touchmove", hold, { passive: false });
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", rest);
      document.removeEventListener("visibilitychange", rest);
      view?.removeEventListener("wheel", hold);
      view?.removeEventListener("touchmove", hold);
      rest();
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
    <button ref={door} type="button" className="btn xp-door cursor-pointer" style={shelf ? { top: "auto", right: "auto", bottom: "calc(100% + 0.6rem)", left: 0 } : undefined} onClick={() => setOn(true)}>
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
    glass.current?.removeAttribute("data-held");
  };

  return (
    <div ref={root} className="xp" data-touch={touch || undefined}>
      {up && !on && (shelf ? createPortal(<div className="xp">{way}</div>, shelf) : way)}
      {on && (
        <>
          <div
            ref={glass}
            className="xp-glass"
            tabIndex={-1}
            role="application"
            aria-label="The world. W A S D to move, I J K L to look, Q and E for down and up, Escape for the ride."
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
          {touch && (
            <>
              <Stick />
              <div className="xp-lifts">
                <Lift way={1} label="Up" />
                <Lift way={-1} label="Down" />
              </div>
            </>
          )}
          <section className="xp-panel" aria-label="Explore">
            {touch ? (
              <p className="xp-tip">Drag to look</p>
            ) : (
              <dl className="xp-keys">
                <div>
                  <dt>Look</dt>
                  <dd>
                    <span>Drag or</span>
                    <kbd>I</kbd>
                    <kbd>J</kbd>
                    <kbd>K</kbd>
                    <kbd>L</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Move</dt>
                  <dd>
                    <kbd>W</kbd>
                    <kbd>A</kbd>
                    <kbd>S</kbd>
                    <kbd>D</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Down, up</dt>
                  <dd>
                    <kbd>Q</kbd>
                    <kbd>E</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Faster</dt>
                  <dd>
                    <kbd>Shift</kbd>
                  </dd>
                </div>
              </dl>
            )}
            <button type="button" className="btn btn-solid xp-back cursor-pointer" aria-keyshortcuts="Escape" onClick={leave}>
              Back to the ride
            </button>
          </section>
        </>
      )}
    </div>
  );
}
