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

## Parts
- **The ride** (`components/ride`, rail in `lib/ride.ts`): one gentle curve, eight stops.
- **One object per stop:** the Cinch icon as a tile with three discs, the MetaOrtho monogram cut from its own SVG, the Office Hours logo on a tile for the agent work, a block of ice for Glacwell, fifteen hoops for the fifteen outside services, one gold gate for King & Company. Logos, not screenshots. On a tall screen they move in over the rail and shrink (`Beside`).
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
- Every object stands for something real.
- No portrait. No clothing or product styling as the site's concept.
- Plain American English, no em dashes.
- The marble never snaps. Small interface motion moves in steps. Reduced motion gets the text version.
- No sound, no counters, no menus on the ride. If a new idea adds a control, it probably does not belong.
