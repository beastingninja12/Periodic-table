# Periodic Events (React + TS + Vite)

Interactive, SVG-based remake of the "Periodic Table of Windows Events" (no PNG overlay).

## Quick start

1. Ensure Node.js 18+ is installed.
2. Install deps:
   ```bash
   npm i
   ```
3. Start dev server:
   ```bash
   npm run dev
   ```
4. Open the URL printed by Vite.

## Data-driven layout (no image)

The table is rendered entirely with SVG, using data from `windows_events_starter.json`. Each event becomes a tile with category color, and the grid auto-lays out by category. You can toggle admin mode to drag/resize tiles and export/import their positions.

## Data model

Event tiles are produced from `windows_events_starter.json` via `src/data/events.ts`:

```ts
type EventTile = {
  id: number
  displayId?: string // e.g., "Sysmon 1"
  short: string
  name: string
  category: string
  description: string
  tip?: string
  triageTips?: string[]
  queries?: { kql?: string; splunk?: string; elastic?: string }
  severity?: 'low' | 'medium' | 'high' | 'critical'
  mitre?: string[]
  channel?: 'Security' | 'Sysmon' | 'Directory Service' | 'Other'
  bbox: [number, number, number, number] // [x, y, w, h] in SVG viewBox units
}
```

Use Admin mode to visually arrange tiles. Positions persist in `localStorage` and can be exported/imported as JSON.

## Notes

- TailwindCSS is configured with a dark theme and utility-first classes.
- Minimal shadcn-style UI primitives (`Card`, `Button`) are included without the generator.
- The SVG uses `foreignObject` to render tile content with Tailwind.


