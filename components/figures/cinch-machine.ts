/**
 * Fig 1 on /cinch: one invented machine whose assemblies are the real parts of
 * Cinch. The drawing is isometric (azimuth 45 degrees, elevation 30) and is made
 * of flat polygons in three tones, listed back to front.
 *
 * Every number in `facts` is already on the site: see `cinchSpec` in
 * lib/content.ts, the nodes and flows in lib/cinch-system.ts, and the figures on
 * app/cinch/page.tsx. Recount there before changing one here.
 */

export type Tone = "hi" | "mid" | "lo" | "cut";
export type Prim = { pts: string; tone: Tone };
export type Assembly = {
  id: string;
  name: string;
  line: string;
  facts: [string, string][];
  /** How far it travels when the machine opens, in drawing units (x, y, z). */
  away: [number, number, number];
  prims: Prim[];
};

/** Pixels per drawing unit. */
export const U = 30;
const C = Math.SQRT1_2; // cos 45
const S = Math.SQRT1_2 * 0.5; // sin 45 * sin 30
const K = Math.sqrt(3) / 2; // cos 30

export function project(x: number, y: number, z: number): [number, number] {
  return [(x - y) * C * U, ((x + y) * S - z * K) * U];
}

const r = (n: number) => Math.round(n * 10) / 10;
const poly = (ps: [number, number, number][]) => ps.map(([x, y, z]) => project(x, y, z).map(r).join(",")).join(" ");

/** A rectangle lying flat at height z. */
const flat = (x: number, y: number, z: number, w: number, d: number, tone: Tone): Prim => ({
  tone,
  pts: poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]]),
});
/** A rectangle on a wall that faces the viewer's right (constant x). */
const right = (x: number, y: number, z: number, d: number, h: number, tone: Tone): Prim => ({
  tone,
  pts: poly([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]]),
});
/** A rectangle on a wall that faces the viewer's left (constant y). */
const left = (y: number, x: number, z: number, w: number, h: number, tone: Tone): Prim => ({
  tone,
  pts: poly([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]]),
});
/** A solid box: its right wall, its left wall, then its top. */
const box = (x: number, y: number, z: number, w: number, d: number, h: number): Prim[] => [
  right(x + w, y, z, d, h, "lo"),
  left(y + d, x, z, w, h, "mid"),
  flat(x, y, z + h, w, d, "hi"),
];

function grid(cols: number, rows: number, cell: (i: number, j: number) => Prim): Prim[] {
  const out: Prim[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push(cell(i, j));
  return out;
}

/** Postgres: a slab with one cell per table, 9 by 7. */
const postgres: Prim[] = [
  ...box(0, 0, 0, 10, 8, 1.6),
  ...grid(9, 7, (i, j) => flat(0.6 + i, 0.6 + j, 1.6, 0.8, 0.8, "cut")),
  left(8, 0.6, 0.55, 8.8, 0.18, "cut"),
  right(10, 0.6, 0.55, 6.8, 0.18, "cut"),
];

/** Row-level security: a plate that covers every cell, with one rivet per policy, 14 by 10. */
const rls: Prim[] = [
  ...box(-0.25, -0.25, 1.6, 10.5, 8.5, 0.4),
  ...grid(14, 10, (i, j) => flat(0.3 + i * 0.71, 0.45 + j * 0.78, 2.0, 0.24, 0.24, "cut")),
];

/** Edge functions: 21 blades on one rail. */
const edge: Prim[] = [
  ...box(0.4, 0.35, 2.0, 9.25, 2.9, 0.3),
  ...Array.from({ length: 21 }, (_, i) => box(0.6 + i * 0.425, 0.6, 2.3, 0.27, 2.4, 2.3)).flat(),
];

/** Scheduler and push: a timer block with one cell per job, 5 by 3, and a mast. */
const scheduler: Prim[] = [
  ...box(7.3, 4.3, 2.0, 2.1, 2.1, 1.3),
  ...grid(5, 3, (i, j) => flat(7.5 + i * 0.36, 4.75 + j * 0.42, 3.3, 0.24, 0.28, "cut")),
  ...box(8.75, 5.75, 3.3, 0.3, 0.3, 2.5),
  ...box(8.4, 5.4, 5.8, 1.0, 1.0, 0.22),
];

/** Offline store: a drawer unit. Three slots, for three uploads at a time. */
const offline: Prim[] = [
  ...box(0.9, 4.0, 2.0, 5.4, 3.3, 1.0),
  ...[0, 1, 2].map((i) => left(7.3, 1.3 + i * 1.7, 2.3, 1.3, 0.4, "cut")),
];

/** The phone: a flat handset with a screen and three outfit tiles. */
const phone: Prim[] = [
  ...box(1.1, 4.3, 3.0, 5.0, 2.7, 0.32),
  flat(1.4, 4.55, 3.32, 4.4, 2.2, "cut"),
  ...[0, 1, 2].map((i) => flat(1.75 + i * 1.3, 4.95, 3.32, 1.0, 1.4, "mid")),
];

/** Model gateway: a side unit with a lens, because the first model it calls is a vision model. */
const ring = (rad: number, tone: Tone): Prim => ({
  tone,
  pts: poly(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    return [12.7, 2.6 + Math.cos(a) * rad, 1.3 + Math.sin(a) * rad] as [number, number, number];
  })),
});
const gateway: Prim[] = [
  ...box(10.3, 1.0, 0, 2.4, 3.2, 2.6),
  ...[0, 1, 2].map((i) => flat(10.7 + i * 0.6, 1.5, 2.6, 0.3, 2.2, "cut")),
  ring(0.95, "cut"),
  ring(0.55, "mid"),
  ring(0.2, "hi"),
];

