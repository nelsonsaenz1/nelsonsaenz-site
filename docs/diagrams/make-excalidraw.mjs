/**
 * Writes docs/diagrams/agent-systems.excalidraw from the same data the site
 * draws on /agents, so the editable source and the page cannot drift apart.
 *
 *   node docs/diagrams/make-excalidraw.mjs
 *
 * Needs Node 22.18 or newer, which reads the .ts file directly. Open the result
 * at excalidraw.com (Open, then pick the file).
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { arrow, edges, nodes } from "../../components/figures/agents-diagram.ts";

const ink = "#f3f4ff", soft = "#b9c2f5", blue = "#4d6dff", pale = "#c5d0ff", ground = "#0a0e33";
let n = 0;
const base = (type, x, y, width, height, more) => ({
  id: `el-${++n}`, type, x, y, width, height, angle: 0,
  strokeColor: ink, backgroundColor: "transparent", fillStyle: "hachure", strokeWidth: 2, strokeStyle: "solid",
  roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1000 + n * 37,
  version: 1, versionNonce: 5000 + n * 91, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false,
  ...more,
});
const text = (words, x, y, size, color, align = "center") => {
  const lines = words.split("\n");
  const width = Math.max(...lines.map((l) => l.length)) * size * 0.6;
  const height = lines.length * size * 1.25;
  return base("text", align === "center" ? x - width / 2 : x, y - height / 2, width, height, {
    strokeColor: color, text: words, originalText: words, fontSize: size, fontFamily: 3, textAlign: align,
    verticalAlign: "middle", containerId: null, lineHeight: 1.25, autoResize: true,
  });
};

const look = {
  lane: { strokeColor: blue, strokeStyle: "dashed", strokeWidth: 1 },
  thing: {},
  agent: { backgroundColor: blue },
  person: { strokeColor: pale, backgroundColor: pale, fillStyle: "cross-hatch" },
  group: { strokeColor: soft },
  part: { strokeColor: soft, strokeWidth: 1 },
};

const elements = [];
const at = new Map(nodes.map((node) => [node.id, node.wide]));
for (const node of nodes) {
  const [x, y, w, h] = node.wide;
  elements.push(base("rectangle", x, y, w, h, look[node.kind]));
  if (node.kind === "lane" || node.kind === "group") {
    elements.push(text(node.text[0], x + 14, y + 24, 16, node.kind === "lane" ? soft : ink, "left"));
    if (node.sub) elements.push(text(node.sub, x + 14, y + 46, 12, soft, "left"));
  } else {
    elements.push(text(node.text.join("\n"), x + w / 2, y + h / 2 - (node.sub ? 8 : 0), w < 112 ? 12 : 15, ink));
    if (node.sub) elements.push(text(node.sub, x + w / 2, y + h - 14, 11, soft));
  }
}
for (const edge of edges) {
  const a = arrow(at.get(edge.from), at.get(edge.to));
  elements.push(base("arrow", a.x1, a.y1, Math.abs(a.x2 - a.x1), Math.abs(a.y2 - a.y1), {
    strokeColor: pale, points: [[0, 0], [a.x2 - a.x1, a.y2 - a.y1]], lastCommittedPoint: null,
    startBinding: null, endBinding: null, startArrowhead: edge.both ? "arrow" : null, endArrowhead: "arrow", elbowed: false,
  }));
  if (edge.label && edge.wide) elements.push(text(edge.label, edge.wide[0], edge.wide[1] - 4, 12, pale));
}

const file = { type: "excalidraw", version: 2, source: "nelsonsaenz-site/docs/diagrams/make-excalidraw.mjs", elements, appState: { gridSize: null, viewBackgroundColor: ground }, files: {} };
const out = fileURLToPath(new URL("./agent-systems.excalidraw", import.meta.url));
writeFileSync(out, JSON.stringify(file, null, 2) + "\n");
console.log(`${elements.length} elements written to ${out}`);
