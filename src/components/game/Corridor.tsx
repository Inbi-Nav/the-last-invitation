import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { GAME_FOV } from "../../game/prepareAsset";
import FpsControls from "./fpsControls";
import { useRelock } from "./shared3d";
import { Flashlight } from "./HauntedRoom";

const LENGTH = 44;
const HALF_WIDTH = 2.2;
const HEIGHT = 4.2;
const ARCHES = Array.from({ length: 9 }, (_, i) => -i * 5 - 1);
const BOUNDS = {
  minX: -HALF_WIDTH + 0.5,
  maxX: HALF_WIDTH - 0.5,
  minZ: -LENGTH + 2,
  maxZ: 2.2,
};
const SPAWN = {
  x: 0,
  z: 1.5,
  lookAt: [0, 1.6, -10] as [number, number, number],
};
const floor = () => 0;

function Stone({
  position,
  size,
  color = "#2a2230",
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

export default function Corridor({
  active,
  flashlight,
  onReady,
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
}) {
  const camera = useThree((s) => s.camera);
  const torches = useRef<{ intensity: number }[]>([]);
  useRelock(active);

  useEffect(() => {
    if ("fov" in camera) {
      camera.fov = GAME_FOV;
      camera.updateProjectionMatrix();
    }
    onReady();
  }, [camera, onReady]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    torches.current.forEach((light, i) => {
      light.intensity =
        7 + Math.sin(t * 9 + i * 2.3) * 1.8 + Math.sin(t * 23 + i) * 0.8;
    });
  });

  return (
    <>
      <color attach="background" args={["#030205"]} />
      <fog attach="fog" args={["#030205", 3, 24]} />
      <hemisphereLight args={["#4a3d6a", "#150a08", 0.55]} />
      <Flashlight enabled={flashlight} />

      <Stone
        position={[0, -0.1, -LENGTH / 2 + 3]}
        size={[HALF_WIDTH * 2, 0.2, LENGTH + 6]}
        color="#1b141c"
      />
      <Stone
        position={[0, HEIGHT, -LENGTH / 2 + 3]}
        size={[HALF_WIDTH * 2, 0.2, LENGTH + 6]}
        color="#120d15"
      />
      <Stone
        position={[0, HEIGHT / 2, 3]}
        size={[HALF_WIDTH * 2, HEIGHT, 0.3]}
        color="#1a1018"
      />
      {[-1, 1].map((side) => (
        <Stone
          key={side}
          position={[side * (HALF_WIDTH + 0.15), HEIGHT / 2, -LENGTH / 2 + 3]}
          size={[0.3, HEIGHT, LENGTH + 6]}
        />
      ))}
      <Stone
        position={[0, 0.01, -LENGTH / 2 + 2]}
        size={[1.3, 0.02, LENGTH]}
        color="#3a0a10"
      />

      {ARCHES.map((z, i) => (
        <group key={z} position={[0, 0, z]}>
          {[-1, 1].map((side) => (
            <Stone
              key={side}
              position={[side * (HALF_WIDTH - 0.15), 1.4, 0]}
              size={[0.3, 2.8, 0.4]}
              color="#3a3040"
            />
          ))}
          <mesh position={[0, 2.75, 0]}>
            <torusGeometry args={[HALF_WIDTH - 0.15, 0.17, 6, 24, Math.PI]} />
            <meshStandardMaterial color="#3a3040" roughness={0.9} />
          </mesh>
          {i % 2 === 0 && (
            <group
              position={[(i % 4 === 0 ? -1 : 1) * (HALF_WIDTH - 0.4), 2, 0.5]}
            >
              <mesh>
                <coneGeometry args={[0.07, 0.24, 8]} />
                <meshBasicMaterial color="#ff9a3c" toneMapped={false} />
              </mesh>
              <pointLight
                ref={(light) => {
                  if (light) torches.current[i / 2] = light;
                }}
                color="#ff7a2a"
                intensity={7}
                distance={8}
              />
            </group>
          )}
        </group>
      ))}
      <pointLight
        position={[0, 2, -LENGTH + 3]}
        color="#6a2cff"
        intensity={20}
        distance={14}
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
