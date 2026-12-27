# Design

**A clean old video game.** The home page is one 3D scene drawn the way an old console would draw it: a small picture scaled up with hard square pixels, a sky in flat bands, three tones of shade. A marble rolls along one rail and slows at each thing I have built. Each stop is a level in the colors of the app it shows, with a name, one line and one or two numbers. Nothing else competes with them.

## Direction
- **Product:** one engineer's production systems, shown as the levels of a game you ride through.
- **Character:** pixel-exact, calm, numeric.
- **World:** a night sea under a banded sunset, one rail, one marble, and each stop in the colors of the app it shows.
- **Moments:** the marble arriving at a stop while its number counts up, and a request traced across the Cinch system map. Everything else stays quiet.
- **Signature:** a cream marble on a rail over flat-banded water in big square pixels, with real logos kept sharp on cream tiles.

Swap the name and it stops making sense: the levels are Cinch's burgundy, MetaOrtho's navy and Office Hours blue, and every number is counted from those repositories.

## Tokens
Every color, size, space and duration is a variable at the top of `app/globals.css`. `docs/design-dna.json` holds the same system as measured from screenshots, with contrast ratios, and is written to be reused on other sites. Change both together.

- **Text:** three roles. `--text` for sentences, `--mute` for secondary, `--dim` for labels and waiting states. All pass 4.5:1 on `--bg`, `--panel` and `--raise` in every level (lowest is 5.01).
- **Accent:** one per screen, for numbers, the main button and the focus ring.
- **Type sizes:** `--fs-xs` 12, `--fs-sm` 14, `--fs-md` 17 (body), `--fs-lg` 20, `--fs-xl` (titles), `--fs-2xl` (page title), `--fs-num` and `--fs-num-lg`. No other sizes.
- **Space:** `--sp-1` to `--sp-16` on a 4px unit, `--section` between sections. Gaps inside a group are smaller than gaps between groups.
- **Motion:** one curve, `--ease`. Hover answers in `--t-fast` (150ms) with color or fill. Panels use `--t` (240ms). A press moves in two hard steps (`--press`). Nothing animates width, height, top or left.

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
Geist Pixel Square for titles, numbers, buttons, labels and code. It is the Geist family drawn on a grid, so it matches the body face. Geist for sentences. Two families, two font files. Pixel type is never tracked tighter than 0, and labels and buttons are uppercase. Numbers are the largest thing on any screen: `ride-num` on the ride, `fig-num` on pages.

## Shape
Square corners everywhere. Shadows are solid and offset, never blurred (`--drop`). A button is a block with a solid shadow, and pressing it pushes it into the shadow. No blur, no glass, no soft glow.

