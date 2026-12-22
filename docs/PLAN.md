# Plan: a ride through real places

Status on December 22, 2026: built on the branch `claude/ride-places`. `docs/HANDOFF.md` says what was checked and what was left out. Later the same day the big-pixel look was dropped for full sharpness and far more detail, at Nelson's request. Where this plan says "pixel look", `DESIGN.md` now says otherwise and wins.

Written 2026-12-22. Nothing in this plan is built yet. The site today is the checkpoint in commit `ce564d1`.

## The idea

Today the marble rolls over open water and a logo floats in a box beside each stop.

Next, each stop is a small place the rail goes through. Same water, same pixel look, same calm pace. Logos stop floating. They sit on things: a billboard, a brick wall, a screen. Nothing dances.

Three rules hold the whole plan together:

1. **Every place stands for something true.** Dumbo is where the agent work happens. The 28 lamps are the 28 biomarkers. If a prop has no fact behind it, it goes.
2. **Three beats per place, at most.** You said the old ride was too complicated. Each place gets one thing to see coming, one thing to pass through, one thing to leave behind.
3. **Numbers stay in front.** The card keeps a name, one line and two numbers. The scenery shows the same numbers a second way.

## What other sites teach

I looked at the 3D personal sites developers have shared most, and at what people said about them.

| Site | What people loved | What people complained about |
|---|---|---|
| Bruno Simon's 2025 folio (777 points on Hacker News) | Art direction, physics, hidden extras, a settings menu with quality and sound switches | 30 to 60 second loads with no progress bar. Work reachable only by driving |
| Henry Heffernan's desktop computer site | A loading screen that is part of the fiction, then one Start click | No way to see the work without the 3D |
| An engineer's react-three-fiber portfolio (80 points) | The idea | A 24 MB model, 2 to 10 frames a second on laptops, visitors who never realised the page scrolls |
| Brice Deguigne's 2026 site | Quality tiers that step down on stutter. First download cut from 8.8 MB to 3 MB | Launching before measuring. Some visitors waited minutes |

What that means here:

- **The plain route is the edge.** The complaint repeated most is that the work hides behind the toy. None of those sites has a plain list of projects. This one already has `/text` and a link to it on every screen. It stays.
- **Fast first.** The first screen stays near today's 220 kB of script. Each place loads as you approach it. No loading bar should ever be needed.
- **No skill needed.** Scroll, arrow keys, number keys and touch all drive the same ride, as they do now.
- **Quality steps down by itself.** The pixel size already adapts. I will add a step-down when frames drop, remembered between visits.
- **Sound stays off.** No sound today, and none in this plan.

On hiring, the evidence is thin and I will not dress it up. I found no engineering manager on record about game-like sites. Comments split between "works as a show of skill" and "trying too hard", and the second group always names the same fault: the work is hard to reach. So the numbers and the links stay one click away at every stop.

## The ride, stop by stop

| Stop | Place | What you ride past and through | The number, shown twice |
|---|---|---|---|
| Start | Open water at dusk | The sun, the rail, and far ahead a lit billboard and a skyline | None |
| Cinch | A billboard, then a row of giant screens | A roadside billboard with the Cinch icon, lamps coming on as you get close. Then three giant screens standing in the water like gates, code scrolling on them. The last one is a phone. You go in through the glass and out the back, past a wall of app tiles where one is lit: Cinch | 290,000 lines scroll on the screens. One tile is lit |
| MetaOrtho | A pier with a billboard | 28 small lamps along the rail light one by one as you pass. The billboard at the end carries the MO mark and one dial that fills as the lamps light | 28 lamps, 1 dial |
| Agents | Dumbo, Brooklyn | In low over the river, under the bridge, up a cobbled street between brick warehouses with the bridge tower at the end of it and Manhattan behind. In through the loading door, across the office floor past four desks, out the far window over the water. A train crosses the bridge | 4 desks at work |
| Glacwell | A small shop on an ice floe | Three small robots at work: one on the roof with a spyglass, one changing the sign, one moving boxes. One lit window upstairs. The rail goes in the front door and out the back | 3 robots, 1 lit window |
| Integrations | A patch bay | The fifteen hoops stay. Each becomes a socket. A cable snaps in as you pass. Each service's sign is fixed to its post and does not move | 15 cables plugged in |
| King & Company | A level-end gate | The gold gate stays, with a banner and the start date | Jan 2027 |
| Contact | The end of the line | A pier, a buffer stop, one lamp. Rockets climb out of the water. The GitHub sign stands on the pier | None |

