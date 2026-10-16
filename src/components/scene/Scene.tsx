"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useRef } from "react";
import type { Group } from "three";
import Die from "@/scene/Die";

const DEFAULT_SEED = 2026;

// Debug params: ?seed=123 picks another floorplan, ?post=0 disables post-processing.
function readParams() {
  const q = new URLSearchParams(window.location.search);
  const seed = Number(q.get("seed"));
  return { seed: Number.isFinite(seed) && seed > 0 ? seed : DEFAULT_SEED, post: q.get("post") !== "0" };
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
  const { seed, post } = readParams();
  return (
    <Canvas flat dpr={[1, 2]} camera={{ position: [19, 17, 23], fov: 38 }} onCreated={({ camera }) => camera.lookAt(-4.5, 0, 3)}>
      <color attach="background" args={["#07050b"]} />
      <Drift>
        <Die seed={seed} />
      </Drift>
      {post && (
      <EffectComposer>
        <Bloom mipmapBlur luminanceThreshold={0.9} intensity={1.1} radius={0.75} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
      )}
    </Canvas>
  );
}
