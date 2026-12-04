import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ROOM } from "./layout";
import { mistTexture } from "./textures";

export default function Atmosphere() {
  const mist = useMemo(mistTexture, []);
  useEffect(() => () => mist.dispose(), [mist]);
  const wisps = useRef<THREE.Group>(null);
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.8, -3);
    return o;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    wisps.current?.children.forEach((w, i) => {
      w.position.x = Math.sin(t * 0.09 + i * 1.7) * 3.6;
    });
  });

  return (
    <>
      <color attach="background" args={["#07060b"]} />
      <fog attach="fog" args={["#0b0912", 5, 19]} />
      <ambientLight intensity={0} />
      <hemisphereLight intensity={0} />

      <primitive object={spotTarget} />

      <spotLight
        position={[0.8, ROOM.h - 0.1, 0.4]}
        target={spotTarget}
        color="#c9d4ff"
        intensity={0}
      />

      <pointLight
        position={[0, 2.4, -4.4]}
        color="#a11d26"
        intensity={7}
        distance={6}
      />

      <group ref={wisps}>
        {[-3.6, -1.8, 0.4, 2.4, 4].map((z, i) => (
          <sprite key={z} position={[0, 0.28, z]} scale={[3.6, 1.1, 1]}>
            <spriteMaterial
              map={mist}
              transparent
              opacity={i === 2 ? 0.22 : 0.38}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>
    </>
  );
}