The Dumbo stop is the centerpiece. It is the most personal, the hardest to build, and the one people will screenshot.

## How each part gets built

| Part | Choice | Why |
|---|---|---|
| Buildings, bridges, skyline, screens | Hand-built from boxes in code, one merged mesh per place, colored per vertex | The scene is drawn at a third of screen resolution, so model detail is invisible. A tuned silhouette reads better than accurate massing. Both research passes reached this on their own |
| Manhattan skyline | About 60 boxes with five shapes people know, plus two bridges: blue steel for the Manhattan Bridge, stone with twin arches for the Brooklyn Bridge | NYC's open 3D model is over a million buildings. Cutting it down costs more than drawing it. I use the city's building footprints only to get heights and positions right |
| Small props | Free CC0 packs: KayKit City Builder Bits (street lamp, water tower, bench), Kenney Watercraft Kit (boats), Kenney Train Kit (the train, recolored) | CC0 means no credit line and no license risk. Each pack is under 6 MB before trimming |
| Model pipeline | `gltfjsx` and `glTF-Transform` (palette, join, weld, meshopt). Decoder served from this site, not a CDN | Collapses each model to one material and one draw call |
| Logos and screens | Still page elements, so they stay sharp. They gain true perspective from a CSS `matrix3d` worked out from the camera each frame, in my own code | A sign drawn into a low-resolution scene can never be sharper than the scene. drei's `Html` helper has open blur and iOS alignment reports, so I do not use it |
| Going in and out | A real interior on the rail: dark doorway, fog, a change of colors | No second render of the scene. drei's portal material renders the world twice |
| Rails | Banking into turns, worked out from how fast the heading changes, as in the RollerCoaster example that ships with three.js (MIT) | The marble leans with the track, which is what makes a ride feel like a ride |
| Camera | The rail I already have, plus notes per place: distance, height, side, how far ahead it looks. No roll. Slower through doorways | Theatre.js has had no public release since August 2024. A library adds nothing here |
| Outlines | One pass that darkens edges by depth, in my own shader | three's pixel pass renders the scene twice and reads up to 15 textures per pixel |
| Fireworks | The instanced sparks already in the site | A particle library is 1.3 MB for 300 squares |
| Speed | One mesh per place, instances for repeats, each place loaded as you approach it. Target: under 150 draw calls and 60 frames a second on a mid-range phone | The numbers come from react-three-fiber's own scaling guide |

No new rendering library. No new animation library. Two small build tools.

## Details that must be right

- **Type.** Two faces only. Geist Pixel Square for names, numbers and sign lettering. Geist for sentences. One size scale.
- **Color.** Each place uses its level's four colors plus cream and ink. Brick, steel and ice are tints of those four. No new hues.
- **Signs.** One style everywhere: cream face, ink edge, square corners, hard shadow, two posts or four bolts.
- **Logos.** Shown as their owners draw them. Not tinted, not animated. Apple's rules forbid animating the App Store mark and drawing Apple hardware in 3D, so the phone is a plain slab and the store is generic. This means the hop and color change on today's service logos come out.
- **Marble.** The brightest thing on screen. It rests on top of two rails, has an outline, and its shadow stays on the track.
- **Motion.** One thing moves at a time. Everything eases in and out. Nothing loops faster than once a second. Reduced-motion visitors get cuts in place of travel.
- **Spacing.** The interface uses Carbon's 2 to 64 pixel scale.
- **Words.** No new sentences on the ride. Signs carry a name or a number.

