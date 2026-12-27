# Handoff

Branch `claude/vibrant-meitner-tdx0cv`, December 22, 2026.

## Design pass, December 27, 2026

- **Overlay:** every word on the ride now sits on a solid plate, the rail label no longer animates its width, the card is smaller on phones and clears the marble at all eight stops. The page has a `main` and one `h1` at every stop.
- **Tokens:** type, spacing, motion and shadow are variables in `app/globals.css`. Geist Mono is gone (two font files). Glows, gradient sheens and the grid backdrop are gone.
- **Detail pages:** each opens with logo, three numbers and one picture (phone screens, the assessment recording, the brief run), then `{/* FIGURE */}`, then at most three sections and `More`.
- **`/text`:** rebuilt as rows. About a third of its old length.
- **Also:** 404 page, per-page titles, descriptions and share cards (`lib/meta.ts`, `public/og-*.png`), a pixel favicon, `/text` in the sitemap, `docs/design-dna.json`.
- **Contrast:** computed for every text pair in every level. Lowest text ratio 5.01, lowest border ratio 3.24.
- **To redo after the scene changes:** `public/og.png` is a screenshot of the start stop, and the `effects_3d` block in `docs/design-dna.json` describes the scene as it was on this date.

## December 27, 2026: fifteen repos pass

Branch `claude/vibrant-meitner-tdx0cv`. Four pieces of work, built in parallel and merged here. Not merged to `main`.

- **The ride is now built places.** `docs/PLAN.md` is done: a start pier, the Cinch billboard, screens and phone, a pier with 28 lamps, a Dumbo street with the bridge and 4 desks, a shop on an ice floe with 3 robots, a patch bay with 15 sockets, a gold gate, the end pier. Places fold up as the marble arrives. Code in `components/ride/places.ts`, `kit.ts`, `shaders.ts`, `layout.ts`.
- **Three figures on the detail pages** (`components/figures`): the exploded Cinch machine, the MetaOrtho scoring drawing, the hand-drawn agent diagram.
- **Design pass:** quiet overlay on solid plates, shorter detail pages, a slim `/text`, per-page share cards, `docs/design-dna.json`.
- **Trailer:** rendered from the real scene through `?capture=1` by `scripts/trailer.mjs`.
- What came from which repo is in `docs/inspiration.md`.

**Open question for Nelson:** the MetaOrtho repo lists 27 markers on the body page and has no scoring code (the score shown there is a fixed 82). The site says 28 biomarkers. The scoring drawing shows the structure and labels its readings and weights as examples. Confirm 28 or change it.

## Where things stand

The site is now a clean vintage video game. Nelson asked for three things on December 22, 2026: logos instead of home page screenshots, each stop colored by the app it shows, and a vintage game look that stays clean. The rules are in `DESIGN.md`.

- **The look:** the 3D scene is drawn at a half, a third or a quarter of the screen and scaled up with hard pixels. The sky is flat bands with a striped sun, the water mirrors it, objects have three tones of shade. Titles, numbers and buttons are set in Geist Pixel Square (`app/fonts/geist-pixel-square.woff2`, from the `geist` package, SIL Open Font License). Corners are square and shadows are solid.
- **Colors per app:** Cinch is its icon's burgundy, tan and black. MetaOrtho is its logo's navy with blue. The agent work is Office Hours blue. King & Company is its site's navy and gold. Glacwell and Integrations have no brand, so they are ice blue and terminal green. Start and Contact are indigo, orange and gold. The detail pages carry the same colors.
- **Logos:** each of Cinch, MetaOrtho and the agent work (Office Hours) has its logo on a tile beside its stop, beside the name in its card, and on its page. The two home page screenshots are gone from `/metaortho`.
- **Next: a rebuild into real places.** `docs/PLAN.md` holds the plan: each stop becomes a place the rail goes through (billboards, Dumbo with the Manhattan skyline, giant screens, a shop on ice). It is researched and written, not built, and waits for a yes.
- **Crisp logos and play (latest):** the logos along the rail are no longer drawn in the pixel scene. They are page elements that the scene positions each frame, so they are sharp. There are 19: Cinch, MetaOrtho, Office Hours, GitHub and one per outside service along the hoops. The logo at the current stop sways, the service logos do a wave, sparks fly on arrival, rockets climb out of the water and burst at the end, stars blink, a click makes the marble hop, and the old cheat code starts a party mode. `DESIGN.md` lists them under Play.
- **Each stop** still shows a name, one line and one or two numbers, now inside a dialog box. The numbers are unchanged.
- **The ride itself** is unchanged: one marble, one rail, eight stops, Play at about 13 seconds per leg.

## Where the code is

- `lib/ride.ts`: the rail, the stops and each level's four colors.
- `components/ride/Scene.tsx`: sky, water, rail, marble, the logo objects, the camera, the pixel size.
- `components/ride/Ride.tsx`: the cards (`cards`), the count-up, play, keys (Space, arrows, 1 to 8), stop links.
- `components/Teardown.tsx`: `Hero` (with `logo`), `Figures`, `More` for the detail pages.
- `app/globals.css`: tokens and per-app page colors at the top, the ride's styles, then the detail pages.

## Checked

- `tsc --noEmit` and a production build pass.
- Every stop viewed at 1440x900 on the dev server and on the production build. Start, Cinch, MetaOrtho, Integrations and Contact viewed at 375x812, plus `/cinch` and `/text`. No sideways scroll at 375.
- After the logo and play work: every stop viewed on the dev server at 1440x900, Cinch, Integrations and Contact at 375x812, 61 frames a second on this Mac at the Cinch and Integrations stops. Party mode and fireworks seen on the production build.
- The production build logs no errors. It logs one warning from react-three-fiber about `THREE.Clock`, which is theirs.

## Not done

- Not checked on a real phone, and frame rate was not measured. The scene now draws about a ninth of the pixels it did, so it should be lighter.
- The marble hop was not caught in a screenshot. It lasts under half a second.
- Superwall, Open-Meteo and Slack have no logo file, so their tiles show the name. Apple's three services do too, because the tiles move and Apple does not allow its marks to be animated.
- King & Company has no logo on the ride. Its logo is not in the repo. The stop uses its navy and gold and keeps the gold gate. To add it, put the file in `public/logos`.
- Glacwell has no logo in the repo either. It keeps the block of ice.
- `public/metaortho/home.jpg` and `consult.jpg` are no longer used by any page. They are still in the repo.
- The numbers are engineering numbers, counted from the repositories. Nelson decided on December 22, 2026 to keep them.
- No third-party 3D service is used. The scene is three.js in the browser.

## Run it

```
npm install
npm run dev
```

Do not run a plain `next build` while the dev server is up. Use `NEXT_DIST_DIR=.next-prod npx next build`, which writes to its own folder.
