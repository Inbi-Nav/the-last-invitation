import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  AXE_SPOT, BARRICADES, ORB_SPOTS, PATROLS, POTION_SPOTS, SPIKE_SPOTS,
} from "../../../game/room3/layout";
import type { Point } from "../../../game/room3/maze";
import { SPIKE_UP, SPIKE_WARN, spikePhase, type Sim } from "../../../game/room3/sim";
import AssetBoundary from "../../shared/AssetBoundary";
import MazeProp from "../../shared/MazeProp";
import { PUZZLE_MODEL, puzzlePiece, standUp } from "../../shared/props";
import { Ghost, Obstacle } from "../room2/models";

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
    orbs.current.position.y = 0.85 + Math.sin(clock.elapsedTime * 2 + index) * 0.08;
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
        <meshBasicMaterial color="#4ad8ff" transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 1.3, 0]} color="#6fd0ff" intensity={8} distance={4.5} />
    </group>
  );
}

function Box() {
  return (
    <group position={at(AXE_SPOT)}>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.9, 0.5, 0.6]} />
        <meshStandardMaterial color="#4a2c1a" roughness={0.8} />
      </mesh>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.26, 0]}>
          <boxGeometry args={[0.08, 0.53, 0.63]} />
          <meshStandardMaterial color="#2c2a2e" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.32, 0.32]}>
        <boxGeometry args={[0.16, 0.18, 0.05]} />
        <meshStandardMaterial color="#d9a83c" emissive="#5a3c08" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Axe() {
  const axe = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!axe.current) return;
    axe.current.rotation.y = clock.elapsedTime * 1.2;
    axe.current.position.y = 1.15 + Math.sin(clock.elapsedTime * 2) * 0.08;
  });
  return (
    <group position={at(AXE_SPOT)}>
      <group ref={axe}>
        <group rotation={[0, 0, 0.35]}>
          <mesh>
            <cylinderGeometry args={[0.04, 0.045, 0.9, 10]} />
            <meshStandardMaterial color="#6a4226" emissive="#2a1608" />
          </mesh>
          <mesh position={[0.17, 0.3, 0]}>
            <boxGeometry args={[0.32, 0.26, 0.05]} />
            <meshStandardMaterial color="#cfd6dc" metalness={0.7} roughness={0.3} emissive="#39414a" />
          </mesh>
        </group>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.5, 0.66, 28]} />
        <meshBasicMaterial color="#ffd25a" transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2, 0]} color="#ffd25a" intensity={14} distance={6} />
    </group>
  );
}

function Barricade({ at: spot }: { at: Point }) {
  return (
    <group position={at(spot)}>
      <MazeProp name="barricade" height={1.7} />
      <pointLight position={[0, 2, 0.8]} color="#ff7a3a" intensity={7} distance={4} />
    </group>
  );
}

