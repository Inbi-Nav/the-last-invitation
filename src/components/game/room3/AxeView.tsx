import { useEffect, useMemo, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const OFFSET = new THREE.Vector3(0.34, -0.3, -0.62);
const SWING_SECONDS = 0.45;
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v = new THREE.Vector3();

export default function AxeView({
  swingAt,
}: {
  swingAt: MutableRefObject<number>;
}) {
  const camera = useThree((s) => s.camera);
  const group = useMemo(() => {
    const g = new THREE.Group();
    g.renderOrder = 999;
    return g;
  }, []);
  const parts = useMemo(() => {
    const wood = new THREE.MeshStandardMaterial({
      color: "#5a3a1e",
      roughness: 0.8,
      depthTest: false,
    });
    const steel = new THREE.MeshStandardMaterial({
      color: "#aeb4bb",
      metalness: 0.8,
      roughness: 0.35,
      depthTest: false,
    });
    const handle = new THREE.CylinderGeometry(0.022, 0.028, 0.62, 10);
    const head = new THREE.BoxGeometry(0.2, 0.11, 0.035);
    const edge = new THREE.BoxGeometry(0.05, 0.17, 0.02);
    return { wood, steel, handle, head, edge };
  }, []);

  useEffect(
    () => () => {
      Object.values(parts).forEach((p) => p.dispose());
    },
    [parts],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const now = performance.now() / 1000;
    const k = Math.min(1, Math.max(0, (now - swingAt.current) / SWING_SECONDS));
    const swing = swingAt.current > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
    const bob = Math.sin(t * 1.6) * 0.008;
    v.copy(OFFSET)
      .add(v.set(-swing * 0.25, bob + swing * 0.08, -swing * 0.15))
      .applyQuaternion(camera.quaternion);
    group.position.copy(camera.position).add(v);
    e.set(-0.25 - swing * 1.1, 0.35 + swing * 0.5, -0.35);
    q.setFromEuler(e);
    group.quaternion.copy(camera.quaternion).multiply(q);
    group.visible = true;
  });

  return (
    <primitive object={group}>
      <mesh geometry={parts.handle} material={parts.wood} renderOrder={999} />
      <mesh
        geometry={parts.head}
        material={parts.steel}
        position={[0.1, 0.25, 0]}
        renderOrder={999}
      />
      <mesh
        geometry={parts.edge}
        material={parts.steel}
        position={[0.2, 0.25, 0]}
        renderOrder={999}
      />
    </primitive>
  );
}
