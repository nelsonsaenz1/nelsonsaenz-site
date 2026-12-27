# Building the world

The home page is a marble riding a rail through real places, with a city round it. This folder is that world. This page is for whoever adds to it, person or agent.

Read `DESIGN.md` at the top of the repo first. It says what the site is for and what it must never do. The short of it: the world is about what Nelson builds. Every place stands for something true and checkable. Few words, lots to look at. Sharp detail, real things built the way real things are built. No new colors.

## The map

- The rail starts at world `(0, 15, 0)` and runs toward `-z` to about `(4, 2, -480)`, in a slow S of 8 units either side. It loses height the whole way. The water is at `y = -7`.
- There are 8 stops, 0 to 7, about 69 units apart: start, Cinch, MetaOrtho, agents (Dumbo), Glacwell, integrations, King & Company, contact.
- A stop owns the stretch ahead of it. The marble rests at the stop with the place in front, then rides through it. The level's colors change to the next stop's about 0.7 of the way along.
- You place things against the rail, not in world numbers: `frame(along(stop, d), out, lift, turn)` is a patch `d` units past a stop, `out` units to the right of the rail, `lift` units above the middle of the marble, turned `turn` radians to the right. On a patch, x is right, y is up, z is the way the marble travels.
- The ground under the rail is at `lift = G` (`-0.85`). A floor's top goes there. `solid.pile(...)` makes a post from a height down into the water.
- The far city is in world numbers `(x, z)`. Right of the rail is `+x`.

## Who owns what

One file is one piece of the world, and one piece has one owner. **Change only your own file.** Everything else here is shared. If you need something a shared file does not give, build it inside your own file.

| File | What it is | Where it may build |
|---|---|---|
| `places/start.ts` | Stop 0, where the marble sets off | stop 0, d -30 to 60, out -28 to 28 |
| `places/cinch.ts` | Stop 1, Cinch | stop 1, d -6 to 62, out -28 to 28 |
| `places/metaortho.ts` | Stop 2, MetaOrtho | stop 2, d -6 to 62, out -28 to 28 |
| `places/dumbo.ts` | Stop 3, the agent work, a street in Dumbo | as it stands now; it is the one place allowed to be wide |
| `places/glacwell.ts` | Stop 4, Glacwell | stop 4, d -6 to 62, out -32 to 32 |
| `places/wired.ts` | Stop 5, integrations, under and beside the 15 hoops | stop 5, d -6 to 62, out -28 to 28 |
| `places/kingco.ts` | Stop 6, King & Company | stop 6, d -6 to 62, out -28 to 28 |
| `places/pier.ts` | Stop 7, contact, the end of the line | stop 6 d 54 to stop 7 d 40, out -28 to 28 |
| `life/shore-a.ts` to `shore-d.ts` | The middle distance between the rail and the city | out 42 to 96 on both sides. a: stop 0 d -40 to stop 2 d 0. b: stop 2 to stop 4. c: stop 4 to stop 6. d: stop 6 to stop 7 d 70 |
| `life/harbor.ts` | Boats, barges, buoys | the lanes at out 30 to 40 on both sides, which nothing else builds in, and the open water |
| `life/air.ts` | An airship, balloons, kites, birds, a plane | The airship and plane 30 or more above the rail. Birds and kites may fly lower, clear of the camera's path |
| `city/downtown.ts`, `shores.ts`, `ruins.ts` | The far city | as they stand now |
| `city/landmarks.ts`, `port.ts` | Six towers to know the skyline by; a container port | the ground kept for them in `KEPT` in `city/kit.ts` |
| `city/fold.ts` | Past downtown, where the city bends up into the sky | z beyond -1090 |
| `city/bridges.ts` | The great bridges | two crossings, at z -140 and z -412, on the ground kept for them in `KEPT`; a span crosses the rail 45 or more above it, and nothing stands within 60 of the rail |

| `Explore.tsx` (and `explore.css` beside it) | Leaving the rail to fly round the world | the camera, while `live.explore` is true |

