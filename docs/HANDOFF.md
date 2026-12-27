# Handoff

Branch `claude/ride-places`, December 23, 2026. Pull request 11 is open from it against `main` and is not merged: https://github.com/nelsonsaenz1/nelsonsaenz-site/pull/11

## December 27, 2026: figures added on top of the ride-places merge

Branch `claude/vibrant-meitner-tdx0cv`, built on `main` at `8aff77f`. Not merged.

- Three figures under each page's diorama (`components/figures`): the exploded Cinch machine, the MetaOrtho scoring drawing, the hand-drawn agent diagram. One new dependency, `roughjs`, used on the server only.
- `docs/design-dna.json` and the fifteen-repo notes in `docs/inspiration.md`. The DNA file was measured before the ride-places merge, so its ride colors are out of date.
- A second ride build, a design cleanup and a trailer were made in parallel before this merge and set aside. They are at commit `feed67a`.
- Open question: the MetaOrtho repo lists 27 markers and has no scoring code. The site says 28. The drawing labels its readings and weights as examples.

## Where things stand

Five rounds on this branch, December 22 and 23, 2026, and two fixes on December 27. The newest is first.

**Real logos, December 27.** Nelson said "I want each logo to be the actual logo. Make up a logo for Glacwell. Use the King logo. Use the colored logos for each integration, speed up the ball roll a bit." Then a sweep of every stop and page.

- **Every sign is its owner's logo, in its owner's colors.** The 15 hoops show 17 logos: the affiliate hoop carries Awin, Rakuten and Datafeedr together. The two Apple hoops would look alike, so each says which it is in small type under the mark. The App Store sign has the App Store icon beside its name, and the last stop has GitHub's full mark. The files are in `public/logos/color`, and `lib/logos.ts` says which service gets which.
- **King & Company's gate carries its logo**, from kingcompanyconsulting.com (`public/logos/kingcompany.png`, and the K alone in `kingcompany-mark.png`).
- **Glacwell has a logo, drawn for this site**: an iceberg in four blues beside the name in a thin line, with the A drawn without its bar (`public/logos/glacwell.svg`, mark alone in `glacwell-mark.svg`). It is the only logo here that is not its owner's own file. Glacwell had none.
- **The ball is quicker.** Top speed is 15 units a second, up from 12. A stop takes 1.8 screens of scrolling, down from 2.1. Play takes 13 seconds a leg, down from 16.
- **The cards carry logos too.** Glacwell and King & Company had none. MetaOrtho's was a white cutout and is now its own navy mark on a pale tile. The Integrations card has a row of all 15. The App Store, GitHub and LinkedIn buttons have their icons.
- **The hoops no longer block the card.** On a wide screen every logo post now stands right of the rail in two rows. Before, a post on the left passed close enough to fill a third of the picture and cover the card.
- **The header reads over lit windows.** The name and "Text version" sit on a solid plate at every size, not only on a phone.
- **On a phone the Cinch billboard is clear of the Resume button** and of the App Store sign.
- **The other pages.** `/text` has a logo beside each of the 15 services and each of the 8 employers. `/cinch` and `/metaortho` each have a "Wired in" row of the services that product uses (14 and 4, counted from `integrations`). MetaOrtho's page logo is its own navy mark, not a tinted cutout. The Glacwell section on `/agents` has its mark.
- **Apple's logo stays.** It and the App Store icon are on two hoops, one sign, one card and three pages. Apple's trademark rules restrict how others use its logo. Nelson was told and chose on December 27 to keep it. To undo it, change those entries in `lib/logos.ts` and `signs.ts` to a name in type.
- **Cleared out.** The one-ink icons in `public/logos/si` and the two sign kinds that only they used are gone.

**The signs, December 27.** Nelson said "Fix the signs". A far sign board used to stand blank, and so did nearly every board when flying in Explore. The cause: a logo was only a page element laid over the picture, and a page element cannot be half covered or thinned by mist, so it was hidden whenever anything stood in front of any part of it. Now every sign's face is also painted on its board in the world (`components/ride/signart.ts`, and `Signs` in `Places.tsx`). The painted face is covered, lit and misted like anything else, so every board shows its logo from any distance and any side. The page element is still laid over the top when the board is near and wholly in view, because it is sharper and it carries the link, and the painted face steps back as it comes in. The painted face is made from the page element itself, so the two cannot drift apart. The Office Hours sign also moved 0.34 forward on four arms, because the arch's keystone poked through its lettering. `docs/screens/signs` has a before and an after.

