# Design

**A live schematic on neutral black.** The site shows systems, not a person. The centerpiece is a live map of Cinch's architecture: pick a request and its real path lights up, step by step.

## Color
One ground (`--bg`), two raised surfaces (`--panel`, `--raise`), hairlines (`--line`, `--line-strong`), text and `--mute`. One signal, a cyan-to-violet trace (`--s1`, `--s2`), which only marks the live path and focus, plus a faint glow behind the opening. Never use it as decoration.

## Type
Geist for everything, tight tracking on headings. Geist Mono only for real code identifiers (`.code`). Steps: `t-hero`, `t-title`, `t-sub`, `t-lead`, body, `t-small`.

## Parts
- **System map** (`components/SystemMap.tsx`, data in `lib/cinch-system.ts`): zones, nodes, numbered pins and wires measured from the DOM, so it reflows on any width. Every step must match what the code does.
- **Rows:** hairline-separated rows for systems, decisions, integrations and experience. Rounded tiles only for the counted facts.
- **Buttons:** `btn` and `btn-solid`. Links are underlined text.

## Rules
- No portrait. No clothing or product styling as the site's concept.
- Every number is counted from a repository or a production database. Recount before changing one.
- Plain American English, no em dashes.
- Motion: only the trace through the map. It respects reduced motion.