`world.ts` and `towers.ts` put the pieces together. `parts.ts`, `kit.ts`, `city/kit.ts`, `state.ts`, `signs.ts`, `Places.tsx`, `City.tsx`, `Scene.tsx`, `Ride.tsx` and `app/globals.css` are shared.

## The box kit (`kit.ts`), for everything near the rail

Everything is boxes. All the boxes of one piece are joined into two meshes, so a whole street costs two draws.

- `solid.box(f, cx, cy, cz, w, h, d, color, kind?, seed?)`: a box centered at a spot on patch `f`, `w` across, `h` up, `d` along. `solid` takes light and casts shadow. `glow` is always lit: use it for lamps, lit windows, screens.
- `kind` is what it is made of, and the shader draws it: `PLAIN`, `BRICK`, `STONE`, `COBBLE`, `PLANK`, `ICE`, `GLASS`, and `FLAT` (plain with no edge lines, for small or thin things).
- `sub(f, dx, dy, dz, turn?)` is a patch inside a patch. `tilt(f, dx, dy, dz, angle)` tips one about its z, like a clock hand: arch stones, braces, stair rails. `ramp(f, dx, dy, dz, angle)` tips one about its x: awnings, pitched roofs. `point(f, dx, dy, dz)` is a point.
- `mix(a, b, k)` is a color between two others. `dice(seed)` is a stream of numbers from 0 to 1, the same every time. Never use `Math.random()`: the world must come out the same on every load.
- `parts.ts` has the things already made: `rod`, `drum`, `lantern`, `streetlamp`, `crate`, `bulbs`, `pane`, `opening`, `cornice`, `escape`, `facade`, `tank`, `rooftop`, `building`, `slab`, `archwall`, `archring`, `marquee`, `board`, `deck`. Read them before writing your own. `places/dumbo.ts` and `places/glacwell.ts` show how much detail a place should have.
- New pieces get a `Site`: `{ solid, glow, screens, planes, lamps, mover }`. Leave `screens`, `planes` and `lamps` alone unless your piece already uses them: they belong to signs and to counted things.

## Things that move

`site.mover(build, where)` adds something that moves on its own.

```ts
site.mover(
  (solid, glow) => {
    /* Build it round HOME, nose toward -z. */
    solid.box(HOME, 0, 0.5, 0, 2, 1, 6, hull, PLANK);
  },
  (t, to) => {
    /* Where its middle is at t seconds. It turns to face the way it goes. */
    to.copy(frame(along(1, 20), 34, 0).o).setY(WATER + 0.2);
    to.z += 60 * Math.sin(t / 20);
  },
);
```

Keep movers slow and few. They are the background. Nothing may compete with the marble. Loop every path so it never ends or jumps.

## The city kit (`city/kit.ts`), for everything far away

- `b.box(f, cx, cy, cz, w, h, d, tone, lit, style, seed)`. No colors: `tone` 0 to 1 lightens the wall, `lit` is the share of windows with a light on, `style` is 0 for a blank wall, 1 a window to each bay, 2 tall strips of glass, 3 ribbons of glass round each floor. `seed` tells one tower from the next.
- `at(x, z, yaw)` is a patch standing in the water at a spot on the map. `tilt` and `ramp` work on it.
- `tower(c, x, z, w, d, h)` and `roof(...)` are the stock tower and rooftop. `open(x, z, margin)` says whether a spot is free: off the sun's avenue and off kept ground. `c.roll()` is your district's own stream of numbers.
- These boxes take no shadow and no brick. They are for things 100 units or more from the rail.

## Rules