**Fifth, the second agent round.** Nelson said "Run round 2". 69 agents ran, four at a time, in about three hours: for each of 23 pieces an Opus agent improved it, a Sonnet agent judged it from fresh pictures, and an Opus agent fixed what the review found. The brief was not more boxes. It was to make what is there right: the ride's own view first, wide and on a phone, then how each piece looks when a visitor flies round it. The session that directed them then looked at every stop and fixed what sat between pieces.

- **Every place, shore and district was gone over again.** The box count is nearly the same (84,000 in the places and shores, 28,300 in the city). The boxes moved to where eyes are. Cinch has a chair that reads as a chair and a phone whose top is in the frame. King & Company's lamps and windows are in the glowing mesh. The last stop's shelter stands clear of the GitHub board.
- **Explore has places to go and a tour.** A list of the eight stops and eight sights (the old bridge, the port, the new bridge, the big wheel, the coaster, the round window, the lantern, the fold). Picking one flies there in a few seconds. Tour flies one line through the best views in about a minute and a half and hands the camera back on any key, drag or touch. The sky wears the colors of the nearest stop. `PLACES` and `TOUR` at the top of `Explore.tsx` hold every position.
- **The models on the detail pages have pins.** Each pin is a number already stated on that page or on the ride's scoreboard, tied to the part of the model it counts: 63 database tables on the cabinet, 290,000 lines on the corridor of slabs, 28 biomarkers on the lamps, and so on. Picking a pin turns the model to it. On a phone a pin shows its number and gives its words when picked.
- **The opening.** The page opens looking up at the bridge, the sun and the skyline, then tilts down to the marble over about four seconds. Reduced motion skips it. At rest the first stop now looks a little higher, so the whole sun is in the frame.
- **The horizon is mist, not a line.** Far water takes the sky's own color at the horizon (`offing` in `state.ts`), so the flat dark band that lay across the first stop is gone. The sun's reflection is a lit path on the water.
- **Small things.** About one city window in fourteen comes on or goes off on a slow clock. The schooner past the last stop has pale sails, so it reads as a ship against the sun. A visitor who flies to the MetaOrtho pier finds its lamps lit and its board at 28. On a phone the GitHub board stands left of the rail, off the station house. `public/og.png` is the new opening.
- **The screenshot script** opens other pages (`--page`), starts in Explore (`--explore`), runs a step first (`--do`), and can time frames (`--dpr 2 --uncapped`). It runs at most three at once. The machine's load stayed near 6 this round, against 900 in the first.

**Fourth, the agent build.** Nelson asked for a team of Sonnet and Opus agents, directed from one session, to build far more of the world in the same direction. So `world.ts` was split into one file per piece, each piece got one owner, and 67 agents ran: for each of 22 pieces an Opus agent built it, a Sonnet agent reviewed it from fresh pictures, and an Opus agent fixed what the review found. One more built the models on the detail pages.

- **The world is about five times bigger.** About 81,000 boxes in the places and shores, up from about 11,000, and about 26,500 in the city, up from about 8,800. Every stop was rebuilt: a station at the start, the Cinch floor with a filing cabinet of 63 drawers, the MetaOrtho pier with a clinic and a gauge, the Dumbo street and office, the Glacwell shop and dock, a switchyard under the fifteen hoops, the King & Company avenue, and a last pier with a shelter and a clock.
- **Shores, harbor and sky.** Four stretches of shore beside the rail (a shipyard, a works, an ice field, a marina), boats and ferries with wakes, an airship and birds. Thirty things move on their own paths.
- **The city has districts.** Downtown, the two banks, the leaning ruins, landmarks, a container port, two bridges, and a quarter that folds up into the sky.
- **Explore.** A button on the ride lets a visitor leave the rail and fly: drag or IJKL to look, WASD to move, Q and E for down and up, Shift for faster. Back to the ride puts everything where it was.
- **Models on the detail pages.** `/cinch`, `/metaortho` and `/agents` each show their place as a model that turns by itself, right under the header. Drag turns it, ctrl and wheel or a pinch zooms, the arrow keys work, and a plain wheel still scrolls the page.
- **Reflections.** The city, the places, the rail and the boats reflect in the water in drifting bands that fade with distance. Slow devices skip the near ones.
- **Speed.** Each piece is cut into squares of ground. Near squares are drawn first, so what they cover is never shaded, and a square lost in the mist is not drawn. With the bigger world the frame rate fell to 43 to 50 at 2880 by 1800; after this it is 60 at every stop measured on this Mac.
- **What the agents could not do from their own files** and is still open: see Not done.

Before that, three rounds:

**Third, Cinch, the scoreboards, the speed and the city.** Nelson rode the second round and said the Cinch stop was terrible ("my view just hits every screen, what even is it"), that the cards should stay up longer and be "a cool scoreboard" with more facts, that the top speed should come down, and that he wants a whole city to explore, "like the city from Inception at the very end". He also said it is much better overall. So:

