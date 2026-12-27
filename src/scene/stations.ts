// Scroll stops. Every element with `data-station` is a camera position (CameraRig.tsx), reached when the middle of the
// element is in the middle of the screen. Measured when the layout changes, never while scrolling.

type Stop = { key: string; at: number }; // `at` = scroll offset in pixels

let stops: Stop[] = [];
export const getStops = () => stops;
export function measureStops() {
  const end = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  stops = Array.from(document.querySelectorAll<HTMLElement>("[data-station]"), (e) => {
    const r = e.getBoundingClientRect();
    return { key: e.dataset.station!, at: Math.min(end, Math.max(0, r.top + scrollY + (r.height - innerHeight) / 2)) };
  });
}

// Shared between the canvas and the page. The camera writes everything except what the pointer is on
// (pointing.ts), `peek`, `hover`, `kind` and `explore`.
export const rigState = {
  key: "hero",
  built: false, // whether every piece of the scene is in place
  drawing: false, // whether the first picture is up: Finish.tsx waits until the shaders are ready
  lid: 0, // how high the lid is above the package, 0 when it's on
  peek: false, // whether the pointer is on the closed lid, which lifts it a little
  distance: 60, // camera to the point it looks at, which is also what's in focus
  blur: 0, // how soft everything else is, 0 to 1
  apart: 0, // how far the package is pulled apart into its layers
  approach: new Float32Array(8), // how close the camera is to stop i of the ring (1 = there)
  display: new Float32Array(8), // how far each display is open
  labels: 0, // how visible the district names are
  marks: new Float32Array(16), // where they are on screen, x and y for each
  layers: new Float32Array(8), // the same for the four layers of the exploded view
  camera: { x: 0, z: 0, angle: 0 }, // for the map
  hover: -1, // the district pointed at in the list
  lit: -1, // the one picked out on the map: that one, or the one the pointer is over in the city
  kind: -1, // the language being shown
  file: -1, // the building under the pointer
  object: -1, // the project object under the pointer
  tag: { x: 0, y: 0 }, // where on screen the thing pointed at is
  explore: false,
  stats: { calls: 0, triangles: 0, frame: 16.7, last: 16.7 }, // the renderer; frame times in ms, averaged and latest
};

// Whether the copy stands beside the scene or below it: the `wide` rule in app/globals.css.
let wide: MediaQueryList | undefined;
export const isWide = () => (wide ??= matchMedia("(width >= 40rem) and (aspect-ratio >= 6/5)")).matches;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
