# Handoff

Branch `claude/ride-places`, December 22, 2026. Pull request 11 is open from it against `main` and is not merged: https://github.com/nelsonsaenz1/nelsonsaenz-site/pull/11

## Where things stand

Three rounds on this branch, all on December 22, 2026. The newest is first.

**Third, Cinch, the scoreboards, the speed and the city.** Nelson rode the second round and said the Cinch stop was terrible ("my view just hits every screen, what even is it"), that the cards should stay up longer and be "a cool scoreboard" with more facts, that the top speed should come down, and that he wants a whole city to explore, "like the city from Inception at the very end". He also said it is much better overall. So:

- **Cinch is rebuilt.** The gates of monitors the camera flew into are gone. Now it is a floor on piles: a desk with two screens of code, a chair, a lamp and a mug; then a corridor of 29 tall slabs of code, one for every 10,000 lines; then a stone gate with lit shop windows, marked App Store in plain type, with the phone standing on top of it as a sign tower. Nothing is close enough to the rail to fill the view.
- **The cards are scoreboards.** A strip says "Level 3 of 6" with pips. The big numbers stand in flap cells. Under them is a table of up to four more facts, each one already stated on a detail page: 63 database tables, 534 database tests, 123 migrations, 21 edge functions for Cinch, and so on. The old numbers are all kept.
- **The ride is slower under the wheel.** A stop now takes 2.1 screens of scrolling, up from 1.3, and the marble has a top speed of 12 units a second, so a hard flick takes about 6 seconds a stop. The board follows the marble and stays up for most of the way. Dots, number keys and arrow keys still jump straight there.
- **There is a city.** The flat cut-out skyline is gone. `towers.ts` builds about 1,400 towers in three parts: a downtown island past the end of the rail, a bank along each shore, and a rank of leaning, sinking slabs at the waterline. The sun sets down a wide avenue at the last stop. It is our own geometry.
- **Next.** Nelson asked for a team of agents to keep building for hours in the same direction. The plan is to split `world.ts` into one file per place so agents can work without overwriting each other, then run them in rounds.

Before that, two rounds:

**First, the places.** Each stop on the ride became a place the rail goes through, with the logos on signs in that world (`docs/PLAN.md`).

**Then, the detail.** Nelson rode it and said it was too chunky, that the Office Hours and Glacwell doorways had no detail, that the buildings were bad, and that he wanted "100 times more detail and more depth". He liked how the marble rolls and the speed. So:

- **The picture is sharp now.** It is drawn at the screen's own sharpness with smoothed edges. The big pixels are gone. The sky is a smooth blend, the stars are small points, the water has low ripples.
- **Real shadows.** The lamp that rides with the camera casts them, so windows sit back in their walls and every overhang puts a line under itself.
- **Surfaces.** Each box says what it is made of, and a shader draws brick courses, stone blocks, cobbles, planks, cracked ice and window glass on it.
- **Dumbo is rebuilt.** Six warehouses on the street and six taller ones behind. Each has a stone ground floor with shop windows under striped awnings, roll-up doors and front doors, brick piers, windows with sills, lintels, frames and sash bars, a cornice, some with fire escapes, and a roof with a parapet, a stair house, vents and a water tank. The street has cobbles, stone sidewalks and curbs, lamps, a hydrant, bins, a bench, planters, crates, a painted crossing and strings of bulbs. The river wall has a row of arches.
- **The office door is a real arch.** A ring of 17 stones with a keystone on two piers of blocks, corner stones up the building, two tall windows of small panes, a cornice, and a flag. Over the arch is the Office Hours sign: a dark board lit from inside, in a frame of bulbs, with a lantern on a bracket to each side. Inside: a board floor, iron columns under timber beams, tall windows, hanging lamps, ducts, four desks with two screens each, chairs, shelves of books, a sofa, a rack of machines and two plants. The way out is a second arch.
- **Glacwell is rebuilt.** A timber shop with a pitched roof under snow, icicles along the eaves and under the sign, an arch of cut ice blocks front and back, a chimney, a lookout deck, a gable window, one lit window for the one human in charge, shelves of parcels inside, lanterns, strings of bulbs, a pallet of crates, a sled, a rope along the edge of the ice, and icebergs made of stacked slabs. The robots have faces, wheels, arms and a chest panel.
- **The other stops came up too.** The monitors and phone have cases, lips, buttons, vents, stands and cables, and the phone's tiles have shapes on them. The pier is planks on beams on braced piles with cleats, crates and barrels, and its lamps are lanterns with a rope from post to post. The billboards have molded frames, braces and a painter's walkway. The King & Company gate has laced legs on stone feet and two lines of pennants. The end pier has a braced buffer stop, a rope round the end and a bench. The bridge has trussed railings, open steel towers and hangers. The skyline has setbacks, masts and windows in rows.
- **The banner.** Nelson's LinkedIn cover picture, the blue Office Hours one, is at `public/banner.jpg` and hangs on a billboard between the pier and the Dumbo street. LinkedIn serves it at 984 by 246, so it is a little soft up close. Swap the file for a bigger one and it sharpens. Remove the file and the billboard goes.
- **Riding slowly and backward** works as before: scroll a little, or scroll up. Nothing snaps. The roll, the speed and the camera were not changed.

