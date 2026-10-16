# Silicon City — progress

## M0 Scaffold — done (2026-10-17)
- Next.js 16.4 (App Router, Turbopack, Tailwind 4), R3F 9 + drei 10 + three 0.186, Lenis 1.3.
- Static export: `output: "export"`, `trailingSlash`, unoptimized images → `npm run build` emits `out/`.
- Content model: `src/content/projects.ts` (7 projects → districts; credit notes on MARK XLVII, Hughes, PlacementIQ).
- Routes: `/` (canvas + sections `data-station` = intro/districts/about/contact), `/work/[slug]` (SSG, `dynamicParams=false`).
- Scene: `components/scene/SceneCanvas` (client-only via `next/dynamic` ssr:false) → `Scene.tsx` placeholder chip box.
- `components/SmoothScroll.tsx`: Lenis, skipped under reduced motion.
- Build + lint clean; all 7 case-study routes return 200, unknown slug 404.

## M1 Die generator — done (2026-10-17)
- `src/scene/floorplan.ts`: mulberry32 seed → core split into 7 districts (largest-first, bus gaps) → recursive
  block subdivision (local gaps). Every split line becomes a trace (level 0 bus / level 1 local). Pad ring (18/side) + seal ring.
  Block kinds: 0 logic tower (windows), 1 SRAM macro (dense grid), 2 low slab; pads are kind 3.
- `src/scene/Die.tsx`: 3 draw calls + ground. Custom ShaderMaterials: top-face routing grid, lit cells, glowing
  district-accent rims, side metal bands + windows, fake AO, squared-exp fog. Traces carry cyan data pulses
  (pulled forward from M2). Shared module-level `uTime` (wrapped mod 1000).
- `Scene.tsx`: bloom (threshold 0.9, mipmapBlur) + ACES tone mapping + vignette; `flat` renderer. Debug params
  `?seed=N`, `?post=0`. Camera fixed at [19,17,23] → look-at (-4.5,0,3) so the die sits right of the hero text; slow drift.
- Screens checked at 1440×900 and 390×844, seed 2026.
- Security: `npm audit` 5 highs = one advisory (braces, GHSA-vfj7-8cjw-p6xm) via eslint-config-next → fast-glob.
  Dev/lint-only, never shipped; no patched braces exists; `audit fix --force` would downgrade to Next 14 config. Accepted.

## M2 Light — done (2026-10-17)
- `src/scene/palettes.ts`: Spectrum / Copper & Signal / Cold Silicon. **Ryan chose Copper & Signal** (default) and
  the current glow/grain level. Others kept for `?palette=` comparison only. CSS tokens in `globals.css` mirror it.
- Shaders read palette uniforms (uCopper, uSignal, uBody, uGround, uAccent[7]). Rare "hot" cells/windows in signal
  colour for sparkle; comet-tailed pulses, ~55% of local traces active, per-trace direction; copper light spill off the die edge.
- Post: Bloom (0.85 threshold, 1.5 intensity, mipmap) → AgX tone mapping → film grain (Noise, screen 0.35) → vignette.
- Gotcha: `active` is a reserved GLSL word — shader failed silently except for console errors.

## Next: M3 Camera
Packaged chip (RG-2026 lid) → die → city dive on scroll; stations per district; reduced-motion path; fix mobile hero framing.

## Open issues
- Screenshots work: Chrome installed (Homebrew). Serve `out/` on :4173 and use Playwright MCP.
- Project copy is minimal (from memory notes); flesh out highlights/stack per repo in M5.
- Fonts (Geist) and palette in `globals.css` are placeholders until M2.
- Mobile hero text sits over busy blocks → needs a per-breakpoint camera framing / scrim (M3).
- Screenshot tip: take Playwright screenshots in a separate turn after waiting; parallel calls fire before the canvas mounts.
