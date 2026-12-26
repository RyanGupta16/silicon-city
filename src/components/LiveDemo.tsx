"use client";

import { useState } from "react";

// A live demo embedded in a case study. Click-to-boot so the page doesn't download the demo (ONNX models)
// until the reader asks for it.
export default function LiveDemo({ src, title }: { src: string; title: string }) {
  const [on, setOn] = useState(false);

  return (
    <div className="mt-4 overflow-hidden border border-ink/10 bg-ink/5">
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-2 text-sm text-muted">
        <span>{on ? "Running in your browser" : "Not started"}</span>
        <a href={src} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
          Open full screen
        </a>
      </div>
      {on ? (
        <iframe
          src={src}
          title={`${title} live demo`}
          className="block h-[70svh] min-h-[480px] w-full bg-ink"
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        />
      ) : (
        <button
          type="button"
          onClick={() => setOn(true)}
          className="group flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-3 hover:bg-ink/5"
        >
          <span className="btn btn-solid">Start the demo</span>
          <span className="text-sm text-muted">Loads the models into this tab (a few MB)</span>
        </button>
      )}
    </div>
  );
}
