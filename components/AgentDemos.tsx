"use client";

import { useEffect, useRef, useState } from "react";

/** One step of a run, in the order it happens. */
const RUN: [kind: string, name: string, what: string][] = [
  ["Input", "Raw client brief", "Pasted in as it arrived."],
  ["Context", "Versioned context files", "What the team knows, kept in files with a history."],
  ["Skill", "Sourcing method", "Where to look and how, written down once."],
  ["Skill", "Screening standards", "What makes someone a fit."],
  ["Guardrail", "MNPI compliance", "Rules on material non-public information, written into the skills."],
  ["Pipeline", "Project documents", "Drafted from the brief by a document pipeline."],
  ["Browser", "Platform-ready project", "Entered on the platform by browser automation."],
];

/** A brief going through the system, one step at a time. It shows the order, not a recording. */
export function BriefRun() {
  const [at, setAt] = useState(-1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (at >= RUN.length) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setAt((n) => n + 1), at < 0 ? 150 : 650);
    return () => clearTimeout(id);
  }, [playing, at]);

  const done = at >= RUN.length;
  return (
    <div className="zone !p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
        <p className="run-kind">
          Run · {at < 0 ? "ready" : done ? `${RUN.length} of ${RUN.length} done` : `step ${Math.min(at + 1, RUN.length)} of ${RUN.length}`}
        </p>
        <button
          type="button"
          className="btn btn-solid cursor-pointer !min-h-9 !px-4 !text-[0.875rem]"
          disabled={playing}
          onClick={() => {
            setAt(-1);
            setPlaying(true);
          }}
        >
          {playing ? "Running" : at < 0 ? "Run a brief" : "Run it again"}
        </button>
      </div>
      <ol>
        {RUN.map(([kind, name, what], i) => {
          const state = i < at ? "done" : i === at && !done ? "now" : "wait";
          return (
            <li key={name} className="run-row" data-state={state}>
              <span className="run-dot" aria-hidden />
              <span className="run-kind">{kind}</span>
              <span className="font-semibold">{name}</span>
              <span className="mute run-what">{what}</span>
              <span className="sr-only">{state === "done" ? "Done" : state === "now" ? "Running" : "Waiting"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const CREW = ["Executor", "Developer", "Researcher"] as const;
type Step = { lit: string; log: string };

/** The crew. Pick an agent and watch a task get picked up, handed over, handed back and reported. */
export function Crew() {
  const [lit, setLit] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hand = (who: (typeof CREW)[number]) => {
    if (busy) return;
    const lower = who.toLowerCase();
    const steps: Step[] = [
      { lit: "Work", log: "new task in" },
      { lit: "Orchestrator", log: "orchestrator picked it up" },
      { lit: who, log: `handed to ${lower}` },
      { lit: "Orchestrator", log: `${lower} handed it back` },
      { lit: "Discord", log: "report posted to Discord" },
    ];
    setBusy(true);
    setLog([]);
    steps.forEach((s, i) => {
      timers.current.push(
        setTimeout(() => {
          setLit(s.lit);
          setLog((l) => [...l, s.log]);
        }, i * 700),
      );
    });
    timers.current.push(
      setTimeout(() => {
        setLit("");
        setBusy(false);
      }, steps.length * 700 + 500),
    );
  };

  const node = (name: string, sub: string) => (
    <div className="node" data-lit={lit === name} data-now={lit === name}>
      <p className="node-name">{name}</p>
      <p className="node-sub">{sub}</p>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
      <div className="zone">
        <div className="crew">
          {node("Work", "A task arrives")}
          <span className="crew-arrow" aria-hidden>→</span>
          {node("Orchestrator", "Picks it up, decides who")}
          <span className="crew-arrow" aria-hidden>⇄</span>
          <div className="grid gap-2">
            {CREW.map((who) => (
              <button key={who} type="button" className="node cursor-pointer text-left" data-lit={lit === who} data-now={lit === who} disabled={busy} onClick={() => hand(who)}>
                <span className="node-name block">{who}</span>
                <span className="node-sub block">Hand it a task</span>
              </button>
            ))}
          </div>
          <span className="crew-arrow" aria-hidden>→</span>
          {node("Discord", "The report reaches me")}
        </div>
      </div>
      <div className="zone" aria-live="polite">
        <p className="run-kind">Log</p>
        <ol className="mt-3 grid gap-1.5 font-mono text-[0.8125rem]">
          {log.length === 0 && <li className="mute">Pick an agent.</li>}
          {log.map((line, i) => (
            <li key={i} className="crew-line">
              <span className="mute">{String(i + 1).padStart(2, "0")}</span> {line}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
