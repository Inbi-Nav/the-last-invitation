import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scenePalette } from "./palette";
export function CelebrationEffects({ celebrating }: { celebrating: boolean }) {
  const confetti = useRef<THREE.InstancedMesh>(null),
    balloons = useRef<THREE.InstancedMesh>(null);
  const elapsed = useRef(0);
  const obj = useMemo(() => new THREE.Object3D(), []);
  const palette = scenePalette();
  const colors = useMemo(
    () => [
      palette.gold,
      palette.rose,
      palette.teal,
      palette.violet,
      palette.ivory,
    ],
    [palette],
  );
  const pieces = useMemo(
    () =>
      Array.from({ length: 200 }, (_, i) => ({
        x: Math.sin(i * 97) * 10,
        z: -11 + Math.cos(i * 43) * 8,
        phase: (i * 0.617) % 1,
        speed: 1.1 + (i % 5) * 0.14,
      })),
    [],
  );
  useEffect(() => {
    for (let i = 0; i < 200; i++)
      confetti.current?.setColorAt(
        i,
        colors[i % colors.length] ?? palette.gold,
      );
    for (let i = 0; i < 18; i++)
      balloons.current?.setColorAt(
        i,
        colors[i % colors.length] ?? palette.gold,
      );
  }, [colors, palette]);
  useFrame((_, delta) => {
    if (celebrating) elapsed.current += Math.min(delta, 0.05);
    const t = elapsed.current;
    const c = confetti.current,
      b = balloons.current;
    if (c) {
      c.visible = celebrating;
      pieces.forEach((piece, i) => {
        const age = (t * piece.speed + piece.phase * 8) % 9;
        const side = i % 2 ? -1 : 1;
        const tl = Math.min(t, 1.3);
        const w = THREE.MathUtils.smoothstep(t, 1.2, 2.6);
        const rainX = piece.x + Math.sin(age + i) * 0.6;
        const rainY = 10 - age;
        const rainZ = piece.z + Math.sin(age * 0.5 + i) * 0.4;
        obj.position.set(
          (side * 10 - side * (2 + (i % 7) * 0.7) * tl) * (1 - w) + rainX * w,
          (0.5 + (9 + (i % 5)) * tl - 4 * tl * tl) * (1 - w) + rainY * w,
          (-2 - (i % 6) * 1.3 * tl) * (1 - w) + rainZ * w,
        );
        obj.rotation.set(age * 2 + i, age * 3, age + i);
        obj.scale.set(0.08, 0.14, 0.015);
        obj.updateMatrix();
        c.setMatrixAt(i, obj.matrix);
      });
      c.instanceMatrix.needsUpdate = true;
    }
    if (b) {
      for (let i = 0; i < 18; i++) {
        const side = i % 2 ? -1 : 1;
        const z = -4 - Math.floor(i / 2) * 1.7;
        const y =
          2.5 + (i % 3) * 0.35 + (celebrating ? Math.min(6, t * 0.17) : 0);
        obj.position.set(
          side * (7.2 + (i % 3) * 0.4) + Math.sin(t * 0.7 + i) * 0.2,
          y,
          z,
        );
        obj.rotation.set(0, 0, Math.sin(t * 0.9 + i) * 0.04);
        obj.scale.set(0.3, 0.4, 0.3);
        obj.updateMatrix();
        b.setMatrixAt(i, obj.matrix);
      }
      b.instanceMatrix.needsUpdate = true;
      b.computeBoundingSphere();
    }
  });
  return (
    <>
      <instancedMesh
        ref={confetti}
        args={[undefined, undefined, 200]}
        frustumCulled={false}
        visible={false}
      >
        <boxGeometry />
        <meshStandardMaterial roughness={0.7} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh
        ref={balloons}
        args={[undefined, undefined, 18]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial roughness={0.25} metalness={0.2} />
      </instancedMesh>
    </>
  );
}
