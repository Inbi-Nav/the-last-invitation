import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { BALLROOM } from "./rules";
import { scenePalette } from "./palette";
import {
  canvasFont,
  gothicTitleTexture,
  inscriptionTexture,
  surfaceTexture,
} from "./textures";

type V3 = [number, number, number];
export interface Block {
  position: V3;
  scale: V3;
  rotation?: V3;
}
export function Blocks({
  blocks,
  material,
}: {
  blocks: Block[];
  material: THREE.Material;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const obj = new THREE.Object3D();
    blocks.forEach((b, i) => {
      obj.position.set(...b.position);
      obj.scale.set(...b.scale);
      obj.rotation.set(...(b.rotation ?? [0, 0, 0]));
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [blocks]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, material, blocks.length]}
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}
export function Inscription({
  text,
  position,
  rotation = [0, 0, 0],
  width = 5,
  faded = false,
}: {
  text: string;
  position: V3;
  rotation?: V3;
  width?: number;
  faded?: boolean;
}) {
  const texture = useMemo(() => inscriptionTexture(text, faded), [text, faded]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, width / 4]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
export function GothicTitle({
  position,
  width,
}: {
  position: V3;
  width: number;
}) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    void document.fonts?.load(canvasFont("--font-title", 80)).then(
      () => setVersion(1),
      () => {},
    );
  }, []);
  const texture = useMemo(() => gothicTitleTexture(), [version]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, width / 2.5]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
