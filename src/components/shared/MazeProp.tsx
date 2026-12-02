import { Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import AssetBoundary from "./AssetBoundary";
import { MAZE_PROPS_MODEL, mazeProps, type MazePropName } from "./mazeProps";

function Piece({ name, height }: { name: MazePropName; height: number }) {
  const { scene } = useGLTF(MAZE_PROPS_MODEL);
  const prop = useMemo(() => mazeProps(scene)[name], [scene, name]);
  return (
    <mesh
      geometry={prop.geometry}
      material={prop.material}
      scale={height / prop.size.y}
    />
  );
}

export default function MazeProp({
  name,
  height,
  fallback,
}: {
  name: MazePropName;
  height: number;
  fallback?: ReactNode;
}) {
  const plain = fallback ?? (
    <mesh position={[0, height / 2, 0]}>
      <boxGeometry args={[height * 0.5, height, height * 0.5]} />
      <meshStandardMaterial color="#3b2a33" />
    </mesh>
  );
  return (
    <AssetBoundary label={name} fallback={plain}>
      <Suspense fallback={plain}>
        <Piece name={name} height={height} />
      </Suspense>
    </AssetBoundary>
  );
}
