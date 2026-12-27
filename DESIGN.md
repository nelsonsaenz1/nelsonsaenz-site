# Design

**A sharp, detailed model railway in a video game's colors.** The home page is one 3D scene drawn at the screen's full sharpness. The places are built the way real ones are, down to window sills, cornices, fire escapes and the stones of an arch, and the light casts real shadows. The colors, the flat three-tone light and the pixel type keep it a game. A marble rolls along one rail and slows at each thing I have built. Each stop is a level in the colors of the app it shows, with a name, one line and one or two numbers. Nothing else competes with them.

## Color
Each level takes its colors from the app it is about, not from a house palette.

| Level | From | Colors |
| --- | --- | --- |
| Start, Contact | mine | night indigo, sunset orange, gold |
| Cinch | its app icon | burgundy, tan, black, cream |
| MetaOrtho | its logo | navy, blue, cream |
| Agent systems | Office Hours, where they run | deep blue, bright blue |
| Glacwell | no brand of its own | ice blue on navy |
| Integrations | no brand of its own | terminal green |
| King & Company | its site | navy and gold |

A level has four colors, set once in `stops` in `lib/ride.ts`: overhead (`top`), horizon, water (`deep`) and one accent for numbers. The overlay repeats three of them in `.ride[data-stop]` in `app/globals.css` as `--tint`, `--glow` and `--hue`. Change both together.

A detail page is the same level as a page. `data-app` on `<main>` sets the whole page's ground, ink, accent and `--brand` (see the `html:has(main[data-app=...])` rules). The strip of four bands at the top of each page is that level's sky.

No pure black and no pure white. Secondary text is tinted from the ground, never gray.

## Type
Geist Pixel Square for titles, numbers, buttons and labels. It is the Geist family drawn on a grid, so it matches the body face. Geist for sentences. Pixel type is never tracked tighter than 0, and labels and buttons are uppercase. Numbers are the largest thing on any screen: `ride-num` on the ride, `fig-num` on pages.

## Shape
Square corners everywhere. Shadows are solid and offset, never blurred (`--drop`). A button is a block with a solid shadow, and pressing it pushes it into the shadow. No blur, no glass, no soft glow. One exception: the Office Hours sign over the office door is a lit sign, so its board and lettering glow.

## The picture
- The canvas is drawn at the screen's own sharpness, up to two drawn pixels for each page pixel, with smoothed edges. Nothing is scaled up. Nelson asked for this on December 22, 2026: "way less chunky".
- The sky, the water and the marble all use one `sky()` shader function, so they agree. The sky is a smooth blend from horizon to overhead. Colors are blended the way the eye reads them (`blend()`), or the light color swamps the dark one.
- Objects use three tones of light (`TONES`) from a lamp that rides with the camera, and that lamp casts shadows (`Marble` in `Scene.tsx`). The shadows are what give depth: a window sits back in its wall, a cornice puts a line under itself, a fire escape draws itself on the brick.
- Every box says what it is made of: brick, stone, cobbles, planks, ice, glass or plain (`kit.ts`). The surface shader draws the courses, joints and cracks from where the point is in the world, so a wall's bricks line up across every box in it (`surfaced` in `state.ts`). A thin dark line runs along the edges of a box. All of it fades out before it gets finer than a pixel, so far walls do not shimmer.

