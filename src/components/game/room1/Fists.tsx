import { useImperativeHandle, useRef, type Ref } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type * as THREE from "three";

export interface FistsHandle {
  punch(): void;
}

const SWING = 0.34;

function Fist({ side }: { side: 1 | -1 }) {
  return (
    <group rotation={[0.12, side * 0.12, 0]}>
      <mesh position={[0, -0.015, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.052, 0.075, 0.3, 12]} />
        <meshBasicMaterial color="#1d1418" />
      </mesh>
      <mesh position={[0, -0.012, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.056, 0.056, 0.03, 12]} />
        <meshBasicMaterial color="#6e6252" />
      </mesh>
      <mesh>
        <boxGeometry args={[0.1, 0.075, 0.09]} />
        <meshBasicMaterial color="#7a4f3c" />
      </mesh>
      {[-0.036, -0.012, 0.012, 0.036].map((x) => (
        <mesh key={x} position={[x, 0.008, -0.052]}>
          <sphereGeometry args={[0.0145, 8, 8]} />
          <meshBasicMaterial color="#936350" />
        </mesh>
      ))}
      <mesh
        position={[-side * 0.052, -0.018, -0.02]}
        rotation={[Math.PI / 2, 0, side * 0.4]}
      >
        <capsuleGeometry args={[0.017, 0.045, 4, 8]} />
        <meshBasicMaterial color="#855743" />
      </mesh>
    </group>
  );
}

export default function Fists({ ref }: { ref: Ref<FistsHandle> }) {
  const camera = useThree((s) => s.camera);
  const rig = useRef<THREE.Group>(null);
  const hands = useRef<Array<THREE.Group | null>>([null, null]);
  const time = useRef(10);
  const next = useRef(0);
  const active = useRef(0);

  useImperativeHandle(ref, () => ({
    punch: () => {
      active.current = next.current;
      next.current = 1 - next.current;
      time.current = 0;
    },
  }));

  useFrame((_, delta) => {
    const g = rig.current;
    if (!g) return;
    time.current += Math.min(delta, 0.05);
    g.visible = time.current < 1.4;
    g.position.copy(camera.position);
    g.quaternion.copy(camera.quaternion);
    hands.current.forEach((hand, i) => {
      if (!hand) return;
      const side = i === 0 ? 1 : -1;
      const u = i === active.current ? Math.min(1, time.current / SWING) : 1;
      const reach =
        u < 0.38
          ? Math.sin((u / 0.38) * (Math.PI / 2))
          : Math.cos(((u - 0.38) / 0.62) * (Math.PI / 2));
      const drop = Math.max(0, time.current - 0.9) * 0.6;
      hand.position.set(
        side * (0.19 - 0.13 * reach),
        -0.17 + 0.09 * reach - drop,
        -0.36 - 0.34 * reach,
      );
    });
  });

  return (
    <group ref={rig} visible={false}>
      {([1, -1] as const).map((side, i) => (
        <group
          key={side}
          ref={(hand) => {
            hands.current[i] = hand;
          }}
        >
          <Fist side={side} />
        </group>
      ))}
    </group>
  );
}
