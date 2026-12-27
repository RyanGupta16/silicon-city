---
name: silicon-city
description: Design bible and build plan for Ryan Gupta's personal website "Silicon City" — a procedural city that is also a microchip, where each project is a district on the die. Use for any work on this website (design, 3D scene, content, pages, deployment). Load together with procedural-webgl.
---

# Silicon City

## Concept
A city at dusk inside a processor, built from Ryan's own source code: one building per file, one floor per ten lines, a
district per project. Zoom out: a closed processor with an engraved nickel lid, on a full circuit board. Zoom in: eight
machined objects, one per district, each on its own square.
The site says "engineer" at first glance and nobody else has it.

**Nothing in the city is random.** Position, height, material and block all come from `src/content/city.json`. If
something new is added, it has to stand for something too.

**Signature moment:** the first screen shows only the closed processor, never the city. On scroll the lid lifts a hair and
light escapes, the camera goes in under it, walks the avenue and climbs out over the roofs. Then the projects, how the site
is made, about and contact. Everything else stays quiet.

## Districts (project → chip block)
| District | Project | Why it fits |
|---|---|---|
| Decision Engine (ALU) | RecoverOps | causal-uplift ranking, policy gate |
| Secure Enclave | VigileAI | 21 CFR Part 11, audit triggers, e-signatures |
| Neural Core (NPU) | ECHO | RNN/LSTM/GRU, live ONNX inference |
| Audio / Sensor Hub | MARK XLVII (JARVIS) | wake word, VAD, vision |
| Media Engine | NEXUS | video pipeline, HLS, R2 uploads |
| RF / Baseband Modem | Hughes OneWeb Portal | satellite terminals (internship) |
| Boot ROM | PlacementIQ | the first project — where it all started |
| Eighth district | This website | the chip itself in miniature, with the same city on it |

Project facts, paths and credit rules: see memory `portfolio-projects`. Credit only Ryan's own work on
MARK XLVII (fork) and Hughes (frontend only, TailAdmin start, backend by Hughes team).

## Information architecture
- `/` — canvas behind HTML sections synced to camera stops: hero, the opening with how to read the city, project index, the
  eight districts, how this site is made, what I work with, about, contact.
- `/work/[slug]` — case study read from inside the district: problem, numbers, a hands-on experiment, how it works, what
  Ryan built. Recruiter- and mobile-friendly.
- Live demos embedded where real: ECHO runs in-browser (ONNX).

## Look (dusk, since 2026-12-25)
The middle ground Ryan asked for: neon was "kiddish", the white studio was "just black and white" and felt blank.
- Charcoal `#1f1e1e` and never navy (blue belongs to Hughes), ivory `#f6efe2`, lamp light. One muted colour per project
  (`src/content/hues.ts`) on its object, roofs, display and page. Gold metal. No glow lines.
- The city is the lamp in the room: with the lid off, the board and the package go dark round it (`house` in
  `CameraRig.tsx`). Pointing at one thing may turn the rest down a little, never out.
- Nothing behind the subject may be empty: the board is a laid-out circuit (`circuit.ts`) and the sky has a horizon.
- Realistic: real floors, windows with rooms behind them, streets, traffic, people, trees. No "random buildings", no metro.
- Objects are instruments, not toys: if a silhouette reads as something else, redesign it (the first arc reactor looked like
  a ferris wheel). Real proportions, real fasteners.
- Displays are laid out like slides: a sentence that says what is shown, one figure, one line on the source. First the
  result, then how the project works. Facts from `projects.ts` and `results.ts` only; sample data says so on the display.
- Copy is always on screen: at no scroll position may the visitor see only the scene.
- Two arrangements by window shape (`wide` in `globals.css`, `isWide` in `stations.ts`). Check phone, upright tablet,
  half-screen window and desktop after any layout change.
- Motion is tied to the scroll and never halts. Shades behind copy must fade on every side, and no heading may rest under
  the header strip.
- The start may never flash, dip to black or freeze (see M13 in `PROGRESS.md` before touching `Scene.tsx` or `Finish.tsx`).
- Type: Archivo at normal width, weight 500, tight. Copy is plain, formal and true: every number is measured or in a repo,
  and written for a recruiter who has never seen the site ("How this site is made", not "First, count the code").

## Status
Built and polished (see `PROGRESS.md`, top section). Live on Vercel: every push to `main` deploys, so work on localhost
until Ryan says otherwise.

## Working rules (token budget — Pro plan)
- One milestone per session; end each with a short status note in `PROGRESS.md` (done / next / open issues).
- Read `PROGRESS.md` first instead of re-exploring the repo.
- Verify by screenshots at fixed stops on desktop and phone, not by re-reading files.
- Ask Ryan for visual judgement on big changes; don't loop on taste alone.