1. **The camera's tunnel stays empty.** From 2.1 left of the rail to 1.7 right, and from just above the ties to 3.2 above the marble's middle, for the whole rail and 18 units back from its start. That is the hard limit the checker enforces. Aim wider: leave 3 units either side and 5 up, and where the rail goes through something, make it a doorway at least 6 wide and 6 tall. Nelson's words on a place that broke this: "my view just hits every screen. I don't even know what it is."
2. **It must read at a glance.** Riding in, a visitor should know what the place is in one second. One big idea per place, then detail that supports it.
3. **Every place stands for something true.** A count you build (28 lamps, 29 slabs) must be a real number from `lib/content.ts`. Do not invent facts. Do not add words: signs are shared and you cannot add one.
4. **Colors.** A piece uses the four colors of the stop it stands at (`stops[i].top`, `.horizon`, `.deep`, `.accent`), plus `CREAM`, `INK` and `WARM` for lit windows and lamps. Brick, steel, timber and ice are tints made with `mix()`. No other hue.
5. **Build it the way the real thing is built.** A window has a sill, a lintel, a frame and bars. A pier stands on braced piles. A crane has a cab, a boom, cables and a counterweight. Small parts are what make it look real: 100 times more detail was the ask.
6. **No floating, no clipping.** Everything stands on something that reaches the ground or the water. Two faces never lie in the same plane: keep 0.02 between them or they flicker.
7. **Real logos only, in full color.** A sign shows its owner's own file from `public/logos`, mapped in `lib/logos.ts`. Do not draw a stand-in for any company's logo or product, and do not set a name in type where a logo exists. Apple's "Download on the App Store" badge may not be drawn at all.
8. **Budgets**, in boxes: a place 7,000 (Dumbo 12,000), a shore piece 5,000, the harbor 2,500, the air 1,500, a city district 6,000 (landmarks 1,500, port 2,500, fold 4,000, bridges 2,500). Movers: 14 in the harbor, 12 in the air, 3 in any other piece.
9. **Where people look.** On a wide screen the scoreboard covers the bottom left of the picture and the camera looks a little left of the rail. On a phone it covers the bottom half. Put what matters right of the rail and at or above eye height.
10. **Write plainly.** Comments say what a thing is and why, in short sentences. No dashes used as punctuation.

## Look at what you built

The dev server runs on port 3000. Do not start another, do not build, and do not use git. Other people are changing other files in this folder at the same time, so the page may break for a moment that is not your doing. Wait and try again.

```
npx tsc --noEmit 2>&1 | grep "your-file"                      type errors in your file only
node scripts/shot.mjs /path/shot.jpg --at 4:10                the ride's camera, 10 units past stop 4
node scripts/shot.mjs /path/shot.jpg --at 4:10 --phone        the same on a phone
node scripts/shot.mjs /path/shot.jpg --eye 60,40,-200 --look 0,5,-260 --bare
                                                              a camera anywhere in world x,y,z
node scripts/shot.mjs --check your-piece                      boxes, reach, and what is in the tunnel
node scripts/shot.mjs /path/shot.jpg --explore 60,40,-200,0,-10
                                                              the home page already flying: x, y, z, yaw, pitch
node scripts/shot.mjs /path/shot.jpg --at 5:8 --painted       the signs as the world paints them, without the page elements
node scripts/shot.mjs /path/shot.jpg --page /cinch --ready ".dio-canvas[data-ready=true]" --do "some script"
                                                              another page: wait for a selector, run a step, then take it
node scripts/shot.mjs /path/shot.jpg --at 3:0 --dpr 2 --uncapped --do "count frames and return the number"
                                                              time frames with the browser's cap off
```

At most three of these run at once on one machine; a fourth waits its turn. In the first round eight builders each ran several at once, the machine could not keep up, and most pictures timed out. Take one picture at a time and open it before taking the next.

Then open the picture and look at it. Take the ride's own view every 10 units through your stretch, on a wide screen and on a phone, because that is what a visitor sees. Take one from the side and one from above to find floating and clipping. A piece is not done until its pictures look right and the checker finds nothing of yours in the tunnel.

To turn a rail position into world numbers for `--eye`: stop `i` is near `z = -68.6 * i`, and the rail's height there is about `2.2 + 12.8 * (1 - i / 7) ** 2.2`.
