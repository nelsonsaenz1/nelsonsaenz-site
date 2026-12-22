"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import Swatch, { WeaveDefs } from "./Swatch";
import { closet, dress, fieldsFor, inkOn, photoTheme, type Outfit, type Theme } from "@/lib/engine/closet";
import { hexToOklch } from "@/lib/engine/oklch";

/** What Nelson has on in the photo. The trousers are out of frame. */
const IN_THE_PHOTO = ["navy-suit", "white-shirt", "blue-tie"];

type Worn = { pinned: string; rank: number; outfit: Outfit; tried: number };

/** Outlives the component, so the page and the rack still agree after a visit to a case study. */
let lastWorn: Worn | null = null;

const tones = Object.fromEntries(closet.map((p) => [p.id, hexToOklch(inkOn(p.hex))!.L > 0.5 ? "light" : "dark"] as const));

function wear(theme: Theme, update: () => void) {
  const apply = () => {
    for (const [name, value] of Object.entries(theme)) document.documentElement.style.setProperty(name, value);
    flushSync(update);
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still && "startViewTransition" in document) document.startViewTransition(apply);
  else apply();
}

/** Ten swatches. Pin one and Cinch's color scoring dresses the page around it. */
export default function Rack() {
  const [worn, setWorn] = useState<Worn | null>(() => lastWorn);
  const first = useRef<HTMLButtonElement>(null);

  const pin = (id: string) => {
    const outfits = dress(id);
    // Pressing the pinned piece again walks to the next-best outfit.
    const rank = worn?.pinned === id ? (worn.rank + 1) % Math.min(outfits.length, 5) : 0;
    const outfit = outfits[rank]!;
    lastWorn = { pinned: id, rank, outfit, tried: outfits.length };
    wear(fieldsFor(id, outfit), () => setWorn(lastWorn));
  };

  const reset = () => {
    lastWorn = null;
    wear(photoTheme, () => setWorn(null));
    first.current?.focus({ preventScroll: true });
  };

  const wornIds = worn ? Object.values(worn.outfit.pieces).map((p) => p.id) : IN_THE_PHOTO;
  const pieces = worn && Object.values(worn.outfit.pieces).map((p, i) => (i ? p.name.toLowerCase() : p.name));

  return (
    <section aria-labelledby="rack-title" className="field field-page relative">
      <WeaveDefs />
      <div className="wrap grid gap-x-10 gap-y-7 xl:gap-x-12 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start lg:py-9">
        <div className="min-h-[7.75rem] lg:min-h-[9.5rem]">
          <h2 id="rack-title" className="sr-only">
            Change what this page is wearing
          </h2>
          <div aria-live="polite" className="t-small">
            {worn && pieces ? (
              <>
                <p className="font-semibold">
                  {pieces.slice(0, -1).join(", ")} and {pieces.at(-1)}.
                </p>
                <p className="mt-1.5">
                  {worn.outfit.reason} {worn.rank === 0 ? "Best" : `Number ${worn.rank + 1}`} of {worn.tried} outfits.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold">This page is wearing what I have on in the photo.</p>
                <p className="mt-1.5">Pick a piece and the color scoring from Cinch, my app, will dress it in something else.</p>
              </>
            )}
          </div>
          {worn && (
            <button type="button" onClick={reset} className="link t-small -my-1 cursor-pointer py-2">
              Back to the photo
            </button>
          )}
        </div>
        <div role="group" aria-label="Ten pieces" className="grid grid-cols-5 gap-x-3 gap-y-6 pt-2 sm:gap-x-5 lg:grid-cols-10 lg:gap-x-3 xl:gap-x-4">
          {closet.map((p, i) => (
            <button
              key={p.id}
              ref={i === 0 ? first : undefined}
              type="button"
              className="swatch"
              aria-pressed={worn?.pinned === p.id}
              data-worn={wornIds.includes(p.id)}
              onClick={() => pin(p.id)}
            >
              <span className="swatch-cloth">
                <Swatch hex={p.hex} weave={p.weave} tone={tones[p.id]!} />
              </span>
              <span className="swatch-name">{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
