// What the pointer can reach. The city answers only where you can see it: not before the first picture is up, not through
// the lid or the wall of the package, not in the dark behind the copy, and not where an object or a display is still
// folded away. (three.js tests invisible things as well, so each of those has to be ruled out here, in one place, for
// everything in the scene.)
import type { RootState, ThreeEvent } from "@react-three/fiber";
import type { Intersection, Object3D } from "three";
import { uHover } from "./cityMaterial";
import { travelled } from "./explore";
import { uRise } from "./materials";
import { isWide, rigState } from "./stations";

export const SOLID = "package"; // the name of whatever hides the things behind it
const DARK = 0.28; // how much of a wide window, from the left, lies in the shade beside the copy (Finish.tsx)
const drawn = (x: Object3D | null): boolean => !x || (x.visible && drawn(x.parent));

// Everything under the pointer, nearest first, cut down to what can be seen.
export function inSight(hits: Intersection[], { pointer }: RootState) {
  if (!rigState.drawing || (isWide() && !rigState.explore && (pointer.x + 1) / 2 < DARK)) return [];
  const wall = hits.findIndex((h) => h.object.name === SOLID);
  return (wall < 0 ? hits : hits.slice(0, wall + 1)).filter(({ object }) => object.name === SOLID || (uRise.value > 0.5 && drawn(object)));
}

// What's being pointed at: an object or a building gets a tag, and whatever a click would open gets the hand.
type Target = { object?: number; file?: number; hand?: boolean; peek?: boolean };
export function point({ object = -1, file = -1, hand = false, peek = false }: Target = {}) {
  rigState.peek = peek;
  rigState.object = object;
  rigState.file = uHover.value = file;
  document.body.style.cursor = hand ? "pointer" : "";
}

// A press that moved more than a few pixels was a drag, not a click.
export const clicked = (e: ThreeEvent<MouseEvent>) => Math.max(e.delta, travelled()) <= 6;
export const hovering = (e: ThreeEvent<PointerEvent>) => e.pointerType !== "touch" && !e.buttons;

// For anything that opens a district's page: the object on its square (with a tag) and the display behind it (without).
export type Enter = (district: number) => void;
export function doorTo(district: number, work: number, onEnter: Enter, tagged: boolean) {
  const inside = () => district === work && !rigState.explore; // you're already on its page
  return {
    onPointerMove(e: ThreeEvent<PointerEvent>) {
      e.stopPropagation();
      if (hovering(e)) point(inside() ? {} : { object: tagged ? district : -1, hand: true });
    },
    onPointerOut: () => point(),
    onClick(e: ThreeEvent<MouseEvent>) {
      e.stopPropagation();
      if (clicked(e) && !inside()) onEnter(district);
    },
  };
}
