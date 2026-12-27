"use client";

import { Canvas, events, useFrame } from "@react-three/fiber";
import { Children, type ReactNode, Suspense, useEffect, useState } from "react";
import * as THREE from "three";
import { riding } from "@/components/SmoothScroll";
import Board from "@/scene/Board";
import CameraRig from "@/scene/CameraRig";
import City from "@/scene/City";
import Displays from "@/scene/Displays";
import Exhibits from "@/scene/Exhibits";
import Finish from "@/scene/Finish";
import { uRise } from "@/scene/materials";
import { keepPace, meet, pace } from "@/scene/pace";
import Package from "@/scene/Package";
import { drawPlan } from "@/scene/plan";
import { type Enter, inSight, point } from "@/scene/pointing";
import { rigState } from "@/scene/stations";
import StreetLife from "@/scene/StreetLife";
import Studio from "@/scene/Studio";

const plan = drawPlan();
const isSmall = () => matchMedia("(pointer: coarse)").matches || innerWidth < 768;

const shadow: { on?: THREE.WebGLRenderer; age: number; seen: number; drawn: boolean } = { age: 0, seen: 0, drawn: false };

// Shadows are drawn again only when they'd look different: the sun goes round with the camera, the city rises, the lid
// comes down, or an object with moving parts is close. Even then a few frames can share them. The counts for the page
// come from frames that did draw them, so they're for everything.
function account(gl: THREE.WebGLRenderer, share: number) {
  const { calls, triangles } = gl.info.render;
  if (shadow.drawn) Object.assign(rigState.stats, { calls, triangles });
  gl.info.autoReset = false;
  gl.info.reset();
  const now = rigState.camera.angle + uRise.value * 9 + rigState.apart * 9 + Math.min(rigState.lid, 30) * 1.5 + rigState.distance * 0.05;
  const moved = Math.abs(now - shadow.seen) > 0.0004 || rigState.approach.some((v) => v > 0.02);
  shadow.age++;
  shadow.drawn = shadow.on !== gl || shadow.age >= (moved ? share : 40); // always on the first frame: nothing can be lit without them
  if (shadow.drawn) Object.assign(shadow, { on: gl, age: 0, seen: now });
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = shadow.drawn;
}
function Accounts({ share }: { share: number }) {
  useFrame(({ gl }, delta) => {
    if (!rigState.drawing) return;
    account(gl, pace.full ? share : share + 2);
    keepPace(delta * 1000);
  }, -100);
  return null;
}

// Builds what's inside it one piece a frame, so the page never has to wait for all of the scene at once.
function InTurn({ children }: { children: ReactNode }) {
  const pieces = Children.toArray(children);
  const [built, setBuilt] = useState(1);
  useEffect(() => {
    if (built >= pieces.length) return void (rigState.built = true);
    const next = requestAnimationFrame(() => setBuilt(built + 1));
    return () => cancelAnimationFrame(next);
  }, [built, pieces.length]);
  return pieces.slice(0, built);
}

function welcome({ gl }: { gl: THREE.WebGLRenderer }) {
  meet(gl.getContext() as WebGL2RenderingContext);
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // asking the driver holds up the page
}

// Nothing answers during the ride in, either: a second, impatient click would open whatever had come under the pointer.
const pointer: typeof events = (store) => ({ ...events(store), filter: (hits, state) => (riding() ? [] : inSight(hits, state)) });

export default function Scene({ work, onEnter, onOpen }: { work: number; onEnter: Enter; onOpen: () => void }) {
  const [small] = useState(isSmall);
  // The words are HTML and always at full sharpness. The picture has its edges smoothed, so it doesn't need every pixel
  // of a dense screen (and src/scene/pace.ts draws fewer still on a machine that can't keep up).
  const [dpr] = useState(() => Math.min(devicePixelRatio, 1.5));
  const enter = (district: number) => {
    point(); // what was clicked is about to move away
    onEnter(district);
  };
  return (
    <Canvas onCreated={welcome} events={pointer} shadows={{ type: THREE.PCFShadowMap }} dpr={dpr} gl={{ antialias: false, alpha: false, powerPreference: "high-performance", toneMapping: THREE.CustomToneMapping }} camera={{ position: [-17, 30, 40], fov: 34 }}>
      <Accounts share={small ? 3 : 2} />
      <CameraRig plan={plan} work={work} />
      <Studio plan={plan} shadows={small ? 1024 : 4096} />
      <InTurn>
        <Board few={small} />
        <Package onOpen={onOpen} />
        <City plan={plan} work={work} onEnter={enter} />
        <StreetLife plan={plan} few={small} />
        <Displays plan={plan} work={work} onEnter={enter} />
        <Suspense fallback={null}>
          <Exhibits plan={plan} few={small} work={work} onEnter={enter} />
        </Suspense>
      </InTurn>
      <Finish full={!small} />
    </Canvas>
  );
}
