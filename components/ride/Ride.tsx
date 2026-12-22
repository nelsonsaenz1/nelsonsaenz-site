"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { A } from "@/components/Link";
import { links, role, type JobStage } from "@/lib/content";
import { center, stopAt, stops, type StopId } from "@/lib/ride";

import { CODE, live, signs, UNIT, type Sign } from "./signs";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

/** Short names for the rail, where eight stops share one line. */
const RAIL: Record<StopId, string> = { intro: "Start", cinch: "Cinch", metaortho: "MetaOrtho", agents: "Agents", glacwell: "Glacwell", wired: "Integrations", kc: "King & Co", end: "Contact" };
/** The part of the address that names a stop, like #integrations. */
const slug = (id: StopId) => RAIL[id].toLowerCase().replace(/[^a-z]+/g, "-");
/** Seconds the ride takes between two stops when it drives itself. */
const LEG = 16;

type Stat = { n: number; unit?: string; label: string };
type Card = { title: string; line: string; logo?: "cinch" | "metaortho" | "officehours"; stats?: Stat[]; actions?: { label: string; href: string }[] };

/** Every number here is counted from a repository or stated in lib/content.ts. */
function cards(stage: JobStage): Record<StopId, Card> {
  return {
    intro: { title: "Nelson Saenz", line: "I build production systems end to end." },
    cinch: {
      title: "Cinch",
      logo: "cinch",
      line: "A live iOS app, built and run alone.",
      stats: [{ n: 290000, label: "lines of code" }, { n: 1, label: "engineer" }],
      actions: [{ label: "See how it’s built", href: "/cinch" }, { label: "App Store", href: links.appStore }],
    },
    metaortho: {
      title: "MetaOrtho",
      logo: "metaortho",
      line: "GLP-1 care, built with two physicians.",
      stats: [{ n: 28, label: "biomarkers" }, { n: 1, label: "score" }],
      actions: [{ label: "See how it’s built", href: "/metaortho" }],
    },
    agents: {
      title: "Agent systems",
      logo: "officehours",
      line: "AI agents that run my team’s projects.",
      stats: [{ n: 4, label: "skills in production" }, { n: 11, unit: "+", label: "versions in 30 days" }],
      actions: [{ label: "See how they work", href: "/agents" }],
    },
    glacwell: {
      title: "Glacwell",
      line: "An online store run by AI agents.",
      stats: [{ n: 3, label: "jobs done by agents" }, { n: 1, label: "human in charge" }],
    },
    wired: { title: "Integrations", line: "Each hoop is one outside service I wired in.", stats: [{ n: 15, label: "outside services" }] },
    kc: { title: "King & Company", line: `${role[stage].replace(" at King & Company", "")}.`, actions: [{ label: "kingcompanyconsulting.com", href: links.kingCompany }] },
    end: {
      title: "Let’s build something.",
      line: "Email is the fastest way to reach me.",
      actions: [{ label: "Email me", href: `mailto:${links.email}` }, { label: "Resume", href: links.resume }, { label: "GitHub", href: links.github }, { label: "LinkedIn", href: links.linkedin }],
    },
  };
}

