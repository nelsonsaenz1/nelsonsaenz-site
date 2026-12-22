import type { Weave } from "@/lib/engine/closet";

/** A square cut with pinking shears: twelve teeth to a side. */
const PINKED = (() => {
  const n = 12;
  const lo = 3;
  const step = (100 - lo * 2) / n;
  const depth = 3;
  const pts: string[] = [];
  const side = (at: (t: number, d: number) => [number, number]) => {
    for (let i = 0; i < n; i++) {
      pts.push(at(lo + i * step, 0).map((v) => v.toFixed(2)).join(" "));
      pts.push(at(lo + (i + 0.5) * step, depth).map((v) => v.toFixed(2)).join(" "));
    }
  };
  side((t, d) => [t, lo - d]);
  side((t, d) => [100 - lo + d, t]);
  side((t, d) => [100 - t, 100 - lo + d]);
  side((t, d) => [lo - d, 100 - t]);
  return `M${pts.join("L")}Z`;
})();

/** The weaves, drawn once and shared by every swatch. Light and dark versions follow the cloth's ink. */
export function WeaveDefs() {
  const tones = [
    ["dark", "#14121c"],
    ["light", "#ffffff"],
  ] as const;
  return (
    <svg width="0" height="0" aria-hidden className="absolute">
      <defs>
        {tones.map(([tone, c]) => (
          <g key={tone} fill="none" stroke={c}>
            <pattern id={`twill-${tone}`} width="4" height="4" patternUnits="userSpaceOnUse">
              <path d="M-1 1 1-1M0 4 4 0M3 5 5 3" stroke={c} strokeWidth="1" opacity=".26" />
            </pattern>
            <pattern id={`herringbone-${tone}`} width="14" height="4" patternUnits="userSpaceOnUse">
              <path d="M0 4 7-3 14 4M0 8 7 1 14 8" stroke={c} strokeWidth="1.1" opacity=".3" />
            </pattern>
            <pattern id={`oxford-${tone}`} width="4" height="4" patternUnits="userSpaceOnUse">
              <path d="M0 .5h2M2 2.5h2M.5 2v2M2.5 0v2" stroke={c} strokeWidth=".7" opacity=".24" />
            </pattern>
            <pattern id={`knit-${tone}`} width="8" height="7" patternUnits="userSpaceOnUse">
              <path d="M1 1 4 5.4 7 1M1-6 4-1.6 7-6M1 8 4 12.4 7 8" stroke={c} strokeWidth="1.5" strokeLinecap="round" opacity=".24" />
            </pattern>
            <pattern id={`melton-${tone}`} width="17" height="13" patternUnits="userSpaceOnUse">
              <path
                d="M1 2l2 .6M6 1l1.4 1.2M11 3l2-.8M15 1.4l1.4 1M3 6l1.6-1M8 5.4l2 .8M13 7l1.8-.6M1.6 9.6l1.6 1M6 9l1.8-.8M10 11l2 .2M14.6 10l1.6 1.2M5 12l1.4-.6"
                stroke={c}
                strokeWidth=".7"
                strokeLinecap="round"
                opacity=".3"
              />
            </pattern>
            <pattern id={`silk-${tone}`} width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M2.5 1.3 3.7 2.5 2.5 3.7 1.3 2.5ZM7.5 6.3 8.7 7.5 7.5 8.7 6.3 7.5Z" fill={c} stroke="none" opacity=".5" />
            </pattern>
          </g>
        ))}
      </defs>
    </svg>
  );
}

export default function Swatch({ hex, weave, tone }: { hex: string; weave: Weave; tone: "light" | "dark" }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <g className="swatch-shape">
        <path d={PINKED} fill={hex} />
        <path d={PINKED} fill={`url(#${weave}-${tone})`} />
      </g>
      <g className="swatch-pin">
        <path d="M42 34 61 9" stroke="#14121c" strokeOpacity=".3" strokeWidth="2.6" strokeLinecap="round" transform="translate(2.5 3)" />
        <path d="M42 34 61 9" stroke="#c9ccd6" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="62" cy="7.5" r="7.5" fill="#fbfaf7" stroke="#14121c" strokeOpacity=".45" strokeWidth="1.2" />
      </g>
    </svg>
  );
}
