"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { exploring, onExplore } from "@/scene/explore";

let lenis: Lenis | undefined;

// Ride to a section at the pace of a camera move. Any scroll of the visitor's own takes over.
export function glideTo(id: string, seconds = 3.4) {
  const to = document.getElementById(id);
  if (!to) return;
  if (lenis) lenis.scrollTo(to, { userData: { ride: true }, duration: seconds, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2) });
  else to.scrollIntoView();
}

// Whether such a ride is still going. (Lenis drops the mark when it arrives, and when the visitor scrolls.)
export const riding = () => lenis?.userData.ride === true;

// Global smooth scroll. Off for reduced motion, and held still while the city is being explored.
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis = new Lenis({ autoRaf: true, lerp: 0.085 });
    const off = onExplore(() => (exploring() ? lenis?.stop() : lenis?.start()));
    return () => {
      off();
      lenis?.destroy();
      lenis = undefined;
    };
  }, []);

  // Once you've moved on from a section you jumped to, the address stops naming it. Otherwise Back from a case study
  // would return to that section instead of to where you were.
  useEffect(() => {
    const forget = () => {
      const section = location.hash && document.getElementById(location.hash.slice(1));
      if (section && Math.abs(section.getBoundingClientRect().top) > innerHeight * 1.5) history.replaceState(history.state, "", location.pathname + location.search);
    };
    addEventListener("scrollend", forget);
    return () => removeEventListener("scrollend", forget);
  }, []);
  return null;
}
