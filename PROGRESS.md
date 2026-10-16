# Silicon City — progress

## M0 Scaffold — done (2026-10-17)
- Next.js 16.4 (App Router, Turbopack, Tailwind 4), R3F 9 + drei 10 + three 0.186, Lenis 1.3.
- Static export: `output: "export"`, `trailingSlash`, unoptimized images → `npm run build` emits `out/`.
- Content model: `src/content/projects.ts` (7 projects → districts; credit notes on MARK XLVII, Hughes, PlacementIQ).
- Routes: `/` (canvas + sections `data-station` = intro/districts/about/contact), `/work/[slug]` (SSG, `dynamicParams=false`).
- Scene: `components/scene/SceneCanvas` (client-only via `next/dynamic` ssr:false) → `Scene.tsx` placeholder chip box.
- `components/SmoothScroll.tsx`: Lenis, skipped under reduced motion.
- Build + lint clean; all 7 case-study routes return 200, unknown slug 404.

## Next: M1 Die generator
Seeded recursive-split floorplan, instanced blocks, trace network — replaces the `Chip` placeholder in `Scene.tsx`.

## Open issues
- Screenshot verification blocked: Playwright MCP needs Chrome (`npx playwright install chrome`). Needed by M2.
- Project copy is minimal (from memory notes); flesh out highlights/stack per repo in M5.
- Fonts (Geist) and palette in `globals.css` are placeholders until M2.
- `npm audit` reports 5 high-severity issues in the scaffold's deps; not triaged.
