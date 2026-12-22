# Handoff

Branch `claude/vibrant-meitner-tdx0cv`, December 22, 2026.

## Where things stand

The home page is still the 3D marble run, with one new idea on top: **every marble is a request**.

- **Send requests.** Click the scene, press R, or press Request. Load test (L) sends 120. They drop in a little behind the lead marble and run to the landing pad. Speed comes from height, so they slow on climbs and run on drops. The counter bottom right shows in flight and served.
- **Integrations stop (06 of 08).** 15 gates between Glacwell and King & Company, one per row of `integrations` in `lib/content.ts`. A gate and its name light when any marble passes.
- **Overlay.** Smaller titles, a mono `06 / 08` line, short rail names, a spacing scale, safe-area insets, a tidier phone header.

## Where the code is

- `lib/ride.ts`: the track. The `wired` section, `wireAt`, `wireT`, and the shift `D` that moves King & Company and the pad down the line.
- `components/ride/Scene.tsx`: `Swarm` (the requests, one instanced mesh) and `Switchboard` (gates and name plates drawn on canvas, so no font files).
- `components/ride/Ride.tsx`: the buttons, keys and counter. `load` is the ref the page and scene share.

## Checked

- `tsc --noEmit` passes. `next build` passed before the last two small edits (queue cap, queue wait).
- Ridden at 1211x908 and 375x812 in the app's browser on the Mac. No console errors from the current build.
- About 31 frames a second in the dev build with 240 marbles in flight on the Integrations stop. Not measured on a production build or on a real phone.

## Not done

- `DESIGN.md` and `PRODUCT.md` describe the older system-map site. They were left alone. They need a rewrite or the ride needs pulling back.
- The first paint is black until the 3D chunk loads. A lightweight poster would fix it.
- On King & Company the marble sits low and the counter can sit over the track.
- Ideas still open are listed at the end of "What was built from this" in `docs/inspiration.md`.

## Run it

```
npm install
npm run dev
```

Do not run `next build` while the dev server is up. Both write to `.next` and the dev server starts returning 500s.
