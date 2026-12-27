"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { assemblies, bounds, offset, order } from "./cinch-machine";
import css from "./CinchExploded.module.css";

/* The spring every assembly rides: translate only, never scale or rotate. */
const STIFFNESS = 64;
const DRAG = 14;
const STAGGER = 35;
const IDLE = 1400;
const DWELL = 2600;

/** Farthest traveller first. Closing runs the same list backwards. */
const byReach = assemblies
  .map((a, i) => [i, Math.hypot(...a.away)] as const)
  .sort((a, b) => b[1] - a[1])
  .map(([i]) => i);

const summary =
  "An exploded isometric drawing of one machine with eight assemblies, each a real part of Cinch: " +
  order.map((i) => `${assemblies[i].name} (${assemblies[i].facts.map(([n, l]) => `${n} ${l}`).join(", ")})`).join("; ") +
  ".";

/** Fig 1 on /cinch. The machine opens on scroll, and each assembly answers with its own numbers. */
export default function CinchExploded() {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [touring, setTouring] = useState(false);

  const root = useRef<HTMLElement>(null);
  const groups = useRef<(SVGGElement | null)[]>([]);
  const sim = useRef(assemblies.map(() => ({ at: 0, v: 0, to: 0, from: 0 })));
  const frame = useRef(0);
  const seen = useRef(false);
  const still = useRef(false);
  const inside = useRef(false);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const place = (i: number) => {
    const [x, y] = offset(assemblies[i], sim.current[i].at);
    groups.current[i]?.setAttribute("transform", `translate(${x} ${y})`);
  };

  /** One loop for all eight springs. It ends itself once everything has settled. */
  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      let moving = false;
      sim.current.forEach((s, i) => {
        if (now < s.from) return void (moving = true);
        s.v += (STIFFNESS * (s.to - s.at) - DRAG * s.v) * dt;
        s.at += s.v * dt;
        if (Math.abs(s.to - s.at) < 0.0015 && Math.abs(s.v) < 0.01) {
          s.at = s.to;
          s.v = 0;
        } else moving = true;
        place(i);
      });
      if (moving && seen.current) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, []);

  const move = useCallback(
    (next: boolean) => {
      setOpen(next);
      const now = performance.now();
      const list = next ? byReach : [...byReach].reverse();
      list.forEach((i, n) => {
        const s = sim.current[i];
        s.to = next ? 1 : 0;
        s.from = now + n * STAGGER;
        if (still.current) {
          s.at = s.to;
          s.v = 0;
          place(i);
        }
      });
      if (!still.current) run();
    },
    [run],
  );

  /** Any input stops the tour. It starts again after a quiet moment, unless someone is still here. */
  const touch = useCallback((stay = false) => {
    setTouring(false);
    clearTimeout(idle.current);
    if (stay || still.current) return;
    idle.current = setTimeout(() => {
      if (!inside.current && seen.current) setTouring(true);
    }, IDLE);
  }, []);

  useEffect(() => {
    still.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let opened = false;
    const io = new IntersectionObserver(
      ([e]) => {
        seen.current = e.isIntersecting;
        if (!e.isIntersecting) {
          cancelAnimationFrame(frame.current);
          setTouring(false);
          clearTimeout(idle.current);
          return;
        }
        if (!opened && e.intersectionRatio >= 0.35) {
          opened = true;
          move(true);
        } else if (sim.current.some((s) => s.at !== s.to)) run();
        touch();
      },
      { threshold: [0, 0.35] },
    );
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame.current);
      clearTimeout(idle.current);
    };
  }, [move, run, touch]);

  useEffect(() => {
    if (!touring) return;
    const step = () => setPick((p) => order[(order.indexOf(p ?? -1) + 1) % order.length]);
    step();
    const id = setInterval(step, DWELL);
    return () => clearInterval(id);
  }, [touring]);

  const choose = (i: number) => {
    touch(true);
    setPick(i);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const at = order.indexOf(pick ?? -1);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") choose(order[(at + 1) % order.length]);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") choose(order[(at + order.length - 1) % order.length]);
    else if (/^[1-8]$/.test(e.key)) choose(order[Number(e.key) - 1]);
    else return;
    e.preventDefault();
  };

  const shown = pick === null ? null : assemblies[pick];
  return (
    <section className="rule" ref={root}>
      <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
        <figure
          className={css.frame}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") inside.current = true;
            touch(true);
          }}
          onPointerLeave={() => {
            inside.current = false;
            touch();
          }}
          onFocus={() => {
            inside.current = true;
            touch(true);
          }}
          onBlur={() => {
            inside.current = false;
            touch();
          }}
        >
          <header className={css.head}>
            <p className={css.tag}>Fig 1</p>
            <h2 className={css.title}>Cinch, taken apart</h2>
          </header>

          <div className={css.body}>
            <div className={css.stage} tabIndex={0} role="group" aria-label="The machine. Arrow keys or 1 to 8 pick an assembly." onKeyDown={onKey}>
              <svg className={css.svg} viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`} role="img" aria-label={summary} data-picked={pick !== null}>
                {assemblies.map((a, i) => (
                  <g
                    key={a.id}
                    ref={(el) => {
                      groups.current[i] = el;
                    }}
                    className={css.part}
                    data-lit={pick === i}
                    onPointerEnter={() => choose(i)}
                    onClick={() => choose(i)}
                  >
                    {a.prims.map((p, n) => (
                      <polygon key={n} points={p.pts} data-tone={p.tone} />
                    ))}
                  </g>
                ))}
              </svg>
            </div>

            <div className={css.side}>
              <ol className={css.legend}>
                {order.map((i, n) => (
                  <li key={assemblies[i].id}>
                    <button type="button" className={css.key} aria-pressed={pick === i} onClick={() => choose(i)}>
                      <span className={css.keyNum}>{n + 1}</span>
                      {assemblies[i].name}
                    </button>
                  </li>
                ))}
              </ol>
              <div className={css.readout} aria-live={touring ? "off" : "polite"}>
                {shown ? (
                  <>
                    <p className={css.readName}>{shown.name}</p>
                    <p className={css.readLine}>{shown.line}</p>
                    <dl className={css.facts}>
                      {shown.facts.map(([n, label]) => (
                        <div key={label}>
                          <dd className={css.factNum}>{n}</dd>
                          <dt className={css.factLabel}>{label}</dt>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : (
                  <>
                    <p className={css.readName}>8 assemblies</p>
                    <p className={css.readLine}>One machine. Every part is a real part of Cinch.</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <footer className={css.foot}>
            <button type="button" className="btn cursor-pointer" aria-pressed={open} onClick={() => (touch(true), move(!open))}>
              {open ? "Assemble" : "Explode"}
            </button>
            <p className={css.hint}>Pick a part: hover, tap, arrows or 1 to 8</p>
          </footer>
          <figcaption className="sr-only">{summary}</figcaption>
        </figure>
      </div>
    </section>
  );
}
