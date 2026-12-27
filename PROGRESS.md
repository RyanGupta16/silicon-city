# Silicon City — progress

M15 is the current state, on top of M14 and M13. Everything after those is history, and files it names may be gone.

## M15 — house lights down (2026-12-27, pushed to main)
Ryan, on the map with a project pointed at: "this looks so bad". The board was as bright as the city, pointing put seven of
the eight districts out, the rows faded into the circuit behind them, and eight labels said the same as the list.
- Light: every stop says how bright the board and the package are lit (`house` in `CameraRig.tsx`, `uHouse` in
  `materials.ts`). Around the open city they go down and the city lights its own frame (`uSpill`). The lid and the project
  objects keep their light. The shade beside the copy now reaches the end of its lines (`Finish.tsx`).
- Map: lower and closer, so there are lit fronts instead of roofs, and it steps back in squarer windows so nothing is cut
  off. Each district's lamps lean toward its project's colour (`uAtlas`).
- Pointing: list and map answer each other (`rigState.lit`). The district comes up in its colour, its name opens into a card,
  the other names close to dots, and the rest of the city turns down a little without going out. Rows never fade.
- Entrance (`mouth`): over the ledge instead of behind it, on phones as well.
- Clicking the closed chip twice no longer opens whatever comes under the pointer on the way in (`riding`).
- On large monitors (100rem × 60rem and up) the type grows with the picture.

## M14 — only what can be seen can be clicked (2026-12-27, pushed to main)
Ryan: hovering the closed chip already found the districts under it. Fix that and every small thing like it.
- Pointing: one rule for the whole scene in `src/scene/pointing.ts`. Nothing answers before the first picture, through the lid
  or the package wall, in the dark beside the copy, or while it's folded away. Tags and the hand go when the page moves on.
  Buildings and displays show the hand; a drag never opens a page; a project's own object isn't a link on its own page.
- The closed chip lifts its lid a little under the pointer, and a click on it (or on "Scroll to look inside") rides in.
- Search: Enter no longer also presses the button behind the box, the page stays put behind it, Escape closes only the box,
  the PDF downloads, "Home" goes to the top. Exploring leaves the browser's zoom keys alone.
- If the graphics card drops the picture, the photograph stands in, and the scene is rebuilt when the card returns.
- Security: `scripts/csp.mjs` runs after `next build` and writes a Content-Security-Policy with script hashes into every page.
  The rules a page can't set itself are in `vercel.json`. A new outside script, frame or request has to be added there first.
- Printing any page gives black on white with the charts.

## M13 — the closed chip, and landmarks worth stopping for (2026-12-26, local only, not pushed)
Ryan on M12: empty behind the chip, the city should stay hidden until you scroll, a more cinematic start, the aerial view
rendered badly, better landmarks (a realistic arc reactor), random content on the Hughes display, a more fashionable city,
a random "count the code" page, and a big company's level of finish in the details and the copy.
- Opening: the page starts on a closed processor. Its lid lifts a hair, the camera goes in under it, walks the avenue and
  climbs out over the roofs (stops `hero`, `seam`, `mouth`, `avenue`, `rise`, `index`; `Package.tsx`, `CameraRig.tsx`).
- Board: `circuit.ts` lays out a real one round the processor (regulators, coils, memory, connectors), so no view is empty.
- Landmarks: eight objects in `scripts/models/objects.mjs`, 195 parts, 404,000 triangles near and 88,000 from afar, with
  soft shading traced at build time (`tracer.mjs`). `npm run models` takes 12 s, and only redoes what changed.
- City: eight low building forms and five tall ones, with gardens, decks, pools and folded metal on the roofs (`architecture.ts`).
- Displays: laid out like slides, a sentence that says what is shown and one figure (`screens.ts`, data in `results.ts`).
- Page: "How this site is made" (`Anatomy.tsx`) and "What I work with" (`Languages.tsx`) replace the four city-making stops.
  Case studies got "Show the numbers" (`Figures.tsx`) and a map with previous and next (`CityMap.tsx`).
- The lens (`Finish.tsx`): the scene goes into a 4x antialiased picture, then contact shadows, focus, glow and grade.
  `pace.ts` gives up sharpness before frames, and only ever steps down.
- Start-up: the pieces join one a frame (`InTurn` in `Scene.tsx`), shaders compile in the background, and the first picture
  fades up out of the page's charcoal once they're ready, or after 8 s. `<Finish>` has to be mounted from the start: without
  it React Three Fiber draws the raw scene itself and the page flashes.
- Header: on the home page's wide layout the strip ends under the links and must not touch a heading. Pages that scroll
  under the menu keep the tall strip.
