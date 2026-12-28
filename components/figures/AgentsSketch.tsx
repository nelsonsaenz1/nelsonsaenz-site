import rough from "roughjs";
import { arrow, edges, nodes, size, type Box, type Kind, type Node } from "./agents-diagram";
import SketchReveal from "./SketchReveal";
import css from "./AgentsSketch.module.css";

/**
 * Fig 1 on /agents: the three agent systems as one hand-drawn sketch.
 *
 * Drawn on the server with roughjs and fixed seeds, so the same wobble comes out
 * of every build and no drawing code is sent to the browser. The only script is
 * SketchReveal, which draws the strokes in when the figure scrolls into view.
 */
const gen = rough.generator();
type Stroke = { d: string; role: "line" | "hatch"; kind: Kind | "arrow" };

const ROUGH: Record<Kind, object> = {
  lane: { roughness: 0.8, bowing: 0.6, strokeLineDash: [10, 8] },
  thing: { roughness: 1.3, bowing: 1.2 },
  agent: { roughness: 1.3, bowing: 1.2, fill: "x", fillStyle: "hachure", hachureGap: 7, hachureAngle: -41, fillWeight: 1 },
  person: { roughness: 1.3, bowing: 1.2, fill: "x", fillStyle: "cross-hatch", hachureGap: 9, fillWeight: 0.8 },
  group: { roughness: 1.1, bowing: 0.8 },
  part: { roughness: 1.2, bowing: 1 },
};

function draw(view: "wide" | "tall"): Stroke[] {
  const out: Stroke[] = [];
  const at = new Map(nodes.map((n) => [n.id, n[view]] as [string, Box]));
  nodes.forEach((n, i) => {
    const [x, y, w, h] = n[view];
    const shape = gen.rectangle(x, y, w, h, { seed: 11 + i * 7, ...ROUGH[n.kind] });
    for (const set of shape.sets) out.push({ d: gen.opsToPath(set, 1), role: set.type === "path" ? "line" : "hatch", kind: n.kind });
  });
  edges.forEach((e, i) => {
    const a = arrow(at.get(e.from)!, at.get(e.to)!);
    const opts = { seed: 301 + i * 5, roughness: 1.1, bowing: 1.4 };
    const head = (x: number, y: number, fromX: number, fromY: number, n: number) => {
      const t = Math.atan2(y - fromY, x - fromX);
      return [-1, 1].map((s) =>
        gen.line(x, y, x - Math.cos(t + s * 0.45) * 13, y - Math.sin(t + s * 0.45) * 13, { ...opts, seed: opts.seed + n + s, roughness: 0.6 }),
      );
    };
    const parts = [gen.line(a.x1, a.y1, a.x2, a.y2, opts), ...head(a.x2, a.y2, a.x1, a.y1, 2), ...(e.both ? head(a.x1, a.y1, a.x2, a.y2, 5) : [])];
    out.push({ d: parts.map((p) => p.sets.map((s) => gen.opsToPath(s, 1)).join(" ")).join(" "), role: "line", kind: "arrow" });
  });
  return out;
}

function Label({ n, view }: { n: Node; view: "wide" | "tall" }) {
  const [x, y, w, h] = n[view];
  if (n.kind === "lane" || n.kind === "group") {
    const lane = n.kind === "lane";
    return (
      <text className={lane ? css.laneName : css.name} x={x + (lane ? 14 : 12)} y={y + (lane ? 28 : 24)}>
        {n.text[0]}
        {n.sub && <tspan className={css.sub} x={x + 12} dy={18}>{n.sub}</tspan>}
      </text>
    );
  }
  const lines = n.text.length + (n.sub ? 1 : 0);
  const lh = n.kind === "part" || w < 112 ? 15 : 18;
  const y0 = y + h / 2 - ((lines - 1) * lh) / 2 + 5;
  return (
    <text className={css.name} data-small={n.kind === "part" || w < 112} x={x + w / 2} y={y0} textAnchor="middle">
      {n.text.map((t, i) => (
        <tspan key={t} x={x + w / 2} dy={i ? lh : 0}>{t}</tspan>
      ))}
      {n.sub && <tspan className={css.sub} x={x + w / 2} dy={lh}>{n.sub}</tspan>}
    </text>
  );
}

function Sheet({ view }: { view: "wide" | "tall" }) {
  const [w, h] = size[view];
  return (
    <svg className={css.svg} data-view={view} viewBox={`0 0 ${w} ${h}`} aria-hidden focusable="false">
      {draw(view).map((s, i) => (
        <path key={i} d={s.d} data-role={s.role} data-kind={s.kind} pathLength={1} style={{ "--i": i } as React.CSSProperties} />
      ))}
      <g className={css.words}>
        {nodes.map((n) => (
          <Label key={n.id} n={n} view={view} />
        ))}
        {edges.map((e) => {
          const p = e[view];
          const words = view === "tall" ? e.tallLabel ?? e.label : e.label;
          return words && p ? (
            <text key={e.from + e.to} className={css.edge} x={p[0]} y={p[1]} textAnchor="middle">{words}</text>
          ) : null;
        })}
      </g>
    </svg>
  );
}

const name = (id: string) => nodes.find((n) => n.id === id)!.text.join(" ");

export default function AgentsSketch() {
  return (
    <section className="rule">
      <div className="wrap py-[clamp(2.5rem,5vw,4rem)]">
        <figure className={css.frame} id="fig-agents-sketch">
          <header className={css.head}>
            <p className={css.tag}>Fig 1</p>
            <h2 className={css.title}>Who hands what to whom</h2>
          </header>
          <div className={css.sheet}>
            <Sheet view="wide" />
            <Sheet view="tall" />
          </div>
          <footer className={css.foot}>
            <ul className={css.keys}>
              <li data-key="agent">Agent or automation</li>
              <li data-key="thing">Input, file or output</li>
              <li data-key="person">A person</li>
            </ul>
            <figcaption className={css.caption}>Three systems, one page. Hatched boxes do the work.</figcaption>
          </footer>
          {/* The same sketch in words, for anyone who cannot see the drawing. */}
          <div className="sr-only">
            <p>A sketch of three agent systems.</p>
            <ul>
              <li>Office Hours: four skills went through 11+ versions in 30 days. Sourcing method, screening standards and MNPI guardrails are written into them.</li>
              <li>Mastermind: four agents on a Mac Mini. Glacwell: an agent network and one store manager.</li>
              {edges.map((e) => (
                <li key={e.from + e.to}>
                  {name(e.from)} {e.both ? "hands work to and gets it back from" : "hands to"} {name(e.to)}{e.label && !e.both ? ` (${e.label})` : ""}.
                </li>
              ))}
            </ul>
          </div>
          <SketchReveal target="fig-agents-sketch" />
        </figure>
      </div>
    </section>
  );
}
