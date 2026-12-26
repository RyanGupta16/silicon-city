# Ryan Gupta, portfolio

A city on a microchip, built from the source code of my projects: one building for every file, one floor for every ten
lines, one district for every project. Live at [rgchip.vercel.app](https://rgchip.vercel.app).

![A processor with its lid lifted, and inside it a city built from source code](public/og.jpg)

## How to read the city

| In the city | In the code |
| --- | --- |
| District | Project |
| Block | Folder |
| Building | Source file, a floor for every ten lines |
| Glass, stone or round tower | TypeScript and JavaScript, Python, SQL |
| Brick workshop | HTML, shell scripts and the rest |
| Garden | Stylesheet, a tree for every 25 lines |

In shared repositories only the lines I wrote are counted. Private projects appear as sizes and languages, never names.
The idea of a city made of code comes from [CodeCity](https://wettel.github.io/codecity.html), by Richard Wettel and
Michele Lanza (2007).

## How it's made

- **The plan is data.** `scripts/city-data.mjs` measures the repositories; `src/scene/plan.ts` divides the chip like a
  treemap and gives every file its plot.
- **One mesh, one shader.** All the buildings are a single draw call (`architecture.ts`). Façades, windows and the rooms
  behind them are worked out per pixel (`cityMaterial.ts`). There are no texture files.
- **Traffic and people on the graphics card**, placed from their route and the time (`StreetLife.tsx`).
- **Eight objects, written as code.** `scripts/models/` machines them from 195 parts and works out their soft shading by
  casting rays. Each one comes together as you scroll (`Exhibits.tsx`), and a display behind it shows a real result and how
  the project works (`screens.ts`).
- **One camera curve.** Position, aim, lens and light run through every stop without a halt (`CameraRig.tsx`).
- **A lens, written by hand.** Contact shadows, focus, glow and grade, with no post-processing library (`Finish.tsx`). On a
  slower computer it gives up sharpness before it gives up frames (`pace.ts`).
- **A start that doesn't freeze.** The text is there first. Shaders compile in the background, and the picture fades up out
  of the page's own colour when it's ready (`Scene.tsx`).
- **Copy that stays put.** Panels share one pinned frame, so no scroll position is ever blank (`src/components/Reel.tsx`).
- **An experiment per project**, each saying which data is real (`src/components/labs/`).
- An explore mode, search with ⌘K, reduced motion, a still picture without WebGL, and all content in static HTML.

On an Apple M4 it runs at 60 frames a second in Chrome, Firefox and WebKit, drawn at 2160 × 1350.

## Stack

Next.js (static export), React, TypeScript, three.js with React Three Fiber, GLSL, Tailwind CSS, Lenis.

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Writes the static site to `out/` |
| `npm run city` | Measures the repositories again (needs `city-sources.json`, which stays out of git) |
| `npm run models` | Rebuilds the eight objects |

## Editing content

| What | Where |
| --- | --- |
| Projects | `src/content/projects.ts` |
| System diagrams | `src/content/pipelines.ts` |
| Displays | `src/scene/screens.ts` |
| Figures and measurements | `src/content/results.ts` |
| Experiments | `src/components/labs/` |
| About and contact | `src/content/profile.ts` |
| Résumé | `src/content/resume.ts` and `public/Ryan_Gupta_Resume.pdf` |
