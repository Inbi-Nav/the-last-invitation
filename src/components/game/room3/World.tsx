import { Suspense, memo, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  BARRICADES,
  ORB_SPOTS,
  POTION_SPOTS,
  SPIKE_SPOTS,
} from "../../../game/room3/layout";
import type { Point } from "../../../game/room3/maze";
import {
  SPIKE_UP,
  SPIKE_WARN,
  spikePhase,
  type Sim,
} from "../../../game/room3/sim";
import AssetBoundary from "../../shared/AssetBoundary";
import MazeProp from "../../shared/MazeProp";
import { PUZZLE_MODEL, puzzlePiece, standUp } from "../../shared/props";
import { Obstacle } from "../room2/models";

const at = (p: Point, y = 0) => [p.x, y, p.z] as [number, number, number];

function OrbPile({ sim, index }: { sim: Sim; index: number }) {
  const orbs = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const there = sim.time >= sim.orbReady[index];
    if (light.current) light.current.intensity = there ? 8 : 0;
    if (!orbs.current) return;
    orbs.current.visible = there;
    orbs.current.rotation.y = clock.elapsedTime * 1.6;
    orbs.current.position.y =
      0.85 + Math.sin(clock.elapsedTime * 2 + index) * 0.08;
  });
  return (
    <group position={at(ORB_SPOTS[index])}>
      <group ref={orbs}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]}>
              <sphereGeometry args={[0.11, 14, 10]} />
              <meshBasicMaterial color="#9ff6ff" toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.38, 0.5, 28]} />
        <meshBasicMaterial
          color="#4ad8ff"
          transparent
          opacity={0.6}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        ref={light}
        position={[0, 1.3, 0]}
        color="#6fd0ff"
        intensity={8}
        distance={4.5}
      />
    </group>
  );
}

const COLLAPSE_SECONDS = 0.65;
const ease = (t: number) => 1 - (1 - t) ** 3;

function Barricade({ at: spot, broken }: { at: Point; broken: boolean }) {
  const body = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const since = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const g = body.current;
    if (!g) return;
    if (!broken) {
      since.current = null;
      g.visible = true;
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.set(1, 1, 1);
      if (light.current) light.current.intensity = 7;
      return;
    }
    since.current ??= clock.elapsedTime;
    const k = Math.min(
      1,
      (clock.elapsedTime - since.current) / COLLAPSE_SECONDS,
    );
    if (k >= 1) {
      g.visible = false;
      if (light.current) light.current.intensity = 0;
      return;
    }
    const e = ease(k);
    const shake = Math.sin(k * 52) * 0.05 * (1 - k);
    g.position.set(shake, -e * 1.5, 0);
    g.rotation.set(e * 0.55, 0, shake * 1.4);
    g.scale.set(1 + e * 0.15, 1 - e * 0.8, 1);
    if (light.current)
      light.current.intensity =
        7 * (1 - e) * (0.6 + 0.4 * Math.abs(Math.sin(k * 40)));
  });
  return (
    <group position={at(spot)}>
      <group ref={body}>
        <MazeProp name="barricade" height={1.7} />
      </group>
      <pointLight
        ref={light}
        position={[0, 2, 0.8]}
        color="#ff7a3a"
        intensity={7}
        distance={4}
      />
    </group>
  );
}

