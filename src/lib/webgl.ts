import { useSyncExternalStore } from "react";

let webgl: boolean | undefined;
function hasWebGL() {
  if (webgl === undefined) {
    try {
      // a browser drawing in software would take a second for each frame: the photograph is better
      const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      webgl = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext(); // only asking
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const never = () => () => {};

// Whether this browser can draw the city. The static page assumes it can.
export const useWebGL = () => useSyncExternalStore(never, hasWebGL, () => true);
