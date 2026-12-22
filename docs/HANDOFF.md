# Handoff

Branch `claude/vibrant-meitner-tdx0cv`, December 22, 2026.

## Where things stand

The site was redesigned after Nelson's feedback: too much text, too complicated, black and white, "AI slop". The rules now are in `DESIGN.md`. In short: one rail over still water at dusk, numbers first, few words.

- **The ride** is slower and simpler. One marble, one rail, eight stops, one object beside each stop. The sky changes color per stop. Play takes about 13 seconds per leg and slows at each stop.
- **Each stop** shows a name, one line and one or two numbers: 290,000 lines and 1 engineer for Cinch, 28 biomarkers into 1 score for MetaOrtho, 4 skills and 11+ versions in 30 days for the agent systems, 3 agent jobs and 1 human for Glacwell, 15 outside services.
- **Removed from the ride:** sending requests, the load test, the counter, breaking a gate, sound, the command menu, the wall of screens, the numbered stops. The checkpoint commit `d5a87bd` is the last version that had them.
- **Detail pages** (`/cinch`, `/metaortho`, `/agents`) lead with three big numbers, then the product, then a grid of numbers. The long prose and the stack tables are still there, inside a closed "in full" section.
- **Color:** ink blue and warm paper, with one accent per page that matches its stop. No pure black or white.

## Where the code is

- `lib/ride.ts`: the rail, the stops and each stop's three sky colors.
- `components/ride/Scene.tsx`: sky, water, rail, marble, the object beside each stop, the camera.
- `components/ride/Ride.tsx`: the cards (`cards`), the count-up, play, keys (Space, arrows, 1 to 8), stop links.
- `components/Teardown.tsx`: `Hero`, `Figures`, `More` for the detail pages.
- `app/globals.css`: tokens at the top, the ride's styles, then the detail pages.

## Checked

- `tsc --noEmit` and a production build pass.
- Every stop viewed at 1440x900 and 375x812 in the app's browser. No sideways scroll on the ride or on `/cinch` at 375. No console errors from the current build.

## Not done

- Not checked on a real phone. Frame rate was not measured for the new scene. It draws far less than the old one, which held 60 on this Mac.
- The numbers are engineering numbers, because those are what the repositories can prove. Numbers about outcomes (people using Cinch, hours saved at Office Hours, revenue) would be stronger leads. They are not in the repo. Add them to `cards` in `Ride.tsx` and the `figures` on each page when Nelson supplies them.
- `/text` (the fallback for reduced motion and no WebGL) has the new colors but still the old amount of text.
- No third-party 3D service is used. The scene is three.js in the browser.

## Run it

```
npm install
npm run dev
```

Do not run a plain `next build` while the dev server is up. Use `NEXT_DIST_DIR=.next-prod npx next build`, which writes to its own folder.
