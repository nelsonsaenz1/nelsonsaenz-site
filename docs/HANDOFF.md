# Handoff

Branch `claude/ride-places`, December 22, 2026. It starts from `main` after pull request 8 was merged. No pull request is open for it yet.

## Where things stand

The plan in `docs/PLAN.md` is built. Each stop on the ride is now a place the rail goes through, and the logos sit on signs in that world. Nelson asked for this on December 22, 2026: he liked the retro look and the fireworks, found the dancing logos too much, did not like the boxes, and wanted billboards, his office in Dumbo with Manhattan behind it, computers and a phone to ride through, and every detail checked.

- **Cinch:** a billboard with the app icon and three lamps, two monitors of moving code with a doorway the rail goes through, then a tall phone with a grid of tiles, one of them the Cinch icon. The rail goes in through the bottom of the phone.
- **MetaOrtho:** a pier with 28 lamps that come on one by one, and a board with the logo and a dial that counts them.
- **Agent systems:** a street in Dumbo. Warehouses with lit windows, a water tower, the office at the end with the Office Hours sign over the loading door. The rail goes through the office, past desks, and out over the water. The Manhattan Bridge crosses overhead with a train on it.
- **Glacwell:** a shop on an ice floe with its name over the door and three robots that take turns working.
- **Integrations:** the fifteen hoops, each with a sign post and a cable that plugs in.
- **King & Company:** a finish gate with a banner and the gold ring.
- **Contact:** the end of the line. A buffer stop, a lamp, the GitHub sign, and the fireworks.
- **Manhattan** is on the horizon from the start, with One World Trade, the Empire State, the Chrysler and 432 Park in outline.
- **Signs** are page elements laid on their boards in true perspective, so logos stay sharp. They hide when a wall is in the way and let the marble pass in front.
- **The cards, the numbers and the detail pages are unchanged.** Play now takes about 16 seconds a leg, since the rail is longer.

## Where the code is

- `lib/ride.ts`: the rail, the stops, each level's four colors, `along`, `bank`, `REACH`.
- `components/ride/world.ts`: every place, box by box, and where each sign stands. Start here to move or change anything.
- `components/ride/Places.tsx`: draws the places, runs the lamps, cables, train, robots and fireworks, and lays the signs.
- `components/ride/Scene.tsx`: sky, water, rail, marble, camera, pixel size.
- `components/ride/kit.ts`, `signs.ts`, `state.ts`: the box kit, what each sign says, and what the scene shares.
- `components/ride/Ride.tsx`: the cards, the sign elements, play, keys, stop links.
- `app/globals.css`: tokens, the ride's styles (signs under `.sign`), then the detail pages.

## Checked

- `tsc --noEmit` and a production build pass. The home page is still 109 kB, 220 kB first load.
- Every stop viewed at 1440x900 and at 375x812 on the dev server, and the first four stops again on the production build. No sideways scroll at 375.
- Ridden through, not only stopped at: the monitors and phone, the pier, the street, the office, under the bridge, the shop, the hoops.
- 61 frames a second at every stop on this Mac at 1440x900.
- The dial counts to 28 with the lamps. The Cinch icon shows on its tile on the phone.
- On a phone the card is shorter (numbers share a row, buttons share a row), so it stays clear of the marble at every stop. A sign that would sit behind the phone header is left out.
- `docs/screens` holds the new pictures: 01 to 06 and 10 to 12 are the ride at 1440x900 on the production build, 09 is the Cinch stop at 375x812. 07 and 08 are the detail pages, which did not change.

## Not done

- Not seen on a real phone, in Safari or in Firefox. The sign approach was only checked in the app's browser at a phone's size. This is the first thing to look at.
- The Dumbo building is a plain loft, not Nelson's real one. A street name or a photo would fix that.
- King & Company and Glacwell are set in type. Their logo files are not in the repo. Put them in `public/logos` and change the sign in `signs.ts`.
- Three things in the plan were left out: the outline pass on the whole picture, loading places by distance (the whole world is small enough to build at once), and downloaded prop packs (everything is hand-built boxes). Nothing was downloaded and nothing was spent.
- The bridge tower's top is out of frame from the street. It is a tall bridge and a wide street view cannot hold both.
- The marble hop, party mode and a click on a sign were not re-tested after this rebuild.
- `/text` and the detail pages were not changed. "Apple App Store" in the service list now reads "App Store", as Apple's rules ask.
- `public/og.png` still shows the old start screen.

## Run it

```
npm install
npm run dev
```

Do not run a plain `next build` while the dev server is up. Use `NEXT_DIST_DIR=.next-prod npx next build`, which writes to its own folder.
