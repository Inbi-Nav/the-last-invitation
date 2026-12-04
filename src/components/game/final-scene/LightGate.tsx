import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export default function LightGate({
  on,
  meshes = true,
  rate = 2.4,
  children,
}: {
  on: boolean;
  meshes?: boolean;
  rate?: number;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const level = useRef(-1);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const goal = on ? 1 : 0;
    if (level.current === goal) return;
    level.current = level.current < 0 ? goal : THREE.MathUtils.damp(level.current, goal, rate, dt);
    if (Math.abs(level.current - goal) < 0.01) level.current = goal;
    const shown = on || level.current > 0;
    g.traverse((o) => {
      const light = o as THREE.Light;
      if (light.isLight) {
        light.userData.base ??= light.intensity;
        light.intensity = (light.userData.base as number) * level.current;
      } else if (meshes && (o as THREE.Mesh).isMesh) o.visible = shown;
    });
  });
  return <group ref={group}>{children}</group>;
}
