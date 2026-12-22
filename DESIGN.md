# Design

**One track, and every marble is a request.** The home page is a single 3D scene. A marble rides a lit track through each system I have built, and visitors can send their own. The site shows systems, not a person.

## Color
One ground (`#040407` in the ride, `--bg` elsewhere), raised surfaces (`--panel`, `--raise`), hairlines (`--line`, `--line-strong`), text and `--mute`. Each stop owns one color, set in `stops` in `lib/ride.ts`. The rail, the marbles and the stop's set piece take that color while the ride is inside it. Color always means "this system". Never use it as decoration.

## Type
Geist for everything, tight tracking on headings. Geist Mono for the counter, the stop number and real code identifiers (`.code`). In the ride: `ride-title`, `ride-line`, `ride-fact`. On text pages: `t-hero`, `t-title`, `t-sub`, `t-lead`, body, `t-small`.

## Space
A 4px unit and a short scale, `--sp-1` to `--sp-12` in `app/globals.css`. New gaps use a step from the scale. Controls stay inside the safe area on phones.

## Parts
- **The ride** (`components/ride`, track in `lib/ride.ts`): one curve, authored by hand. A stop is a section of the curve, a set piece, a color and one card.
- **Requests** (`Swarm`): marbles the visitor sends. Speed comes from height. They are counted in flight and served.
- **Switchboard** (`Switchboard`): one gate per outside service, lit when a marble passes. The names come from `integrations` in `lib/content.ts`.
- **Beats** (`beatT` in `lib/ride.ts`): the points where a passing marble sets something off. Every set piece has one. Sound, when on, plays one note per beat.
- **Screen wall** (`Wall`): real product screens in an arc behind the landing pad.
- **Outages:** a visitor can take an integration gate down for a few seconds. Requests wait and then pass. Nothing is lost. It stands for the queue and the idempotent commands in Cinch, and the card says so.
- **Card:** stop number, title, one line, at most one fact, at most two buttons.
- **Command menu:** Cmd K. Every stop and every control. Arrows and Enter.
- **System map** (`components/SystemMap.tsx`, on `/cinch`): zones, nodes and wires measured from the DOM. Every step must match what the code does.
- **Text version** (`/text`): the same content as rows. Shown when WebGL is missing or reduced motion is on.

## Rules
- No portrait. No clothing or product styling as the site's concept.
- Few words. If a stop needs a paragraph, it belongs on a text page.
- Every number is counted from a repository or a production database. Recount before changing one.
- Every set piece stands for something real: a screen from the product, a named service, a real score.
- Plain American English, no em dashes.
- Motion: the scene moves, and the overlay only moves to answer the visitor. Reduced motion gets the text version. Sound is always off until the visitor turns it on.
