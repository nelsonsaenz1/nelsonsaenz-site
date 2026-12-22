# Design

**A clean old video game.** The home page is one 3D scene drawn the way an old console would draw it: a small picture scaled up with hard square pixels, a sky in flat bands, three tones of shade. A marble rolls along one rail and slows at each thing I have built. Each stop is a level in the colors of the app it shows, with a name, one line and one or two numbers. Nothing else competes with them.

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
Square corners everywhere. Shadows are solid and offset, never blurred (`--drop`). A button is a block with a solid shadow, and pressing it pushes it into the shadow. No blur, no glass, no soft glow.

## The picture
- The canvas is drawn at 1/2, 1/3 or 1/4 size and scaled up by that whole number with `image-rendering: pixelated`, so every pixel is a clean square (`Scene` picks the size).
- The sky, the water and the marble all use one `sky()` shader function, so they agree. Bands are flat with a thin dithered seam. Colors are blended the way the eye reads them (`blend()`), or the light color swamps the dark one.
- Objects use three tones of light (`toon`) from a lamp that rides with the camera.

## Places
- Every stop is a place the rail goes through, and every place stands for something true about the work (`components/ride/world.ts`). Cinch is a billboard, two monitors of code and a phone. MetaOrtho is a pier with 28 lamps. The agent work is a street in Dumbo with the office at the end of it and the Manhattan Bridge behind. Glacwell is a shop on an ice floe with three robots. Integrations is fifteen hoops, each plugged in by a cable. King & Company is a finish gate. Contact is the end of the line. Manhattan stands on the horizon the whole way.
- A place is plain boxes joined into one mesh per kind, colored per corner (`components/ride/kit.ts`). No models are downloaded.
- A place uses its level's four colors, plus cream, ink and one warm white for lit windows and lamps. No new hues.
- A stop owns the stretch ahead of it. The marble rests at a stop with the place in front, then rides through it. The card and the sky change to the next stop about seven tenths of the way along (`REACH` in `lib/ride.ts`).
- Far things fade into the band of sky behind them, not into one flat color (`hazed` in `components/ride/state.ts`). The next place shows as an outline and nothing more.
- Where the rail goes through something, there is a doorway wide and tall enough for the camera (`DOOR` in `world.ts`). The camera never passes through a wall.

## Logos
- The world is in big pixels. Logos are not. Each sign is a normal page element, and the scene lays it flat on its board every frame with one matrix, in true perspective (`components/ride/signs.ts`, `Signs` in `Places.tsx`). So a logo is exact at any size and any angle.
- A sign is a page element, so the world cannot cover it. `Signs` checks the line from the camera to the sign against every large box, and the sign waits until it is clear. Where the marble passes in front of a sign, a hole is cut in the sign layer.
- A logo is the real mark, shown still and as its owner draws it. It is not tinted, tilted on its own, or animated. Cinch, MetaOrtho and Office Hours come from `public/cinch` and `public/logos`. The service logos in `public/logos/si` come from Simple Icons 16.41.0 (CC0). The marks belong to their owners.
- Six services show their name in type: Superwall, Open-Meteo and Slack have no icon in that set, and Apple's three are named because Apple's rules do not allow its badge or icons to be altered, angled or animated. The App Store is called the App Store, never with Apple's name in front. The phone at the Cinch stop is a plain slab with no maker's details, which is what those rules ask of a drawn device.
- King & Company and Glacwell have no logo file in the repo, so their signs are set in type.

## Play
Small things that move, each with one job. None of them adds a control. Nothing loops faster than once a second.
- The code on the two monitors moves up one line a second.
- The 28 lamps on the pier come on one by one when the marble arrives, and the dial on the board counts them.
- A train crosses the bridge, then the bridge is empty for a while.
- Glacwell's three robots take turns, five seconds each: one looks out from the roof, one climbs to the sign, one carries a crate.
- Fifteen cables plug into fifteen hoops, one after another. A puff of sparks as the marble goes through each hoop.
- A click or tap on open sky makes the marble hop.
- One-pixel stars blink, and every few seconds one falls.
- At the last stop a rocket climbs out of the water every couple of seconds, leaves a trail and bursts. Nowhere else.
- The marble rests on top of two rails. The rails lean into each turn. Its shadow stays on the rails when it hops.
- The old cheat code (up up down down left right left right B A) starts party mode for 14 seconds. The console says so.

## Parts
- **The ride** (`components/ride`, rail in `lib/ride.ts`): one gentle curve 480 long, steep at the start and nearly level at the end, eight stops.
- **The scene** is split by job: `Scene.tsx` (sky, water, rail, marble, camera, pixel size), `Places.tsx` (the places, what moves in them, the signs, the fireworks), `world.ts` (where everything stands), `kit.ts` (boxes), `signs.ts` (what each sign says), `state.ts` (what they share).
- **Phone:** a tall screen gets a wider lens, a closer camera, and boards that stand nearer the rail and smaller (`boards(tall)`).
- **Slow devices:** if the frame rate stays under 40, the picture is drawn with bigger pixels, and the choice is remembered (`Pace` in `Scene.tsx`).
- **Dialog box** (`cards` in `Ride.tsx`): a solid panel with a light border. Logo and name, one line, at most two numbers, at most two buttons. It fades out between stops and the numbers count up on arrival like a score.
- **Rail of squares:** one per stop, with the current stop named. Play rides the whole line and slows at each stop.
- **Figures** (`Figures` in `components/Teardown.tsx`): a number and one short line. Detail pages lead with the app's logo and three numbers, then a grid of the rest.
- **More** (`More`): the long reasoning, closed until someone opens it. Prose goes here, not on the page.
- **System map** (`components/SystemMap.tsx`, on `/cinch`): every step must match what the code does.
- **Text version** (`/text`): the same content as rows. Shown when WebGL is missing or reduced motion is on.

## Rules
- Clean first, retro second. No scanlines, no noise, no fake CRT curve, no joke copy. The game look comes from pixels, bands, type and solid shadows only.
- Numbers first. If a number does not show scale, speed, cost or safety, leave it out.
- Few words. A stop gets one line. A paragraph belongs inside `More`.
- Every number is counted from a repository or a production database. Recount before changing one.
- A logo is the real mark from `public/logos` or `public/cinch`. Do not draw a stand-in for a company's logo.
- No home page screenshots. Product screens only where the product itself is the subject, like the phone screens on `/cinch`.
- Every place and every object in it stands for something real. Three beats a place at most.
- No portrait. No clothing or product styling as the site's concept.
- Plain American English, no em dashes.
- The marble never snaps. Small interface motion moves in steps. Reduced motion gets the text version.
- No sound, no counters, no menus on the ride. Fun is welcome if it needs no instructions and no new control.
- One thing moves at a time. Logos never move on their own.
