"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { A } from "@/components/Link";
import { links, type JobStage } from "@/lib/content";
import { span, stopAt, stops, type StopId } from "@/lib/ride";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

type Card = { title: string; line: string; fact?: string; actions?: { label: string; href: string }[] };

function cards(stage: JobStage): Record<StopId, Card> {
  return {
    intro: { title: "Nelson Saenz", line: "I build systems end to end. Follow one marble through all of them." },
    cinch: {
      title: "Cinch",
      line: "A live iOS app I built and run alone.",
      fact: "290,000 lines of code. 5.0 on the App Store.",
      actions: [{ label: "How it’s built", href: "/cinch" }, { label: "App Store", href: links.appStore }],
    },
    metaortho: {
      title: "MetaOrtho",
      line: "A GLP-1 care platform, built with two physicians.",
      fact: "28 biomarkers become one score.",
      actions: [{ label: "How it’s built", href: "/metaortho" }],
    },
    agents: {
      title: "Agent systems",
      line: "AI agents that run my team’s projects, and a crew that works around the clock.",
      fact: "4 production skills. 11+ versions in 30 days.",
    },
    glacwell: { title: "Glacwell", line: "An online store operated by AI agents.", fact: "Research, ads and daily operations." },
    kc: {
      title: "King & Company",
      line: stage === "started" ? "Forward deployed engineer. I build AI systems inside client teams." : "Next: forward deployed engineer, from January 2027.",
      actions: [{ label: "kingcompanyconsulting.com", href: links.kingCompany }],
    },
    end: {
      title: "That’s the run.",
      line: "Want something built end to end?",
      actions: [{ label: "Email me", href: `mailto:${links.email}` }, { label: "Resume", href: links.resume }, { label: "GitHub", href: links.github }, { label: "LinkedIn", href: links.linkedin }],
    },
  };
}

/** The whole site as one scroll: a marble rides the track and each stop says one thing. */
export default function Ride({ stage, fallback }: { stage: JobStage; fallback: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const bar = useRef<HTMLSpanElement>(null);
  const riding = useRef(0);
  const [stop, setStop] = useState(0);
  const [mode, setMode] = useState<"wait" | "3d" | "plain">("wait");
  const [lite, setLite] = useState(false);
  const [auto, setAuto] = useState(false);
  const all = cards(stage);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const ok = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLite(matchMedia("(max-width: 48rem), (pointer: coarse)").matches);
    setMode(ok && !still ? "3d" : "plain");
  }, []);

  useEffect(() => {
    if (mode !== "3d") return;
    const read = () => {
      const el = track.current;
      if (!el) return;
      const max = el.offsetHeight - innerHeight;
      const t = Math.min(1, Math.max(0, (scrollY - el.offsetTop) / max));
      progress.current = t;
      if (bar.current) bar.current.style.scale = `${t} 1`;
      setStop(stopAt(t));
    };
    read();
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", read);
    return () => {
      removeEventListener("scroll", read);
      removeEventListener("resize", read);
    };
  }, [mode]);

  /* The ride can drive itself. Any touch of the wheel, keys or screen hands control back. */
  useEffect(() => {
    if (!auto) return;
    let prev = performance.now();
    const tick = (now: number) => {
      const el = track.current;
      if (!el) return;
      const dt = Math.min(64, now - prev);
      prev = now;
      scrollBy(0, ((el.offsetHeight - innerHeight) / 52000) * dt);
      if (progress.current >= 0.999) return setAuto(false);
      riding.current = requestAnimationFrame(tick);
    };
    riding.current = requestAnimationFrame(tick);
    const stopRide = () => setAuto(false);
    const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    events.forEach((e) => addEventListener(e, stopRide, { passive: true }));
    return () => {
      cancelAnimationFrame(riding.current);
      events.forEach((e) => removeEventListener(e, stopRide));
    };
  }, [auto]);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const [from, to] = span[stops[i]!.id];
    const t = i === 0 ? 0 : i === stops.length - 1 ? 1 : from + (to - from) * 0.45;
    scrollTo({ top: el.offsetTop + t * (el.offsetHeight - innerHeight), behavior: "smooth" });
  };

  if (mode === "plain") return <>{fallback}</>;

  const id = stops[stop]!.id;
  const card = all[id];

  return (
    <div ref={track} className="ride" style={{ height: "1100svh" }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0" aria-hidden>
          {mode === "3d" && <Scene progress={progress} lite={lite} />}
        </div>
        <div className="ride-scrim" aria-hidden />

        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-[var(--gutter)] pt-5">
          <button type="button" onClick={() => goTo(0)} className="cursor-pointer text-[1.0625rem] font-semibold tracking-[-0.02em]">
            Nelson Saenz
          </button>
          <nav aria-label="Main" className="flex items-center gap-2">
            <A href="/text" className="ride-chip max-sm:hidden">
              Text version
            </A>
            <A href={links.resume} className="ride-chip">
              Resume
            </A>
          </nav>
        </header>

        <section key={id} className="ride-card" aria-live="polite">
          {id === "intro" ? <h1 className="ride-title">{card.title}</h1> : <h2 className="ride-title">{card.title}</h2>}
          <p className="ride-line">{card.line}</p>
          {card.fact && <p className="ride-fact">{card.fact}</p>}
          {id === "intro" && (
            <p className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setAuto(true)} className="btn btn-solid cursor-pointer">
                <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
                  <path d="M4.5 2.6v10.8L13 8z" />
                </svg>
                Ride it
              </button>
              <span className="mute t-small">or scroll</span>
            </p>
          )}
          {card.actions && (
            <p className="mt-6 flex flex-wrap gap-2.5">
              {card.actions.map((a, i) => (
                <A key={a.href} href={a.href} className={i === 0 ? "btn btn-solid" : "btn"}>
                  {a.label}
                </A>
              ))}
            </p>
          )}
        </section>

        <nav aria-label="Stops on the ride" className="ride-rail">
          <span className="ride-rail-line" aria-hidden>
            <span ref={bar} />
          </span>
          <ol className="flex justify-between">
            {stops.map((s, i) => (
              <li key={s.id}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === stop ? "step" : undefined} className="ride-dot" style={{ "--c": s.color } as React.CSSProperties}>
                  <span className="max-md:sr-only">{i === 0 ? "Start" : i === stops.length - 1 ? "Contact" : all[s.id].title}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  );
}
