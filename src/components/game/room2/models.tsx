import { Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CAR_LENGTH } from "../../../game/room2/track";
import { splitCached } from "../../../utils/splitMesh";
import AssetBoundary from "../../shared/AssetBoundary";
import {
  CAR_MODEL,
  OBSTACLES_MODEL,
  carProp,
  obstacleProps,
  type ObstacleKind,
} from "../../shared/props";

export const GHOSTS_MODEL =
  `${import.meta.env.BASE_URL}models/ghost-figures-1.glb`;
  
const GHOST_COUNT = 10;
const GHOST_ROW_SPLIT = -0.55;

const safely = (label: string, fallback: ReactNode, children: ReactNode) => (
  <AssetBoundary label={label} fallback={fallback}>
    <Suspense fallback={null}>{children}</Suspense>
  </AssetBoundary>
);

function CarMesh() {
  const { scene } = useGLTF(CAR_MODEL);
  const prop = useMemo(() => carProp(scene), [scene]);
  return (
    <mesh
      geometry={prop.geometry}
      material={prop.material}
      scale={CAR_LENGTH / prop.size.z}
    />
  );
}

const plainCar = (
  <group>
    <mesh position={[0, 0.55, 0]}>
      <boxGeometry args={[1.1, 0.5, CAR_LENGTH]} />
      <meshStandardMaterial color="#8d1118" />
    </mesh>
    {[-1, 1].flatMap((x) =>
      [-1, 1].map((z) => (
        <mesh
          key={`${x}${z}`}
          position={[x * 0.62, 0.35, z * 0.9]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.35, 0.35, 0.18, 16]} />
          <meshStandardMaterial color="#151012" />
        </mesh>
      )),
    )}
  </group>
);

export const CarModel = () => safely("car", plainCar, <CarMesh />);

function ObstacleMesh({ kind, width }: { kind: ObstacleKind; width: number }) {
  const { scene } = useGLTF(OBSTACLES_MODEL);
  const prop = useMemo(() => obstacleProps(scene)[kind], [scene, kind]);
  const sideways = kind !== "turnstile" && prop.size.z > prop.size.x;
  return (
    <mesh
      geometry={prop.geometry}
      material={prop.material}
      rotation={[0, sideways ? Math.PI / 2 : 0, 0]}
      scale={width / Math.max(prop.size.x, prop.size.z)}
    />
  );
}

export const Obstacle = ({
  kind,
  width,
}: {
  kind: ObstacleKind;
  width: number;
}) =>
  safely(
    kind,
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[width, 1, 0.8]} />
      <meshStandardMaterial color="#6a4226" emissive="#1c0f06" />
    </mesh>,
    <ObstacleMesh kind={kind} width={width} />,
  );

export function useGhostPieces() {
  const { scene } = useGLTF(GHOSTS_MODEL);
  return useMemo(
    () => splitCached(GHOSTS_MODEL, scene, GHOST_COUNT, GHOST_ROW_SPLIT),
    [scene],
  );
}

function GhostMesh({
  variant,
  height,
  material,
}: {
  variant: number;
  height: number;
  material: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
}) {
  const pieces = useGhostPieces();
  const piece = pieces[variant % pieces.length];
  material.map = (piece.material as THREE.MeshStandardMaterial).map;
  return (
    <mesh
      geometry={piece.geometry}
      material={material}
      rotation={[Math.PI / 2, 0, 0]}
      scale={height / Math.max(piece.size.z, 0.001)}
      position={[0, height / 2, 0]}
      renderOrder={5}
    />
  );
}

export const Ghost = (props: Parameters<typeof GhostMesh>[0]) =>
  safely(
    "ghost",
    <mesh position={[0, props.height / 2, 0]} material={props.material}>
      <capsuleGeometry args={[0.35, props.height - 0.7, 4, 10]} />
    </mesh>,
    <GhostMesh {...props} />,
  );
