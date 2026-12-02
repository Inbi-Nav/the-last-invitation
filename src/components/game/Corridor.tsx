import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { GAME_FOV } from "../../game/prepareAsset";
import FpsControls from "./fpsControls";
import { useRelock } from "./shared3d";
import { Flashlight } from "./HauntedRoom";
import CorridorDoor from "./CorridorDoor";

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

const DEBRIS: Array<{
  pos: [number, number, number];
  size: [number, number, number];
  rot: number;
  color: string;
}> = [
  {
    pos: [-1.9, 0.05, -3.5],
    size: [0.1, 0.12, 1.1],
    rot: 0.15,
    color: "#3a2a1a",
  },
  {
    pos: [-1.8, 0.04, -7.2],
    size: [0.08, 0.1, 0.9],
    rot: -0.2,
    color: "#3a2a1a",
  },
  {
    pos: [-2.0, 0.06, -13.4],
    size: [0.1, 0.14, 1.2],
    rot: 0.3,
    color: "#3a2a1a",
  },
  {
    pos: [-1.85, 0.05, -18.0],
    size: [0.09, 0.1, 0.85],
    rot: -0.1,
    color: "#3a2a1a",
  },
  {
    pos: [-1.9, 0.04, -23.5],
    size: [0.1, 0.12, 1.0],
    rot: 0.25,
    color: "#3a2a1a",
  },
  {
    pos: [-2.0, 0.05, -28.3],
    size: [0.08, 0.11, 0.95],
    rot: -0.3,
    color: "#3a2a1a",
  },
  {
    pos: [-1.8, 0.06, -33.8],
    size: [0.1, 0.13, 1.1],
    rot: 0.1,
    color: "#3a2a1a",
  },
  {
    pos: [-1.95, 0.04, -38.5],
    size: [0.09, 0.1, 0.9],
    rot: -0.18,
    color: "#3a2a1a",
  },

  {
    pos: [1.9, 0.05, -4.8],
    size: [0.1, 0.12, 1.0],
    rot: -0.22,
    color: "#3a2a1a",
  },
  {
    pos: [1.85, 0.04, -9.3],
    size: [0.08, 0.1, 0.85],
    rot: 0.17,
    color: "#3a2a1a",
  },
  {
    pos: [2.0, 0.05, -14.7],
    size: [0.1, 0.11, 1.1],
    rot: -0.28,
    color: "#3a2a1a",
  },
  {
    pos: [1.9, 0.06, -19.5],
    size: [0.09, 0.13, 0.9],
    rot: 0.12,
    color: "#3a2a1a",
  },

  {
    pos: [-1.8, 0.1, -5.5],
    size: [0.28, 0.22, 0.3],
    rot: 0.4,
    color: "#4a4040",
  },
  {
    pos: [-2.0, 0.12, -15.2],
    size: [0.3, 0.25, 0.28],
    rot: -0.5,
    color: "#4a4040",
  },
  {
    pos: [-1.85, 0.1, -24.8],
    size: [0.25, 0.2, 0.3],
    rot: 0.6,
    color: "#4a4040",
  },
  {
    pos: [-1.9, 0.13, -34.2],
    size: [0.32, 0.28, 0.25],
    rot: -0.35,
    color: "#4a4040",
  },

  {
    pos: [1.9, 0.11, -8.4],
    size: [0.3, 0.24, 0.28],
    rot: 0.45,
    color: "#4a4040",
  },
  {
    pos: [2.0, 0.1, -20.3],
    size: [0.28, 0.22, 0.3],
    rot: -0.6,
    color: "#4a4040",
  },
  {
    pos: [1.85, 0.12, -29.7],
    size: [0.25, 0.3, 0.26],
    rot: 0.3,
    color: "#4a4040",
  },
  {
    pos: [1.95, 0.1, -37.1],
    size: [0.3, 0.2, 0.28],
    rot: -0.2,
    color: "#4a4040",
  },
];

function CorridorDebris() {
  return (
    <>
      {DEBRIS.map((d, i) => (
        <mesh key={i} position={d.pos} rotation={[0, d.rot, 0]}>
          <boxGeometry args={d.size} />
          <meshStandardMaterial color={d.color} roughness={1} />
        </mesh>
      ))}
    </>
  );
}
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
  onThrough,
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onThrough?: () => void;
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

      <Stone
        position={[0, HEIGHT / 2, -LENGTH + 1.5]}
        size={[HALF_WIDTH * 2 + 0.6, HEIGHT + 0.4, 1.0]}
        color="#1a1018"
      />

      <CorridorDebris />

      <CorridorDoor active={active} onThrough={onThrough ?? (() => {})} />

      <FpsControls
        active={active}
        bounds={BOUNDS}
        floorAt={floor}
        spawn={SPAWN}
      />
    </>
  );
}
