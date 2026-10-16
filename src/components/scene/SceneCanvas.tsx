"use client";

import dynamic from "next/dynamic";

// WebGL is client-only; the static HTML ships without it.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

export default function SceneCanvas() {
  return (
    <div className="fixed inset-0 -z-10" aria-hidden>
      <Scene />
    </div>
  );
}
