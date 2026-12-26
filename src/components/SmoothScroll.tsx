"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { exploring, onExplore } from "@/scene/explore";

// Global smooth scroll. Off for reduced motion, and held still while the city is being explored.
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.085 });
    const off = onExplore(() => (exploring() ? lenis.stop() : lenis.start()));
    return () => {
      off();
      lenis.destroy();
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
