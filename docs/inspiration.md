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
