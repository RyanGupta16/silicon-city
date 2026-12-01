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

## M4c — "3050 New York" city pass (2026-10-18, Ryan's brief: die should read as a realistic futuristic NYC)
- `floorplan.ts`: district split unchanged (same seed → same DieMap). Inside each district: Manhattan grid (avenues
  N–S ~1.25 apart, cross streets ~0.46), lots per block, a per-district skyline hub (gaussian height field).
  Building types: brick walk-ups + water tanks, masonry mid-rise, art-deco setback towers + spires, glass towers on
  podiums with crown tiers, supertall pencils. Broadway diagonal (lots carved, Times Square billboards where it
  crosses midtown), Central Park + reservoir in the biggest district, pocket parks. 3050 layer: sky bridges,
  holographic halo rings on supertalls, flying-traffic lanes above avenues and buses. Everything ≤ 4.9 (lid height).
- `Die.tsx`: 7 draw calls (ground, streets, parts, spires, tanks, halos, lanes). Facades: floors/bays with whole
  floors lit like offices, warm vs LED light by type, sky-reflecting glass, storefront ground floors, lit crowns in
  district accent, LED corner strips; anti-moiré fade to the average via `fwidth`. Streets: asphalt + copper trace
  (chip read) + headlight/tail-light trails + sodium lamps. Rivers around the island with light glints; pads = piers.
- Fixed latent NaN: RecoverOps signature used `pow(negative, 2.0)` → bloom white blobs. All shaders now end with a
  NaN/Inf guard + clamp (`safeChunk`).
- Screens: `.playwright-mcp/nyc-*.jpeg`. Playwright MCP browser renders at ~1 fps (window throttled) → use the
  scratchpad `shot.mjs` (playwright-core + system Chrome, headed, throttling flags) instead.
- Open: wide/top-down views read as a textured die more than a skyline (by design?); towers look a bit grey on
  mobile at distance.

### M4d — district colour + detail pass (2026-10-18)
- `palettes.ts` `neon[7]` per district: RecoverOps amber · VigileAI mint · ECHO violet · MARK XLVII red ·
  NEXUS magenta · Hughes blue · PlacementIQ yellow. Drives crowns, LED strips, spire chevrons, halos, storefronts,
  blade signs, billboards, glass-window tint, wet-street reflections, sidewalk tint.
- New details: green roofs, solar arrays, rooftop pools (part flag bits 4/8/16), vertical neon blade signs (32),
  zebra crossings, wet asphalt. New meshes: searchlight beams (district landmark + some tall towers; hidden until the
  lid lifts via `uLift`, fade near camera) and rooftop holo-screens (bar chart / ticker / waveform). 9 draw calls.

### M4e — realism + futurism pass (2026-10-18)
- Light-pollution haze (`palette.haze`) in the shared fog chunk: warm, low, thins with height and off the die.
- Building variety: `Part.shape` 0 box · 1 round glass drum (cylinder mesh, `ROUND` define) · 2 twisting tapered
  supertall (24-segment box, vertex twist, `TWIST` define). One block shader for all three; facade coords (u, corner
  distance, roof edge) computed per shape. Per-building occupancy: some towers nearly dark, some fully lit.
- Facade megascreens (flag 64) on big shafts; `screenPattern()` shared with rooftop holo-screens.
- Maglev: guideways over every boulevard + waterfront ring at y 0.55 on concrete pylons (kind 9, not clickable),
  trains with lit windows/headlights moving in the rail shader. Drone swarms: 1120 blinking points orbiting skylines.
- Unfocused districts' beams dimmed to 12% so they don't smear across close-ups. ~14 draw calls, 60 fps.

### M4f — landmarks + map names (2026-11-27)
- `floorplan.ts`: every district gets a master landmark tower (h 4.35, flag 128) on a two-block site by its skyline
  hub; all other buildings capped at 3.4 so the landmark reads. Ornaments (`Feature`): neuron orbs, arc reactor,
  satellite dish, shield dome, landing deck. `STYLE[district]` biases architecture per project (VigileAI stone
  fortress, ECHO organic curves, NEXUS video walls, PlacementIQ old town).
- `scene/DistrictNames.tsx`: holographic LED name signs over each landmark (canvas texture, dot-matrix shader,
  wipe-in), visible in aerial views only; clickable → enter. DOM callouts (`DistrictLabels`) now show only for the
  focused district. Screens: scratchpad `shots/m4f-*.jpeg`.

## M5 Pages — done (2026-11-27)
- About + contact: `src/content/profile.ts` (verified facts only; `email`/`linkedin`/`resume` optional, render when
  set). Contact = "I/O pad ring" list, pads numbered in order.