function Spikes({ sim, spot, index }: { sim: Sim; spot: Point; index: number }) {
  const teeth = useRef<THREE.Group>(null);
  const warning = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const phase = spikePhase(sim.time, index);
    if (warning.current)
      warning.current.opacity =
        phase >= SPIKE_UP ? 0.75 : phase >= SPIKE_WARN ? 0.25 + 0.4 * Math.abs(Math.sin(sim.time * 14)) : 0.12;
    if (teeth.current) teeth.current.position.y = phase >= SPIKE_UP ? 0 : -0.55;
  });
  return (
    <group position={at(spot)}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[1, 28]} />
        <meshBasicMaterial ref={warning} color="#ff2418" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={teeth} position={[0, -0.55, 0]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = i === 6 ? 0 : 0.6;
          return (
            <mesh key={i} position={[Math.cos(a) * r, 0.26, Math.sin(a) * r]}>
              <coneGeometry args={[0.11, 0.55, 8]} />
              <meshStandardMaterial color="#b9b2ad" metalness={0.5} roughness={0.4} emissive="#2a1210" />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function Wraith({ sim, index }: { sim: Sim; index: number }) {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    [],
  );
  useFrame(({ clock, camera }) => {
    const w = sim.wraiths[index];
    if (!group.current || !w) return;
    group.current.visible = !w.dead;
    const t = clock.elapsedTime;
    material.color.set(w.angry ? "#ff4538" : "#9fd8ff");
    material.opacity = w.angry ? 0.8 : 0.55;
    const shake = w.angry ? Math.sin(t * 37 + index) * 0.05 : 0;
    group.current.position.set(w.x + shake, 0.2 + Math.sin(t * (w.angry ? 7 : 2) + index) * 0.12, w.z);
    group.current.rotation.set(w.angry ? 0.25 : 0, Math.atan2(camera.position.x - w.x, camera.position.z - w.z), 0, "YXZ");
    group.current.scale.setScalar(w.angry ? 1.15 : 1);
  });
  return (
    <group ref={group}>
      <Ghost variant={index * 3 + 1} height={1.9} material={material} />
    </group>
  );
}

const ORBS = 4;
const THROWN = 3;

function Projectiles({ sim }: { sim: Sim }) {
  const orbs = useRef<THREE.Group>(null);
  const thrown = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    orbs.current?.children.forEach((mesh, i) => {
      const b = sim.orbs[i];
      mesh.visible = Boolean(b);
      if (b) mesh.position.set(b.x, b.y, b.z);
    });
    thrown.current?.children.forEach((group, i) => {
      const t = sim.thrown[i];
      group.visible = Boolean(t);
      if (!t) return;
      group.position.set(t.x, 1.15, t.z);
      group.children[0].rotation.set(clock.elapsedTime * 7, clock.elapsedTime * 3, 0);
    });
  });
  return (
    <>
      <group ref={orbs}>
        {Array.from({ length: ORBS }, (_, i) => (
          <group key={i} visible={false}>
            <mesh>
              <sphereGeometry args={[0.13, 14, 10]} />
              <meshBasicMaterial color="#9ff6ff" toneMapped={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.28, 14, 10]} />
              <meshBasicMaterial color="#4a8dff" transparent opacity={0.35} depthWrite={false} toneMapped={false} />
            </mesh>
            <pointLight color="#6fd0ff" intensity={14} distance={7} />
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
            <pointLight color="#ff4a30" intensity={7} distance={3} />
          </group>
        ))}
      </group>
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
          <meshStandardMaterial color="#c0182c" emissive="#ff2a44" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
          <meshStandardMaterial color="#d8c8a0" />
        </mesh>
      </group>
      <pointLight position={[0, 1.4, 0]} color="#ff5a74" intensity={5} distance={3.5} />
    </group>
  );
}

function KeyMesh() {
  const { scene } = useGLTF(PUZZLE_MODEL);
  const prop = useMemo(() => standUp(puzzlePiece(scene, "specialKey")), [scene]);
  const scale = 0.5 / Math.max(prop.size.x, prop.size.y);
  return (
    <mesh geometry={prop.geometry} material={prop.material} scale={scale} position={[0, -(prop.size.y * scale) / 2, 0]} />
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

export default function World({
  sim,
  axe,
  broken,
  potions,
}: {
  sim: Sim;
  axe: boolean;
  broken: boolean[];
  potions: boolean[];
}) {
  return (
    <>
      {ORB_SPOTS.map((_, i) => (
        <OrbPile key={i} sim={sim} index={i} />
      ))}
      {!axe && <Axe />}
      {!axe && <Box />}
      {BARRICADES.map((spot, i) => !broken[i] && <Barricade key={i} at={spot} />)}
      {SPIKE_SPOTS.map((spot, i) => (
        <Spikes key={i} sim={sim} spot={spot} index={i} />
      ))}
      {PATROLS.map((_, i) => (
        <Wraith key={i} sim={sim} index={i} />
      ))}
      {POTION_SPOTS.map((spot, i) => potions[i] && <Flask key={i} spot={spot} />)}
      <Projectiles sim={sim} />
    </>
  );
}
