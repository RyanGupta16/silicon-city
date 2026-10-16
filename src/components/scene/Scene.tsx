"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { useRef } from "react";
import type { Group } from "three";
import Die from "@/scene/Die";
import { DEFAULT_PALETTE, PALETTES } from "@/scene/palettes";

const DEFAULT_SEED = 2026;

// Debug params: ?seed=123 picks another floorplan, ?palette=spectrum|copper|coldsilicon, ?post=0 disables post.
function readParams() {
  const q = new URLSearchParams(window.location.search);
  const seed = Number(q.get("seed"));
  return {
    seed: Number.isFinite(seed) && seed > 0 ? seed : DEFAULT_SEED,
    palette: PALETTES[q.get("palette") ?? ""] ?? PALETTES[DEFAULT_PALETTE],
    post: q.get("post") !== "0",
  };
}

// Slow drift until the scroll-driven camera lands in M3.
function Drift({ children }: { children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.02;
  });
  return <group ref={ref}>{children}</group>;
}

export default function Scene() {
  const { seed, palette, post } = readParams();
  return (
    <Canvas flat dpr={[1, 2]} camera={{ position: [19, 17, 23], fov: 38 }} onCreated={({ camera }) => camera.lookAt(-4.5, 0, 3)}>
      <color attach="background" args={[palette.wafer]} />
      <Drift>
        <Die seed={seed} palette={palette} />
      </Drift>
      {post && (
        <EffectComposer>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={1.5} radius={0.8} />
          <ToneMapping mode={ToneMappingMode.AGX} />
          <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.35} />
          <Vignette offset={0.3} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
