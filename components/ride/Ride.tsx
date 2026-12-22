"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { A } from "@/components/Link";
import { integrations, links, type JobStage } from "@/lib/content";
import { curve, OUTAGE, span, stopAt, stops, WIRES, wireT, type Load, type StopId } from "@/lib/ride";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

/** Short names for the rail, where eight stops share one line. */
const RAIL: Record<StopId, string> = { intro: "Start", cinch: "Cinch", metaortho: "MetaOrtho", agents: "Agents", glacwell: "Glacwell", wired: "Integrations", kc: "King & Co", end: "Contact" };
/** The part of the address that names a stop, like #integrations. */
const slug = (id: StopId) => RAIL[id].toLowerCase().replace(/[^a-z]+/g, "-");
const BURST = 120;

/** Digits that roll like a counter wheel. The interval below moves each wheel by hand. */
function Odo({ n, id }: { n: number; id: string }) {
  return (
    <span className="odo" data-odo={id}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="odo-d">
          <span>{"0\n1\n2\n3\n4\n5\n6\n7\n8\n9"}</span>
        </span>
      ))}
    </span>
  );
}
const roll = (root: HTMLElement | null, id: string, value: number) => {
  const wheels = root?.querySelectorAll<HTMLElement>(`[data-odo="${id}"] > .odo-d > span`);
  if (!wheels) return;
  const text = String(Math.min(value, 10 ** wheels.length - 1)).padStart(wheels.length, "0");
  wheels.forEach((w, i) => { w.style.translate = `0 -${text[i]}lh`; });
};

type Card = { title: string; line: string; fact?: string; actions?: { label: string; href: string }[] };