export function Candle({
  position,
  index = 0,
  bright = false,
}: {
  position: V3;
  index?: number;
  bright?: boolean;
}) {
  const p = scenePalette();
  const flame = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const pulse =
      1 +
      Math.sin(clock.elapsedTime * 9 + index) * 0.1 +
      Math.sin(clock.elapsedTime * 21 + index) * 0.06;
    if (flame.current) flame.current.scale.set(0.9, pulse, 1);
    if (light.current) light.current.intensity = (bright ? 22 : 10) * pulse;
  });
  return (
    <group position={position}>
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.065, 0.07, 0.25, 8]} />
        <meshStandardMaterial color={p.ivory} />
      </mesh>
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.13, 0.09, 0.05, 8]} />
        <meshStandardMaterial color={p.gold} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh ref={flame} position={[0, 0.065, 0]}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshBasicMaterial color={p.flame} toneMapped={false} />
      </mesh>
      <pointLight
        ref={light}
        color={p.flame}
        intensity={bright ? 22 : 10}
        distance={bright ? 12 : 8}
        decay={2}
      />
    </group>
  );
}
export function useArchitectureMaterials() {
  const materials = useMemo(() => {
    const p = scenePalette();
    const stoneMap = surfaceTexture("stone"),
      woodMap = surfaceTexture("wood"),
      marbleMap = surfaceTexture("marble");
    return {
      stone: new THREE.MeshStandardMaterial({
        map: stoneMap,
        color: p.ivory,
        roughness: 0.92,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: woodMap,
        color: p.ivory,
        roughness: 0.65,
      }),
      marble: new THREE.MeshStandardMaterial({
        map: marbleMap,
        color: p.ivory,
        roughness: 0.35,
        metalness: 0.12,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: p.gold,
        metalness: 0.75,
        roughness: 0.3,
      }),
      wine: new THREE.MeshStandardMaterial({ color: p.wine, roughness: 0.9 }),
    };
  }, []);
  useEffect(
    () => () => {
      Object.values(materials).forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    },
    [materials],
  );
  return materials;
}
function Chandelier({ position }: { position: V3 }) {
  const p = scenePalette();
  return (
    <group position={position}>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 3.4, 6]} />
        <meshStandardMaterial color={p.gold} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.3, 0.05, 6, 24]} />
        <meshStandardMaterial color={p.gold} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshStandardMaterial color={p.gold} metalness={0.8} roughness={0.3} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <group key={i} position={[Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3]}>
            <mesh position={[0, 0.13, 0]}>
              <cylinderGeometry args={[0.065, 0.065, 0.27, 6]} />
              <meshStandardMaterial color={p.ivory} />
            </mesh>
            <mesh position={[0, 0.31, 0]} scale={[1, 1.7, 1]}>
              <sphereGeometry args={[0.05, 6, 4]} />
              <meshBasicMaterial color={p.flame} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.28, 0]} scale={[0.08, 0.3, 0.08]}>
              <octahedronGeometry />
              <meshStandardMaterial
                color={p.ivory}
                transparent
                opacity={0.65}
                metalness={0.3}
                roughness={0.12}
              />
            </mesh>
          </group>
        );
      })}
      <pointLight color={p.flame} intensity={110} distance={25} decay={2} />
    </group>
  );
}
export function BallroomArchitecture({
  celebrating,
}: {
  celebrating: boolean;
}) {
  const m = useArchitectureMaterials();
  const p = scenePalette();
  const boxes = useMemo(() => {
    const stone: Block[] = [
      { position: [0, -0.2, -1], scale: [24, 0.4, 38] },
      { position: [0, 12, -1], scale: [24, 0.3, 38] },
      { position: [-12, 6, -1], scale: [0.4, 12, 38] },
      { position: [12, 6, -1], scale: [0.4, 12, 38] },
      { position: [0, 6, -20], scale: [24, 12, 0.4] },
      { position: [0, 8, 18], scale: [24, 8, 0.4] },
      { position: [0, 2, 13], scale: [24, 4, 10] },
    ];
    const marble: Block[] = [
      { position: [0, 4.12, 13], scale: [24, 0.16, 10] },
    ];
    const gold: Block[] = [];
    const wood: Block[] = [];
    for (let i = 0; i < BALLROOM.steps; i++) {
      const height = ((i + 1) * BALLROOM.platformHeight) / BALLROOM.steps;
      const z = BALLROOM.stairBottomZ + ((i + 0.5) * 10) / BALLROOM.steps;
      marble.push({
        position: [0, height / 2, z],
        scale: [6.4, height, 10 / BALLROOM.steps],
      });
      gold.push({
        position: [0, height + 0.008, z - 10 / BALLROOM.steps / 2],
        scale: [6.4, 0.025, 0.035],
      });
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 28; i++) {
        const z = -2 + (i * 10) / 28,
          y = (i * 4.2) / 28;
        gold.push({
          position: [side * 3.25, y + 0.55, z],
          scale: [0.055, 1.1, 0.055],
        });
      }
      gold.push({
        position: [side * 3.25, 3.2, 3],
        scale: [0.08, 0.08, 10.85],
        rotation: [-0.398, 0, 0],
      });
      for (let i = 0; i < 18; i++) {
        const x = side * (3.5 + i * 0.46);
        gold.push({ position: [x, 4.75, 8], scale: [0.06, 1.1, 0.06] });
      }
      gold.push({ position: [side * 7.75, 5.3, 8], scale: [8.5, 0.09, 0.09] });
      for (const z of [-16, -9, -2, 5, 13]) {
        wood.push({
          position: [side * 11.74, 2.4, z],
          scale: [0.15, 4.2, 5.8],
        });
        for (const y of [0.35, 4.5, 10.8])
          gold.push({ position: [side * 11.55, y, z], scale: [0.09, 0.09, 6] });
        stone.push({
          position: [side * 10.8, 4.9, z],
          scale: [0.52, 9.8, 0.52],
        });
        marble.push(
          { position: [side * 10.8, 0.2, z], scale: [0.9, 0.4, 0.9] },
          { position: [side * 10.8, 9.5, z], scale: [1, 0.3, 1] },
        );
      }
    }
    for (let x = -9; x <= 9; x += 3)
      wood.push({ position: [x, 2.4, -19.7], scale: [2.8, 4.2, 0.15] });
    for (const y of [0.3, 4.5, 10.8])
      gold.push({ position: [0, y, -19.5], scale: [23, 0.09, 0.09] });
    wood.push({ position: [0, 0.035, -11], scale: [13, 0.05, 12] });
    for (let i = -6; i <= 6; i++)
      gold.push({ position: [i, 0.065, -11], scale: [0.018, 0.012, 12] });
    return { stone, marble, gold, wood };
  }, []);
  return (
    <>
      <color attach="background" args={[p.dark]} />
      <fog attach="fog" args={[p.dark, 30, 65]} />
      <hemisphereLight args={[p.ivory, p.violet, celebrating ? 1.1 : 0.1]} />
      <Environment
        resolution={64}
        environmentIntensity={celebrating ? 1 : 0.03}
      >
        <Lightformer
          intensity={1.5}
          color={p.ivory}
          position={[0, 9, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[20, 20, 1]}
        />
        <Lightformer
          intensity={0.8}
          color={p.violet}
          position={[-11, 5, -10]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[10, 10, 1]}
        />
      </Environment>
      <Blocks blocks={boxes.stone} material={m.stone} />
      <Blocks blocks={boxes.marble} material={m.marble} />
      <Blocks blocks={boxes.gold} material={m.gold} />
      <Blocks blocks={boxes.wood} material={m.wood} />
      {[-16, -9, -2, 5].flatMap((z) =>
        [-1, 1].map((side) => (
          <group
            key={`${z}-${side}`}
            position={[side * 11.7, 7.5, z]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <mesh>
              <torusGeometry args={[2.5, 0.13, 6, 20, Math.PI]} />
              <meshStandardMaterial
                color={p.gold}
                roughness={0.4}
                metalness={0.6}
              />
            </mesh>
            <mesh position={[0, -1.6, 0]}>
              <planeGeometry args={[4.7, 3.2]} />
              <meshStandardMaterial
                color={p.violet}
                emissive={p.violet}
                emissiveIntensity={0.16}
                metalness={0.3}
                roughness={0.2}
              />
            </mesh>
          </group>
        )),
      )}
      {[-12, -1, 10].map((z) => (
        <Chandelier key={z} position={[0, 8.3, z]} />
      ))}
      <pointLight
        position={[-9, 5, -10]}
        color={p.violet}
        intensity={40}
        distance={18}
      />
      <pointLight
        position={[9, 5, -10]}
        color={p.violet}
        intensity={40}
        distance={18}
      />
      <spotLight
        position={[0, 8, -8]}
        target-position={[0, 0, -11]}
        color={p.ivory}
        intensity={celebrating ? 160 : 100}
        angle={0.7}
        penumbra={1}
        distance={20}
      />
      <GothicTitle position={[0, 6.4, -19.4]} width={13} />
      {[-1, 1].flatMap((side) =>
        [-8, -15].map((z) => (
          <group key={`${side}-${z}`} position={[side * 8.8, 0, z]}>
            <mesh position={[0, 0.85, 0]}>
              <cylinderGeometry args={[1.05, 1.05, 0.12, 16]} />
              <meshStandardMaterial
                map={m.wood.map}
                color={p.ivory}
                roughness={0.7}
              />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.12, 0.2, 0.8, 8]} />
              <meshStandardMaterial color={p.gold} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0.92, 0]}>
              <cylinderGeometry args={[0.72, 0.72, 0.01, 16]} />
              <meshStandardMaterial color={p.wine} />
            </mesh>
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[0.08, 0.11, 0.3, 8]} />
              <meshStandardMaterial color={p.ivory} />
            </mesh>
            <mesh position={[0, 1.29, 0]}>
              <sphereGeometry args={[0.05, 6, 4]} />
              <meshBasicMaterial color={p.flame} />
            </mesh>
          </group>
        )),
      )}
      <mesh position={[0, 0.006, 3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.9, 10]} />
        <meshStandardMaterial color={p.wine} />
      </mesh>
    </>
  );
}