/** A number that counts up once when its stop arrives. */
function Count({ n, unit }: { n: number; unit?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t0 = performance.now();
    const ms = n > 100 ? 1100 : 700;
    let id = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const shown = k === 1 ? n : Math.round(n * (1 - 2 ** (-10 * k)));
      if (ref.current) ref.current.textContent = shown.toLocaleString("en-US");
      if (k < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [n]);
  return (
    <>
      <span ref={ref}>{n.toLocaleString("en-US")}</span>
      {unit}
    </>
  );
}

/** What is printed on a sign. The mark is the owner's own file, shown as it is. */
function Face({ sign, stage }: { sign: Sign; stage: JobStage }) {
  const a = sign.art;
  const mark = (src: string, ink: string) => <span className="sign-art" data-mark style={{ "--mark": `url(${src})`, "--ink": ink } as CSSProperties} />;
  if (a.kind === "image") return <span className="sign-art" style={{ backgroundImage: `url(${a.src})` }} />;
  if (a.kind === "mark") return mark(a.src, a.ink);
  if (a.kind === "word") {
    /* A name on a small plate is set as large as its longest word allows, so no word breaks in two. */
    const longest = Math.max(...a.text.split(" ").map((w) => w.length));
    return (
      <span className="sign-word" style={sign.w < 2 ? { fontSize: Math.min(24, Math.floor((sign.w * UNIT * 0.86) / (0.62 * longest))) } : undefined}>
        {a.text}
      </span>
    );
  }
  if (a.kind === "named")
    return (
      <>
        {mark(a.src, a.ink)}
        <span className="sign-word">{a.text}</span>
      </>
    );
  if (a.kind === "dial")
    return (
      <>
        {mark(a.src, a.ink)}
        {/* A ring of 28 marks, one per lamp on the pier. The scene sets how many are on. */}
        <span className="sign-dial">
          <svg viewBox="-50 -50 100 100">
            {Array.from({ length: 28 }, (_, i) => (
              <rect key={i} x="-2.6" y="-47" width="5.2" height="12" transform={`rotate(${(i * 360) / 28})`} style={{ "--i": i } as CSSProperties} />
            ))}
          </svg>
          <b>0</b>
        </span>
      </>
    );
  return (
    <>
      <span className="sign-word">King & Company</span>
      <span className="sign-word" data-when>
        {stage === "before" ? "Jan 2027" : stage === "between" ? "Jan 18" : "2027"}
      </span>
    </>
  );
}

/** The whole site as one scroll: a marble rides a rail over water, each stop is a level, and each level says one thing. */
export default function Ride({ stage, fallback }: { stage: JobStage; fallback: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const wide = useRef(true);
  const stopNow = useRef(0);
  const linked = useRef(false);
  const [stop, setStop] = useState(0);
  const [mode, setMode] = useState<"wait" | "3d" | "plain">("wait");
  const [auto, setAuto] = useState(false);
  const [ready, setReady] = useState(false);
  const all = cards(stage);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const ok = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMode(ok && !still ? "3d" : "plain");
  }, []);

  const range = () => {
    const el = track.current;
    return el ? { top: el.offsetTop, max: el.offsetHeight - innerHeight } : null;
  };

  useEffect(() => {
    if (mode !== "3d") return;
    const read = () => {
      const r = range();
      if (!r) return;
      const t = Math.min(1, Math.max(0, (scrollY - r.top) / r.max));
      progress.current = t;
      wide.current = innerWidth > innerHeight;
      /* The words fade while the marble is between stops, so there is only the view to look at. */
      const f = t * (stops.length - 1);
      const part = f - Math.floor(f);
      const lit = part < 0.5 ? 1 - (part - 0.2) / 0.15 : (part - 0.76) / 0.14;
      if (card.current) card.current.style.opacity = String(Math.min(1, Math.max(0, lit)));
      setStop(stopAt(t));
    };
    read();
    /* A new width (a rotated phone, a resized window) changes how long the page is. Hold the marble where it was. Height alone is left be, since a phone's address bar changes it mid-scroll. */
    let width = innerWidth;
    const resize = () => {
      const r = range();
      if (r && innerWidth !== width) scrollTo({ top: r.top + progress.current * r.max, behavior: "instant" });
      width = innerWidth;
      read();
    };
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", resize);
    return () => {
      removeEventListener("scroll", read);
      removeEventListener("resize", resize);
    };
  }, [mode]);

  /* The ride can drive itself. It slows down at each stop and takes its time between them. Any touch of the wheel, keys or screen hands control back. */
  useEffect(() => {
    if (!auto) return;
    let prev = performance.now();
    let id = 0;
    let at = progress.current;
    const tick = (now: number) => {
      const r = range();
      if (!r) return;
      const dt = Math.min(64, now - prev) / 1000;
      prev = now;
      const f = at * (stops.length - 1);
      const pace = 0.22 + 1.56 * Math.sin(Math.PI * (f - Math.floor(f))) ** 2;
      at = Math.min(1, at + (dt / LEG / (stops.length - 1)) * pace);
      scrollTo({ top: r.top + at * r.max, behavior: "instant" });
      if (at >= 1) return setAuto(false);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    const stopRide = () => setAuto(false);
    const events = ["wheel", "touchstart", "mousedown"] as const;
    events.forEach((e) => addEventListener(e, stopRide, { passive: true }));
    return () => {
      cancelAnimationFrame(id);
      events.forEach((e) => removeEventListener(e, stopRide));
    };
  }, [auto]);

  const goTo = (i: number, behavior: ScrollBehavior = "smooth") => {
    const r = range();
    if (r) scrollTo({ top: r.top + center(i) * r.max, behavior });
  };

  /* A link like /#integrations opens on that stop, and the address follows the ride. */
  useEffect(() => {
    if (mode !== "3d") return;
    /* The browser would otherwise put the page back where it was last time, over the top of the jump. */
    if (location.hash) history.scrollRestoration = "manual";
    const jump = () => {
      const want = stops.findIndex((s) => `#${slug(s.id)}` === location.hash);
      if (want > 0) goTo(want, "instant");
    };
    jump();
    const again = setTimeout(jump, 120);
    const id = setTimeout(() => { linked.current = true; }, 400);
    addEventListener("hashchange", jump);
    return () => {
      clearTimeout(again);
      clearTimeout(id);
      removeEventListener("hashchange", jump);
    };
  }, [mode]);
  useEffect(() => {
    if (!linked.current) return;
    history.replaceState(null, "", stop === 0 ? location.pathname : `#${slug(stops[stop]!.id)}`);
  }, [stop]);

  /* Keys: Space starts and stops the ride, the arrows step between stops, 1 to 8 jump to one. */
  useEffect(() => {
    if (mode !== "3d") return;
    const typed: string[] = [];
    const key = (e: KeyboardEvent) => {
      /* The old cheat code turns on party mode for a while: rockets go up everywhere and the sky runs through every level. */
      typed.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (typed.length > CODE.length) typed.shift();
      if (typed.join() === CODE.join()) live.party = performance.now() + 14000;
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.closest("a, button, input, textarea"))) return;
      if (/^[1-8]$/.test(e.key)) goTo(Number(e.key) - 1);
      else if (e.key === "ArrowRight") goTo(Math.min(stops.length - 1, stopNow.current + 1));
      else if (e.key === "ArrowLeft") goTo(Math.max(0, stopNow.current - 1));
      else if (e.key === " ") {
        e.preventDefault();
        setAuto((a) => !a);
        return;
      } else return;
      setAuto(false);
    };
    addEventListener("keydown", key);
    /* A note for anyone who opens the console. */
    console.log("%cHi. On the ride, try: up up down down left right left right B A", "font: 13px ui-monospace, monospace");
    return () => removeEventListener("keydown", key);
  }, [mode]);

  if (mode === "plain") return <>{fallback}</>;

  const id = stops[stop]!.id;
  const c = all[id];
  const Title = stop === 0 ? "h1" : "h2";
  stopNow.current = stop;

  return (
    <div ref={track} className="ride" data-stop={id} style={{ height: `${stops.length * 130}svh` }}>
      {/* A click or tap on the open view makes the marble hop. */}
      <div className="ride-view" onPointerDown={(e) => { if (!(e.target as Element).closest("a, button, .ride-card")) live.hop = performance.now(); }}>
        <div className="ride-canvas" data-ready={ready} aria-hidden>
          {mode === "3d" && <Scene progress={progress} wide={wide} onReady={() => setReady(true)} />}
        </div>

        {/* The signs. They are page elements, so they stay sharp. The scene lays each one flat on its board every frame. */}
        <div ref={(el) => { live.layer = el; }} className="ride-signs" data-ready={ready} aria-hidden>
          {signs.map((s, i) => (
            <div key={s.id} ref={(el) => { live.els[i] = el; }} className="sign" data-kind={s.art.kind} data-name={s.name} style={{ width: s.w * UNIT, height: s.h * UNIT }}>
              {s.href ? (
                <a href={s.href} tabIndex={-1} {...(s.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                  <Face sign={s} stage={stage} />
                </a>
              ) : (
                <Face sign={s} stage={stage} />
              )}
            </div>
          ))}
        </div>

        <header className="ride-top">
          <button type="button" onClick={() => goTo(0)} className="ride-name cursor-pointer">
            Nelson Saenz
          </button>
          <nav aria-label="Main" className="flex items-center gap-x-5">
            <A href="/text" className="ride-link">
              Text version
            </A>
            <A href={links.resume} className="btn !min-h-9 !px-3.5 text-[0.9375rem]">
              Resume
            </A>
          </nav>
        </header>

        <div ref={card} className="ride-card">
          <div key={id} className="ride-card-in">
            <div className="ride-head">
              {c.logo && <span className="ride-logo" data-logo={c.logo} aria-hidden />}
              <Title className="ride-title">{c.title}</Title>
            </div>
            <p className="ride-line">{c.line}</p>
            {c.stats && (
              <ul className="ride-stats">
                {c.stats.map((s) => (
                  <li key={s.label}>
                    <span className="ride-num">
                      <Count n={s.n} unit={s.unit} />
                    </span>
                    <span className="ride-label">{s.label}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="ride-actions">
              {stop === 0 && (
                <button type="button" onClick={() => setAuto(true)} className="btn btn-solid cursor-pointer">
                  Press start
                </button>
              )}
              {c.actions?.map((a, i) => (
                <A key={a.href} href={a.href} className={i === 0 ? "btn btn-solid" : "btn"}>
                  {a.label}
                </A>
              ))}
              {stop === 0 && <span className="ride-hint">or scroll</span>}
            </p>
          </div>
        </div>

        <nav aria-label="Stops on the ride" className="ride-rail">
          <button type="button" onClick={() => setAuto((a) => !a)} aria-pressed={auto} className="ride-play cursor-pointer" aria-keyshortcuts="Space">
            {auto ? "Pause" : "Play"}
          </button>
          <ol>
            {stops.map((s, i) => (
              <li key={s.id}>
                <button type="button" onClick={() => { setAuto(false); goTo(i); }} aria-current={i === stop ? "step" : undefined} aria-label={RAIL[s.id]} className="ride-dot cursor-pointer">
                  <span>{RAIL[s.id]}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  );
}
