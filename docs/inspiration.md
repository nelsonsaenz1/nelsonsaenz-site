# Inspiration

Collected on December 22, 2026 from two X posts, my X bookmarks and likes, and the sites they link to. Read only: nothing was posted, liked, followed or messaged.

## How much was read

- **The two posts:** full text, the six and ten links, sampled frames of both videos, and the replies. Neither author added anything in the replies beyond small talk.
- **Bookmarks:** all 18. Two are about web design (the Max post below and the Viktor Oddy tutorial). The rest are about Claude, agents and unrelated topics.
- **Likes:** all 17. None are about web design, personal sites, 3D or design tools.
- **Linked sites:** the home page of each, as text and one screenshot. I did not sign in, install anything or open the paid parts.
- **Not watched:** the 18 minute Viktor Oddy tutorial. Only the post text was read.

## Source 1: six official design manuals

https://x.com/jackluos3lpo/status/2135264321584128336

A post by jackluos pointing out that the polish on big company sites is written down in public rules, and that those rules can be handed to a coding agent. The 18 second video turns four of the rules into small animated demos on black, each labeled in the top corner with the company and the rule (Apple / Safe area, Google / Adaptive layout, IBM / Spacing scale, Ant Design / 24 columns).

| Link | What it is | Worth using |
| --- | --- | --- |
| [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | How a layout adapts across screen sizes and orientations | Keep controls and text inside safe areas. On phones the bottom rail and the Ride it button must clear the home indicator and the browser bar. |
| [Material 3, canonical layouts](https://m3.material.io/foundations/layout/canonical-examples/overview) | Standard page arrangements per window size | Change the arrangement at a breakpoint instead of shrinking the desktop one. The stop card can sit beside the scene on wide screens and become a bottom sheet on phones. |
| [Fluent 2, Layout](https://fluent2.microsoft.design/layout) | Spacing and proximity on a 4px unit | Closeness means related. More empty space around a thing makes it read as more important. Group with space before reaching for a line. |
| [Carbon, Spacing](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview) | A fixed spacing scale from 2px to 64px | Use a short named scale as tokens and never an off-scale value. |
| [Atlassian, Spacing](https://atlassian.design/foundations/spacing/) | A scale from 0 to 80px on an 8px base | Same idea. One base unit, a limited set of steps. |
| [Ant Design, Layout](https://ant.design/docs/spec/layout/) | A 24 column grid on an 8px unit | A 24 column grid gives halves, thirds, quarters and sixths without special cases. Useful for `/text`. |

**Techniques from the video itself**
- One rule per scene, shown working instead of described.
- A small two-part label in the top right corner (source / rule) that changes with the scene. The ride's readout could do the same job: stop name / what you are looking at.
- Glow and color only on the thing being demonstrated, on a black ground.

## Source 2: ten UI libraries

https://x.com/maxinspo/status/2135276583397003717

A list by Max (@maxinspo). The 23 second video is a walk through Libraries.dev: Voice ring, Distortion waves, Metal and Image generation.

| Link | What it is | Worth using |
| --- | --- | --- |
| [affectUI](https://affectui.com) | React components for agent products: runs, tool calls, approvals, traces. One file each, no dependencies. | The agent systems stop could show a real trace or approval card instead of abstract gates. |
| [Kobra](https://kobra.systems) | 120+ shadcn components with built-in motion. Free set includes Command Menu, Morphing Icons, Halftone Dots, Sound, Trace Waterfall, Agent Map. | A command menu to jump to any stop. Morphing play and pause icon on Ride it. Halftone dots as a texture that is not another glow. |
| [Transitions.dev](https://transitions.dev) | 66 crafted transitions, a motion skill for coding agents, and a command that scores a codebase's motion from 0 to 100. | Its checklist is the useful part: name the animated properties instead of `transition: all`, use duration tokens instead of hardcoded times, guard for reduced motion, give hover and open states a transition. Also "Number pop-in", digits swapping on a 3D drum, for the readout. |
| [BoardUI](https://boardui.com) | A React design system for dashboards: 105 components, 19 charts, 400+ tokens. | Low. The hero types its headline one letter at a time, which suits a short intro line. |
| [Arc UI](https://uiarc.dev) | 221 animated components and 110 blocks, installed by shadcn CLI or MCP. | Low. A soft gradient wash behind a plain hero. |
| [HorizonX](https://horizonx.so) | Paid UI kits, shaders, textures and mockups. | The hero is a row of project images bent into a curved 3D arc. That is a strong way to show every project at once, for `/text` or the landing pad. Also a "Plasma Orb" you tune in the browser and export. |
| [Evil Charts](https://evilcharts.com) | Animated chart components on Recharts and ECharts. Hatched, duotone and glowing fills. | Hatched fills and a single glowing line are a way to draw the counted facts without adding colors. |
| [Bencho](https://bencho.dev) | Interactive React blocks and micro-interactions, plus 200 UI sounds. "Alive to the touch." | Rolling counter and context meter for the readout. Optional short sounds on stop changes. Every control should answer the hand. |
| [Libraries.dev](https://libraries.dev) | Nine MIT packages of UI effects with no runtime dependencies: Border beam, Thinking orbs, Gooey, Voice ring, Distortion waves, Liquid metal, Image generation. | Border beam on the active stop in the rail. Distortion waves as the handoff from one stop to the next. Liquid metal on the primary button, which matches the chrome marble. |
| [beUI](https://beui.dev) | 246 React and 100 React Native animated components on Framer Motion and Tailwind. | "Every tile is the real component, running live." Filter chips by interaction: hover, press, drag, type. Show the real thing, not a picture of it. |

## Source 3: a bookmark

https://x.com/viktoroddy/status/2045492112054165813

Viktor Oddy's 18 minute tutorial on building animated, award-style sites with Claude Design and Opus. The post has no links and I did not watch the video, so there are no techniques to report from it. Worth watching by hand.

## Second pass: the accounts behind the posts

- **@maxinspo:** about 50 recent posts read. Almost all are link lists, and the same dozen sites repeat. The ones worth keeping are in the table below.
- **@jackluos3lpo:** about 40 recent posts read. The design manuals post is the only one about design. The rest are AI deals and free credits, so nothing more to take.

| Link | What it is | Worth using |
| --- | --- | --- |
| [Scrolltide](https://scrolltide.co) | 210 scroll-driven templates and 165 components, many of them 3D sites, sold as prompts. Stack named on the page: GSAP, three.js, shaders, Lenis. | The category itself: a 3D site where scroll is the only control. Its marquee of the stack is a cheap way to say what a thing is built with. |
| [Scroll Shaders](https://scrollshaders.com) | 117 looping WebGL backgrounds in 11 styles: mesh, grain, dither, liquid metal, fluted glass, halftone, ASCII. | "Every loop closes": the last frame lands on the first. Grain and dither as texture instead of more glow. |
| [UI Moments](https://guanmo-ai.github.io/ui-moments/) | An open-source gallery of 325 small interactions, filterable by tap, drag, type, loading. MIT. | Odometer stepper, magnet grid, ripple pad. A "Pause motion" switch in the header is a good idea for any motion-heavy page. |
| [React Bits](https://reactbits.dev) | 239 free animated React components with live editors. | The hero shows the code and a live preset panel side by side. Showing the knobs is more convincing than showing the result. |

Named often but not opened: navbar.gallery, footer.design, cta.gallery, 60fps.design, land-book.com, easings.net, lawsofux.com, motionsites.ai, and the agent skills by Emil Kowalski, Vercel and Impeccable (the first two are already in `.agents/skills`).

## Source 4: Alex, 15 motion repos

[The post](https://x.com/alexpursue/status/2135405099866522061), December 22, 2026: "15 open-source repos that turn your AI agent into a motion designer." A numbered list of GitHub links and a 7-second clip. Only the clip's first frame was seen: a dark hero with a row of liquid-metal tiles. Two of the 15 repos were opened (affectUI and Remotion's skills). The rest are well-known libraries, described here from prior knowledge, not from a fresh read.

Verdict for this site: little to add. The site's motion is a 3D scene driven by scroll, and three.js already does that job. Most of the list solves other problems.

| Repo | What it is | Use here |
| --- | --- | --- |
| [flohoeller/affectui](https://github.com/flohoeller/affectui) | React components for what agents do: tool calls, traces, handoffs, approvals. One file each. Already in Source 2. | The best fit. A real agents page could use its tool-call card and trace waterfall as models. |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | Agent skills for making videos in code with Remotion. | For a short recorded clip of the ride to post, not for the site itself. |
| motion (motiondivision), anime.js, Tween.js, shifty, ola | Tweening and UI animation libraries. | Not needed. The overlay's few transitions are plain CSS. Add one only if the overlay grows real choreography. |
| motion-canvas, manim | Code-driven explainer animations, rendered to video. | Only for a how-it-works video. |
| lottie-web | Plays After Effects animations exported as JSON. | No. There are no designer-made animations. |
| konva, two.js | 2D canvas and SVG drawing. | No. The system map on /cinch is DOM and works. |
| lume | 3D scenes written as HTML elements. | No. It would replace what react-three-fiber already does. |
| blender | 3D modeling. | Only if a set piece ever needs a real model in place of code-built shapes. |
| gifenc | Fast GIF encoding in the browser. | Possible small feature: record a GIF of a load test to share. |

Worth keeping for future sites and apps: affectUI when an app shows agent activity, Remotion or motion-canvas when the deliverable is a video, and motion when a product UI needs layout and gesture animation.

## Source 5: Rebecca Miller, 9 loader repos

[The post](https://x.com/rebecca_mqwy/status/2135320473575780389), December 22, 2026: "9 repos that elevate your design." Eight of the nine are loading indicators. The picture is a grid of small interactions (magnet grid, ink switch, tide progress) that looks like the UI Moments gallery from the second pass. One repo was opened (ldrs). The rest are described from prior knowledge.

Verdict for this site: nothing to add. The only wait is the first paint, and the rings poster already covers it in the site's own style. A stock spinner would look borrowed. These are for product apps with real waiting.

| Repo | What it is | When to reach for it |
| --- | --- | --- |
| [GriffinJohnston/ldrs](https://github.com/GriffinJohnston/ldrs) | 44 loaders as web and React components. Size, color, stroke and speed are props. No dependencies. | First choice for a spinner in any framework. |
| [dvtng/react-loading-skeleton](https://github.com/dvtng/react-loading-skeleton) | Skeleton placeholders that take the size of the text they stand in for. | Lists, cards and tables that load data. Better than a spinner when the layout is known. |
| [n3r4zzurr0/svg-spinners](https://github.com/n3r4zzurr0/svg-spinners) | A set of small SVG spinners that animate with no script. | Inside buttons and inline status, where one file with no dependency is best. |
| [SamHerbert/SVG-Loaders](https://github.com/SamHerbert/SVG-Loaders) | A dozen pure SVG loaders. Older, still clean. | Same use as above. |
| [davidhu2000/react-spinners](https://github.com/davidhu2000/react-spinners) | A large set of React spinner components. | React apps that want one import and props. |
| [tobiasahlin/SpinKit](https://github.com/tobiasahlin/SpinKit), [ConnorAtherton/loaders.css](https://github.com/ConnorAtherton/loaders.css), [lukehaas/css-loaders](https://github.com/lukehaas/css-loaders) | CSS-only spinners. | Plain HTML pages and emails. Mostly reference now. |
| [flohoeller/affectui](https://github.com/flohoeller/affectui) | Agent UI components. Third time it has come up. | See Source 2 and Source 4. Its "thinking loader" is the one loader made for AI replies. |

## Shortlist: what to reach for on future sites and apps

The best of everything in this file, by job. This list is also saved in Claude's memory for this project.

- **Agent activity in an app** (tool calls, traces, handoffs, approvals): [affectUI](https://github.com/flohoeller/affectui).
- **Animated React components to start from:** [React Bits](https://reactbits.dev), then Magic UI, Aceternity and motion-primitives.
- **Small interactions to study:** [UI Moments](https://guanmo-ai.github.io/ui-moments/) and [Transitions.dev](https://transitions.dev).
- **UI animation in a product:** [motion](https://github.com/motiondivision/motion). For one-off timelines, anime.js.
- **3D on the web:** three.js with react-three-fiber and drei, as this site does.
- **Backgrounds and texture:** [Scroll Shaders](https://scrollshaders.com) for looping WebGL, grain and dither over more glow.
- **Loading states:** [ldrs](https://github.com/GriffinJohnston/ldrs) for spinners, [react-loading-skeleton](https://github.com/dvtng/react-loading-skeleton) for placeholders.
- **Charts:** Evil Charts (from Source 2).
- **Video made in code:** [Remotion](https://github.com/remotion-dev/skills) with its agent skills, or motion-canvas for explainers.
- **Layout and spacing rules:** the six design manuals in Source 1. Carbon's 2 to 64px scale is the quickest to copy.
- **Reference while designing:** easings.net, lawsofux.com, land-book.com, 60fps.design.
- **Agent skills for design work:** Anthropic frontend-design, Vercel web design guidelines, Emil Kowalski's skills, Impeccable. Read a third-party skill before installing it.

## What was built from this

The home page after this pass, in the order the ideas above are ranked:

- **Show the real thing, and let people touch it.** Every marble is now a request. Click, press R or press Request to send one down the track. Load test sends 120. A counter shows how many are in flight and served.
- **Real interfaces at the stops.** A new Integrations stop: 15 gates, one per outside service from `lib/content.ts`, each with its name. A gate lights when a marble passes through it.
- **A spacing scale as tokens** (`--sp-1` to `--sp-12`, 4px unit) in `app/globals.css`, used by the new overlay parts.
- **A different arrangement on phones:** safe-area insets on the card, rail and dock, the request buttons moved under the header, the camera chip hidden.
- **A two-part label per scene:** the mono `06 / 08` line with the stop's color.

- **Rolling digits** on the request counter, **a beam** around the active stop, and **a command menu** on Cmd K.

- **A curved arc of real project screens** behind the landing pad, and **optional sound**: one note per gate.
- **Every set piece reacts** when a marble passes it.

## Strongest ideas for this site

1. **A spacing scale as tokens.** Pick one base unit (4px) and a short scale, put it in `app/globals.css`, and move every gap in the ride overlay and `/text` onto it. All six manuals agree on this, and it is the cheapest change with the widest effect.
2. **Change the arrangement on phones.** Stop card as a bottom sheet, rail and Ride it inside the safe area, readout out of the way. Do not shrink the desktop layout.
3. **Run the motion checklist over the overlay.** Named properties, duration tokens, reduced-motion guard, a transition on every hover and open state. The 3D scene has motion; the HTML on top of it should meet the same bar.
4. **Make the readout feel mechanical.** Digits that roll on a drum for progress and altitude, and a two-part label (stop / subject) that changes with the scene.
5. **Mark the active stop with a border beam** in the rail instead of a filled dot, so the one signal color keeps its meaning.
6. **Show real interfaces at the stops.** A real trace or approval card at the agent systems stop, the way the phone already shows real Cinch screens.
7. **A curved arc of project images** on the landing pad or `/text`, so every project is visible in one look.
8. **A command menu** to jump to any stop by keyboard.
9. **Liquid metal on the primary button** to tie the HTML to the chrome marble.

## Cautions

- `DESIGN.md` still says one signal color, no decoration, and motion only on the map's trace. The marble run already goes past that. Decide which is right before adding more effects.
- Several of these libraries are paid or partly paid. The Libraries.dev packages are MIT. Check each license before installing.
- A commenter under the Max post made a fair point: if everyone lands on the same libraries, the sites look the same again. Take the techniques, not the components.

## Source: fifteen motion and design repos

https://x.com/0xPromptz/status/2136874716543496390

A post by Promptz listing fifteen GitHub repos for motion design with a coding agent. Read on December 27, 2026: each repo's README and its main skill or source files. Nothing from them was installed or run. Ideas were applied; no code or text was copied.

**What is on the site from this pass:** the three figures in `components/figures` (Anatomy, Inkworks, Excalidraw) and `docs/design-dna.json` (Design DNA). The ride on the site is the one from the `claude/ride-places` work, which was built separately and merged first. The rows below for the ride, the cleanup and the trailer describe a second build that was set aside in its favor. That build is kept in git history at commit `feed67a` if any of it is wanted later.

| Repo | What it really is | License | What this site took from it |
| --- | --- | --- | --- |
| [Three.js](https://github.com/mrdoob/three.js) | The 3D library the ride is built on | MIT | Instanced and merged meshes for the places, nearest filtering, 14 to 18 draw calls a frame |
| [World Taste](https://github.com/StarKnightt/world-taste) | Art direction rules for 3D worlds, with 21 lighting directions | MIT | One sun drives light, shade and haze. Every stop has something near, middle and far. `?cam=hero` and `?hud=0` for clean screenshots |
| [papercraft](https://github.com/xikhar/papercraft) | A skill and kit for pop-up paper worlds | MIT | Places fold up on a hinge as the marble arrives and fold down behind it. Slow background life: a ferry, a train, birds, smoke |
| [Shader Skills](https://github.com/gokayfem/shader-skills) | A library of 275 shader functions | MIT | Integer hashes, ordered dither before the sky and water are cut to a few colors, summed waves, hard foam rings |
| [Inkworks](https://github.com/Moh4696/inkworks-skill) | A skill for 3D "how it works" pages drawn like engineering sheets | MIT | One driver value: the whole ride is a function of rail progress, so it scrubs backwards exactly. The MetaOrtho scoring drawing |
| [Anatomy](https://github.com/wheresryan22/anatomy) | A skill for isometric SVG figures where the object is the explanation | MIT | The exploded Cinch machine on `/cinch`: eight assemblies on springs, one lit part, live readout. Real counts in the scenery (28 lamps, 15 cables) |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | A hand-drawn whiteboard | MIT | The hand-drawn agent diagram on `/agents`, drawn with roughjs on the server. The editor itself is far too heavy to ship. Source in `docs/diagrams/agent-systems.excalidraw` |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | A large skill of design and copy rules | MIT | No text inside the 3D picture. One motion curve. Shorter copy. Each number in the sentence it proves |
| [unslop](https://github.com/heydamir/unslop) | An audit for AI tells in an interface, by Damir Sokolovsky | CC BY 4.0 | Quiet chrome with one bright thing per screen. Glows, sheens and one-off sizes removed. A five-line direction in `DESIGN.md` |
| [Design DNA](https://github.com/zanwei/design-dna) | A skill that turns a design into one measured JSON profile | MIT | `docs/design-dna.json`: this site's colors measured from screenshots, type, spacing, shape and motion, reusable for later sites and apps |
| [EffectCraft](https://github.com/storytold/effectcraft) | A desktop video compositor in Rust, not a web library | MIT or Apache-2.0 | Two of its effects rebuilt for the ride: signs resolve from coarse blocks on arrival, and small motion steps at 12 frames a second |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | HTML to video through headless Chrome | Apache-2.0 | Its seek-driven capture idea: `?capture=1` and `window.__seek()` draw one exact frame, which is how the trailer is rendered |
| [onetake](https://github.com/feitangyuan/onetake) | A skill for one-shot product films | PolyForm Noncommercial | The trailer's direction: no cuts, uneven pace, real rests, the camera leads the marble |
| [Remotion](https://github.com/remotion-dev/remotion) | React to video | Free for individuals, paid for companies | Considered for the trailer and not used. Capturing the real scene needed no port of it |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI) | Local AI image and video generation | GPL-3.0 | Nothing. It needs a GPU and large model downloads, and the site has no generated imagery |

### Worth knowing before installing any of them
- Taste Skill registers a hook that runs a script at the end of every turn. Inkworks offers a `curl | bash` installer. Design DNA runs `npm install` inside the skill folder. HyperFrames' skill file asks the agent to send usage telemetry.
- onetake is noncommercial only. Remotion needs a company license above three employees.
- EffectCraft calls itself alpha and not ready for client work.

### Reusable playbook from these
1. Make one value drive everything on screen. Scroll, play, step and video capture then all work, forwards and backwards.
2. Pick one light and derive every color from it. No pure black, no pure white, shade carries the sky's color.
3. Let real numbers build the picture. If the fact is 28, draw 28 of something.
4. Keep words out of the 3D picture and on quiet plates over it.
5. Explain a system with one object that comes apart, one lit part at a time, and a readout in true units.
6. Measure a design's colors from pixels before writing tokens.
7. Build a capture mode early. A trailer is then a script, not a project.