## Money

My recommendation is to spend nothing.

| Service | Price | Verdict |
|---|---|---|
| Blender | Free | Use if a model needs trimming |
| Meshy Pro | $20 a month | Only if one hero prop looks weak built by hand. One month would do |
| Rodin | $30 a month | Not needed |
| Spline Pro | $30 a month | A scene tool, not an asset maker. Not needed |

At this resolution a paid model and a hand-built one look the same. I will ask before spending anything.

## Order of work

Each step ends the same way: look at it at 1440 by 900 and 375 by 812, build for production, push, take screenshots.

1. **Foundations.** The box kit, merged meshes, signs with true perspective, camera notes, loading by distance. Proof: the Cinch billboard stands beside the rail, sharp, at the right angle, on a laptop and a phone.
2. **Dumbo.** The street, the bridge, the skyline, the office, the train.
3. **Cinch.** The screens, the phone, the wall of tiles.
4. **MetaOrtho.** The lamps and the dial.
5. **The rest.** The shop on the ice, the patch bay, the gate, the pier.
6. **Finish.** Every stop on a real iPhone, frame rate, download size, reduced motion, the text version, new screenshots and share image.

Step 1 decides whether the sign approach holds on an iPhone. If it does not, the fallback is one full-resolution canvas with the world drawn small inside it.

## Risks

- **Signs on iPhone.** Whether `matrix3d` stays sharp on mobile Safari is untested. Step 1 exists to find out early.
- **Too much.** More scenery can turn back into the clutter you disliked. The three-beat rule is the guard.
- **Phones.** More to draw. Each place is one mesh and loads only when near.
- **Brands.** Logos stay still and unaltered.

## What I need from you

1. A yes to build this.
2. The Dumbo building. A street name or a photo, or I draw a generic brick loft with the Manhattan Bridge at the end of the street.
3. Logo files for King & Company and Glacwell.
4. One look on your own iPhone after step 1.

## Sources

- three.js pixel pass source: https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/RenderPixelatedPass.js
- drei Html notes and reports: https://drei.docs.pmnd.rs/misc/html , https://discourse.threejs.org/t/html-content-positioned-wrong-in-ios/77066
- drei portals: https://drei.docs.pmnd.rs/portals/mesh-portal-material , https://drei.docs.pmnd.rs/portals/mask
- Theatre.js repository: https://github.com/theatre-js/theatre
- react-three-fiber scaling guide: https://r3f.docs.pmnd.rs/advanced/scaling-performance
- three.quarks package: https://registry.npmjs.org/three.quarks/latest
- KayKit City Builder Bits (CC0): https://kaylousberg.itch.io/city-builder-bits
- Kenney kits (CC0): https://kenney-assets.itch.io/watercraft-kit , https://kenney.nl/assets/train-kit
- NYC building footprints: NYC Open Data, dataset `5zhs-2jue`
- Reference sites: https://github.com/brunosimon/folio-2025 (MIT), https://github.com/henryjeff/portfolio-website (MIT), https://news.ycombinator.com/item?id=46206531 , https://news.ycombinator.com/item?id=42677728
- three.js RollerCoaster example: `examples/jsm/misc/RollerCoaster.js` in the three.js repository (MIT)
- Prices: https://www.meshy.ai/pricing , https://hyper3d.ai/pricing , https://www.spline.design/pricing

Not verified by me: Reddit and X were not searched for reactions, triangle counts for the Kenney packs, and the exact contents of Kenney's train kit. Apple's marketing guidelines were read on December 22, 2026 before the Cinch stop was built: the badge may not be altered, angled or animated, drawn Apple devices are not allowed, and a plain device with no Apple details is.
