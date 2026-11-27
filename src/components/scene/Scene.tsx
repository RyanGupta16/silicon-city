"use client";

import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { useMemo } from "react";
import CameraRig from "@/scene/CameraRig";
import Die from "@/scene/Die";
import DistrictNames from "@/scene/DistrictNames";
import LabelProjector from "@/scene/LabelProjector";
import { DIE_SEED, generateFloorplan } from "@/scene/floorplan";
import Package from "@/scene/Package";
import { DEFAULT_PALETTE, PALETTES } from "@/scene/palettes";

// Debug params: ?seed=123 picks another floorplan, ?palette=spectrum|copper|coldsilicon, ?post=0 disables post.
function readParams() {
  const q = new URLSearchParams(window.location.search);
  const seed = Number(q.get("seed"));
  return {
    seed: Number.isFinite(seed) && seed > 0 ? seed : DIE_SEED,
    palette: PALETTES[q.get("palette") ?? ""] ?? PALETTES[DEFAULT_PALETTE],
    post: q.get("post") !== "0",
  };
}

export default function Scene({ work, onEnter }: { work: number; onEnter: (district: number) => void }) {
  const { seed, palette, post } = useMemo(() => readParams(), []);
  const plan = useMemo(() => generateFloorplan(seed), [seed]);
  return (
    <Canvas flat dpr={[1, 2]} camera={{ position: [0, 30, 31], fov: 38 }}>
      <color attach="background" args={[palette.wafer]} />
      <Die plan={plan} palette={palette} onEnter={onEnter} />
      <DistrictNames plan={plan} palette={palette} onEnter={onEnter} />
      <Package palette={palette} />
      <LabelProjector plan={plan} />
      <CameraRig plan={plan} work={work} />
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