function Spikes({
  sim,
  spot,
  index,
}: {
  sim: Sim;
  spot: Point;
  index: number;
}) {
  const teeth = useRef<THREE.Group>(null);
  const warning = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const phase = spikePhase(sim.time, index);
    if (warning.current)
      warning.current.opacity =
        phase >= SPIKE_UP
          ? 0.75
          : phase >= SPIKE_WARN
            ? 0.25 + 0.4 * Math.abs(Math.sin(sim.time * 14))
            : 0.12;
    if (teeth.current) teeth.current.position.y = phase >= SPIKE_UP ? 0 : -0.55;
  });
  return (
    <group position={at(spot)}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[1, 28]} />
        <meshBasicMaterial
          ref={warning}
          color="#ff2418"
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={teeth} position={[0, -0.55, 0]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = i === 6 ? 0 : 0.6;
          return (
            <mesh key={i} position={[Math.cos(a) * r, 0.26, Math.sin(a) * r]}>
              <coneGeometry args={[0.11, 0.55, 8]} />
              <meshStandardMaterial
                color="#b9b2ad"
                metalness={0.5}
                roughness={0.4}
                emissive="#2a1210"
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

const ORBS = 4;
const THROWN = 3;

function Projectiles({ sim }: { sim: Sim }) {
  const orbs = useRef<THREE.Group>(null);
  const thrown = useRef<THREE.Group>(null);
  const orbLight = useRef<THREE.PointLight>(null);
  const crateLight = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    orbs.current?.children.forEach((mesh, i) => {
      const b = sim.orbs[i];
      mesh.visible = Boolean(b);
      if (b) mesh.position.set(b.x, b.y, b.z);
    });
    const lead = sim.orbs[sim.orbs.length - 1];
    if (orbLight.current) {
      orbLight.current.intensity = lead ? 14 : 0;
      if (lead) orbLight.current.position.set(lead.x, lead.y, lead.z);
    }
    const crate = sim.thrown[0];
    if (crateLight.current) {
      crateLight.current.intensity = crate ? 7 : 0;
      if (crate) crateLight.current.position.set(crate.x, 1.15, crate.z);
    }
    thrown.current?.children.forEach((group, i) => {
      const t = sim.thrown[i];
      group.visible = Boolean(t);
      if (!t) return;
      group.position.set(t.x, 1.15, t.z);
      group.children[0].rotation.set(
        clock.elapsedTime * 7,
        clock.elapsedTime * 3,
        0,
      );
    });
  });
  return (
    <>
      <group ref={orbs}>
        {Array.from({ length: ORBS }, (_, i) => (
          <group key={i} visible={false}>
            <mesh>
              <sphereGeometry args={[0.13, 12, 8]} />
              <meshBasicMaterial color="#9ff6ff" toneMapped={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.28, 10, 8]} />
              <meshBasicMaterial
                color="#4a8dff"
                transparent
                opacity={0.35}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={thrown}>
        {Array.from({ length: THROWN }, (_, i) => (
          <group key={i} visible={false}>
            <group>
              <group position={[0, -0.3, 0]}>
                <Obstacle kind={i % 2 ? "barrel" : "crates"} width={0.6} />
              </group>
            </group>
          </group>
        ))}
      </group>
      <pointLight ref={orbLight} color="#6fd0ff" intensity={0} distance={7} />
      <pointLight ref={crateLight} color="#ff4a30" intensity={0} distance={3} />
    </>
  );
}

function Flask({ spot }: { spot: Point }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime;
    group.current.position.y = 0.9 + Math.sin(clock.elapsedTime * 2.4) * 0.07;
  });
  return (
    <group position={at(spot)}>
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[0.16, 16, 12]} />
          <meshStandardMaterial
            color="#c0182c"
            emissive="#ff2a44"
            emissiveIntensity={0.8}
          />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
          <meshStandardMaterial color="#d8c8a0" />
        </mesh>
      </group>
    </group>
  );
}

function KeyMesh() {
  const { scene } = useGLTF(PUZZLE_MODEL);
  const prop = useMemo(
    () => standUp(puzzlePiece(scene, "specialKey")),
    [scene],
  );
  const scale = 0.5 / Math.max(prop.size.x, prop.size.y);
  return (
    <mesh
      geometry={prop.geometry}
      material={prop.material}
      scale={scale}
      position={[0, -(prop.size.y * scale) / 2, 0]}
    />
  );
}

export const plainKey = (
  <group>
    <mesh position={[0, 0.14, 0]}>
      <torusGeometry args={[0.1, 0.025, 8, 20]} />
      <meshStandardMaterial color="#d4a744" emissive="#4a3000" />
    </mesh>
    <mesh position={[0, -0.08, 0]}>
      <boxGeometry args={[0.04, 0.3, 0.04]} />
      <meshStandardMaterial color="#d4a744" emissive="#4a3000" />
    </mesh>
  </group>
);

export const MysteriousKey = () => (
  <AssetBoundary label="mysterious key" fallback={plainKey}>
    <Suspense fallback={plainKey}>
      <KeyMesh />
    </Suspense>
  </AssetBoundary>
);

function World({
  sim,
  broken,
  potions,
}: {
  sim: Sim;
  broken: boolean[];
  potions: boolean[];
}) {
  return (
    <>
      {ORB_SPOTS.map((_, i) => (
        <OrbPile key={i} sim={sim} index={i} />
      ))}
      {BARRICADES.map((spot, i) => (
        <Barricade key={i} at={spot} broken={broken[i]} />
      ))}
      {SPIKE_SPOTS.map((spot, i) => (
        <Spikes key={i} sim={sim} spot={spot} index={i} />
      ))}
      {POTION_SPOTS.map(
        (spot, i) => potions[i] && <Flask key={i} spot={spot} />,
      )}
      <Projectiles sim={sim} />
    </>
  );
}

export default memo(World);