- **Cinch is rebuilt.** The gates of monitors the camera flew into are gone. Now it is a floor on piles: a desk with two screens of code, a chair, a lamp and a mug; then a corridor of 29 tall slabs of code, one for every 10,000 lines; then a stone gate with lit shop windows, marked App Store in plain type, with the phone standing on top of it as a sign tower. Nothing is close enough to the rail to fill the view.
- **The cards are scoreboards.** A strip says "Level 3 of 6" with pips. The big numbers stand in flap cells. Under them is a table of up to four more facts, each one already stated on a detail page: 63 database tables, 534 database tests, 123 migrations, 21 edge functions for Cinch, and so on. The old numbers are all kept.
- **The ride is slower under the wheel.** A stop now takes 2.1 screens of scrolling, up from 1.3, and the marble has a top speed of 12 units a second, so a hard flick takes about 6 seconds a stop. The board follows the marble and stays up for most of the way. Dots, number keys and arrow keys still jump straight there.
- **There is a city.** The flat cut-out skyline is gone. `towers.ts` builds about 1,400 towers in three parts: a downtown island past the end of the rail, a bank along each shore, and a rank of leaning, sinking slabs at the waterline. The sun sets down a wide avenue at the last stop. It is our own geometry.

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
- `components/ride/README.md`: the builders' guide. Which file owns what ground, the box kit, the rules, the budgets and the commands. Read it before changing a piece.
- `components/ride/places/*.ts`: one file per stop. `life/*.ts`: the four shores, the harbor and the sky. `city/*.ts`: the districts, with `city/kit.ts` and `towers.ts` joining them.
- `components/ride/world.ts`: the list of pieces, what they share, and the sign boards. `piece(name)` builds one place on its own.
- `components/ride/City.tsx`: the shader that draws the city's windows.
- `components/ride/Explore.tsx`, `explore.css`: flying off the rail. `Diorama.tsx`, `diorama.css`: the models on the detail pages.
- `scripts/shot.mjs`: pictures of any view and the checker, in a headless Chrome. `node scripts/shot.mjs --check` lists every piece's boxes and anything standing in the camera's path.
- `components/ride/kit.ts`: `Build`, which turns boxes into one mesh, and the patches boxes are placed on (`frame`, `sub`, `tilt`, `ramp`). Each box carries its color, what it is made of, and its size, which the edge lines need.
- `components/ride/state.ts`: the sky formula, the haze, and `surfaced`, the shader that draws brick, stone, cobbles, planks, ice and glass.
- `components/ride/Places.tsx`: draws the places, runs the lamps, cables, train, robots and fireworks, and lays the signs.
- `components/ride/Scene.tsx`: sky, water, rail, marble, camera, the light and its shadows, and how sharp the picture is.
- `components/ride/signs.ts`, `Ride.tsx`: what each sign says, the cards, play, keys, stop links.
- `components/ride/signart.ts`: paints a sign's face on a canvas from its page element, for the copy the world draws on the board.
- `app/globals.css`: tokens, the ride's styles (signs under `.sign`), then the detail pages.

## Checked

