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

## Third pass, same day

- **Command menu:** up and down arrows move the selection, Enter runs it.
- **Beats:** every set piece now reacts to a passing marble. The four agent gates swell and flare, the phone's ring brightens, the Glacwell funnel spins up, and the landing pad pulses when a request is served. The list of beats is `beatT` in `lib/ride.ts`.
- **Sound:** off by default. The Sound chip or M turns it on. Each beat plays one short note, and each gate has its own pitch, so a load test plays a run of notes. Made in the browser, no audio files.
- **Screen wall:** seven real screens from Cinch and MetaOrtho stand in an arc behind the landing pad (`Wall` in `Scene.tsx`).

## Fourth pass, same day

- **Phone layout** fixed at 375 and 320 wide. The header is the name and Resume, and no row runs off screen.
- **Gate detail:** on the Integrations stop the card names the gate the lead marble is passing and says what that integration does, from `integrations` in `lib/content.ts`.
- **Links to stops:** the address follows the ride (`/#agents`, `/#integrations`), and opening such a link starts on that stop.
- **Hold to stream:** holding Request sends a steady stream until released.
- **Share image:** `public/og.png` now shows the ride. It was still the old system map.

## Not done

- **Frame rate is still not measured.** The app's preview pane was in the background and capped at 1 to 3 frames a second, so numbers from it mean nothing. Open the site in a normal browser window, run a load test on the Integrations stop, and check there and on a real phone.
- Sound was switched on and gave no errors, but nobody has listened to it. The notes and volume may need tuning.
- Phone layout was rechecked at 375 and 320 wide in the preview pane, every stop: nothing runs off screen and no title or button row wraps, except the four contact buttons, which are two rows of two at 320. Not checked on a real phone.

## Run it

```
npm install
npm run dev
```

Do not run `next build` while the dev server is up. Both write to `.next` and the dev server starts returning 500s.
