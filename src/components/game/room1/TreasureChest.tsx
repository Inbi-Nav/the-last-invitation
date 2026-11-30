import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useItemPieces, fitScale } from "../../inventory/itemPieces";
import AssetBoundary from "../../shared/AssetBoundary";
import { PUZZLE_MODEL, cutLid, puzzlePiece, standUp } from "../../shared/props";
import { useProgress } from "../../shared/useProgress";

const WIDTH = 1.05;
const SPARKS = 90;

function Casket({ lid }: { lid: { current: THREE.Group | null } }) {
  const { scene } = useGLTF(PUZZLE_MODEL);
  const parts = useMemo(() => {
    const prop = standUp(puzzlePiece(scene, "casket"));
    return { prop, ...cutLid(prop, 0.7) };
  }, [scene]);
  useEffect(
    () => () => {
      parts.base.dispose();
      parts.lid.dispose();
    },
    [parts],
  );
  const scale = WIDTH / parts.prop.size.x;
  const back = -parts.prop.size.z / 2;
  return (
    <group scale={scale}>
      <mesh geometry={parts.base} material={parts.prop.material} />
      <group ref={lid} position={[0, parts.seam, back]}>
        <mesh
          geometry={parts.lid}
          material={parts.prop.material}
          position={[0, -parts.seam, -back]}
        />
      </group>
      <mesh position={[0, parts.seam - 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[parts.prop.size.x * 0.82, parts.prop.size.z * 0.72]} />
        <meshBasicMaterial color="#3a2106" />
      </mesh>
    </group>
  );
}

function PlainCasket({ lid }: { lid: { current: THREE.Group | null } }) {
  return (
    <group>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[WIDTH, 0.48, 0.62]} />
        <meshStandardMaterial color="#4a2412" emissive="#2a1206" />
      </mesh>
      <group ref={lid} position={[0, 0.48, -0.31]}>
        <mesh position={[0, 0.1, 0.31]}>
          <boxGeometry args={[WIDTH, 0.2, 0.62]} />
          <meshStandardMaterial color="#7a4a1c" emissive="#33200a" />
        </mesh>
      </group>
    </group>
  );
}

function Rewards() {
  const pieces = useItemPieces();
  const { claimed } = useProgress();
  const group = useRef<THREE.Group>(null);
  const shown = [
    { piece: pieces[9], x: -0.34, taken: claimed.potion },
    { piece: pieces[0], x: 0, taken: claimed.key },
    { piece: pieces[1], x: 0.34, taken: claimed.note },
  ];
  useFrame(({ clock }) => {
    group.current?.children.forEach((child, i) => {
      child.position.y = Math.sin(clock.elapsedTime * 1.6 + i * 2) * 0.03;
      child.rotation.y = Math.sin(clock.elapsedTime * 0.9 + i) * 0.5;
    });
  });
  return (
    <group ref={group}>
      {shown.map(({ piece, x, taken }) => (
        <group key={x} position={[x, 0, 0]} visible={!taken}>
          <mesh
            geometry={piece.geometry}
            material={piece.material}
            rotation={[Math.PI / 2, 0, 0]}
            scale={fitScale(piece, 0.28)}
          />
        </group>
      ))}
    </group>
  );
}

export default function TreasureChest({
  position,
  yaw,
  open,
}: {
  position: [number, number] | null;
  yaw: number;
  open: boolean;
}) {
  const lid = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const rewards = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const sparks = useRef<THREE.Points>(null);
  const appear = useRef(0);
  const lift = useRef(0);

  const seeds = useMemo(
    () => Array.from({ length: SPARKS }, () => [Math.random(), Math.random(), Math.random()]),
    [],
  );
  const positions = useMemo(() => new Float32Array(SPARKS * 3), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    appear.current = position ? Math.min(1, appear.current + dt / 1.3) : 0;
    const a = 1 - (1 - appear.current) ** 3;
    lift.current = THREE.MathUtils.damp(lift.current, open ? 1 : 0, 2.6, dt);

    if (body.current) {
      body.current.scale.setScalar(Math.max(0.001, a));
      body.current.position.y = (1 - a) * 0.6;
    }
    if (lid.current) lid.current.rotation.x = -1.85 * lift.current;
    if (rewards.current) {
      rewards.current.visible = lift.current > 0.15;
      rewards.current.position.y = 0.45 + lift.current * 0.55;
    }
    if (light.current)
      light.current.intensity = position ? a * (2.4 + Math.sin(t * 3) * 0.5 + lift.current * 3) : 0;

    if (sparks.current) {
      seeds.forEach(([r, h, s], i) => {
        const up = (h + t * (0.1 + s * 0.14)) % 1;
        const angle = r * Math.PI * 2 + t * 0.4;
        const radius = 0.3 + s * 0.45 * (1 - up * 0.5);
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = up * 1.5;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
      });
      sparks.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group position={position ? [position[0], 0, position[1]] : [0, 0, 0]} rotation={[0, yaw, 0]}>
      <pointLight ref={light} position={[0, 0.95, 0.25]} color="#ffbe4d" distance={4.5} intensity={0} />
      <group visible={Boolean(position)}>
        <group ref={body}>
          <AssetBoundary label="treasure chest" fallback={<PlainCasket lid={lid} />}>
            <Suspense fallback={null}>
              <Casket lid={lid} />
            </Suspense>
          </AssetBoundary>
        </group>
        <group ref={rewards} visible={false}>
          <AssetBoundary label="reward items" fallback={null}>
            <Suspense fallback={null}>
              <Rewards />
            </Suspense>
          </AssetBoundary>
        </group>
        <points ref={sparks} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            size={0.028}
            color="#ffd27a"
            transparent
            opacity={0.85}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
    </group>
  );
}
