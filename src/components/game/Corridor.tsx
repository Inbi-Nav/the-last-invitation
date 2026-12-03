import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import FpsControls from "./fpsControls";
import CorridorDoor from "./CorridorDoor";
import {
  Blocks,
  Candle,
  Inscription,
  useArchitectureMaterials,
  type Block,
} from "./final-scene/Architecture";
import { scenePalette } from "./final-scene/palette";
import { startCorridorAudio } from "./final-scene/audio";
import { preloadGuests } from "./final-scene/Guests";
const LENGTH = 44,
  HALF_WIDTH = 2.2,
  HEIGHT = 4.2;
const BOUNDS = { minX: -1.7, maxX: 1.7, minZ: -42, maxZ: 2.2 };
const SPAWN = {
  x: 0,
  z: 1.5,
  lookAt: [0, 1.6, -10] as [number, number, number],
};
const floor = () => 0;
export default function Corridor({
  active,
  onReady,
  onThrough,
  flashlight: _flashlight = false,
}: {
  active: boolean;
  onReady: () => void;
  onThrough?: () => void;
  flashlight?: boolean;
}) {
  const p = scenePalette();
  const m = useArchitectureMaterials();
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 70;
      camera.updateProjectionMatrix();
    }
    preloadGuests();
  }, [camera]);
  useEffect(() => {
    if (active) startCorridorAudio();
  }, [active]);
  const blocks = useMemo(() => {
    const stone: Block[] = [
      { position: [0, -0.12, -19], scale: [4.4, 0.24, 50] },
      { position: [0, 4.2, -19], scale: [4.4, 0.2, 50] },
      { position: [0, 2.1, 3], scale: [4.4, 4.2, 0.3] },
      ...[-1, 1].map((side) => ({
        position: [side * 2.35, 2.1, -19] as [number, number, number],
        scale: [0.3, 4.2, 50] as [number, number, number],
      })),
      { position: [-1.65, 2.1, -42.5], scale: [1.3, 4.2, 0.3] },
      { position: [1.65, 2.1, -42.5], scale: [1.3, 4.2, 0.3] },
      { position: [0, 3.9, -42.5], scale: [2, 0.6, 0.3] },
    ];
    const debris: Block[] = [];
    for (let i = 0; i < 9; i++) {
      const z = -i * 5 - 1;
      for (const side of [-1, 1])
        stone.push({ position: [side * 2.05, 1.4, z], scale: [0.3, 2.8, 0.4] });
      debris.push({
        position: [(i % 2 ? 1 : -1) * 1.9, 0.04, z - 1],
        scale: [0.25, 0.08, 1.1],
        rotation: [0, i * 0.24, 0],
      });
      stone.push({
        position: [(i % 2 ? -1 : 1) * 1.97, 0.08, z - 2],
        scale: [0.2, 0.16, 0.22],
        rotation: [0, i * 0.4, 0],
      });
    }
    return { stone, debris };
  }, []);
  return (
    <>
      <color attach="background" args={[p.dark]} />
      <fog attach="fog" args={[p.dark, 6, 27]} />
      <hemisphereLight args={[p.stoneLight, p.dark, 0.65]} />
      <Blocks blocks={blocks.stone} material={m.stone} />
      <Blocks blocks={blocks.debris} material={m.wood} />
      <mesh position={[0, 0.008, -20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.3, 44]} />
        <meshStandardMaterial color={p.wine} roughness={1} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const z = -i * 5 - 1;
        return (
          <group key={i} position={[0, 0, z]}>
            <mesh position={[0, 2.75, 0]}>
              <torusGeometry args={[2.05, 0.17, 6, 24, Math.PI]} />
              <meshStandardMaterial color={p.stoneLight} roughness={0.9} />
            </mesh>
            {i % 2 === 0 && (
              <Candle
                position={[(i % 4 === 0 ? -1 : 1) * 1.8, 2, z === -1 ? 0.5 : 0]}
                index={i}
              />
            )}
          </group>
        );
      })}
      {[
        "WE CAN SEE YOU.",
        "YOU WERE NEVER ALONE.",
        "DID YOU EVER WONDER WHY?",
        "WHY WAS THIS THE LAST INVITATION?",
        "THEY ARE WAITING FOR YOU.",
      ].map((text, i) => (
        <Inscription
          key={text}
          text={text}
          faded
          position={[(i % 2 ? -1 : 1) * 2.185, 1.8, -11 - i * 6.5]}
          rotation={[0, i % 2 ? Math.PI / 2 : -Math.PI / 2, 0]}
          width={4.4}
        />
      ))}
      {[-9, -19, -30, -39].map((z, i) => (
        <group
          key={z}
          position={[(i % 2 ? 1 : -1) * 2.16, 3.15, z]}
          rotation={[0, i % 2 ? -Math.PI / 2 : Math.PI / 2, 0]}
        >
          {Array.from({ length: 6 }, (_, k) => (
            <mesh
              key={k}
              position={[Math.sin(k * 0.7) * 0.5, Math.cos(k * 0.7) * 0.3, 0]}
              rotation={[0, 0, k * 0.7]}
            >
              <planeGeometry args={[0.8, 0.006]} />
              <meshBasicMaterial
                color={p.web}
                transparent
                opacity={0.5}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      ))}
      <CorridorDoor
        active={active}
        onThrough={onThrough ?? (() => {})}
        onLoaded={onReady}
      />
      <FpsControls
        active={active}
        bounds={BOUNDS}
        floorAt={floor}
        spawn={SPAWN}
      />
    </>
  );
}
