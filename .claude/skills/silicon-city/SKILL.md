---
name: silicon-city
description: Design bible and build plan for Ryan Gupta's personal website "Silicon City" — a procedural city that is also a microchip, where each project is a district on the die. Use for any work on this website (design, 3D scene, content, pages, deployment). Load together with procedural-webgl.
---

# Silicon City

## Concept
A glowing city at night that is, on closer look, a silicon die. Copper traces are streets, transistor blocks are
buildings, data packets run along the traces as light. Zoom out: a packaged chip. Zoom in: street level.
Each district is one of Ryan's projects. The site says "engineer" at first glance and nobody else has it.

**Signature moment (the one big move):** load on a packaged chip laser-etched `RG-2026`, the lid lifts and the
camera dives into the die, which resolves into the city. Everything else stays quiet.

## Districts (project → chip block)
| District | Project | Why it fits |
|---|---|---|
| Decision Engine (ALU) | RecoverOps | causal-uplift ranking, policy gate |
| Secure Enclave | VigileAI | 21 CFR Part 11, audit triggers, e-signatures |
| Neural Core (NPU) | ECHO | RNN/LSTM/GRU, live ONNX inference — Latent Space particle moment lives here |
| Audio / Sensor Hub | MARK XLVII (JARVIS) | wake word, VAD, vision |
| Media Engine | NEXUS | video pipeline, HLS, R2 uploads |
| RF / Baseband Modem | Hughes OneWeb Portal | satellite terminals (internship) |
| Boot ROM | PlacementIQ | the first project — where it all started |

Project facts, paths and credit rules: see memory `portfolio-projects`. Credit only Ryan's own work on
MARK XLVII (fork) and Hughes (frontend only, TailAdmin start, backend by Hughes team).

## Information architecture
- `/` — canvas hero + HTML sections synced to camera stations (intro, districts overview, about, contact).
- `/work/[slug]` — fast HTML case-study pages (no heavy 3D; a small district render as header). Recruiter- and
  mobile-friendly. Sections: what it is · stack · the impressive parts · links/demo.
- Live demos embedded where real: ECHO runs in-browser (ONNX).

## Look (palette confirmed at M2: "Copper & Signal", `src/scene/palettes.ts`)
- Ground: deep wafer black with a violet bias. Streets: copper/gold traces. Data: cool cyan pulses.
  One warm accent for "active/selected". Avoid acid-green-on-black and purple-blue gradient clichés.
- Type: a technical display face (wide/condensed grotesk or mono with character) + a readable body face + mono for
  labels/data (part numbers, coordinates in µm, clock speeds — real chip vernacular as content).
- HUD overlays: die coordinates, district part numbers, "clock" tied to scroll.

## Milestones (one session ≈ one milestone; stop and review at each)
- M0 Scaffold: Next.js + R3F + Lenis, static export, routes, content model from memory.
- M1 Die generator: seeded floorplan (recursive split), instanced blocks, trace network.
- M2 Light: emissive pulses along traces, bloom, fog, palette pass. Screenshot review.
- M3 Camera: chip → die → city dive + scroll stations per district; reduced-motion path.
- M4 Districts: per-project identity (shape language, color, label), hotspots → `/work/[slug]`.
- M5 Pages: case studies, about, contact; ECHO live demo; Latent Space moment in Neural Core.
- M6 Ship: perf budgets, mobile tier + poster fallback, SEO/OG images, Lighthouse, deploy (Vercel).

## Working rules (token budget — Pro plan)
- One milestone per session; end each with a short status note in `PROGRESS.md` (done / next / open issues).
- Read `PROGRESS.md` first instead of re-exploring the repo.
- Verify by screenshots at fixed seed + station, not by re-reading files.
- Ask Ryan for visual judgement at M2, M3, M4 — don't loop on taste alone.