/** Payments: a till with one slot and one seal. */
const payments: Prim[] = [
  ...box(1.2, 8.3, 0, 3.6, 2.2, 2.2),
  flat(1.8, 9.25, 2.2, 2.4, 0.3, "cut"),
  left(10.5, 3.5, 0.6, 0.9, 1.0, "cut"),
  left(10.5, 3.72, 0.85, 0.46, 0.5, "hi"),
];

/** In painting order, back to front. The numbers on the legend follow this order from the top of the machine down. */
export const assemblies: Assembly[] = [
  {
    id: "postgres",
    name: "Postgres",
    line: "The app talks to it directly. One cell per table.",
    facts: [["63", "tables"], ["123", "migrations"], ["0", "API servers"]],
    away: [0, 0, -2.2],
    prims: postgres,
  },
  {
    id: "rls",
    name: "Row-level security",
    line: "The only authorization layer. One rivet per policy.",
    facts: [["140", "policies"], ["534", "assertions"], ["27", "pgTAP files"]],
    away: [0, 0, 0.5],
    prims: rls,
  },
  {
    id: "edge",
    name: "Edge functions",
    line: "Deno, with a schema at every trust boundary.",
    facts: [["21", "functions"], ["8,000", "lines of Deno"]],
    away: [1.2, -3.8, 3.6],
    prims: edge,
  },
  {
    id: "scheduler",
    name: "Scheduler and push",
    line: "pg_cron ticks in SQL. Expo delivers.",
    facts: [["15", "scheduled jobs"], ["1", "payload per claim"]],
    away: [4.6, -1.6, 0.6],
    prims: scheduler,
  },
  {
    id: "offline",
    name: "Offline store",
    line: "SQLite cache and an upload queue that survives a closed app.",
    facts: [["3", "uploads at a time"]],
    away: [-0.8, 0.8, 3.3],
    prims: offline,
  },
  {
    id: "phone",
    name: "Phone app",
    line: "React Native and Swift. The outfit search runs here.",
    facts: [["42", "feature modules"], ["~10 ms", "to plan an outfit"], ["2", "Swift modules"]],
    away: [-1.8, 1.8, 6.4],
    prims: phone,
  },
  {
    id: "gateway",
    name: "Model gateway",
    line: "OpenRouter. The model comes from a config table.",
    facts: [["$0.0005", "to tag a garment"], ["0", "releases to change model"]],
    away: [3.6, 0, 0],
    prims: gateway,
  },
  {
    id: "payments",
    name: "Payments",
    line: "Apple's signed word, checked against a pinned root.",
    facts: [["1", "pinned Apple root"], ["0", "client write policies on the plan"]],
    away: [0, 3.6, 0],
    prims: payments,
  },
];

/** The order the legend, the arrow keys and the tour use: top of the machine first. */
export const order = ["phone", "offline", "edge", "rls", "postgres", "scheduler", "gateway", "payments"].map((id) =>
  assemblies.findIndex((a) => a.id === id),
);

/** Where an assembly sits on screen when it is `open` of the way out (0 closed, 1 open). */
export function offset(a: Assembly, open: number): [number, number] {
  const [x, y] = project(a.away[0] * open, a.away[1] * open, a.away[2] * open);
  return [r(x), r(y)];
}

/** The drawing's bounds across both states, so nothing is ever cut off. */
export const bounds = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const a of assemblies) {
    for (const open of [0, 1]) {
      const [ox, oy] = offset(a, open);
      for (const p of a.prims) {
        for (const pair of p.pts.split(" ")) {
          const [x, y] = pair.split(",").map(Number);
          x0 = Math.min(x0, x + ox); x1 = Math.max(x1, x + ox);
          y0 = Math.min(y0, y + oy); y1 = Math.max(y1, y + oy);
        }
      }
    }
  }
  const pad = 14;
  return { x: Math.floor(x0 - pad), y: Math.floor(y0 - pad), w: Math.ceil(x1 - x0 + pad * 2), h: Math.ceil(y1 - y0 + pad * 2) };
})();
