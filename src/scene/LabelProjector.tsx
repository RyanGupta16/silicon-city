"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import type { Floorplan } from "./floorplan";
import { rigState } from "./stations";

const v = new THREE.Vector3();

// Projects each district's label anchor (above its tallest block) to screen space for the DOM labels.
export default function LabelProjector({ plan }: { plan: Floorplan }) {
  const anchors = useMemo(
    () =>
      plan.districts.map((r, i) => {
        const h = Math.max(...plan.blocks.filter((b) => b.district === i).map((b) => b.h));
        return new THREE.Vector3(r.x + r.w / 2, h + 0.3, r.z + r.d / 2);
      }),
    [plan],
  );

  useFrame(({ camera, size }) => {
    anchors.forEach((a, i) => {
      v.copy(a).project(camera);
      const onScreen = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      rigState.labels[i * 3] = (v.x * 0.5 + 0.5) * size.width;
      rigState.labels[i * 3 + 1] = (-v.y * 0.5 + 0.5) * size.height;
      rigState.labels[i * 3 + 2] = onScreen ? 1 : 0;
    });
  });

  return null;
}
