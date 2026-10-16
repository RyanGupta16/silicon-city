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

## M3 Camera — done (2026-10-17), Ryan approved the flow
- Stations (`src/scene/stations.ts`): every `[data-station]` section is a stop; a station is "reached" when the
  section centre crosses the viewport centre. Order: package → floorplan → d0..d6 → about → contact.
- `src/scene/CameraRig.tsx`: poses per key (districts: close, varied angle, ≥5 high so it clears towers),
  smoothstep between stations + exponential damping + idle sway. Framing via `camera.setViewOffset`
  (subject right of copy on desktop, above it on portrait); portrait pulls the wide shots back 1.75×.
- `src/scene/Package.tsx`: QFP-88 gold pins + canvas-etched lid ("RG-2026 · SILICON CITY · 7-CORE") on a tall block
  hiding the city; lifts (quadratic), tilts and fades during package → floorplan.
- `rigState` (module singleton) bridges canvas → HTML: `Hud.tsx` shows block part/name, target coords in µm,
  scroll "scan chain" bar.
- Home page: one panel per station (frosted card), floorplan list, per-district cards linking to `/work/[slug]`.
- Reduced motion: no Lenis, hard cuts between stations masked by a 350 ms fade (`#scene-fade`), lid stays until cut.
- Lint: React Compiler rules forbid mutating hook/prop values — keep per-frame scratch at module scope,
  read camera from `useFrame` state, let each component animate its own refs.
- Screens: `.playwright-mcp/m3-*.jpeg` (desktop: package, lift35, floorplan, d0, d3, about, contact; mobile; reduced).

## M4 Districts — done (2026-10-17), per Ryan's brief
Brief: the visited project must outshine, look like its project, explain itself, link out, and clicking it goes
"deeper into the universe" to a detail page.
- Content (`src/content/projects.ts`) rewritten from the repos: summary, problem, built[], metrics[], stack,
  credit, `live`/`repo` (public repos only; vigiledev + nexus repos are private → no GitHub link).
- Spotlight: `rigState.focus[7]` (rig) → damped `uFocus`/`uDim` uniforms; focused district ×1.7, others ×0.25,
  traces/ground dim too.
- Signatures (GLSL `signature()` in Die.tsx, blocks + ground): RecoverOps decision sweep · VigileAI sealed
  perimeter + audit packet · ECHO firing neurons · MARK XLVII sound ripples · NEXUS frames streaming up walls ·
  Hughes radar sweep · PlacementIQ boot sequence.
- Canvas + HUD moved to the root layout → persists across navigation. `/work/[slug]` sections `w-hero`/`w-body`
  resolve to `w{i}-hero` (rooftop view) / `w{i}-body` (pulled back, slow orbit). Entering = one continuous flight.
- Hotspots: clicking any building enters its district (cursor: pointer). Layering: canvas `z-0`, `main`
  `relative z-10 pointer-events-none`, panels `pointer-events-auto`.
- Home cards: summary, stack, ENTER DISTRICT, LIVE ↗ / GITHUB ↗ (or PRIVATE BUILD). Case study = datasheet:
  overview, problem, what I built, characteristics, stack, credit, links, NEXT district. Back link → `/#d{i}`.

### M4b — legibility pass (Ryan: districts must be obviously identifiable, floorplan in a labelling style)
- Floor demarcation: every district gets an etched boundary + corner brackets in the ground shader (copper; cyan when focused).
- Callout labels: `scene/LabelProjector.tsx` projects anchors → `rigState.labels`; `components/scene/DistrictLabels.tsx`
  is a DOM overlay (number, title; when active also part/name + "◉ signature" explaining the motif). Clickable → enter.
  Clamped to the viewport. drei `<Html>` was dropped: under React 19 one of its roots never mounts (label 01 missing).
- Floorplan station = `components/DieMap.tsx`: SVG schematic of the real layout (same `DIE_SEED`) + numbered legend,
  linking to `#d{i}`. Cards numbered "0i / 07". Floorplan camera reframed so die + labels sit right of the map.

## Next: M5 Pages
About + contact copy, ECHO live demo embed, Latent Space moment in Neural Core.

## Open issues
- Ryan to confirm: NEXUS has a "Group23" report in the repo — credit teammates? (all 34 commits are Ryan's).
- Ryan to verify case-study facts (written from READMEs/specs; VigileAI AI modules may be partly in progress).
- Screenshots work: Chrome installed (Homebrew). Serve `out/` on :4173 and use Playwright MCP.
- Project copy is minimal (from memory notes); flesh out highlights/stack per repo in M5.
- Fonts (Geist) and palette in `globals.css` are placeholders until M2.
- Moiré on fine rooftop grids at wide shots (floorplan on mobile) → fade grid by `fwidth` in M6.
- Pulses/blinks still animate under reduced motion; consider freezing `uTime` (M6).
- Screenshot tip: take Playwright screenshots in a separate turn after waiting; parallel calls fire before the canvas mounts.
