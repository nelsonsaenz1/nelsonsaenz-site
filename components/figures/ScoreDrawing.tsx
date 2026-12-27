"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import css from "./ScoreDrawing.module.css";

/**
 * Fig 1 on /metaortho: how 28 readings become one 0 to 100 score.
 *
 * One driver. Every mark on the drawing is a closed-form function of `p`
 * (0 to 1), so the slider, the buttons, the keys and a drag all do the same
 * thing, and scrubbing backwards retraces the same picture exactly.
 *
 * What is real: 28 inputs, six body systems and their names (the systems are
 * the ones in the MetaOrtho portal), normalizing against reference ranges, a
 * weighted roll-up and a 0 to 100 result. What is an example: every reading,
 * the split of inputs between systems and every weight. The figure says so.
 */
const SYSTEMS: { name: string; short: string; weight: number; readings: number[] }[] = [
  { name: "Musculoskeletal", short: "Musculoskeletal", weight: 0.25, readings: [0.92, 0.88, 0.84, 0.9, 0.95, 0.86] },
  { name: "Bone health", short: "Bone health", weight: 0.2, readings: [0.82, 0.58, 0.62, 0.9, 0.88, 0.85] },
  { name: "Metabolic and glycemic", short: "Metabolic", weight: 0.2, readings: [0.9, 0.93, 0.87, 0.91] },
  { name: "Gout and renal", short: "Gout and renal", weight: 0.12, readings: [0.55, 0.9, 0.94, 0.6] },
  { name: "Nutrition", short: "Nutrition", weight: 0.13, readings: [0.64, 0.92, 0.9, 0.88, 0.91] },
  { name: "Inflammation", short: "Inflammation", weight: 0.1, readings: [0.86, 0.83, 0.8] },
];
const N = SYSTEMS.reduce((n, s) => n + s.readings.length, 0);
const SUB = SYSTEMS.map((s) => s.readings.reduce((a, b) => a + b, 0) / s.readings.length);

const STOPS = [0, 0.3, 0.6, 1];
const STAGES = ["Normalize", "Group", "Weigh"];
const PLAY_SECONDS = 9;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

/** Everything the drawing shows, from the one driver. */
function solve(p: number) {
  const a = clamp(p / 0.3);
  const b = clamp((p - 0.3) / 0.3);
  const c = clamp((p - 0.6) / 0.4);
  let i = 0;
  let read = 0;
  const ticks: number[][] = SYSTEMS.map((s) =>
    s.readings.map((v) => {
      const t = (a - (0.6 * i++) / (N - 1)) / 0.4;
      if (t >= 1) read++;
      return v * ease(t);
    }),
  );
  const last = SYSTEMS.length - 1;
  const leader = SYSTEMS.map((_, g) => ease((b - (0.5 * g) / last) / 0.25));
  const fillT = SYSTEMS.map((_, g) => (b - (0.5 * g) / last - 0.25) / 0.25);
  const pipe = SYSTEMS.map((_, g) => ease((c - (0.6 * g) / last) / 0.2));
  const sumT = SYSTEMS.map((_, g) => (c - (0.6 * g) / last - 0.2) / 0.2);
  const fill = fillT.map((t, g) => SUB[g] * ease(t));
  const share = sumT.map((t, g) => SYSTEMS[g].weight * ease(t));
  return {
    ticks,
    leader,
    fill,
    pipe,
    read,
    scored: fillT.filter((t) => t >= 1).length,
    applied: share.reduce((x, y) => x + y, 0),
    score: share.reduce((x, y, g) => x + y * SUB[g] * 100, 0),
    stage: p < 0.3 ? 0 : p < 0.6 ? 1 : 2,
  };
}

type Pt = [number, number];
type Layout = {
  w: number;
  h: number;
  housings: { x: number; y: number; w: number; h: number; label: string }[];
  groups: {
    label: Pt;
    tracks: { from: Pt; to: Pt; leader: Pt[] }[];
    bar: { x: number; y: number; w: number; h: number };
    pipe: Pt[];
    pipeWidth: number;
    weightAt: Pt;
  }[];
  dial: { cx: number; cy: number; r: number };
  /** Where the six weighted pipes meet before the dial. */
  sum: [Pt, Pt];
};

