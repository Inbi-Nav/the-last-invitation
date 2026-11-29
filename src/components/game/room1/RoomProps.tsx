import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { ROOM } from "./layout";
import Skeleton, { Skull } from "./Skeleton";
import { bloodTexture, clothTexture, seeded, tornAlpha } from "./textures";

type V3 = [number, number, number];

function Box({
  position,
  size,
  rotation = [0, 0, 0],
  color = "#3b2418",
}: {
  position: V3;
  size: V3;
  rotation?: V3;
  color?: string;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.88} />
    </mesh>
  );
}

function Curtain({
  position,
  rotationY = 0,
  width = 1.2,
  seed,
}: {
  position: V3;
  rotationY?: number;
  width?: number;
  seed: number;
}) {
  const height = ROOM.h - 0.25;
  const group = useRef<THREE.Group>(null);
  const { geometry, cloth, alpha } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(width, height, 40, 24);
    const p = geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const down = 0.5 - p.getY(i) / height;
      p.setZ(
        i,
        Math.sin((p.getX(i) / width) * Math.PI * 9 + seed) *
          (0.04 + down * 0.07),
      );
    }
    geometry.computeVertexNormals();
    return { geometry, cloth: clothTexture(seed), alpha: tornAlpha(seed) };
  }, [seed, width, height]);
  useEffect(
    () => () => {
      geometry.dispose();
      cloth.dispose();
      alpha.dispose();
    },
    [geometry, cloth, alpha],
  );
  useFrame(({ clock }) => {
    if (group.current) {
      group.current.rotation.x =
        Math.sin(clock.elapsedTime * 0.7 + seed) * 0.018;
    }
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box
        position={[0, 0.04, 0]}
        size={[width + 0.2, 0.05, 0.05]}
        color="#4a3a20"
      />
      <group ref={group}>
        <mesh geometry={geometry} position={[0, -height / 2, 0]}>
          <meshStandardMaterial
            map={cloth}
            alphaMap={alpha}
            alphaTest={0.5}
            side={THREE.DoubleSide}
            roughness={1}
          />
        </mesh>
      </group>
    </group>
  );
}

function Painting({
  map,
  position,
  rotationY = 0,
  tilt = 0,
  slashed,
}: {
  map: THREE.Texture;
  position: V3;
  rotationY?: number;
  tilt?: number;
  slashed?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group rotation={[0, 0, tilt]}>
        <Box
          position={[0, 0, 0.02]}
          size={[0.92, 1.24, 0.06]}
          color="#4a3315"
        />
        <mesh position={[0, 0, 0.056]}>
          <planeGeometry args={[0.76, 1.08]} />
          <meshStandardMaterial
            map={map}
            emissiveMap={map}
            emissive="#ffffff"
            emissiveIntensity={0.14}
            color="#a89a90"
            roughness={0.9}
          />
        </mesh>
        {slashed &&
          [-0.14, 0, 0.14].map((x) => (
            <mesh key={x} position={[x, 0.12, 0.06]} rotation={[0, 0, -0.6]}>
              <planeGeometry args={[0.022, 0.75]} />
              <meshBasicMaterial color="#080303" />
            </mesh>
          ))}
        {slashed &&
          [-0.1, 0.1].map((x) => (
            <mesh key={x} position={[x, 0.22, 0.062]}>
              <circleGeometry args={[0.018, 8]} />
              <meshBasicMaterial color="#ff2a1a" toneMapped={false} />
            </mesh>
          ))}
      </group>
    </group>
  );
}

function Chair({ position, rotation }: { position: V3; rotation: V3 }) {
  return (
    <group position={position} rotation={rotation}>
      <Box position={[0, 0.45, 0]} size={[0.48, 0.06, 0.48]} />
      <Box position={[-0.2, 0.78, -0.2]} size={[0.06, 0.62, 0.06]} />
      <Box position={[0.2, 0.68, -0.2]} size={[0.06, 0.42, 0.06]} />
      <Box position={[0, 0.86, -0.2]} size={[0.34, 0.1, 0.04]} />
      <Box position={[-0.2, 0.22, -0.2]} size={[0.06, 0.45, 0.06]} />
      <Box position={[0.2, 0.22, -0.2]} size={[0.06, 0.45, 0.06]} />
      <Box position={[-0.2, 0.22, 0.2]} size={[0.06, 0.45, 0.06]} />
    </group>
  );
}