- Preview pictures: `public/og.jpg`, `public/poster.jpg` and one per project in `public/og/`, all shots of the real scene.
- Checked on the production build: 57 of 57 interaction tests in Chrome, 56 of 56 in Firefox, 54 of 56 in WebKit (the two are
  Safari not tabbing to links by default); 60 fps down the whole page at 2160x1350 in Chrome and Firefox, 64 on average in WebKit with
  one frame in eleven over 20 ms;
  no near-blank position out of 71 on the home page (desktop and phone), a case study and the résumé;
  no WCAG 2.2 AA violation found by axe at 9 stops and 9 other pages, desktop and phone; every line of the home page at 4.5:1
  or better against the picture behind it (3:1 for large type); copy fits at 8 window sizes, 360x740 to 1920x950; the page without WebGL.
  First text 0.26 s and blocking time 38 ms on a desktop, 0.67 s and 427 ms on a simulated slow phone.
- Not checked: a real phone, Safari itself (its engine was), Windows, Lighthouse.

## M12 — the city is the code (2026-12-25, local only, not pushed)
Ryan rated M11 6/10: the city looked random and unrealistic, the scroll wasn't fluent, copy must be real data only, and
the site should show website-building skill without saying so.
- City: one building per source file, a floor per ten lines. `npm run city` measures the repositories into
  `content/city.json`; `plan.ts` lays it out, `architecture.ts` builds it (one mesh), `cityMaterial.ts` draws it.
  Repository paths live in `city-sources.json` (git-ignored). Private projects are sizes and languages only.
- Life: traffic, people, trees and lamps (`StreetLife.tsx`), a clock tower on Gurugram time, this site as eighth district.
- Camera: one Hermite curve through every stop, a critically damped spring on the scroll (`CameraRig.tsx`).
- Page: `Reel.tsx` (pinned copy, handed over along a line) replaces `ProjectStage.tsx`. Order: hero, avenue, street,
  index, d0-d7, data, massing, facades, light, about, contact.
- Two arrangements, one rule: `wide` in `globals.css` and `isWide` in `stations.ts`. Copy beside the scene, or below it on
  phones, upright tablets and half-screen windows. Side margins come from `--gutter`.
- New: explore mode (`explore.ts`), street map (`CityMap.tsx`), names and tags (`CityLabels.tsx`), map key (`Legend.tsx`).
- Drawing: post-processing library removed. The grade runs in three's tone-mapping chunk, the glow comes from the frame
  before (`Finish.tsx`), and shadows are redrawn only when they'd look different (`Scene.tsx`).
- JobPilot copy is in the past tense: its database (read on 25 December 2026) shows no runs after 22 December.
- Checked on the production build: 45 interaction tests in Chrome and Firefox (WebKit too, with Option+Tab for links, as
  Safari does); copy on screen at all 2,225 scroll positions tried, at four window sizes; 60 fps at 2880x1800 in all
  three; 60 fps on an emulated phone with a 4x slower processor; first text at 0.16 s; at most 133 draw calls; the page
  without WebGL; eleven window shapes from 390x844 to 2560x1080.
- Not checked: a real phone, Safari itself (its engine was), Lighthouse.
- Gotchas: `next dev` can keep serving old CSS; save globals.css again and look for a string only the new rule has. Clamp
  anything inside `exp()`, or antialiased edges overflow. A new canvas must draw its shadows on the first frame. The canvas
  has no alpha, so copies of it are RGB. Section links leave a hash in the address; `SmoothScroll.tsx` drops it once you
  move on, or Back loses your place.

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

## M7 — decap, system diagrams, polish (2026-12-25, local only, not pushed)
- `Package.tsx`: translucent lid with an X-ray inspection beam (city visible inside), 88 gold bond wires with signal
  pulses (one merged mesh), pin power-on sequence. Hero pose moved to a three-quarter view on landscape.
- Case studies: `SystemTrace` signal-path diagram per project (`content/pipelines.ts`; restate projects.ts only).
- `Console`: ⌘K jump by project or technology.
- Added: `icon.svg` + `apple-icon.png` (live site still served the Next.js favicon), manifest, Person JSON-LD, skip
  link, focus rings, README, `vercel.json` security headers (take effect on next deploy).
- Removed: unused palettes and `?seed` / `?palette` / `?post` debug params, unused `uBody`.
- Fixed: RecoverOps sweep washing parks out to white; district callout overlapping case-study copy and phone HUD.

## M11 — charcoal, and displays that explain (2026-12-25, local only, not pushed)
Ryan chose: less blue, richer displays, motion unchanged.
- Backdrop, board, streets and screens went from navy to charcoal (`#222326`); project colours and gold are unchanged.
- Each display holds its result for 5 s after you arrive, then shows how the project works for 10 s, and repeats
  (`viewAt` in `screens.ts`). Under reduced motion it stays on the result.
- Performance on this Mac at 2880x1800: median 16.7 ms, p99 16.8.

## M10 — dusk edition (2026-12-25, local only, not pushed)
Supersedes M9's colours: Ryan found black and white dull, the scroll blank between projects, and wanted displays back.
- Colour: `hues.ts`; dusk light in `Studio.tsx`; tinted stone and lit windows in `City.tsx`; enamel in `Exhibits.tsx`.
- Displays: `screens.ts` (drawing) and `Displays.tsx` (unroll, turn to the camera, at most one upload per frame).
- Lid: a live floorplan of the seven projects; clicking a quarter opens its case study.
- Copy: `ProjectStage.tsx` pins it and swaps it halfway between two stops, with a coloured progress bar per project.
  Scroll scan: 25 of 91 positions were near-blank before, 0 of 71 after, on desktop and phone.
