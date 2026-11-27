"use client";

import { useState } from "react";

// A live demo embedded in a case study. Click-to-boot so the page doesn't download the demo (ONNX models)
// until the reader asks for it.
export default function LiveDemo({ src, title }: { src: string; title: string }) {
  const [on, setOn] = useState(false);

  return (
    <div className="mt-4 overflow-hidden border border-white/10 bg-black/40">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-[11px] tracking-widest text-muted">
        <span>{on ? "◉ RUNNING IN YOUR BROWSER" : "○ IDLE"}</span>
        <a href={src} target="_blank" rel="noopener noreferrer" className="hover:text-copper">
          OPEN FULL SCREEN ↗
        </a>
      </div>
      {on ? (
        <iframe
          src={src}
          title={`${title} live demo`}
          className="block h-[70svh] min-h-[480px] w-full bg-white"
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        />
      ) : (
        <button
          type="button"
          onClick={() => setOn(true)}
          className="group flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-3 font-mono text-xs tracking-widest text-copper hover:bg-copper/5"
        >
          <span className="border border-copper/60 bg-copper/10 px-4 py-2 group-hover:bg-copper/20">▶ BOOT THE DEMO</span>
          <span className="text-[11px] text-muted">Loads the models into this tab (a few MB)</span>
        </button>
      )}
    </div>
  );
}
