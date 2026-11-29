import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ROOM } from "./layout";
import {
  bloodTexture,
  ceilingTexture,
  floorTexture,
  messageTexture,
  seeded,
  wallTexture,
  webTexture,
} from "./textures";

type V3 = [number, number, number];

function Decal({
  map,
  position,
  rotation,
  size,
  opacity = 1,
  lit = true,
}: {
  map: THREE.Texture;
  position: V3;
  rotation: V3;
  size: [number, number];
  opacity?: number;
  lit?: boolean;
}) {
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={size} />
      {lit ? (
        <meshStandardMaterial
          map={map}
          transparent
          opacity={opacity}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          roughness={0.55}
        />
      ) : (
        <meshBasicMaterial
          map={map}
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      )}
    </mesh>
  );
}

/** Floor, ceiling, damaged walls, beams, stains and cobwebs. */
export default function RoomShell() {
  const tex = useMemo(
    () => ({
      walls: [3, 8, 21, 34].map(wallTexture),
      floor: floorTexture(),
      ceiling: ceilingTexture(),
      pool: bloodTexture(4),
      pool2: bloodTexture(17),
      splash: bloodTexture(9, true),
      message: messageTexture(),
      web: webTexture(),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(tex)
        .flat()
        .forEach((t) => t.dispose());
    },
    [tex],
  );

  const debris = useMemo(() => {
    const rnd = seeded(77);
    return Array.from({ length: 90 }, () => {
      const along = (rnd() - 0.5) * (ROOM.w - 0.6);
      const edge =
        (ROOM.w / 2 - 0.15 - rnd() * rnd() * 2) * (rnd() > 0.5 ? 1 : -1);
      const side = rnd() > 0.5;
      return {
        position: [side ? edge : along, 0.02, side ? along : edge] as V3,
        rotation: [rnd() * 0.3, rnd() * 3.14, rnd() * 0.3] as V3,
        scale: [
          0.04 + rnd() * 0.2,
          0.02 + rnd() * 0.05,
          0.03 + rnd() * 0.12,
        ] as V3,
      };
    });
  }, []);

  const walls: Array<{ position: V3; rotation: V3 }> = [
    { position: [0, ROOM.h / 2, -ROOM.d / 2], rotation: [0, 0, 0] },
    { position: [0, ROOM.h / 2, ROOM.d / 2], rotation: [0, Math.PI, 0] },
    { position: [-ROOM.w / 2, ROOM.h / 2, 0], rotation: [0, Math.PI / 2, 0] },
    { position: [ROOM.w / 2, ROOM.h / 2, 0], rotation: [0, -Math.PI / 2, 0] },
  ];
  const back = -ROOM.d / 2 + 0.01;
  const left = -ROOM.w / 2 + 0.01;
  const right = ROOM.w / 2 - 0.01;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
        <meshStandardMaterial map={tex.floor} roughness={0.85} />
      </mesh>
      <mesh position={[0, ROOM.h, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
        <meshStandardMaterial map={tex.ceiling} roughness={1} />
      </mesh>
      {walls.map((w, i) => (
        <mesh key={i} position={w.position} rotation={w.rotation} receiveShadow>
          <planeGeometry args={[ROOM.w, ROOM.h]} />
          <meshStandardMaterial map={tex.walls[i]} roughness={0.95} />
        </mesh>
      ))}

      {walls.map((w, i) => (
        <group
          key={i}
          position={[w.position[0], 0, w.position[2]]}
          rotation={w.rotation}
        >
          <mesh position={[0, 0.09, 0.04]}>
            <boxGeometry args={[ROOM.w, 0.18, 0.08]} />
            <meshStandardMaterial color="#22140f" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {[-3.6, -0.6, 2.4].map((z) => (
        <mesh key={z} position={[0, ROOM.h - 0.1, z]}>
          <boxGeometry args={[ROOM.w, 0.2, 0.24]} />
          <meshStandardMaterial color="#251710" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[-4.4, 1.7, -3.9]} rotation={[0.2, 0.3, 1.05]} castShadow>
        <boxGeometry args={[4, 0.18, 0.2]} />
        <meshStandardMaterial color="#2c1b12" roughness={0.9} />
      </mesh>

      <group position={[right - 0.05, 2, -1.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[1.5, 1.5]} />
          <meshBasicMaterial color="#1c2c4a" />
        </mesh>
        {[
          [0.45, 0.16],
          [0.05, -0.1],
          [-0.42, 0.07],
        ].map(([y, tilt]) => (
          <mesh
            key={y}
            position={[0, y, 0.05]}
            rotation={[0, 0, tilt]}
            castShadow
          >
            <boxGeometry args={[1.85, 0.2, 0.05]} />
            <meshStandardMaterial color="#4a3120" roughness={0.9} />
          </mesh>
        ))}
      </group>

      <Decal
        map={tex.pool}
        position={[-1.1, 0.006, -2.1]}
        rotation={[-Math.PI / 2, 0, 0.4]}
        size={[1.9, 1.9]}
      />
      <Decal
        map={tex.pool2}
        position={[2.3, 0.007, 2.3]}
        rotation={[-Math.PI / 2, 0, 2.2]}
        size={[1.2, 1.2]}
      />
      <Decal
        map={tex.pool2}
        position={[-3.3, 0.008, -0.8]}
        rotation={[-Math.PI / 2, 0, 4]}
        size={[1.5, 1.5]}
      />
      <Decal
        map={tex.splash}
        position={[2.6, 1.5, back]}
        rotation={[0, 0, 0]}
        size={[1.7, 1.7]}
      />
      <Decal
        map={tex.splash}
        position={[left, 1.2, -2.2]}
        rotation={[0, Math.PI / 2, 0]}
        size={[1.3, 1.3]}
      />
      <Decal
        map={tex.splash}
        position={[right, 1.3, 2.6]}
        rotation={[0, -Math.PI / 2, 0]}
        size={[1.5, 1.5]}
      />
      <Decal
        map={tex.message}
        position={[0, 2.7, back]}
        rotation={[0, 0, -0.03]}
        size={[3.6, 0.9]}
      />

      <Decal
        map={tex.web}
        lit={false}
        opacity={0.5}
        position={[-ROOM.w / 2 + 0.6, ROOM.h - 0.6, -ROOM.d / 2 + 0.35]}
        rotation={[0, 0.5, -Math.PI / 2]}
        size={[1.4, 1.4]}
      />
      <Decal
        map={tex.web}
        lit={false}
        opacity={0.45}
        position={[ROOM.w / 2 - 0.6, ROOM.h - 0.6, -ROOM.d / 2 + 0.35]}
        rotation={[0, -0.5, Math.PI]}
        size={[1.4, 1.4]}
      />
      <Decal
        map={tex.web}
        lit={false}
        opacity={0.4}
        position={[-ROOM.w / 2 + 0.4, ROOM.h - 0.5, ROOM.d / 2 - 0.5]}
        rotation={[0, 2.35, -Math.PI / 2]}
        size={[1.1, 1.1]}
      />

      {debris.map((d, i) => (
        <mesh
          key={i}
          position={d.position}
          rotation={d.rotation}
          scale={d.scale}
        >
          <boxGeometry />
          <meshStandardMaterial
            color={i % 3 ? "#3a2a20" : "#807566"}
            roughness={1}
          />
        </mesh>
      ))}
    </group>
  );
}