## The picture
- World: a harbor at the edge of a city, built from boxes. Time: the sun low on the water, with each stop in its own colors. Hero shot: the marble on the Dumbo street, with the bridge and the sun between the buildings (`?cam=hero`).
- The canvas is drawn at 1/2, 1/3 or 1/4 size and scaled up by that whole number with `image-rendering: pixelated`, so every pixel is a clean square (`Scene` picks the size).
- The sky, the water and the marble all use one `sky()` shader function, so they agree. Bands are flat with a thin dithered seam. Colors are blended the way the eye reads them (`blend()`), or the light color swamps the dark one.
- One sun, in one place, for the whole ride. Objects take three tones of light from it, and the shaded side takes the sky's color, never black. Fog goes to the horizon color in steps.
- The water is four waves added together, with hard crests, a path of glints under the sun, and rings of foam where a post or a floe meets it.
- One number drives everything: how far the marble is along the rail (`rig.p` in `Scene.tsx`). The camera, the colors, the pop-ups and the lamps are all worked out from it, so scrolling back plays the ride backwards exactly. The clock (`rig.t`) only moves small things that loop.
- Each place is one mesh made of boxes with a color per corner (`Kit` in `components/ride/kit.ts`, the places in `places.ts`, one shader in `shaders.ts`). Things that repeat, like sleepers, are instanced. No models, no textures, no words in the 3D picture. A frame is about 15 draw calls and 30,000 triangles.
- A place folds up from its base as the marble comes near, with a small overshoot, a piece at a time, and folds down again once the marble is well past. Pieces only turn on their hinge. They never fade or grow.
- A sign's face resolves from big flat blocks to the full picture over the last stretch before its stop.
- The marble and the camera move smoothly. Everything small (lamp flicker, robots, the train, flags, birds' wings) moves 12 times a second.
- The camera is behind the marble, low and to one side, looking a little ahead. It is worked out from the marble's place alone, so it is dead still while the marble rests. Legs are short and fast, rests are long (`pace()` in `lib/ride.ts`, the camera notes in `layout.ts`).
- The picture stops drawing when it is off the screen or the tab is hidden.

## Logos
- The world is in big pixels. Logos are not. Each logo is a normal page element on a cream tile with a dark edge, and the scene maps it onto a signboard in the world every frame, corner for corner (`components/ride/stickers.ts`, `Stickers` in `Scene.tsx`). So a logo is always exact, at any size, and it folds up with its sign.
- A logo is the real mark. Cinch, MetaOrtho and Office Hours come from `public/cinch` and `public/logos`. The service logos in `public/logos/si` come from Simple Icons 16.41.0 (CC0). The marks belong to their owners. Three services have no icon in that set (Superwall, Open-Meteo, Slack), so their tiles show the name in type. Apple's three do too: the tiles move, and Apple does not allow its marks to be animated.
- Tiles are one ink on cream.

## Play
Small things that move, each with one job. None of them adds a control.
- Each place has exactly one lit thing: the billboard lamps, the pier lamps, the loading door, the shop window, the rack lights, the gate's lantern, the lamp at the end.
- A sign throws a few sparks as the marble arrives. A cable throws a small puff when it snaps in.
- Slow life in the distance: a train on the bridge, a ferry, birds, chimney smoke, boats that bob, flags.
- A click or tap on open sky makes the marble hop.
- One-pixel stars blink, and every few seconds one falls.
- At the last stop a rocket climbs out of the water every couple of seconds, leaves a trail and bursts. Nowhere else.
- The marble rests on top of two rails. The rails are a shade under its white, the frame under them is darker, and its shadow stays on the rails when it hops.
- The old cheat code (up up down down left right left right B A) starts party mode for 14 seconds. The console says so.

## Parts
- **The ride** (`components/ride`, rail in `lib/ride.ts`): one gentle curve, eight stops. The rail runs straight and level through each stop.
- **One place per stop,** and the rail goes through it:
  - Start: a pier with two lamps.
  - Cinch: a billboard with the logo, two tall screens of code the rail passes under, and a phone the marble rolls through.
  - MetaOrtho: a pier with 28 lamps, one per biomarker, that light one by one as the marble passes, and a dial beside the logo that fills with them. One score.
  - Agent systems: a Dumbo street. Brick warehouses, the Manhattan Bridge and the skyline behind, and at the end an office floor with 4 desks, one per skill in production. The Office Hours logo is on the roof.
  - Glacwell: a shop on an ice floe, with 3 robots for the three jobs agents do.
  - Integrations: a patch bay over the water. 15 sockets, one per outside service, each with its logo. A cable snaps into each as the marble goes through.
  - King & Company: one gold gate, like the end of a level.
  - Contact: the pier where the line ends, a buffer stop, a lamp, and the GitHub logo.
- **Looking and filming:** `?hud=0` hides the words, `?cam=hero` starts on the Dumbo street, `?logos=0` hides the logo tiles. `?capture=1` stops the picture drawing by itself: `window.__seek(p, t)` draws exactly one frame for progress `p` (0 to 1) and returns a promise, and `window.__ready` says when to start. The same `p` always gives the same frame.
- **The overlay is quiet.** The scene is the one bright thing on the home page. Every word over it (name, links, card, rail) sits on a solid plate of `--ink`, the level's darkest color, so it reads the same over the sun, the sky and the water. The level's accent appears only on the numbers, the main button and the current square.
- **Dialog box** (`cards` in `Ride.tsx`): a solid panel with a light border, low and left, clear of the marble. Logo and name, one line, at most two numbers, at most two buttons. It fades out between stops and the numbers count up on arrival like a score.
- **Rail of squares:** one per stop on one plate, with the current stop named. Play rides the whole line and slows at each stop.
- **Detail pages** (`Hero` in `components/Teardown.tsx`): the logo and name, one line, three numbers and one picture side by side. Then a marked spot for a figure (`{/* FIGURE */}`), at most three short sections, and the long reasoning in `More`.
- **Figures** (`Figures`): a number and one short line. Four at most below the hero.
- **More** (`More`): the long reasoning, closed until someone opens it. Prose goes here, not on the page.
- **System map** (`components/SystemMap.tsx`, on `/cinch`): every step must match what the code does.
- **Text version** (`/text`, `components/Plain.tsx`): one line per project, the integrations by name, experience, resume and contact. Shown when WebGL is missing or reduced motion is on. It stays short: the depth is on the detail pages.
- **Trailer:** `public/trailer.mp4` is the ride as one 28 second shot with no cuts, filmed from the real scene by `scripts/trailer.mjs` (the beat sheet is at the top of that file). It is the one picture on `/text` and the video in link previews. `trailer-loop.mp4` is a short cut of it and `trailer-poster.jpg` its still.
- **Share cards and icon:** `public/og*.png` are 1200x630 screenshots of the pages themselves. The home card is the Dumbo street (`node scripts/trailer.mjs --og public/og.png`). The icon (`lib/mark.tsx`) is the initials on a pixel grid in the start level's gold on indigo.

## Rules
- Clean first, retro second. No scanlines, no noise, no fake CRT curve, no joke copy. The game look comes from pixels, bands, type and solid shadows only.
- Numbers first. If a number does not show scale, speed, cost or safety, leave it out.
- Few words. A stop gets one line. A paragraph belongs inside `More`.
- Every number is counted from a repository or a production database. Recount before changing one.
- A logo is the real mark from `public/logos` or `public/cinch`. Do not draw a stand-in for a company's logo.
- No home page screenshots. Product screens only where the product itself is the subject, like the phone screens on `/cinch`.
- Every object stands for something real.
- No portrait. No clothing or product styling as the site's concept.
- Plain American English, no em dashes, no exclamation marks. A button names its action and object in two to four words.
- No blinking or pulsing on things that are not live. No glow, no blur, no gradient sheen on panels.
- The marble never snaps. Small interface motion moves in steps. Reduced motion gets the text version.
- No sound, no counters, no menus on the ride. Fun is welcome if it needs no instructions and no new control.
- One thing dances at a time. Everything else stays calm.