function cards(stage: JobStage): Record<StopId, Card> {
  return {
    intro: { title: "Nelson Saenz", line: "I build systems end to end. Every marble is a request. Follow one through all of them." },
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
      actions: [{ label: "How they work", href: "/agents" }],
    },
    glacwell: { title: "Glacwell", line: "An online store operated by AI agents.", fact: "Research, ads and daily operations." },
    wired: { title: "Integrations", line: "15 outside services wired into what I run.", fact: "Each gate is a real one. Send a request and watch them light." },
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
  const pov = useRef(false);
  const hud = useRef<HTMLSpanElement>(null);
  const load = useRef<Load>({ queue: 0, flying: 0, served: 0, retried: 0, down: new Float32Array(WIRES) });
  const meter = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const [find, setFind] = useState("");
  const [sel, setSel] = useState(0);
  const [sound, setSound] = useState(false);
  const audio = useRef<{ ctx: AudioContext; last: number } | null>(null);
  /* What the visitor sent themselves, apart from the background traffic. */
  const sent = useRef(0);
  const tally = useRef<HTMLParagraphElement>(null);
  const gateHit = useRef(0);
  const stopNow = useRef(0);
  const send = (n = 1) => {
    const room = Math.max(0, 240 - load.current.queue);
    sent.current += Math.min(n, room);
    load.current.queue += Math.min(n, room);
  };
  /* Holding the Request button sends a steady stream. */
  const stream = useRef<{ wait?: ReturnType<typeof setTimeout>; run?: ReturnType<typeof setInterval> }>({});
  const hold = () => {
    release();
    stream.current.wait = setTimeout(() => {
      stream.current.run = setInterval(() => send(), 90);
    }, 280);
  };
  const release = () => {
    clearTimeout(stream.current.wait);
    clearInterval(stream.current.run);
  };
  const [gate, setGate] = useState(-1);
  const [out, setOut] = useState(-1);
  const gateNow = useRef(-1);
  /* Take one integration down for a few seconds. Requests that reach it wait, then go through. */
  const breakGate = (which?: number) => {
    const g = which ?? (gateNow.current >= 0 ? gateNow.current : Math.floor(WIRES / 2));
    gateHit.current = performance.now();
    load.current.down[g] = OUTAGE;
    /* Make sure there is traffic to see it. These are not counted as sent by the visitor. */
    if (load.current.flying + load.current.queue < 30) load.current.queue += 40;
  };
  const linked = useRef(false);
  const [chase, setChase] = useState(false);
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
      if (hud.current) hud.current.textContent = `${String(Math.round(t * 100)).padStart(3, "0")}%  ALT ${(curve.getPoint(t).y + 8).toFixed(1)} m`;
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
      scrollBy(0, ((el.offsetHeight - innerHeight) / 60000) * dt);
      if (progress.current >= 0.999) return setAuto(false);
      riding.current = requestAnimationFrame(tick);
    };
    riding.current = requestAnimationFrame(tick);
    const stopRide = () => setAuto(false);
    const events = ["wheel", "touchstart", "mousedown"] as const;
    events.forEach((e) => addEventListener(e, stopRide, { passive: true }));
    return () => {
      cancelAnimationFrame(riding.current);
      events.forEach((e) => removeEventListener(e, stopRide));
    };
  }, [auto]);

  useEffect(() => {
    pov.current = chase;
  }, [chase]);

  /* Sound is off until asked for. Each beat is one short note, and each gate has its own pitch. */
  useEffect(() => {
    if (!sound) {
      load.current.onBeat = undefined;
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audio.current ??= { ctx: new Ctx(), last: 0 };
    void audio.current.ctx.resume();
    const scale = [0, 2, 4, 7, 9];
    load.current.onBeat = (i) => {
      const a = audio.current;
      if (!a || a.ctx.currentTime - a.last < 0.035) return;
      a.last = a.ctx.currentTime;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 220 * 2 ** ((scale[i % 5]! + 12 * Math.floor((i % 15) / 5)) / 12);
      gain.gain.setValueAtTime(0.0001, a.last);
      gain.gain.exponentialRampToValueAtTime(0.07, a.last + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, a.last + 0.32);
      osc.connect(gain).connect(a.ctx.destination);
      osc.start(a.last);
      osc.stop(a.last + 0.34);
    };
    return () => {
      load.current.onBeat = undefined;
    };
  }, [sound]);

  /* The request counter is written straight to the page, a few times a second. */
  useEffect(() => {
    if (mode !== "3d") return;
    const id = setInterval(() => {
      const { flying, queue, served } = load.current;
      roll(meter.current, "fly", flying + queue);
      roll(meter.current, "done", served);
      /* On the integrations stop, name the gate the lead marble is closest to. */
      const t = progress.current;
      let near = -1;
      if (t >= span.wired[0] && t <= span.wired[1]) {
        near = 0;
        for (let g = 1; g < wireT.length; g++) if (Math.abs(wireT[g]! - t) < Math.abs(wireT[near]! - t)) near = g;
      }
      gateNow.current = near;
      setGate(near);
      roll(meter.current, "retry", load.current.retried);
      if (tally.current) {
        const yours = sent.current;
        tally.current.textContent = `${served.toLocaleString("en-US")} ${served === 1 ? "request has" : "requests have"} landed here this visit. ${yours === 0 ? "None were yours yet. Press R." : `You sent ${yours.toLocaleString("en-US")}.`}`;
      }
      setOut(load.current.down.findIndex((d) => d > 0));
    }, 120);
    return () => clearInterval(id);
  }, [mode]);

  /* A little traffic of its own, so every stop is alive before anyone clicks. */
  useEffect(() => {
    if (mode !== "3d") return;
    load.current.breakGate = (g) => breakGate(g);
    const id = setInterval(() => {
      if (!document.hidden && load.current.queue + load.current.flying < 10) load.current.queue++;
    }, 1300);
    return () => clearInterval(id);
  }, [mode]);

  /* A link like /#integrations opens on that stop, and the address follows the ride. */
  useEffect(() => {
    if (mode !== "3d") return;
    /* The browser would otherwise put the page back where it was last time, over the top of the jump. */
    if (location.hash) history.scrollRestoration = "manual";
    const jump = () => {
      const want = stops.findIndex((s) => `#${slug(s.id)}` === location.hash);
      const el = track.current;
      if (want <= 0 || !el) return;
      const [from, to] = span[stops[want]!.id];
      const t = want === stops.length - 1 ? 1 : from + (to - from) * 0.45;
      scrollTo({ top: el.offsetTop + t * (el.offsetHeight - innerHeight), behavior: "instant" });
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
  useEffect(() => release, []);

  /* Keys: C switches camera, Space starts and stops the ride. */
  useEffect(() => {
    if (mode !== "3d") return;
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFind("");
        setSel(0);
        if (menu.current?.open) menu.current.close();
        else menu.current?.showModal();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("a, button, input, textarea, dialog")) return;
      if (e.key === "c" || e.key === "C") setChase((c) => !c);
      if (e.key === "m" || e.key === "M") setSound((v) => !v);
      if (e.key === "b" || e.key === "B") breakGate();
      /* 1 to 8 jump to a stop. Left and right step between stops. */
      if (/^[1-8]$/.test(e.key)) goTo(Number(e.key) - 1);
      if (e.key === "ArrowRight") goTo(Math.min(stops.length - 1, stopNow.current + 1));
      if (e.key === "ArrowLeft") goTo(Math.max(0, stopNow.current - 1));
      if (e.key === "r" || e.key === "R") send();
      if (e.key === "l" || e.key === "L") send(BURST);
      if (e.key === " ") {
        e.preventDefault();
        setAuto((a) => !a);
      }
    };
    addEventListener("keydown", key);
    console.info("%cNelson Saenz%c\nOne curve, and every marble is a request. R sends one, L runs a load test, C switches camera, M turns sound on, B breaks a gate, Space rides, 1 to 8 and the arrows change stop, Cmd K jumps.\nSource: https://github.com/nelsonsaenz1/nelsonsaenz-site", "font: 600 20px system-ui", "font: 13px system-ui");
    return () => removeEventListener("keydown", key);
  }, [mode]);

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
  stopNow.current = stop;

  /* Everything the menu can do: jump to a stop, or press one of the controls. */
  const commands: { label: string; hint: string; run: () => void }[] = [
    ...stops.map((s, i) => ({ label: RAIL[s.id], hint: `Stop ${i + 1}`, run: () => goTo(i) })),
    { label: "Send a request", hint: "R", run: () => send() },
    { label: "Run a load test", hint: "L", run: () => send(BURST) },
    { label: chase ? "Wide camera" : "Chase camera", hint: "C", run: () => setChase((c) => !c) },
    { label: auto ? "Stop the ride" : "Ride it", hint: "Space", run: () => setAuto((a) => !a) },
    { label: sound ? "Sound off" : "Sound on", hint: "M", run: () => setSound((v) => !v) },
    {
      label: "Break a gate",
      hint: "B",
      run: () => {
        if (id !== "wired") goTo(stops.findIndex((s) => s.id === "wired"));
        breakGate();
      },
    },
    { label: "Text version", hint: "Page", run: () => location.assign("/text") },
    { label: "Resume", hint: "PDF", run: () => window.open(links.resume, "_blank", "noopener") },
  ];
  const shown = commands.filter((c) => c.label.toLowerCase().includes(find.trim().toLowerCase()));
  const pick = (run: () => void) => {
    menu.current?.close();
    run();
  };

  return (
    <div ref={track} className="ride" style={{ height: "1250svh" }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0" aria-hidden onClick={() => { if (performance.now() - gateHit.current > 80) send(); }}>
          {mode === "3d" && <Scene progress={progress} pov={pov} lite={lite} load={load} onReady={() => setReady(true)} />}
        </div>
        <div className="ride-poster" data-ready={ready} aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="ride-scrim" aria-hidden />

        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-[var(--gutter)] pt-5">
          <button type="button" onClick={() => goTo(0)} className="cursor-pointer whitespace-nowrap text-[1.0625rem] font-semibold tracking-[-0.02em]">
            Nelson Saenz
          </button>
          <nav aria-label="Main" className="flex items-center gap-2">
            <button type="button" onClick={() => setChase((c) => !c)} aria-pressed={chase} className="ride-chip cursor-pointer max-sm:hidden">
              {chase ? "Wide cam" : "Chase cam"}
            </button>
            <button type="button" onClick={() => { setFind(""); setSel(0); menu.current?.showModal(); }} className="ride-chip cursor-pointer max-sm:hidden" aria-label="Open the command menu">
              <kbd className="font-mono text-[0.8125rem]">⌘K</kbd>
            </button>
            <A href="/text" className="ride-chip max-sm:hidden">
              Text version
            </A>
            <A href={links.resume} className="ride-chip">
              Resume
            </A>
          </nav>
        </header>

        <section key={id} className="ride-card" aria-live="polite">
          <p className="ride-eyebrow" style={{ "--c": stops[stop]!.color } as React.CSSProperties}>
            {String(stop + 1).padStart(2, "0")} / {String(stops.length).padStart(2, "0")}
          </p>
          {id === "intro" ? <h1 className="ride-title">{card.title}</h1> : <h2 className="ride-title">{card.title}</h2>}
          <p className="ride-line">{card.line}</p>
          {id === "wired" && out >= 0 ? (
            <p className="ride-fact ride-gate ride-out" key="out">
              <span className="code">DOWN</span> <strong>{integrations[out]![0]}.</strong> Requests wait in line and retry with the same ID, the way Cinch&rsquo;s commands do. None lost, none doubled.
            </p>
          ) : id === "wired" && gate >= 0 ? (
            <p className="ride-fact ride-gate" key={gate}>
              <span className="code">{String(gate + 1).padStart(2, "0")}</span> <strong>{integrations[gate]![0]}.</strong> {integrations[gate]![1]}.
            </p>
          ) : id === "end" ? (
            <p className="ride-fact" ref={tally} />
          ) : (
            card.fact && <p className="ride-fact">{card.fact}</p>
          )}
          {id === "wired" && (
            <p className="mt-5">
              <button type="button" onClick={() => breakGate()} disabled={out >= 0} className="btn cursor-pointer" title="Take this integration down for a few seconds (B)">
                {out >= 0 ? "Recovering" : "Break this gate"}
              </button>
            </p>
          )}
          {id === "intro" && (
            <p className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setAuto(true)} className="btn btn-solid cursor-pointer">
                <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
                  <path d="M4.5 2.6v10.8L13 8z" />
                </svg>
                Ride it
              </button>
              <button type="button" onClick={() => send()} className="btn cursor-pointer">
                Send a request
              </button>
              <span className="mute t-small max-sm:hidden">or scroll</span>
            </p>
          )}
          {card.actions && (
            <p className="ride-actions mt-6 flex flex-wrap gap-2.5">
              {card.actions.map((a, i) => (
                <A key={a.href} href={a.href} className={i === 0 ? "btn btn-solid" : "btn"}>
                  {a.label}
                </A>
              ))}
            </p>
          )}
        </section>

        <div className="ride-dock">
          <p className="ride-hud" aria-hidden>
            <span ref={meter}>
              <Odo n={3} id="fly" /> in flight{"  "}
              <Odo n={4} id="done" /> served{"  "}
              <Odo n={3} id="retry" /> retried
            </span>
            {"\n"}
            <span ref={hud} />
          </p>
          <p className="flex gap-2">
            <button type="button" onClick={() => send()} onPointerDown={hold} onPointerUp={release} onPointerLeave={release} onPointerCancel={release} onContextMenu={(e) => e.preventDefault()} className="ride-chip cursor-pointer select-none touch-manipulation" title="Send one request (R). Hold to stream.">
              Request
            </button>
            <button type="button" onClick={() => send(BURST)} className="ride-chip cursor-pointer" title={`Send ${BURST} requests (L)`}>
              Load test
            </button>
            <button type="button" onClick={() => setSound((v) => !v)} aria-pressed={sound} className="ride-chip cursor-pointer" title="Sound (M)">
              {sound ? "Sound on" : "Sound off"}
            </button>
          </p>
        </div>

        <dialog
          ref={menu}
          className="ride-menu"
          aria-label="Command menu"
          onClick={(e) => { if (e.target === e.currentTarget) menu.current?.close(); }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            setSel((n) => (shown.length ? (n + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length : 0));
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const hit = shown[Math.min(sel, shown.length - 1)];
              if (hit) pick(hit.run);
            }}
          >
            <input value={find} onChange={(e) => { setFind(e.target.value); setSel(0); }} placeholder="Jump to a stop or run a command" aria-label="Search commands" autoFocus />
          </form>
          <ul>
            {shown.map((c, i) => (
              <li key={c.label}>
                <button type="button" data-on={i === Math.min(sel, shown.length - 1)} onMouseEnter={() => setSel(i)} onClick={() => pick(c.run)} ref={(b) => { if (b && i === sel) b.scrollIntoView({ block: "nearest" }); }}>
                  <span>{c.label}</span>
                  <span className="ride-menu-hint">{c.hint}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="ride-menu-none">Nothing matches.</li>}
          </ul>
        </dialog>

        <nav aria-label="Stops on the ride" className="ride-rail">
          <span className="ride-rail-line" aria-hidden>
            <span ref={bar} />
          </span>
          <ol className="flex justify-between">
            {stops.map((s, i) => (
              <li key={s.id}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === stop ? "step" : undefined} className="ride-dot" style={{ "--c": s.color } as React.CSSProperties}>
                  <span className="max-lg:sr-only">{RAIL[s.id]}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  );
}