- Real logos, December 27: `tsc --noEmit` and a production build pass (home 123 kB, 234 kB first load). The checker finds nothing in the camera's path. Every stop viewed at 1440x900 and at 390x844, plus two points between each pair of stops, the hoops at five points along them and once in Explore. The hoops, King & Company, Glacwell, the phone Cinch stop and `/text` viewed again on the production build with no console errors. 119 frames a second at the hoops and 116 at Dumbo, headless and uncapped at 2880x1800. Hover labels on the signs were not tried.
- The signs, December 27: `tsc --noEmit` and a production build pass. The checker finds nothing in the camera's path and every piece is within its budget (Dumbo 11,549 of 12,000). Every sign was compared at twice the pixels, the page element against the painted face alone (`--painted`): Cinch and its tile, App Store, MetaOrtho and its dial at 21, the LinkedIn cover, Office Hours, Glacwell, the hoops' plates, King & Company and GitHub. The hoops were viewed from the stop before, at the stop, 8 and 30 units in, on a phone, and flying over them in Explore, on the dev server and again on the production build. No console errors on the production build. Frames in headless Chrome with its cap off, at 2880 by 1800: 110 to 116 a second at the agents street and the hoops. Not checked: a real phone, Safari, Firefox, a sign's link clicked through the painted face's hand-over.
- Fifth round: `tsc --noEmit` and a production build pass (home 123 kB, 234 kB first load). The checker finds nothing in the camera's path and every piece is within its budget. Every stop viewed at 1440x900 and at 390x844 after the agents finished. All eight sights flown to from the list and the tour sampled at 12, 38 and 66 seconds, on the dev server and again on the production build. The three models viewed wide and on a phone, with no sideways scroll, and every pin's number checked against its page or `signs.ts`. No console errors on the production build. Frames were timed in headless Chrome with its cap off, at 2880 by 1800: 117 to 146 a second at the start, Cinch, the agents street, the hoops and the last stop, 133 to 159 while flying over the city, 270 on the agents model. The app's own browser was hidden during this round, so nothing was timed on a visible screen. `docs/screens/round2` is from this round, taken on the production build.
- Fourth round: `tsc --noEmit` and a production build pass. The checker finds nothing in the camera's path. Every stop viewed at 1440x900 and at 390x844 on the dev server after the agents finished, plus three views from the air. 60 frames a second at the start, Cinch, the agents street, King & Company and the last stop at 2880 by 1800 at full sharpness on this Mac. The same five stops measured 61 on the production build with no console errors. The three models load on the production build. Explore opens and shows its controls. `docs/screens/round1` is from this round; the numbered pictures beside it are older.
- Third round: `tsc --noEmit` and a production build pass. The home page is 110 kB, 221 kB first load. Every stop viewed at 1440x900 on the dev server, stops 0, 1, 4 and 7 again on the production build with no console errors, and stops 1, 3, 5 and 7 at 375x812 with no sideways scroll. A dot jump reaches its stop in under 3 seconds. A flick across two stops takes about 12. `docs/screens` 01, 02, 10 and the new 14 are from this round. 03 to 06, 09, 11 and 12 still show the old cards and the old skyline.
- Second round: `tsc --noEmit` and a production build passed.
- Every stop viewed at 1440x900 on the dev server and again on the production build, and the office interior, the street approach and the Glacwell door ridden through. Stops 1 to 4 viewed at 375x812. No sideways scroll at 375. No console errors on the production build.
- 60 frames a second at the Dumbo and Glacwell stops on this Mac, at 1440x900 and at 375x812, with two drawn pixels per page pixel.
- Scrolling back by small amounts moves the marble back and it stays where it is put.
- `docs/screens`: 01 to 06 and 10 to 12 are the ride at 1440x900 on the production build, 09 is the Cinch stop at 375x812. 07 and 08 are the detail pages, which did not change.

## Not done

- From the second agent round, known and open:
  - A sign's painted face is not drawn in the water's reflection.
  - On a phone the sun is out of the frame at the last stop. Turning the camera to it would push the marble off the screen.
  - The cabinet of 63 drawers leaves the wide frame by 8 units past the Cinch stop and never shows on a phone. The model on `/cinch` shows it.
  - The folded quarter cannot be made out from the ride. It is for Explore.
  - From very high up the mist turns the city one tone.
  - Bridges, the port and the landmarks have no moving parts: a city district is given no movers.
  - The reviewers' notes for each piece are not in the repo.
- Explore's touch flying was driven with made-up touch events, not a finger. The models were not tried with a real two-finger pinch or in Safari.
- A tab left in the background used to be read as a slow device and stepped down to the lightest picture for good. `Pace` now ignores a hidden or unfocused page. Not watched on a real slow device.
- Not seen on a real phone, in Safari or in Firefox. This picture is much heavier than the last one: full sharpness, a shadow pass, and many more boxes. A phone is where that will show first. If it is slow, `Pace` steps the picture down by itself, but nobody has watched it do so on a real device.
- The Dumbo building is a loft of the right kind, not Nelson's real one. A street name or a photo would fix that.
- From far off, MetaOrtho's dial reads as an empty ring until the first lamp is lit.
- The interface type is still Geist Pixel Square. Nelson's "less chunky" was about the picture. If he means the type too, that is a change in `app/globals.css` and `DESIGN.md`.
- The light rides with the camera, so shadows turn slowly as the rail turns. A fixed sun would hold them still but leave some stops looking at unlit walls.
- The marble hop, party mode, a click on a sign and reduced motion were not re-tested after this rebuild.
- Once during development, with hot reload, a few stray squares floated in the sky at the first two stops. They did not come back after a fresh load. Watch for them.
- Nothing was spent. Downloaded on December 27, for the logos only: `@iconify-json/logos` 1.2.21 and `@iconify-json/simple-icons` 1.2.107 from npm (unpacked outside the repo, 14 files copied in), King & Company's logo and icon from kingcompanyconsulting.com, and one file each from superwall.com, awin.com, datafeedr.com and open-meteo.com. No new dependency.

## Run it

```
npm install
npm run dev
```

Do not run a plain `next build` while the dev server is up. Use `NEXT_DIST_DIR=.next-prod npx next build`, which writes to its own folder.