## Places
- Every stop is a place the rail goes through, and every place stands for something true about the work (`components/ride/world.ts`). Cinch is a desk with two screens of code, then 29 tall slabs of code, one for every 10,000 lines, then a stone gate marked App Store with a phone standing on it. MetaOrtho is a pier with 28 lamps. The agent work is a street in Dumbo with the office at the end of it and the Manhattan Bridge behind. Glacwell is a shop on an ice floe with three robots. Integrations is fifteen hoops, each plugged in by a cable. King & Company is a finish gate. Contact is the end of the line. A city stands round the whole ride.
- A place is boxes, tens of thousands of them, joined into two meshes per place (`components/ride/kit.ts`). A box can tilt, which is how arch stones, braces, stairs, awnings and pitched roofs are made. No models are downloaded.
- Build things the way the real thing is built. A window is glass, a sill, a lintel, a frame and sash bars (`pane`). A building front is a stone ground floor with shop windows, roll-up doors and front doors, brick piers, floors of windows, a cornice with its row of small blocks, and sometimes a fire escape (`facade`). A roof has a parapet, a stair house, vents and a water tank (`rooftop`). An arch is a ring of stones with a keystone on two piers of blocks (`archring`). Reuse these before writing a new one.
- Brick, steel, timber and ice are tints of the level's colors, mixed with `mix()`.
- A place uses its level's four colors, plus cream, ink and one warm white for lit windows and lamps. No new hues.
- A stop owns the stretch ahead of it. The marble rests at a stop with the place in front, then rides through it. The card and the sky change to the next stop about seven tenths of the way along (`REACH` in `lib/ride.ts`).
- Far things fade into the band of sky behind them, not into one flat color (`hazed` in `components/ride/state.ts`). The next place shows as an outline and nothing more.
- Where the rail goes through something, there is a doorway wide and tall enough for the camera. The camera never passes through a wall, and nothing stands close enough to the rail to fill the view.
- **The city** (`components/ride/towers.ts`, drawn by `City.tsx`): a downtown on an island past the end of the rail, a bank of towers along each shore, and at the waterline a rank of old slabs that lean and sink. It is one mesh of plain boxes. A shader draws the floors and windows, so a tower costs almost nothing. It has no colors of its own and takes each level's. One wide avenue is left open on the line from the end of the rail to the sun. The idea is the drowned shoreline of a dreamed city. The towers are our own shapes, not a copy of any film's.
- **Speed.** The marble has a top speed under the wheel (`TOP` in `Scene.tsx`), so a hard flick cannot throw it past a stop. A stop takes a little under two screens of scrolling (`SCROLL` in `Ride.tsx`). A jump from a dot, a key or a link is let through at any speed. Slow and backward still work the same.

