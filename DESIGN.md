# Design

**One rail over still water at dusk.** The home page is a single calm 3D scene. A marble rolls along one rail, slows at each thing I have built, and the sky changes color as it arrives. Each stop shows a name, one line and one or two numbers. Nothing else competes with them.

## Color
No pure black and no pure white. The ground is ink blue (`--bg`), text is warm paper (`--text`), and secondary text is tinted from the ground (`--mute`, `--dim`), never gray.

Each stop has its own sky: the color overhead, the color at the horizon and one accent. They are set once in `stops` in `lib/ride.ts` and mirrored for the overlay in `.ride[data-stop]` in `app/globals.css`. Change both together. A detail page takes the accent of its stop through `--accent` on `<main>`: apricot for Cinch, aqua for MetaOrtho, periwinkle for Agents.

Accent color is for numbers and the current stop. Buttons are paper on ink.

## Type
Geist for everything. Numbers are the largest thing on any screen: `ride-num` on the ride, `fig-num` on pages, both with tabular figures and tracking no tighter than -0.04em. Titles are small next to them. Geist Mono only for real code identifiers and the run log on `/agents`.

## Space
A 4px unit and a short scale, `--sp-1` to `--sp-12` in `app/globals.css`. Controls stay inside the safe area on phones.

## Parts
- **The ride** (`components/ride`, rail in `lib/ride.ts`): one gentle curve, eight stops. The sky, the water's reflection and the marble's reflection all come from one `sky()` shader function, so they always agree.
- **One object per stop:** a Cinch screen, the MetaOrtho site, four spheres for the agent crew, a block of ice for Glacwell, fifteen hoops for the fifteen outside services, one gate for King & Company. On a tall screen they move in over the rail and shrink (`Beside`).
- **Card** (`cards` in `Ride.tsx`): name, one line, at most two numbers, at most two buttons. It fades out between stops and the numbers count up on arrival.
- **Rail of dots:** one per stop, with the current stop named. Play rides the whole line and slows at each stop.
- **Figures** (`Figures` in `components/Teardown.tsx`): a number and one short line. Detail pages lead with three, then a grid of the rest.
- **More** (`More`): the long reasoning, closed until someone opens it. Prose goes here, not on the page.
- **System map** (`components/SystemMap.tsx`, on `/cinch`): every step must match what the code does.
- **Text version** (`/text`): the same content as rows. Shown when WebGL is missing or reduced motion is on.

## Rules
- Numbers first. If a number does not show scale, speed, cost or safety, leave it out.
- Few words. A stop gets one line. A paragraph belongs inside `More`.
- Every number is counted from a repository or a production database. Recount before changing one.
- Every object stands for something real.
- No portrait. No clothing or product styling as the site's concept.
- Plain American English, no em dashes.
- Motion is slow and eased. The marble never snaps, the sky never cuts. Reduced motion gets the text version.
- No sound, no counters, no menus on the ride. If a new idea adds a control, it probably does not belong.
