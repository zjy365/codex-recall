# Design

## Product Register

This is a product UI. Design serves retrieval speed, trust, and session inspection. It is not a landing page.

## Visual Thesis

Vercel-style productivity shell: white and neutral gray surfaces, black primary emphasis, crisp 1px borders, compact rows, and no decorative background treatment.

## Palette

- Background: `oklch(0.99 0 0)`
- Surface: `oklch(1 0 0)`
- Muted surface: `oklch(0.97 0 0)`
- Border: `oklch(0.92 0 0)`
- Input border: `oklch(0.94 0 0)`
- Foreground: `oklch(0 0 0)`
- Muted foreground: `oklch(0.44 0 0)`
- Primary: `oklch(0 0 0)`

## Typography

Use one sans family across the interface: `Geist, Inter, ui-sans-serif, system-ui, sans-serif`. Use `Geist Mono, SFMono-Regular, Consolas, monospace` for thread ids, paths, and transcript blocks. Product typography stays fixed-size and compact; no hero-scale type.

## Components

- Search input: primary working control, black border, clear label, full keyboard focus ring.
- Selects: shadcn/Radix Select, not native select, with portal content and consistent focus states.
- Buttons: shadcn-style buttons with one vocabulary for copy and refresh actions.
- Badges: small neutral chips for tags and source counts.
- Result rows: list-first, not card grid. Selection uses a light neutral surface and thin black inset marker.
- Detail panel: copy actions first, then metadata, then transcript excerpts.

## Layout

Desktop uses a three-pane app shell: filters, result list, detail. Mobile stacks the same workflow: topbar, filters, results, details. Backgrounds remain simple and structural, no decorative sections.

## Interaction

State changes use subtle 120-180 ms transitions for hover, focus, and selected states. No page-load choreography. Reduced motion should keep the interface instant and readable.

## Do

- Keep the UI dense but readable.
- Use neutral colors and alignment to create hierarchy.
- Make long paths and transcript text wrap safely.
- Preserve copyable identifiers and local diagnostics.

## Don't

- Do not add landing-page sections, hero copy, decorative gradients, pink/cream tints, or promotional cards.
- Do not use native select controls.
- Do not over-round panels or create nested card stacks.
