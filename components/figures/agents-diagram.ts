/**
 * The agent systems as one sketch: who hands what to whom. This file is the
 * single source for the drawing on /agents (components/figures/AgentsSketch.tsx)
 * and for docs/diagrams/agent-systems.excalidraw, which
 * docs/diagrams/make-excalidraw.mjs writes from it.
 *
 * Every box and arrow restates something already on the site: `systems` in
 * lib/content.ts and the two demos in components/AgentDemos.tsx.
 */

/** x, y, width, height. */
export type Box = [number, number, number, number];
export type Kind = "lane" | "thing" | "agent" | "person" | "group" | "part";
export type Node = {
  id: string;
  kind: Kind;
  text: string[];
  sub?: string;
  /** Where it sits on a wide screen, and on a narrow one. */
  wide: Box;
  tall: Box;
};
export type Edge = { from: string; to: string; both?: boolean; label?: string; tallLabel?: string; wide?: [number, number]; tall?: [number, number] };

export const size = { wide: [1200, 720], tall: [390, 1440] } as const;

export const nodes: Node[] = [
  // Office Hours: a raw brief goes in, a platform-ready project comes out.
  { id: "oh", kind: "lane", text: ["Office Hours: a brief becomes a project"], wide: [10, 14, 1180, 236], tall: [8, 8, 374, 612] },
  { id: "brief", kind: "thing", text: ["Raw client", "brief"], wide: [30, 100, 108, 80], tall: [24, 52, 342, 50] },
  { id: "context", kind: "thing", text: ["Context", "files"], sub: "versioned", wide: [193, 100, 108, 80], tall: [24, 134, 342, 58] },
  { id: "skills", kind: "group", text: ["4 skills"], sub: "11+ versions in 30 days", wide: [356, 62, 280, 156], tall: [24, 224, 342, 140] },
  { id: "sourcing", kind: "part", text: ["Sourcing", "method"], wide: [366, 144, 84, 60], tall: [36, 290, 100, 60] },
  { id: "screening", kind: "part", text: ["Screening", "standards"], wide: [454, 144, 84, 60], tall: [145, 290, 100, 60] },
  { id: "mnpi", kind: "part", text: ["MNPI", "guardrails"], wide: [542, 144, 84, 60], tall: [254, 290, 100, 60] },
  { id: "pipeline", kind: "agent", text: ["Document", "pipeline"], wide: [691, 100, 116, 80], tall: [24, 396, 342, 50] },
  { id: "browser", kind: "agent", text: ["Browser", "automation"], wide: [862, 100, 122, 80], tall: [24, 478, 342, 50] },
  { id: "project", kind: "thing", text: ["Platform-ready", "project"], wide: [1039, 100, 141, 80], tall: [24, 560, 342, 50] },

  // Mastermind: four agents on a Mac Mini.
  { id: "mm", kind: "lane", text: ["Mastermind: four agents on a Mac Mini"], wide: [10, 264, 1180, 216], tall: [8, 634, 374, 434] },
  { id: "work", kind: "thing", text: ["Work"], sub: "a task arrives", wide: [30, 306, 150, 60], tall: [24, 906, 150, 54] },
  { id: "orch", kind: "agent", text: ["Orchestrator"], sub: "decides who", wide: [330, 306, 190, 60], tall: [24, 800, 342, 58] },
  { id: "executor", kind: "agent", text: ["Executor"], wide: [232, 426, 120, 44], tall: [24, 678, 106, 50] },
  { id: "developer", kind: "agent", text: ["Developer"], wide: [365, 426, 120, 44], tall: [142, 678, 106, 50] },
  { id: "researcher", kind: "agent", text: ["Researcher"], wide: [498, 426, 120, 44], tall: [260, 678, 106, 50] },
  { id: "discord", kind: "thing", text: ["Discord"], wide: [700, 306, 150, 60], tall: [216, 906, 150, 54] },
  { id: "me", kind: "person", text: ["Me"], wide: [1010, 306, 120, 60], tall: [216, 1000, 150, 50] },

  // Glacwell: agents do the work, one person oversees them.
  { id: "gw", kind: "lane", text: ["Glacwell: a store run by agents"], wide: [10, 494, 1180, 212], tall: [8, 1082, 374, 350] },
  { id: "manager", kind: "person", text: ["One store", "manager"], wide: [30, 572, 150, 70], tall: [24, 1126, 342, 50] },
  { id: "network", kind: "group", text: ["Agent network"], wide: [300, 536, 540, 150], tall: [24, 1218, 342, 124] },
  { id: "research", kind: "agent", text: ["Product", "research"], wide: [314, 610, 164, 60], tall: [36, 1268, 100, 60] },
  { id: "ads", kind: "agent", text: ["Ad", "optimization"], wide: [488, 610, 164, 60], tall: [145, 1268, 100, 60] },
  { id: "ops", kind: "agent", text: ["Daily store", "operations"], wide: [662, 610, 164, 60], tall: [254, 1268, 100, 60] },
  { id: "store", kind: "thing", text: ["Storefront"], sub: "Next.js", wide: [990, 572, 180, 70], tall: [24, 1372, 342, 50] },
];

