"use client";

import Lenis from "lenis";
import { useEffect } from "react";

// Global smooth scroll. Disabled for reduced-motion users.
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