function Clutter() {
  const items = useMemo(() => {
    const rnd = seeded(123);
    return Array.from({ length: 46 }, (_, i) => ({
      kind: i % 4,
      x: (rnd() - 0.5) * (ROOM.w - 1.2),
      z: (rnd() - 0.5) * (ROOM.d - 1.2),
      ry: rnd() * Math.PI * 2,
      shade: rnd(),
    }));
  }, []);
  return (
    <group>
      {items.map(({ kind, x, z, ry, shade }, i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
          {kind === 0 && (
            <Box
              position={[0, 0.03, 0]}
              size={[0.24, 0.05, 0.32]}
              color={shade > 0.5 ? "#4b1418" : "#22331f"}
            />
          )}
          {kind === 1 && (
            <mesh
              position={[0, 0.012 + shade * 0.006, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.22, 0.3]} />
              <meshStandardMaterial color="#8d8268" roughness={1} />
            </mesh>
          )}
          {kind === 2 && (
            <mesh position={[0, 0.045, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 0.24, 8]} />
              <meshStandardMaterial
                color="#1f3a2c"
                roughness={0.2}
                metalness={0.4}
              />
            </mesh>
          )}
          {kind === 3 && (
            <mesh position={[0, 0.015, 0]} scale={[1, 0.12, 0.7]}>
              <sphereGeometry args={[0.12, 10, 6]} />
              <meshStandardMaterial
                color={shade > 0.5 ? "#8c1018" : "#6d3a0c"}
                roughness={0.4}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

export default function RoomProps() {
  const sources = useTexture([
    "/images/hall-portraits/joker.png",
    "/images/hall-portraits/raven.jpg",
    "/images/hall-portraits/vanitas.jpg",
    "/images/hall-portraits/manor.jpg",
  ]);
  const [joker, raven, vanitas, manor] = useMemo(
    () =>
      sources.map((source) => {
        const t = source.clone();
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        return t;
      }),
    [sources],
  );
  const stain = useMemo(() => bloodTexture(28), []);
  useEffect(() => () => stain.dispose(), [stain]);

  const back = -ROOM.d / 2;
  const left = -ROOM.w / 2;
  const right = ROOM.w / 2;

  return (
    <group>
      <Curtain
        position={[-3.1, ROOM.h - 0.15, back + 0.22]}
        width={1.5}
        seed={2}
      />
      <Curtain
        position={[3.9, ROOM.h - 0.15, back + 0.22]}
        width={1.3}
        seed={5}
      />
      <Curtain
        position={[right - 0.3, ROOM.h - 0.15, -2.3]}
        rotationY={-Math.PI / 2}
        width={0.9}
        seed={9}
      />
      <Curtain
        position={[right - 0.3, ROOM.h - 0.15, -0.1]}
        rotationY={-Math.PI / 2}
        width={0.9}
        seed={13}
      />
      <Curtain
        position={[left + 0.22, ROOM.h - 0.15, -3.2]}
        rotationY={Math.PI / 2}
        width={1.4}
        seed={16}
      />

      <Painting map={joker} position={[-1.5, 1.75, back]} tilt={0.09} slashed />
      <Painting map={vanitas} position={[1.45, 1.6, back]} tilt={-0.2} />
      <Painting
        map={raven}
        position={[left, 1.9, -0.8]}
        rotationY={Math.PI / 2}
        tilt={-0.07}
      />
      <Painting
        map={manor}
        position={[right, 1.8, 3]}
        rotationY={-Math.PI / 2}
        tilt={0.26}
      />
      <Painting
        map={vanitas}
        position={[1.8, 1.8, ROOM.d / 2]}
        rotationY={Math.PI}
        tilt={0.12}
      />

      <Skeleton position={[-4.3, 0, back + 0.35]} rotation={[0, 0.5, 0]} />
      <Skeleton
        position={[right - 0.35, 0, -3.1]}
        rotation={[0, -Math.PI / 2 - 0.2, 0]}
        headTilt={-0.6}
      />
      <Skeleton
        position={[left + 0.35, 0, 3.6]}
        rotation={[0, Math.PI / 2 + 0.3, 0]}
        headTilt={0.8}
      />
      <Skull position={[-1.5, 0.1, -3.4]} rotation={[-0.2, 0.7, 0.9]} />
      <Skull position={[-4.9, 0.1, -1.7]} rotation={[0, 1.6, -0.3]} />
      <Skull position={[2.9, 0.1, -3.9]} rotation={[0.1, -0.5, 0.2]} />

      <group position={[-4.95, 0, 1.3]} rotation={[0, 0.08, 0]}>
        <Box position={[0, 0.33, 0]} size={[0.8, 0.65, 2]} color="#2f1b12" />
        <Box
          position={[0.05, 0.68, -0.45]}
          size={[0.68, 0.05, 0.9]}
          color="#472a19"
        />
        <Box
          position={[0.45, 0.45, 0.55]}
          size={[0.06, 0.9, 0.7]}
          rotation={[0, 0, -0.5]}
          color="#472a19"
        />
      </group>
      <group position={[3.9, 0, 1.15]} rotation={[0, -0.25, 0]}>
        <Box
          position={[0, 0.55, 0]}
          size={[1.35, 0.09, 0.9]}
          rotation={[0.06, 0, -0.24]}
        />
        <Box position={[-0.55, 0.36, -0.33]} size={[0.09, 0.72, 0.09]} />
        <Box position={[-0.55, 0.36, 0.33]} size={[0.09, 0.72, 0.09]} />
        <Box position={[0.55, 0.21, -0.33]} size={[0.09, 0.42, 0.09]} />
        <Box
          position={[0.75, 0.05, 0.55]}
          size={[0.62, 0.09, 0.09]}
          rotation={[0, 0.8, 0]}
        />
        <Skull position={[-0.35, 0.82, 0]} rotation={[0, -1.2, 0]} />
      </group>
      <group position={[4.55, 0, 3.95]}>
        <Box
          position={[0, 0.25, 0]}
          size={[1.8, 0.14, 0.95]}
          rotation={[0, 0, -0.07]}
        />
        <Box
          position={[0, 0.38, 0]}
          size={[1.65, 0.14, 0.85]}
          rotation={[0, 0, -0.07]}
          color="#6e6552"
        />
        <Box position={[0.86, 0.6, 0]} size={[0.09, 1.2, 0.98]} />
        <Box position={[-0.86, 0.3, 0]} size={[0.09, 0.6, 0.98]} />
        <mesh position={[0.1, 0.466, 0]} rotation={[-Math.PI / 2, 0.07, 0]}>
          <planeGeometry args={[0.75, 0.75]} />
          <meshStandardMaterial map={stain} transparent depthWrite={false} />
        </mesh>
      </group>
      <group position={[-2.9, 0, 5.2]} rotation={[0, Math.PI, 0.13]}>
        <Box position={[-0.62, 1, 0]} size={[0.07, 2, 0.36]} />
        <Box position={[0.62, 1, 0]} size={[0.07, 2, 0.36]} />
        {[0.15, 0.75, 1.35, 1.95].map((y, i) => (
          <Box
            key={y}
            position={[0, y, 0]}
            size={[1.24, 0.05, 0.36]}
            rotation={[0, 0, i === 2 ? 0.28 : 0]}
          />
        ))}
        {[-0.45, -0.34, -0.2, 0.22, 0.34].map((x, i) => (
          <Box
            key={x}
            position={[x, 0.93, 0]}
            size={[0.09, 0.28 + (i % 3) * 0.04, 0.24]}
            color={i % 2 ? "#3f1418" : "#1e2a30"}
          />
        ))}
      </group>
      <group position={[left + 0.07, 1.5, -4.4]} rotation={[0, Math.PI / 2, 0]}>
        <Box position={[0, 0, 0]} size={[1, 1.7, 0.07]} color="#1a1418" />
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[0.8, 1.48]} />
          <meshStandardMaterial
            color="#39465a"
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
        {[0.2, 1.3, 2.5, -0.8, -1.9].map((a) => (
          <mesh
            key={a}
            position={[Math.cos(a) * 0.19, Math.sin(a) * 0.19 + 0.15, 0.05]}
            rotation={[0, 0, a]}
          >
            <planeGeometry args={[0.42, 0.008]} />
            <meshBasicMaterial color="#c8d2e0" />
          </mesh>
        ))}
      </group>

      <Chair position={[-2.5, 0.24, -0.4]} rotation={[0, 0.7, Math.PI / 2]} />
      <Chair position={[2.4, 0, -3.8]} rotation={[0, -0.6, 0]} />
      <Chair position={[-1.8, 0.2, 4.3]} rotation={[-Math.PI / 2, 0, 0.9]} />

      <Clutter />
    </group>
  );
}
