# Handoff

Branch `claude/vibrant-meitner-tdx0cv`, December 22, 2026.

## Where things stand

The site is now a clean vintage video game. Nelson asked for three things on December 22, 2026: logos instead of home page screenshots, each stop colored by the app it shows, and a vintage game look that stays clean. The rules are in `DESIGN.md`.

- **The look:** the 3D scene is drawn at a half, a third or a quarter of the screen and scaled up with hard pixels. The sky is flat bands with a striped sun, the water mirrors it, objects have three tones of shade. Titles, numbers and buttons are set in Geist Pixel Square (`app/fonts/geist-pixel-square.woff2`, from the `geist` package, SIL Open Font License). Corners are square and shadows are solid.
- **Colors per app:** Cinch is its icon's burgundy, tan and black. MetaOrtho is its logo's navy with blue. The agent work is Office Hours blue. King & Company is its site's navy and gold. Glacwell and Integrations have no brand, so they are ice blue and terminal green. Start and Contact are indigo, orange and gold. The detail pages carry the same colors.
- **Logos:** the Cinch stop is the app icon built as a 3D tile. The MetaOrtho stop is its monogram, extruded from `public/logos/metaortho-navy.svg`. Both logos also sit beside the name in the card and at the top of their pages. The Agents stop is the Office Hours logo on a tile, and the logo also marks the Office Hours section of `/agents`. The two home page screenshots are gone from `/metaortho`.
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
- The production build logs no errors. It logs one warning from react-three-fiber about `THREE.Clock`, which is theirs.

## Not done

- Not checked on a real phone, and frame rate was not measured. The scene now draws about a ninth of the pixels it did, so it should be lighter.
- King & Company has no logo on the ride. Its logo is not in the repo. The stop uses its navy and gold and keeps the gold gate. To add it, put the file in `public/logos`.
- Glacwell has no logo in the repo either. It keeps the block of ice.
- `public/metaortho/home.jpg` and `consult.jpg` are no longer used by any page. They are still in the repo.
- `/text` has the new look but still the old amount of text.
- The numbers are engineering numbers, counted from the repositories. Nelson decided on December 22, 2026 to keep them.
- No third-party 3D service is used. The scene is three.js in the browser.

## Run it

```
npm install
npm run dev
```

Do not run a plain `next build` while the dev server is up. Use `NEXT_DIST_DIR=.next-prod npx next build`, which writes to its own folder.
