import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ROOM } from "./layout";
import { mistTexture, seeded } from "./textures";

export default function Atmosphere() {
  const mist = useMemo(mistTexture, []);
  useEffect(() => () => mist.dispose(), [mist]);
  const wisps = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Points>(null);
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.8, -3);
    return o;
  }, []);
  const motes = useMemo(() => {
    const rnd = seeded(55);
    const a = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      a[i * 3] = (rnd() - 0.5) * ROOM.w;
      a[i * 3 + 1] = rnd() * ROOM.h;
      a[i * 3 + 2] = (rnd() - 0.5) * ROOM.d;
    }
    return a;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    wisps.current?.children.forEach((w, i) => {
      w.position.x = Math.sin(t * 0.09 + i * 1.7) * 3.6;
    });
    if (dust.current) dust.current.position.y = Math.sin(t * 0.15) * 0.15;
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
        castShadow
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
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motes, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.016}
          color="#c9bfa8"
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </points>
    </>
  );
}
