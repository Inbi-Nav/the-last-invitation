import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { ARENA_FLOOR, ARENA_SCALE, spot } from "../../../game/room2/track";
import { firstMesh } from "../../../utils/splitMesh";
import { seeded } from "../room1/textures";

export const ARENA_MODEL = `${import.meta.env.BASE_URL}models/escape-valocity.glb`;
export function Arena() {
  const { scene } = useGLTF(ARENA_MODEL);
  const mesh = useMemo(() => firstMesh(scene), [scene]);
  const material = useMemo(() => {
    const m = (mesh.material as THREE.MeshStandardMaterial).clone();
    m.metalnessMap = null;
    m.metalness = 0;
    m.roughness = 0.85;
    m.side = THREE.DoubleSide;
    m.emissive = new THREE.Color("#ffffff");
    m.emissiveMap = m.map;
    m.emissiveIntensity = 0.2;
    return m;
  }, [mesh]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh
      geometry={mesh.geometry}
      material={material}
      rotation={[Math.PI / 2, 0, 0]}
      scale={ARENA_SCALE}
      position={[0, -ARENA_FLOOR * ARENA_SCALE, 0]}
    />
  );
}

export function PlainArena() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[24, 64]} />
        <meshStandardMaterial color="#2b1a14" />
      </mesh>
      {[7.4, 14.4].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[r - 0.12, r + 0.12, 96]} />
          <meshBasicMaterial color="#8d7a66" />
        </mesh>
      ))}
      <mesh position={[0, 7, 0]}>
        <cylinderGeometry args={[24, 24, 14, 64, 1, true]} />
        <meshStandardMaterial color="#2a1c22" side={THREE.BackSide} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const p = spot(a, 23.7);
        return (
          <mesh
            key={i}
            position={[p.x, 6, p.z]}
            rotation={[0, -a - Math.PI / 2, 0]}
          >
            <planeGeometry args={[2.4, 5]} />
            <meshBasicMaterial color="#6b36b8" />
          </mesh>
        );
      })}
    </group>
  );
}

const WINDOWS = [-1.571, -2.4, -0.74, 3.14, 0];
const CANDLES = Array.from(
  { length: 12 },
  (_, i) => (i / 12) * Math.PI * 2 + 0.2,
);

export function ArenaDressing() {
  const flames = useRef<THREE.Group>(null);
  const lamps = useRef<THREE.Group>(null);
  const boards = useMemo(() => {
    const random = seeded(31);
    return Array.from({ length: 110 }, () => {
      const edge =
        random() > 0.5 ? 7.6 + random() * 0.5 : 14.3 + random() * 1.4;
      const p = spot(random() * Math.PI * 2, edge);
      return {
        position: [p.x, 0.03 + random() * 0.05, p.z] as [
          number,
          number,
          number,
        ],
        rotation: [
          (random() - 0.5) * 0.35,
          random() * Math.PI,
          (random() - 0.5) * 0.2,
        ] as [number, number, number],
        scale: [0.4 + random() * 1.1, 0.05, 0.14 + random() * 0.12] as [
          number,
          number,
          number,
        ],
        shade: random() > 0.5,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flames.current?.children.forEach((f, i) =>
      f.scale.setScalar(1 + Math.sin(t * 11 + i * 3) * 0.18),
    );
    lamps.current?.children.forEach((l, i) => {
      (l as THREE.PointLight).intensity = 55 + Math.sin(t * 9 + i * 2) * 8;
    });
  });

  return (
    <>
      <color attach="background" args={["#08050f"]} />
      <fog attach="fog" args={["#0d0818", 24, 68]} />
      <hemisphereLight args={["#8d79c4", "#2a1510", 1.25]} />
      <directionalLight position={[6, 18, 4]} color="#9fa6e8" intensity={0.7} />
      {WINDOWS.map((a) => {
        const p = spot(a, 19);
        return (
          <pointLight
            key={a}
            position={[p.x, 8, p.z]}
            color="#8c4dff"
            intensity={160}
            distance={24}
          />
        );
      })}
      <group ref={lamps}>
        {[0.9, 2.3, 4.3].map((a) => {
          const p = spot(a, 6.4);
          return (
            <pointLight
              key={a}
              position={[p.x, 5, p.z]}
              color="#ff9a3c"
              intensity={55}
              distance={17}
            />
          );
        })}
      </group>
      <group ref={flames}>
        {CANDLES.map((a) => {
          const p = spot(a, 14.75);
          return (
            <mesh key={a} position={[p.x, 0.62, p.z]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshBasicMaterial color="#ffd27a" toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      {CANDLES.map((a) => {
        const p = spot(a, 14.75);
        return (
          <mesh key={a} position={[p.x, 0.27, p.z]}>
            <cylinderGeometry args={[0.07, 0.1, 0.55, 8]} />
            <meshStandardMaterial color="#d8cdb8" emissive="#3a2a14" />
          </mesh>
        );
      })}
      {boards.map((b, i) => (
        <mesh
          key={i}
          position={b.position}
          rotation={b.rotation}
          scale={b.scale}
        >
          <boxGeometry />
          <meshStandardMaterial
            color={b.shade ? "#4a2f22" : "#2e1d17"}
            roughness={1}
          />
        </mesh>
      ))}
    </>
  );
}