/** The wide sheet reads left to right. The narrow one reads top to bottom. Same parts, same driver. */
function layout(narrow: boolean): Layout {
  if (narrow) {
    const dial = { cx: 172, cy: 506, r: 84 };
    const row = 58;
    return {
      w: 360,
      h: 566,
      dial,
      housings: [
        { x: 6, y: 20, w: 142, h: row * 6 + 10, label: `${N} inputs` },
        { x: 160, y: 20, w: 150, h: row * 6 + 10, label: "6 systems" },
        { x: 60, y: 402, w: 224, h: 156, label: "1 score" },
      ],
      sum: [[290, dial.cy - 52], [290, dial.cy - 8]],
      groups: SYSTEMS.map((s, g) => {
        const y = 30 + g * row;
        const yc = y + 36;
        const h = 7 + s.weight * 64;
        return {
          label: [14, y + 12],
          tracks: s.readings.map((_, k) => {
            const x = 20 + k * 20;
            return { from: [x, y + 48], to: [x, y + 22], leader: [[x, y + 48], [x, y + 53], [154, y + 53], [154, yc], [168, yc]] };
          }),
          bar: { x: 168, y: yc - h / 2, w: 132, h },
          pipe: [[300, yc], [338, yc], [338, dial.cy - 30], [292, dial.cy - 30]],
          pipeWidth: 2 + s.weight * 28,
          weightAt: [300, yc - h / 2 - 5],
        };
      }),
    };
  }
  const dial = { cx: 884, cy: 262, r: 78 };
  const pitch = 14;
  const gap = 12;
  let y = 44;
  return {
    w: 1000,
    h: 500,
    dial,
    housings: [
      { x: 12, y: 28, w: 300, h: 460, label: `${N} inputs` },
      { x: 446, y: 28, w: 262, h: 460, label: "6 systems" },
      { x: 778, y: 28, w: 210, h: 460, label: "1 score" },
    ],
    sum: [[764, dial.cy - 74], [764, dial.cy + 14]],
    groups: SYSTEMS.map((s, g) => {
      const top = y;
      const into = dial.cy - 30 + (g - 2.5) * 14;
      const span = (s.readings.length - 1) * pitch;
      const yc = top + span / 2;
      const h = 9 + s.weight * 110;
      const tracks = s.readings.map((_, k) => {
        const ty = top + k * pitch;
        return { from: [166, ty] as Pt, to: [296, ty] as Pt, leader: [[302, ty], [380, ty], [380, yc], [462, yc]] as Pt[] };
      });
      y += s.readings.length * pitch + gap;
      return {
        label: [24, yc + 4],
        tracks,
        bar: { x: 462, y: yc - h / 2, w: 230, h },
        pipe: [[692, yc], [730, yc], [730, into], [762, into]],
        pipeWidth: 2 + s.weight * 34,
        weightAt: [692, yc - h / 2 - 6],
      };
    }),
  };
}

/** Rounded, so the server and the browser print the same path. */
const f = (n: number) => Math.round(n * 100) / 100;
const line = (pts: Pt[]) => "M" + pts.map((q) => `${f(q[0])},${f(q[1])}`).join(" L");
const pct = (n: number) => `${Math.round(n * 100)}%`;