/** A label sits at `wide` or `tall`. `tallLabel` is a shorter wording for the narrow sheet. */
export const edges: Edge[] = [
  { from: "brief", to: "context", label: "brief", wide: [165, 208], tall: [232, 122] },
  { from: "context", to: "skills" },
  { from: "skills", to: "pipeline" },
  { from: "pipeline", to: "browser", label: "documents", wide: [834, 208], tall: [250, 466] },
  { from: "browser", to: "project", label: "enters it", wide: [1011, 208], tall: [246, 548] },

  { from: "work", to: "orch", label: "picks it up", wide: [255, 326], tall: [170, 886] },
  { from: "orch", to: "executor", both: true },
  { from: "orch", to: "developer", both: true, tallLabel: "hands it over", tall: [136, 768] },
  { from: "orch", to: "researcher", both: true, label: "hands a task over, gets it back", tallLabel: "gets it back", wide: [770, 452], tall: [254, 768] },
  { from: "orch", to: "discord", label: "report", wide: [610, 326], tall: [336, 886] },
  { from: "discord", to: "me", label: "reaches me", wide: [930, 326], tall: [236, 984] },

  { from: "manager", to: "network", label: "oversees", wide: [240, 596], tall: [240, 1202] },
  { from: "network", to: "store", label: "operate", wide: [915, 596], tall: [238, 1362] },
];

export type Arrow = { x1: number; y1: number; x2: number; y2: number };

/** The straight arrow between two boxes, stopping a little short of each. */
export function arrow(a: Box, b: Box, gap = 7): Arrow {
  const [ax, ay, aw, ah] = a;
  const [bx, by, bw, bh] = b;
  const top = Math.max(ay, by), bottom = Math.min(ay + ah, by + bh);
  const leftEdge = Math.max(ax, bx), rightEdge = Math.min(ax + aw, bx + bw);
  if (bottom - top > 12) {
    const y = (top + bottom) / 2;
    return ax < bx ? { x1: ax + aw + gap, y1: y, x2: bx - gap, y2: y } : { x1: ax - gap, y1: y, x2: bx + bw + gap, y2: y };
  }
  if (rightEdge - leftEdge > 12) {
    const x = (leftEdge + rightEdge) / 2;
    return ay < by ? { x1: x, y1: ay + ah + gap, x2: x, y2: by - gap } : { x1: x, y1: ay - gap, x2: x, y2: by + bh + gap };
  }
  const down = ay < by;
  return { x1: ax + aw / 2, y1: down ? ay + ah + gap : ay - gap, x2: bx + bw / 2, y2: down ? by - gap : by + bh + gap };
}
