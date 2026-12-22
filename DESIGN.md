# Design

**The site wears an outfit.** By default it wears what Nelson has on in the portrait: lavender studio wall, navy jacket, white shirt, blue tie. A visitor pins one of ten cloth swatches and Cinch's color scoring dresses the whole page around it, with the reason.

## Color
Five fields, each a cloth and its ink: `--wall`, `--first`, `--second`, `--close`, `--page`. Defaults in `app/globals.css` must match `photoTheme` in `lib/engine/closet.ts`. Never hard-code a color inside a field: use `--cloth` and `--ink`. Every ink clears 4.5:1 on its cloth for every outfit.

## Type
One family, Familjen Grotesk. Steps: `t-hero`, `t-name`, `t-creed`, `t-title`, `t-sub`, `t-lead`, body, `t-small`.

## Parts
- **Swatch:** pinked edge, a woven pattern, a tailor's pin on the chosen one. Worn pieces lift.
- **Label:** the one main action in a section, drawn as a sewn-in woven label.
- **Stitch:** a running-stitch rule between rows. The only divider.
- **Phones** stand on the bottom edge of their cloth, never floating.

## Motion
One moment: a new outfit unrolls down the page (View Transitions). It is instant under reduced motion. Nothing animates on scroll. Recordings always have a pause button.

## Not here
Cards, eyebrows, numbered sections, stat tiles, gradients, glass, scroll reveals.
