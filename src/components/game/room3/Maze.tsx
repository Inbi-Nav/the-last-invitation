import {
  Suspense,
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  CELL,
  GRID,
  HALF,
  MAZE_FLOOR,
  MAZE_SCALE,
  centreOf,
  wall,
} from "../../../game/room3/maze";
import {
  AXE_SPOT,
  CLOWN_SPOTS,
  EXIT_FRONT,
  START,
} from "../../../game/room3/layout";
import { firstMesh } from "../../../utils/splitMesh";
import AssetBoundary from "../../shared/AssetBoundary";

export const MAZE_MODEL =
  `${import.meta.env.BASE_URL}models/maze-of-maddness.glb`;
  
function Model() {
  const { scene } = useGLTF(MAZE_MODEL);
  const mesh = useMemo(() => firstMesh(scene), [scene]);
  const material = useMemo(() => {
    const m = (mesh.material as THREE.MeshStandardMaterial).clone();
    m.metalnessMap = null;
    m.metalness = 0;
    m.roughness = 0.85;
    m.side = THREE.DoubleSide;
    m.emissive = new THREE.Color("#ffffff");
    m.emissiveMap = m.map;
    m.emissiveIntensity = 0.14;
    return m;
  }, [mesh]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh
      geometry={mesh.geometry}
      material={material}
      rotation={[Math.PI / 2, 0, 0]}
      scale={MAZE_SCALE}
      position={[0, -MAZE_FLOOR * MAZE_SCALE, 0]}
    />
  );
}

function PlainMaze() {
  const walls = useRef<THREE.InstancedMesh>(null);
  const runs = useMemo(() => {
    const found: { col: number; row: number; length: number }[] = [];
    for (let row = 0; row < GRID; row++)
      for (let col = 0; col < GRID; col++) {
        if (!wall(col, row)) continue;
        let end = col;
        while (end + 1 < GRID && wall(end + 1, row)) end++;
        found.push({ col, row, length: end - col + 1 });
        col = end;
      }
    return found;
  }, []);
  useLayoutEffect(() => {
    const mesh = walls.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    runs.forEach((run, i) => {
      m.makeScale(run.length * CELL, 3.6, CELL);
      m.setPosition(
        -HALF + (run.col + run.length / 2) * CELL,
        1.8,
        centreOf(run.row),
      );
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [runs]);
  return (
    <group>
      <instancedMesh
        ref={walls}
        args={[undefined, undefined, runs.length]}
        frustumCulled={false}
      >
        <boxGeometry />
        <meshStandardMaterial color="#473447" roughness={0.9} />
      </instancedMesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALF * 2, HALF * 2]} />
        <meshStandardMaterial color="#231a24" />
      </mesh>
    </group>
  );
}

const LAMPS = [START, AXE_SPOT, EXIT_FRONT, ...CLOWN_SPOTS.slice(0, 2)];

function Maze() {
  const lamps = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    lamps.current?.children.forEach((l, i) => {
      (l as THREE.PointLight).intensity =
        22 + Math.sin(clock.elapsedTime * 8 + i * 2) * 4;
    });
  });
  return (
    <>
      <color attach="background" args={["#07040c"]} />
      <fog attach="fog" args={["#0b0714", 5, 32]} />
      <hemisphereLight args={["#7d6cb4", "#22100e", 1.05]} />
      <directionalLight
        position={[-8, 20, 6]}
        color="#8d9be8"
        intensity={0.75}
      />
      <group ref={lamps}>
        {LAMPS.map((p, i) => (
          <pointLight
            key={i}
            position={[p.x, 3.4, p.z]}
            color={i === 2 ? "#9a5cff" : "#ff9a4a"}
            intensity={22}
            distance={11}
          />
        ))}
      </group>
      <AssetBoundary label="maze" fallback={<PlainMaze />}>
        <Suspense fallback={null}>
          <Model />
        </Suspense>
      </AssetBoundary>
    </>
  );
}

export default memo(Maze);
