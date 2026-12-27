"use client";

import { glideTo } from "@/components/SmoothScroll";

// The cue at the foot of the first screen. Scrolling does the same, and so does a click on the processor itself.
export default function LookInside() {
  return (
    <a
      href="#mouth"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        glideTo("mouth");
      }}
      className="scroll-cue pointer-events-auto absolute bottom-8 left-0 hidden items-center gap-4 text-muted transition-colors hover:text-ink wide:flex [@media(max-height:700px)]:hidden"
    >
      <span aria-hidden className="relative h-9 w-px overflow-hidden bg-ink/20" />
      Scroll to look inside
    </a>
  );
}