export default function ScoreDrawing() {
  const [p, setP] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const root = useRef<HTMLElement>(null);
  const still = useRef(false);
  const seen = useRef(false);
  const drag = useRef<{ x: number; p: number; w: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 44rem)");
    const fit = () => setNarrow(mq.matches);
    fit();
    mq.addEventListener("change", fit);
    still.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let started = still.current;
    if (!started) setP(0);
    const io = new IntersectionObserver(
      ([e]) => {
        seen.current = e.isIntersecting;
        if (!e.isIntersecting) setPlaying(false);
        else if (!started && e.intersectionRatio >= 0.4) {
          started = true;
          setPlaying(true);
        }
      },
      { threshold: [0, 0.4] },
    );
    if (root.current) io.observe(root.current);
    return () => {
      mq.removeEventListener("change", fit);
      io.disconnect();
    };
  }, []);

  /* Play only moves the driver. Nothing on the drawing has a clock of its own. */
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setP((v) => {
        const next = Math.min(1, v + dt / PLAY_SECONDS);
        if (next >= 1) setPlaying(false);
        return next;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const go = useCallback((v: number) => {
    setPlaying(false);
    setP(clamp(v));
  }, []);
  const step = (dir: 1 | -1) => {
    const e = 0.0005;
    const next = dir > 0 ? STOPS.find((s) => s > p + e) ?? 1 : [...STOPS].reverse().find((s) => s < p - e) ?? 0;
    go(next);
  };
  const play = () => {
    if (playing) return setPlaying(false);
    if (still.current) return step(1);
    if (p >= 1) setP(0);
    setPlaying(true);
  };

  const L = layout(narrow);
  const s = solve(p);
  const { cx, cy, r } = L.dial;
  const angle = Math.PI * (1 + s.score / 100);
  const arc = (from: number, to: number, rad: number) => {
    const a0 = Math.PI * (1 + from / 100);
    const a1 = Math.PI * (1 + to / 100);
    return `M${f(cx + Math.cos(a0) * rad)},${f(cy + Math.sin(a0) * rad)} A${rad},${rad} 0 0 1 ${f(cx + Math.cos(a1) * rad)},${f(cy + Math.sin(a1) * rad)}`;
  };
  const score = Math.round(s.score);
  const alt = `An engineering drawing. ${N} readings on the left are each normalized against a reference range, grouped into six body systems (${SYSTEMS.map((x) => x.name).join(", ")}), weighted, and summed into one 0 to 100 score on a dial. The readings and weights shown are examples.`;

  return (
    <section className="rule" ref={root}>
      <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
        <figure className={css.frame}>
          <header className={css.head}>
            <p className={css.tag}>Fig 1</p>
            <h2 className={css.title}>28 readings, one score</h2>
          </header>

          <div
            className={css.sheet}
            onPointerDown={(e) => {
              if (e.pointerType === "mouse" && e.button !== 0) return;
              drag.current = { x: e.clientX, p, w: e.currentTarget.clientWidth };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || Math.abs(e.clientX - d.x) < 4) return;
              go(d.p + (e.clientX - d.x) / (d.w * 0.8));
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <svg className={css.svg} viewBox={`0 0 ${L.w} ${L.h}`} role="img" aria-label={alt}>
              {L.housings.map((h) => (
                <g key={h.label}>
                  <rect className={css.housing} x={h.x} y={h.y} width={h.w} height={h.h} />
                  <text className={css.cap} x={h.x} y={h.y - 8}>{h.label}</text>
                </g>
              ))}

              {L.groups.map((g, gi) => (
                <g key={SYSTEMS[gi].name}>
                  <text className={css.name} x={g.label[0]} y={g.label[1]}>{SYSTEMS[gi].short}</text>
                  {g.tracks.map((t, k) => {
                    const v = s.ticks[gi][k];
                    const x = t.from[0] + (t.to[0] - t.from[0]) * v;
                    const y = t.from[1] + (t.to[1] - t.from[1]) * v;
                    return (
                      <g key={k}>
                        <path className={css.leader} d={line(t.leader)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={f(1 - s.leader[gi])} />
                        <path className={css.track} d={line([t.from, t.to])} />
                        <path className={css.value} d={line([t.from, [x, y]])} />
                        <rect className={css.tick} x={f(x - 2.5)} y={f(y - 2.5)} width={5} height={5} />
                      </g>
                    );
                  })}
                  <path className={css.pipe} d={line(g.pipe)} strokeWidth={g.pipeWidth} pathLength={1} strokeDasharray="1 1" strokeDashoffset={f(1 - s.pipe[gi])} />
                  <rect className={css.housing} x={g.bar.x} y={g.bar.y} width={g.bar.w} height={g.bar.h} />
                  <rect className={css.bar} x={g.bar.x} y={g.bar.y} width={f(g.bar.w * s.fill[gi])} height={g.bar.h} />
                  <path className={css.ink} d={line([[g.bar.x, g.bar.y - 3], [g.bar.x, g.bar.y + g.bar.h + 3]])} />
                  <text className={css.weight} x={g.weightAt[0]} y={g.weightAt[1]} textAnchor="end">wt {pct(SYSTEMS[gi].weight)}</text>
                </g>
              ))}

              <path className={css.sum} d={line(L.sum)} />
              <path className={css.dialGhost} d={arc(0, 100, r)} />
              <path className={css.dialValue} d={arc(0, Math.max(0.01, s.score), r)} />
              {Array.from({ length: 11 }, (_, k) => {
                const a = Math.PI * (1 + k / 10);
                return <path key={k} className={css.ink} d={line([[cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5)], [cx + Math.cos(a) * (r + (k % 5 ? 11 : 16)), cy + Math.sin(a) * (r + (k % 5 ? 11 : 16))]])} />;
              })}
              <path className={css.needle} d={line([[cx, cy], [cx + Math.cos(angle) * (r - 14), cy + Math.sin(angle) * (r - 14)]])} />
              <rect className={css.hub} x={cx - 5} y={cy - 5} width={10} height={10} />
              <text className={css.scale} x={cx - r - 6} y={cy + 18} textAnchor="middle">0</text>
              <text className={css.scale} x={cx + r + 6} y={cy + 18} textAnchor="middle">100</text>
              <text className={css.big} x={cx} y={cy + (narrow ? 44 : 76)} textAnchor="middle">{score}</text>
            </svg>
          </div>

          <dl className={css.reads}>
            <div><dt>Readings normalized</dt><dd>{String(s.read).padStart(2, "0")} / {N}</dd></div>
            <div><dt>Systems scored</dt><dd>{s.scored} / 6</dd></div>
            <div><dt>Weight applied</dt><dd>{Math.round(s.applied * 100)}%</dd></div>
            <div data-main="true"><dt>Score</dt><dd>{score}</dd></div>
          </dl>

          <footer className={css.foot}>
            <div className={css.buttons}>
              <button type="button" className="btn btn-solid cursor-pointer" onClick={play}>{playing ? "Pause" : p >= 1 ? "Replay" : "Play"}</button>
              <button type="button" className="btn cursor-pointer" onClick={() => step(-1)} disabled={p <= 0} aria-label="Step back">Back</button>
              <button type="button" className="btn cursor-pointer" onClick={() => step(1)} disabled={p >= 1} aria-label="Step forward">Step</button>
            </div>
            <div className={css.scrub}>
              <input
                className={css.range}
                type="range"
                min={0}
                max={1000}
                value={Math.round(p * 1000)}
                onChange={(e) => go(Number(e.target.value) / 1000)}
                onKeyDown={(e) => {
                  const by = { ArrowRight: 0.02, ArrowUp: 0.02, ArrowLeft: -0.02, ArrowDown: -0.02 }[e.key];
                  if (by) go(p + by);
                  else if (e.key === "PageUp") step(1);
                  else if (e.key === "PageDown") step(-1);
                  else return;
                  e.preventDefault();
                }}
                aria-label="Progress through the calculation"
                aria-valuetext={`Step ${s.stage + 1} of 3, ${STAGES[s.stage].toLowerCase()}. Score ${score}.`}
                style={{ "--at": `${p * 100}%` } as React.CSSProperties}
              />
              <ol className={css.stages} aria-hidden>
                {STAGES.map((name, k) => (
                  <li key={name} data-on={s.stage === k} style={{ flexGrow: STOPS[k + 1] - STOPS[k] }}>{k + 1} {name}</li>
                ))}
              </ol>
            </div>
          </footer>
          <figcaption className={css.caption}>
            The structure is real: 28 inputs, six body systems, one score. The readings and weights drawn here are examples, not patient data.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
