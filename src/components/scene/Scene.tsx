"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";

// M0 placeholder: a packaged chip. Replaced by the die generator in M1.
function Chip() {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.15;
  });
  return (
    <mesh ref={ref} rotation={[0.5, 0.6, 0]}>
      <boxGeometry args={[2.4, 0.25, 2.4]} />
      <meshStandardMaterial color="#1a1424" metalness={0.6} roughness={0.35} />
    </mesh>
  );
}

export default function Scene() {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 2.2, 4.5], fov: 40 }} gl={{ antialias: true }}>
      <color attach="background" args={["#07050b"]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 2]} intensity={1.4} color="#e8b36a" />
      <Chip />
    </Canvas>
  );
}