- Performance on this Mac at 2880x1800: median 16.7 ms, p95 16.8, about 1% of frames late.
- Gotcha: `next dev` sometimes keeps serving old CSS after an edit from outside an editor; save globals.css again.
- Not checked: a real phone (up to 137 draw calls in wide views, over the 60 budget), Safari, Firefox, Lighthouse.

## M9 — formal edition (2026-12-25, local only, not pushed)
Supersedes M8's look: Ryan judged it "AI slop" and "kiddish". The chip, city and camera path stay.
- Look: bright studio, paper/ink/gold. `Studio.tsx` (soft boxes, key light, haze), `materials.ts` (six physical
  materials), `City.tsx` (maquette city on thin-film silicon), `Package.tsx`, `Board.tsx`.
- Models: `scripts/models.mjs` -> `public/models/exhibits.bin` (gzipped .glb, 1.87 MB; `npm run models`). 283 parts;
  a per-part table (travel, order, motion, pivot) sits in the file's extras and is applied on the GPU in `Exhibits.tsx`.
- Motion: `rigState.approach[i]` scrubs each object apart and together with the scroll; `rigState.veil` clears the
  paper behind the copy between two objects; `rigState.hover` leans the camera toward a project in the index.
- Removed: City/Layout/Thermal views, scale bar, trains, drones, signs, beams, per-project colours, Martian Mono,
  `shaders.ts`, `uniforms.ts`, `inspect.ts`, `palettes.ts`, `exhibitKit.ts`, `Die.tsx`, `DistrictNames.tsx`.
- Performance: 60 fps at 2880x1800 on an M4 (median 16.7 ms). Ambient occlusion halved that for almost no visible
  gain, so it's out. Shadows redraw every 2nd frame (3rd on phones); count frames yourself, not `gl.info.render.frame`.
- Not checked: a real phone, Safari and Firefox, Lighthouse.

## M8 — board, street flight, inspection views, experiments (2026-12-25, local only, not pushed)
Supersedes the M7 look and the "datasheet" résumé page. The earlier edition is kept at local ref `refs/editions/sonnet-5.6`.
- World: the chip now sits on a circuit board (`Board.tsx` parts + traces in the ground shader). All GLSL lives in
  `shaders.ts`; shared uniforms in `uniforms.ts`.
- Exhibits (replaces the M4f landmark towers, their ornaments and M5's Latent Space cloud): each district has a round
  plaza with one structure that shows what its project does. RecoverOps: cards on bars ranked by uplift, payments
  passing a 29-rule gate. VigileAI: case reports read into a capsule, a signed report, a stacked audit log. ECHO:
  four unrolled networks writing "once upon a time". MARK: arc reactor with a voice ring over the 11 agents.
  NEXUS: video player, gamepad, clips flying into R2. Hughes: polar orbits, dishes, one terminal down.
  PlacementIQ: campus, cap, résumé matched to a job. Geometry in `exhibitKit.ts` (merged: 2 draw calls), motion and
  looks in `exhibitVert`/`exhibitFrag`, mounted by `Exhibits.tsx`. Labels come from one canvas texture.
- Camera (`CameraRig.tsx`): stations package, street-in, street-out, index, d0–d6, about, craft, contact. Plaza
  positions and camera sides are the `PLAZAS` table in `floorplan.ts`, chosen so no exhibit blocks another. Every
  camera looks roughly north; `crane()` swings at most 18° between districts, easing back and up in the middle, and
  the view holds still at each stop. `heightCap` keeps buildings low in front of each exhibit.
- Views: City / Layout / Thermal (`inspect.ts`). A pick lasts until the page itself asks for another view ("craft").
- Type: Archivo (width axis for headlines) + Martian Mono for measurements only. Sentence case, no boxed panels;
  `--neon` carries the project colour.
- Case studies: one hands-on experiment each (`components/labs`), above the system diagram.
- Removed: DieMap, DistrictLabels, LabelProjector, the PDF scanner bay, fake HUD readouts (coordinates, clock).
- Fixed: the drei PerformanceMonitor fallback dropped fast machines to 1x resolution after ~10 s; now it only steps
  down when frames are slow. Reduced motion cuts to the nearest stop instead of lagging one behind.
- Not checked: a real phone's frame rate, Safari and Firefox, Lighthouse.
- Facts: the corrections in origin/main (46b57a8, 37d5794) are applied to the working tree and to `pipelines.ts` and
  `profile.ts`. The local branch is still two commits behind origin/main: bring those in before committing.
- `public/Ryan_Gupta_Resume.pdf` still has the old figures (see Open issues); the page and the PDF now differ.