- ECHO live demo: `Project.demo` → `components/LiveDemo.tsx`, click-to-boot sandboxed iframe of the GitHub Pages
  build (verified generating stories, no console errors).
- Latent Space moment: `scene/LatentSpace.tsx`, 2.6k-point hidden-state cloud around ECHO's spire (4 model
  clusters, forward-pass shell, tokens arcing between clusters), alpha = `rigState.focus[ECHO]`. Module-scope
  uniforms (React Compiler lint).

## M6 Ship — done except deploy (2026-11-27)
- SEO: `lib/site.ts` (NEXT_PUBLIC_SITE_URL → VERCEL_PROJECT_PRODUCTION_URL → localhost), metadataBase, title
  template, OG/Twitter card `public/og.jpg` (real render), per-case-study canonical/OG, `robots.ts`, `sitemap.ts`,
  styled `not-found.tsx`, theme-color viewport.
- Resilience: WebGL check + error boundary in `SceneCanvas` → `public/poster.jpg` fallback (tested with WebGL off).
- Mobile: DPR capped at 1.5 on coarse pointers / <768 px. About panel trimmed on phones.
- Reduced motion: shader time frozen in Die, DistrictNames, LatentSpace (`STILL`).
- Rescan fixes: hidden district signs no longer raycast (fake hovers); NEXUS live link removed (Vercel
  DEPLOYMENT_NOT_FOUND); package-lock.json restored; broken `echo` symlink removed.
- Verified: all 8 routes load with 0 console errors, anchors + enter/back flight, keyboard tab order, 404.html.
- Screens + sweep scripts: scratchpad `shot.mjs` / `check.mjs` (playwright-core + system Chrome, serve `out/` on :4173).

### Pre-launch (2026-11-28)
- Next.js 16.4.2 → 16.4.6 (security; 7 moderate advisories), `experimental.agentUpgrade: "security"`. Audit clean.
- Readability pass: `--muted` lifted to #aba3bb, panels 85% opaque + blur-md, 9/10 px type → 10/11 px, HUD above
  content (z-20) with an opaque top scrim + text shadow, hero text shadow, larger sign subtitle.

### Résumé page (2026-11-28)
- `/resume/` = chip datasheet of the résumé (`src/content/resume.ts`, transcribed from `public/Ryan_Gupta_Resume.pdf`;
  `**bold**` = PDF bold). `components/ResumeSheet.tsx`: hero (specs grid, pads, buttons) + sticky view switch
  DATASHEET | ORIGINAL PDF (PDF in a framed "scanner bay" iframe on ≥sm; phones get open/download buttons) + download.
  Entries link to their district (`district` slug). Camera stations `r-hero` (low skyline) → `r-body` (high pass).
- Entry points: always-on RÉSUMÉ pad in the HUD (hidden on /resume), hero VIEW RÉSUMÉ / DOWNLOAD PDF, contact pad.
  `profile.ts` now has email + LinkedIn (from the résumé). Sitemap includes /resume/.
- When the PDF changes: replace `public/Ryan_Gupta_Resume.pdf` and update `resume.ts` to match.

## Launch (2026-12-01) — LIVE at https://rgchip.vercel.app (NEXT_PUBLIC_SITE_URL set in Vercel; ryan-gupta.vercel.app and silicon-city-three.vercel.app also serve it)
- GitHub: RyanGupta16/silicon-city (public). Vercel project `silicon-city`, Git-connected: every push to `main` deploys.
- Live links added: RecoverOps, VigileAI, NEXUS (nexusgame.buzz). MARK XLVII published as RyanGupta16/Mark-XLVII (CC BY-NC fork, credited).
- District 04 is now "MARK XLVII × JobPilot" (AGT-04 · Agent Core); numbers come from ~/JobPilot/data/jobs.db, never invented.
- Pre-launch audit: copy rewritten for recruiters (hero pitch, About, contact), facts checked against repos, dates match the
  résumé PDF, About panel fits 1280×720, metric grids size to their count, SEO title "Ryan Gupta · Software Engineer".
- Ryan's decisions: keep phone number in the public PDF; open to relocation + remote; site dates follow the résumé.

## Open issues
- Résumé PDF still says "on-site in Gurugram from December 2026" and NEXUS "32 routes, 18-table" (repo: 34 pages, 24 tables).
- PlacementIQ README (public, linked) still describes the old vanilla-JS version.
- JobPilot numbers are a snapshot (2026-12-01); refresh from jobs.db now and then. Add interview/offer outcomes when they exist.
- Custom domain: update NEXT_PUBLIC_SITE_URL in Vercel if the address changes again.
- Lighthouse pass on the live URL not yet run.
