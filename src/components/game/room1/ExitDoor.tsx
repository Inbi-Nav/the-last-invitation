import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

import { DOOR_SPOT } from "../../../game/room1/loot";
import { HALL_DOOR_MODEL, LEAF, hallDoor } from "../../shared/hallDoor";

const MODEL_SCALE = 4.75;
const MODEL_DEPTH = 3.1;
const OPEN_ANGLE = THREE.MathUtils.degToRad(100);

type ExitDoorProps = {
  shown: boolean;
  opening: boolean;
};

export default function ExitDoor({ shown, opening }: ExitDoorProps) {
  const { scene } = useGLTF(HALL_DOOR_MODEL);
  const door = useMemo(() => hallDoor(scene), [scene]);

  const root = useRef<THREE.Group>(null);
  const hinge = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const appear = useRef(0);
  const swing = useRef(0);

  const scale: [number, number, number] = [
    MODEL_SCALE,
    MODEL_SCALE,
    MODEL_DEPTH,
  ];

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    appear.current = shown ? Math.min(1, appear.current + dt / 1.6) : 0;

    if (root.current) {
      root.current.scale.y = Math.max(0.001, 1 - (1 - appear.current) ** 3);
    }

    swing.current = THREE.MathUtils.damp(
      swing.current,
      opening ? OPEN_ANGLE : 0,
      4,
      dt,
    );

    if (hinge.current) {
      hinge.current.rotation.y = swing.current;
    }

    if (light.current) {
      light.current.intensity = shown
        ? appear.current * (3 + Math.sin(clock.elapsedTime * 2.2) * 0.8)
        : 0;
    }
  });

  return (
    <group
      position={[DOOR_SPOT.x, 0, DOOR_SPOT.z - 0.02]}
      rotation={[0, Math.PI, 0]}
    >
      <pointLight
        ref={light}
        position={[0, 2.2, 0.55]}
        color="#9a5cff"
        distance={4}
        intensity={0}
      />

      <group ref={root} visible={shown}>
        {/* Frame and leaf use the original GLB scale. */}
        <group scale={scale}>
          <mesh
            geometry={door.frame}
            material={door.material}
            castShadow
            receiveShadow
          />
        </group>

        {/* Behind the real opening cut into RoomShell's front wall.
            This mesh is NOT inside the scaled group: no double scaling. */}
        <mesh
          visible={opening}
          position={[
            ((LEAF.left + LEAF.right) / 2) * MODEL_SCALE,
            (LEAF.top / 2) * MODEL_SCALE,
            -0.12,
          ]}
        >
          <planeGeometry
            args={[
              (LEAF.right - LEAF.left) * MODEL_SCALE,
              LEAF.top * MODEL_SCALE,
            ]}
          />
          <meshBasicMaterial
            color="#000000"
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>

        <group ref={hinge} position={[LEAF.right * MODEL_SCALE, 0, 0]}>
          <group scale={scale}>
            <mesh
              geometry={door.leaf}
              material={door.material}
              position={[-LEAF.right, 0, 0]}
              castShadow
              receiveShadow
            />
          </group>
        </group>
      </group>
    </group>
  );
}

useGLTF.preload(HALL_DOOR_MODEL);
