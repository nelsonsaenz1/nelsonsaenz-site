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

## Second pass, same day

- **First paint:** pulsing rings and a faint glow show until the 3D scene draws its first frame.
- **Counter:** the digits roll like wheels.
- **Rail:** a beam circles the stop you are on.
- **Command menu:** Cmd K, or the chip in the header. Jump to any stop or run any control. Enter runs the first match.
- **King & Company:** the camera now keeps the marble in the middle of the screen.
- **`DESIGN.md` and `PRODUCT.md`** rewritten to describe the ride.

## Not done

- No arrow-key movement inside the command menu. Tab and Enter work.
- The agent gates and the other set pieces do not react to passing marbles. Only the integration gates do.
- Frame rate is not measured on a production build or a real phone.
- Still open from the research: a curved arc of project images, sound.

## Run it

```
npm install
npm run dev
```

Do not run `next build` while the dev server is up. Both write to `.next` and the dev server starts returning 500s.
