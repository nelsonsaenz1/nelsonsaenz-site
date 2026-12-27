"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { A } from "@/components/Link";
import { links, role, type JobStage } from "@/lib/content";
import { center, stopAt, stops, type StopId } from "@/lib/ride";

import { dev } from "./dev";
import { ExploreUI } from "./Explore";
import { CODE, live, signs, UNIT, type Sign } from "./signs";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

/** Short names for the rail, where eight stops share one line. */
const RAIL: Record<StopId, string> = { intro: "Start", cinch: "Cinch", metaortho: "MetaOrtho", agents: "Agents", glacwell: "Glacwell", wired: "Integrations", kc: "King & Co", end: "Contact" };
/** The part of the address that names a stop, like #integrations. */
const slug = (id: StopId) => RAIL[id].toLowerCase().replace(/[^a-z]+/g, "-");
/** How much scrolling one stop takes, in screen heights. More makes the ride slower under the wheel. */
const SCROLL = 180;
/** Seconds the ride takes between two stops when it drives itself. */
const LEG = 13;

type Stat = { n: number; unit?: string; label: string };
/** A line on the lower half of the board: a count, or a word where a count would be false. */
type Fact = { label: string; n?: number; v?: string };
type Card = {
  title: string;
  line: string;
  logo?: "cinch" | "metaortho" | "officehours" | "glacwell" | "kc";
  stats?: Stat[];
  facts?: Fact[];
  /** A row of small logos under the numbers. */
  marks?: [name: string, src: string][];
  actions?: { label: string; href: string; icon?: "appstore" | "github" | "linkedin" }[];
};

/** Every number here is counted from a repository or stated in lib/content.ts, and is on a detail page too. */
function cards(stage: JobStage): Record<StopId, Card> {
  return {
    intro: { title: "Nelson Saenz", line: "I build production systems end to end." },
    cinch: {
      title: "Cinch",
      logo: "cinch",
      line: "A live iOS app, built and run alone.",
      stats: [{ n: 290000, label: "lines of code" }, { n: 1, label: "engineer" }],
      facts: [{ label: "Database tables", n: 63 }, { label: "Database tests", n: 534 }, { label: "Migrations", n: 123 }, { label: "Edge functions", n: 21 }],
      actions: [{ label: "See how it’s built", href: "/cinch" }, { label: "App Store", href: links.appStore, icon: "appstore" }],
    },
    metaortho: {
      title: "MetaOrtho",
      logo: "metaortho",
      line: "GLP-1 care, built with two physicians.",
      stats: [{ n: 28, label: "biomarkers" }, { n: 1, label: "score" }],
      facts: [{ label: "Body systems", n: 6 }, { label: "Risk tiers", n: 3 }, { label: "Physicians", n: 2 }, { label: "Lines of code", n: 14800 }],
      actions: [{ label: "See how it’s built", href: "/metaortho" }],
    },
    agents: {
      title: "Agent systems",
      logo: "officehours",
      line: "AI agents that run my team’s projects.",
      stats: [{ n: 4, label: "skills in production" }, { n: 11, unit: "+", label: "versions in 30 days" }],
      facts: [{ label: "Agent systems", n: 3 }, { label: "Mastermind agents", n: 4 }, { label: "Project setup", v: "Minutes" }, { label: "Running", v: "24/7" }],
      actions: [{ label: "See how they work", href: "/agents" }],
    },
    glacwell: {
      title: "Glacwell",
      logo: "glacwell",
      line: "An online store run by AI agents.",
      stats: [{ n: 3, label: "jobs done by agents" }, { n: 1, label: "human in charge" }],
      facts: [{ label: "Product research", v: "Agent" }, { label: "Ad optimization", v: "Agent" }, { label: "Daily operations", v: "Agent" }, { label: "Store manager", v: "Human" }],
    },
    wired: {
      title: "Integrations",
      line: "Each hoop is one outside service I wired in.",
      stats: [{ n: 15, label: "outside services" }],
      marks: signs.flatMap((g) => (g.id.startsWith("ring-") && g.art.kind === "logo" ? [[g.name, g.art.src[0]!] as [string, string]] : [])),
      facts: [{ label: "Products synced", n: 25000 }, { label: "Scheduled jobs", n: 15 }, { label: "Affiliate feeds", n: 3 }, { label: "Swift modules", n: 2 }],
    },
    kc: {
      title: "King & Company",
      logo: "kc",
      line: `${role[stage].replace(" at King & Company", "")}.`,
      facts: [{ label: "Role", v: "Forward deployed" }, { label: "Starts", v: stage === "before" ? "Jan 2027" : stage === "between" ? "Jan 18" : "Started" }],
      actions: [{ label: "kingcompanyconsulting.com", href: links.kingCompany }],
    },
    end: {
      title: "Let’s build something.",
      line: "Email is the fastest way to reach me.",
      actions: [{ label: "Email me", href: `mailto:${links.email}` }, { label: "Resume", href: links.resume }, { label: "GitHub", href: links.github, icon: "github" }, { label: "LinkedIn", href: links.linkedin, icon: "linkedin" }],
    },
  };
}

/** A number as the board shows it: every digit in its own cell, like a flap display. */
const cells = (v: number) => v.toLocaleString("en-US").replace(/\d/g, (d) => `<i>${d}</i>`);