## Logos
- Each sign is a normal page element, and the scene lays it flat on its board every frame with one matrix, in true perspective (`components/ride/signs.ts`, `Signs` in `Places.tsx`). So a logo is exact at any size and any angle.
- A page element cannot be half covered by a wall or thinned by mist. So every sign's face is also painted on its board in the world, from the page element itself (`signart.ts`). That copy is what shows on a far board, a part-covered board, and every board in Explore. `Signs` checks the line from the camera to the sign against every large box, and lays the page element over the top only when the board is near and wholly clear. Where the marble passes in front of a sign, a hole is cut in the sign layer.
- A logo is the real mark, shown still, whole, and in its owner's own colors. It is not tinted, tilted on its own, or animated. Where a mark is dark and the ground is dark, it sits on a pale tile; the mark itself is not recolored. Cinch, MetaOrtho and Office Hours come from `public/cinch` and `public/logos`. The service logos in `public/logos/color` come from the `logos` set by Gil Barbara (CC0) and Simple Icons (Rakuten), and from the makers' own sites for Superwall, Awin, Datafeedr and Open-Meteo. King & Company's is from its own site. `lib/logos.ts` maps each service and each employer to its file, and the ride, the cards and the pages all read it. The marks belong to their owners.
- Every service shows its logo. The affiliate hoop carries three on one plate. Apple's mark is on two hoops, so each has a line of small type under it saying which service it is. Apple's logo and the App Store icon are used at Nelson's request. Apple's rules restrict that; he was told and chose on December 27, 2026 to keep them. The "Download on the App Store" badge is still not used anywhere. The phone at the Cinch stop is a plain slab with no maker's details.
- Glacwell had no logo, so one was drawn for this site: an iceberg in four blues and the name in a thin line. It is the only logo here that is not its owner's own file.
- The Office Hours sign is a dark board lit from inside, in a frame of bulbs. The mark keeps its own color and shape. Only the board and the lettering glow.
- The picture at `public/banner.jpg` (Nelson's LinkedIn cover) hangs on a billboard between the pier and the Dumbo street. Without the file there is no billboard (`next.config.ts` checks, `BANNER` in `signs.ts`).

## Play
Small things that move, each with one job. None of them adds a control. Nothing loops faster than once a second.
- The code on the two monitors moves up one line a second.
- The 28 lamps on the pier come on one by one when the marble arrives, and the dial on the board counts them.
- A train crosses the bridge, then the bridge is empty for a while.
- Glacwell's three robots take turns, five seconds each: one looks out from a balcony under the office window, one rides a hoist up the ad board, one carries a crate.
- Thirty things cross the world on their own paths: boats and ferries in the harbor, trains, an airship and birds. A boat has a wake and a reflection.
- Explore lets a visitor leave the rail and fly round the city, pick one of sixteen places to be flown to, or take a tour of about a minute and a half. The sky wears the colors of the nearest stop. Back to the ride puts everything where it was.
- The page opens looking up at the skyline and tilts down to the marble. Once, and not under reduced motion.
- About one city window in fourteen comes on or goes off, each on a slow clock of its own.
- On the Cinch, MetaOrtho and Agents pages the place from the ride stands as a model that turns by itself and can be dragged. Pins tie its parts to numbers already on the page. Picking one turns the model to it.
- Fifteen cables plug into fifteen hoops, one after another. A puff of sparks as the marble goes through each hoop.
- A click or tap on open sky makes the marble hop.
- Small stars blink, and every few seconds one falls.
- At the last stop a rocket climbs out of the water every couple of seconds, leaves a trail and bursts. Nowhere else.
- The marble rests on top of two rails. The rails lean into each turn. Its shadow stays on the rails when it hops.
- The old cheat code (up up down down left right left right B A) starts party mode for 14 seconds. The console says so.

## Parts
- **The ride** (`components/ride`, rail in `lib/ride.ts`): one gentle curve 480 long, steep at the start and nearly level at the end, eight stops.
- **The scene** is split by job: `Scene.tsx` (sky, water, rail, marble, camera, light, sharpness), `Places.tsx` (the places, what moves in them, the signs, the fireworks), `world.ts` (where everything stands), `kit.ts` (boxes and what they are made of), `signs.ts` (what each sign says), `state.ts` (what they share).
- **Phone:** a tall screen gets a wider lens, a closer camera, and boards that stand nearer the rail and smaller (`boards(tall)`).
- **Slow devices:** if the frame rate stays under 40, the picture gets lighter in two steps and the choice is remembered: first fewer pixels and a smaller shadow map, then no shadows (`Pace` in `Scene.tsx`).
- **Scoreboard** (`cards` in `Ride.tsx`): the card at each stop. A strip across the top says which level this is. Then logo and name, one line, at most two big numbers with every digit in its own flap cell, a table of at most four smaller facts, and at most two buttons. A fact is a count, or one word where a count would be false. Every one is stated on a detail page or in `lib/content.ts`. The board follows the marble, not the page: it stays up most of the way to the next stop and is down only while the level changes.
- **Rail of squares:** one per stop, with the current stop named. Play rides the whole line and slows at each stop.
- **Figures** (`Figures` in `components/Teardown.tsx`): a number and one short line. Detail pages lead with the app's logo and three numbers, then a grid of the rest.
- **More** (`More`): the long reasoning, closed until someone opens it. Prose goes here, not on the page.
- **System map** (`components/SystemMap.tsx`, on `/cinch`): every step must match what the code does.
- **Text version** (`/text`): the same content as rows. Shown when WebGL is missing or reduced motion is on.

## Rules
- Detail first, and clean. No big pixels, no scanlines, no noise, no fake CRT curve, no joke copy. The game look comes from the level colors, the flat light, the pixel type and solid shadows.
- Depth comes from real things: a recess, an overhang, a shadow. Do not paint depth on.
- Numbers first. If a number does not show scale, speed, cost or safety, leave it out.
- Few words. A stop gets one line. A paragraph belongs inside `More`.
- Every number is counted from a repository or a production database. Recount before changing one.
- A logo is the real mark from `public/logos` or `public/cinch`, in full color. Do not draw a stand-in for a company's logo, and do not set a name in type where a logo exists.
- No home page screenshots. Product screens only where the product itself is the subject, like the phone screens on `/cinch`.
- Every place and every object in it stands for something real. Three beats a place at most.
- No portrait. No clothing or product styling as the site's concept.
- Plain American English, no em dashes.
- The marble never snaps. Small interface motion moves in steps. Reduced motion gets the text version.
- No sound, no counters, no menus on the ride. Fun is welcome if it needs no instructions and no new control.
- One thing moves at a time. Logos never move on their own.