## Where the code is

- `lib/ride.ts`: the rail, the stops, each level's four colors, `along`, `bank`, `REACH`.
- `components/ride/towers.ts`, `City.tsx`: the city and the shader that draws its windows.
- `components/ride/world.ts`: every place, and where each sign stands. The top half is the parts (`pane`, `opening`, `facade`, `escape`, `rooftop`, `tank`, `building`, `slab`, `archwall`, `archring`, `marquee`, `board`, `deck`, `lantern`, `streetlamp`, `bulbs`, `rod`, `drum`). The bottom half is the places. Start here to move or change anything.
- `components/ride/kit.ts`: `Build`, which turns boxes into one mesh, and the patches boxes are placed on (`frame`, `sub`, `tilt`, `ramp`). Each box carries its color, what it is made of, and its size, which the edge lines need.
- `components/ride/state.ts`: the sky formula, the haze, and `surfaced`, the shader that draws brick, stone, cobbles, planks, ice and glass.
- `components/ride/Places.tsx`: draws the places, runs the lamps, cables, train, robots and fireworks, and lays the signs.
- `components/ride/Scene.tsx`: sky, water, rail, marble, camera, the light and its shadows, and how sharp the picture is.
- `components/ride/signs.ts`, `Ride.tsx`: what each sign says, the cards, play, keys, stop links.
- `app/globals.css`: tokens, the ride's styles (signs under `.sign`), then the detail pages.

## Checked

- Third round: `tsc --noEmit` and a production build pass. The home page is 110 kB, 221 kB first load. Every stop viewed at 1440x900 on the dev server, stops 0, 1, 4 and 7 again on the production build with no console errors, and stops 1, 3, 5 and 7 at 375x812 with no sideways scroll. A dot jump reaches its stop in under 3 seconds. A flick across two stops takes about 12. `docs/screens` 01, 02, 10 and the new 14 are from this round. 03 to 06, 09, 11 and 12 still show the old cards and the old skyline.
- Second round: `tsc --noEmit` and a production build passed.
- Every stop viewed at 1440x900 on the dev server and again on the production build, and the office interior, the street approach and the Glacwell door ridden through. Stops 1 to 4 viewed at 375x812. No sideways scroll at 375. No console errors on the production build.
- 60 frames a second at the Dumbo and Glacwell stops on this Mac, at 1440x900 and at 375x812, with two drawn pixels per page pixel.
- Scrolling back by small amounts moves the marble back and it stays where it is put.
- `docs/screens`: 01 to 06 and 10 to 12 are the ride at 1440x900 on the production build, 09 is the Cinch stop at 375x812. 07 and 08 are the detail pages, which did not change.

## Not done

- Not seen on a real phone, in Safari or in Firefox. This picture is much heavier than the last one: full sharpness, a shadow pass, and many more boxes. A phone is where that will show first. If it is slow, `Pace` steps the picture down by itself, but nobody has watched it do so on a real device.
- The Dumbo building is a loft of the right kind, not Nelson's real one. A street name or a photo would fix that.
- King & Company and Glacwell are set in type. Their logo files are not in the repo. Put them in `public/logos` and change the sign in `signs.ts`.
- The interface type is still Geist Pixel Square. Nelson's "less chunky" was about the picture. If he means the type too, that is a change in `app/globals.css` and `DESIGN.md`.
- The light rides with the camera, so shadows turn slowly as the rail turns. A fixed sun would hold them still but leave some stops looking at unlit walls.
- The marble hop, party mode, a click on a sign and reduced motion were not re-tested after this rebuild.
- Once during development, with hot reload, a few stray squares floated in the sky at the first two stops. They did not come back after a fresh load. Watch for them.
- `public/og.png` still shows the old start screen.
- Nothing was downloaded and nothing was spent.

## Run it

```
npm install
npm run dev
```

Do not run a plain `next build` while the dev server is up. Use `NEXT_DIST_DIR=.next-prod npx next build`, which writes to its own folder.
