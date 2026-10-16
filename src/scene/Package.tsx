"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Palette } from "./palettes";
import { rigState } from "./stations";

const LID = 25.6;
const PINS_PER_SIDE = 22;

// Laser-etched lid artwork, drawn once to a canvas.
function lidTexture(palette: Palette) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0e0c12";
  g.fillRect(0, 0, 1024, 1024);
  // fine speckle so the epoxy doesn't read as flat plastic
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
    g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }
  g.strokeStyle = "rgba(255,255,255,0.08)";
  g.lineWidth = 3;
  g.strokeRect(36, 36, 952, 952);

  g.fillStyle = palette.copper; // pin-1 marker
  g.beginPath();
  g.arc(96, 96, 22, 0, Math.PI * 2);
  g.fill();

  const etch = "rgba(196,188,206,0.55)";
  g.fillStyle = etch;
  g.textAlign = "center";
  g.font = "600 168px ui-monospace, SFMono-Regular, Menlo, monospace";
  g.fillText("RG-2026", 512, 520);
  g.font = "500 44px ui-monospace, SFMono-Regular, Menlo, monospace";
  g.fillText("SILICON CITY · 7-CORE", 512, 610);
  g.fillStyle = "rgba(196,188,206,0.32)";
  g.font = "400 34px ui-monospace, SFMono-Regular, Menlo, monospace";
  g.fillText("RYAN GUPTA   24×24 mm   REV A", 512, 900);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const ease = (t: number) => t * t * (3 - 2 * t);

// A tall block that hides the whole city until it lifts; lift progress comes from CameraRig via rigState.
export default function Package({ palette }: { palette: Palette }) {
  const pinsRef = useRef<THREE.InstancedMesh>(null);
  const lidRef = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const top = new THREE.MeshBasicMaterial({ map: lidTexture(palette), transparent: true });
    const side = new THREE.MeshBasicMaterial({ color: "#09070c", transparent: true });
    const pins = new THREE.MeshBasicMaterial({ color: palette.copper });
    return { top, side, pins, faces: [side, side, top, side, side, side] };
  }, [palette]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const half = LID / 2 + 0.7;
    let i = 0;
    for (let k = 0; k < PINS_PER_SIDE; k++) {
      const t = -LID / 2 + 1.2 + (k / (PINS_PER_SIDE - 1)) * (LID - 2.4);
      for (const [x, z, sx, sz] of [
        [t, -half, 0.32, 1.4],
        [t, half, 0.32, 1.4],
        [-half, t, 1.4, 0.32],
        [half, t, 1.4, 0.32],
      ]) {
        m.compose(new THREE.Vector3(x, 0.02, z), new THREE.Quaternion(), new THREE.Vector3(sx, 0.05, sz));
        pinsRef.current!.setMatrixAt(i++, m);
      }
    }
    pinsRef.current!.instanceMatrix.needsUpdate = true;
  }, []);

  useLayoutEffect(
    () => () => {
      mats.top.map?.dispose();
      [mats.top, mats.side, mats.pins].forEach((x) => x.dispose());
    },
    [mats],
  );

  useFrame(() => {
    const lid = lidRef.current;
    if (!lid) return;
    const lift = rigState.lift;
    lid.position.y = 2.55 + lift * lift * 18;
    lid.rotation.x = -lift * 0.35;
    lid.visible = lift < 0.999;
    const o = 1 - ease(Math.max(0, lift - 0.5) / 0.5);
    lid.children.forEach((c) => ((c as THREE.Mesh).material as THREE.Material[]).forEach((m) => (m.opacity = o)));
  });

  return (
    <>
      <instancedMesh ref={pinsRef} args={[undefined, mats.pins, PINS_PER_SIDE * 4]}>
        <boxGeometry />
      </instancedMesh>
      <group ref={lidRef} position-y={2.55}>
        <mesh material={mats.faces}>
          <boxGeometry args={[LID, 5, LID]} />
        </mesh>
      </group>
    </>
  );
}
