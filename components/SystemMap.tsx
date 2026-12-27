"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flows, nodes, zones, type NodeId } from "@/lib/cinch-system";

const STEP_MS = 1500;

/** A curve from the facing edge of one node to the facing edge of the next, in the map's own coordinates. */
function wire(a: DOMRect, b: DOMRect, o: DOMRect): string {
  const r = (n: number) => Math.round(n * 10) / 10;
  const mid = (t: DOMRect) => ({ x: t.left + t.width / 2 - o.left, y: t.top + t.height / 2 - o.top });
  const ca = mid(a);
  const cb = mid(b);
  if (b.left >= a.right - 2 || a.left >= b.right - 2) {
    const right = b.left >= a.right - 2;
    const x1 = (right ? a.right : a.left) - o.left;
    const x2 = (right ? b.left : b.right) - o.left;
    const bend = Math.max(18, Math.abs(x2 - x1) / 2) * (right ? 1 : -1);
    return `M${r(x1)} ${r(ca.y)} C${r(x1 + bend)} ${r(ca.y)} ${r(x2 - bend)} ${r(cb.y)} ${r(x2)} ${r(cb.y)}`;
  }
  const down = cb.y > ca.y;
  const y1 = (down ? a.bottom : a.top) - o.top;
  const y2 = (down ? b.top : b.bottom) - o.top;
  const bend = Math.max(10, Math.abs(y2 - y1) / 2) * (down ? 1 : -1);
  return `M${r(ca.x)} ${r(y1)} C${r(ca.x)} ${r(y1 + bend)} ${r(cb.x)} ${r(y2 - bend)} ${r(cb.x)} ${r(y2)}`;
}

/** Cinch's architecture. Pick a request and watch the path it takes through the system. */
export default function SystemMap() {
  const [flowIndex, setFlowIndex] = useState(0);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [wires, setWires] = useState<string[]>([]);
  const [size, setSize] = useState({ w: 1, h: 1 });
  const mapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<NodeId, HTMLDivElement>());
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const started = useRef(false);

  const flow = flows[flowIndex]!;
  const last = flow.steps.length - 1;

  const measure = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const o = map.getBoundingClientRect();
    setSize({ w: Math.round(o.width), h: Math.round(o.height) });
    setWires(
      flow.steps.slice(1).map((s, i) => {
        const a = nodeRefs.current.get(flow.steps[i]!.at);
        const b = nodeRefs.current.get(s.at);
        return a && b && a !== b ? wire(a.getBoundingClientRect(), b.getBoundingClientRect(), o) : "";
      }),
    );
  }, [flow]);

  useLayoutEffect(() => {
    measure();
    const map = mapRef.current;
    if (!map) return;
    const watch = new ResizeObserver(measure);
    watch.observe(map);
    return () => watch.disconnect();
  }, [measure]);

  const play = useCallback((index: number) => {
    setFlowIndex(index);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(flows[index]!.steps.length - 1);
      setPlaying(false);
    } else {
      setStep(0);
      setPlaying(true);
    }
  }, []);

  /* The first trace starts when the map scrolls into view. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !started.current) {
          started.current = true;
          play(0);
        }
      },
      { threshold: 0.3 },
    );
    watch.observe(map);
    return () => watch.disconnect();
  }, [play]);

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step, last]);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!move) return;
    e.preventDefault();
    const next = (i + move + flows.length) % flows.length;
    tabRefs.current[next]?.focus();
    play(next);
  };

  const visits = (id: NodeId) => flow.steps.flatMap((s, i) => (s.at === id ? [i] : []));

  return (
    <div>
      <div role="tablist" aria-label="Requests to trace through Cinch" className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] pb-1 [scrollbar-width:none]">
        <div className="flow-tabs">
        {flows.map((f, i) => (
          <button
            key={f.id}
            ref={(el) => { tabRefs.current[i] = el; }}
            type="button"
            role="tab"
            id={`flow-tab-${f.id}`}
            aria-selected={i === flowIndex}
            aria-controls="flow-panel"
            tabIndex={i === flowIndex ? 0 : -1}
            onClick={() => play(i)}
            onKeyDown={(e) => onTabKey(e, i)}
            className="flow-tab"
          >
            {f.name}
          </button>
        ))}
        </div>
      </div>

      <div id="flow-panel" role="tabpanel" aria-labelledby={`flow-tab-${flow.id}`} className="mt-5 grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_21.5rem]">
        <div ref={mapRef} className="map grid content-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1.7fr)]" data-tracing={step >= 0} aria-hidden>
          <svg className="map-wires">
            <defs>
              <linearGradient id="trace" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={size.w} y2={size.h}>
                <stop offset="0" stopColor="var(--s1)" />
                <stop offset="1" stopColor="var(--s2)" />
              </linearGradient>
            </defs>
            {wires.map((d, i) => d && <path key={`g${flow.id}${i}`} d={d} className="wire-ghost" />)}
            {wires.map((d, i) => d && <path key={`w${flow.id}${i}`} d={d} pathLength={1} stroke="url(#trace)" className="wire" data-on={step >= i + 1} />)}
          </svg>
          {playing && step >= 1 && wires[step - 1] && <span key={`r${flow.id}${step}`} className="runner" style={{ offsetPath: `path("${wires[step - 1]}")` }} />}
          {zones.map((z) => (
            <div key={z.id} className="zone">
              <p className="px-0.5 pb-3.5">
                <span className="block text-[0.9375rem] font-semibold">{z.title}</span>
                <span className="mute block text-[0.78rem]">{z.note}</span>
              </p>
              <div className={`grid gap-x-3 gap-y-4 ${z.id === "phone" ? "grid-cols-2 md:grid-cols-1" : "grid-cols-2"}`}>
                {nodes
                  .filter((n) => n.zone === z.id)
                  .map((n) => {
                    const at = visits(n.id);
                    return (
                      <div
                        key={n.id}
                        ref={(el) => { if (el) nodeRefs.current.set(n.id, el); }}
                        className="node"
                        data-route={at.length > 0}
                        data-lit={at.some((i) => i <= step)}
                        data-now={flow.steps[step]?.at === n.id}
                      >
                        <span className="node-pins">
                          {at.map((i) => (
                            <span key={i} className="pin" data-on={i <= step}>
                              {i + 1}
                            </span>
                          ))}
                        </span>
                        <p className="node-name">{n.name}</p>
                        <p className="node-sub">{n.sub}</p>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>

        <div>
          <div className="flex items-start justify-between gap-4">
            <p className="t-sub max-w-[30ch] font-semibold">{flow.summary}</p>
            <button type="button" onClick={() => play(flowIndex)} className="btn !min-h-9 shrink-0 cursor-pointer !px-3.5 text-[0.9375rem]">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4" />
                <path d="M2.5 2.5v3h3" />
              </svg>
              Replay
            </button>
          </div>
          <ol className="mt-4">
            {flow.steps.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  className="step"
                  data-state={i === step ? "now" : i < step ? "done" : "next"}
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => {
                    setPlaying(false);
                    setStep(i);
                  }}
                >
                  <span className="step-n">{i + 1}</span>
                  <span>
                    <span className="step-title block font-semibold">{s.title}</span>
                    <span className="step-body mute t-small mt-0.5 block">{s.body}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