/** A number that counts up once when its stop arrives. `flaps` puts each digit in a cell. */
function Count({ n, unit, flaps, wait = 0 }: { n: number; unit?: string; flaps?: boolean; wait?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t0 = performance.now() + wait;
    const ms = n > 100 ? 1100 : 700;
    let id = 0;
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      const shown = k === 1 ? n : Math.round(n * (1 - 2 ** (-10 * k)));
      if (ref.current) {
        if (flaps) ref.current.innerHTML = cells(shown);
        else ref.current.textContent = shown.toLocaleString("en-US");
      }
      if (k < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [n, flaps, wait]);
  return (
    <>
      {flaps ? <span ref={ref} dangerouslySetInnerHTML={{ __html: cells(n) }} /> : <span ref={ref}>{n.toLocaleString("en-US")}</span>}
      {unit && <b>{unit}</b>}
    </>
  );
}

/** What is printed on a sign. The mark is the owner's own file, shown as it is. */
function Face({ sign, stage }: { sign: Sign; stage: JobStage }) {
  const a = sign.art;
  const mark = (src: string, ink: string) => <span className="sign-art" data-mark style={{ "--mark": `url(${src})`, "--ink": ink } as CSSProperties} />;
  if (a.kind === "image") return <span className="sign-art" style={{ backgroundImage: `url(${a.src})` }} />;
  const whole = (src: string) => <span key={src} className="sign-art" style={{ backgroundImage: `url(${src})` }} />;
  if (a.kind === "logo")
    return (
      <>
        <span className="sign-logos">{a.src.map(whole)}</span>
        {a.text && <span className="sign-word">{a.text}</span>}
      </>
    );
  if (a.kind === "named")
    return (
      <>
        {whole(a.src)}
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
      {whole("/logos/kingcompany.png")}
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
      /* Until the scene is drawing, the marble is taken to be wherever the page is. */
      if (!live.on) live.p = t;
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

  /* A builder's view asked for in the address: no words over the picture. */
  useEffect(() => {
    if (dev.bare && track.current) track.current.dataset.bare = "";
  }, [mode]);

  /* A turn of the wheel or a finger on the glass takes the ride back from a jump, and the top speed with it. */
  useEffect(() => {
    const slow = () => {
      live.rush = -1;
    };
    addEventListener("wheel", slow, { passive: true });
    addEventListener("touchstart", slow, { passive: true });
    return () => {
      removeEventListener("wheel", slow);
      removeEventListener("touchstart", slow);
    };
  }, []);

  /* The board follows the marble, not the page, since the marble can trail behind a fast scroll. It stays up for most of the way to the next stop, and is down only while the level changes. */
  useEffect(() => {
    if (mode !== "3d") return;
    let id = 0;
    const tick = () => {
      const f = live.p * (stops.length - 1);
      const part = f - Math.floor(f);
      const lit = part < 0.6 ? 1 - (part - 0.38) / 0.14 : (part - 0.72) / 0.12;
      if (card.current) card.current.style.opacity = String(Math.min(1, Math.max(0, lit)));
      setStop(stopAt(Math.min(1, Math.max(0, live.p))));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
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
    if (!r) return;
    live.rush = center(i);
    scrollTo({ top: r.top + center(i) * r.max, behavior });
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
      if (live.explore || e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.closest("a, button, input, textarea"))) return;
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
    <div ref={track} className="ride" data-stop={id} style={{ height: `${stops.length * SCROLL}svh` }}>
      {/* A click or tap on the open view makes the marble hop. */}
      <div className="ride-view" onPointerDown={(e) => { if (!live.explore && !(e.target as Element).closest("a, button, .ride-card")) live.hop = performance.now(); }}>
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
            {stop > 0 && stop < stops.length - 1 && (
              <div className="board-top" aria-hidden>
                <span>
                  Level {stop} of {stops.length - 2}
                </span>
                <span className="board-pips">
                  {Array.from({ length: stops.length - 2 }, (_, i) => (
                    <i key={i} data-on={i < stop} />
                  ))}
                </span>
              </div>
            )}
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
                      <Count n={s.n} unit={s.unit} flaps />
                    </span>
                    <span className="ride-label">{s.label}</span>
                  </li>
                ))}
              </ul>
            )}
            {c.marks && (
              <ul className="board-marks" aria-hidden>
                {c.marks.map(([name, src]) => (
                  <li key={name} title={name} style={{ backgroundImage: `url(${src})` }} />
                ))}
              </ul>
            )}
            {c.facts && (
              <dl className="board-facts">
                {c.facts.map((f, i) => (
                  <div key={f.label} style={{ "--i": i } as CSSProperties}>
                    <dt>{f.label}</dt>
                    <dd>{f.n === undefined ? f.v : <Count n={f.n} wait={500 + i * 120} />}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="ride-actions">
              {stop === 0 && (
                <button type="button" onClick={() => setAuto(true)} className="btn btn-solid cursor-pointer">
                  Press start
                </button>
              )}
              {c.actions?.map((a, i) => (
                <A key={a.href} href={a.href} className={i === 0 ? "btn btn-solid" : "btn"}>
                  {a.icon && <span className="btn-ico" data-ico={a.icon} aria-hidden />}
                  {a.label}
                </A>
              ))}
              {stop === 0 && <span className="ride-hint">or scroll</span>}
            </p>
          </div>
        </div>

        {mode === "3d" && <ExploreUI />}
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
