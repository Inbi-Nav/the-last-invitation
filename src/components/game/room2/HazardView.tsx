import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Hazard } from "../../../game/room2/sim";
import { spot } from "../../../game/room2/track";
import type { HazardKind } from "../../../game/room2/waves";
import type { ObstacleKind } from "../../shared/props";
import { Ghost, Obstacle } from "./models";

const LOOK: Record<Exclude<HazardKind, "ghost">, [ObstacleKind, number]> = {
  barrel: ["barrel", 1.4],
  crates: ["crates", 1.5],
  barricade: ["barricade", 1.8],
  junk: ["junk", 1.7],
  spikes: ["spikes", 1.8],
  roller: ["barrel", 1.5],
  falling: ["crates", 1.5],
  turnstile: ["turnstile", 2.4],
};

export default function HazardView({ hazard }: { hazard: Hazard }) {
  const camera = useThree((s) => s.camera);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Mesh>(null);
  const ghost = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#c9d0e0",
        emissive: "#3c4768",
        emissiveIntensity: 0.45,
        roughness: 0.85,
        metalness: 0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useEffect(() => () => ghost.dispose(), [ghost]);

  useFrame(({ clock }) => {
    const g = root.current,
      b = body.current;
    if (!g || !b) return;
    const p = spot(hazard.angle, hazard.r);
    g.position.set(p.x, 0, p.z);
    const rise = Math.min(1, hazard.age / 0.4);
    const struck = hazard.struck < 0 ? 0 : hazard.struck;
    b.scale.setScalar(Math.max(0.001, rise * (1 - struck / 0.75)));
    b.position.y =
      hazard.y +
      struck * 5 +
      (hazard.kind === "ghost"
        ? 0.3 + Math.sin(clock.elapsedTime * 1.8 + hazard.id) * 0.12
        : 0);
    if (hazard.kind === "ghost") {
      b.rotation.y = Math.atan2(
        camera.position.x - p.x,
        camera.position.z - p.z,
      );
      b.rotation.z = Math.sin(clock.elapsedTime * 1.4 + hazard.id) * 0.06;
      b.rotation.x = Math.sin(clock.elapsedTime * 1.1 + hazard.id * 2) * 0.04;
      ghost.opacity =
        rise *
        (0.5 + Math.sin(clock.elapsedTime * 2.2 + hazard.id) * 0.08) *
        (1 - struck / 0.7);
    } else if (hazard.kind === "turnstile") {
      b.rotation.y = -hazard.turn;
    } else {
      b.rotation.order = "YXZ";
      b.rotation.y = Math.PI - hazard.angle;
      b.rotation.z = struck * 6;
      b.rotation.x = hazard.kind === "roller" ? -hazard.age * 6 : 0;
    }
    const inner = b.children[0];
    if (hazard.kind === "roller" && inner) {
      inner.position.y = -0.59;
      b.position.y += 0.59;
    }
    if (marker.current) {
      const m = marker.current.material as THREE.MeshBasicMaterial;
      const dropping = hazard.kind === "falling" && hazard.y > 0;
      m.opacity =
        hazard.struck >= 0
          ? 0
          : dropping
            ? 0.5 + Math.sin(clock.elapsedTime * 14) * 0.35
            : 0.35;
      marker.current.scale.setScalar(dropping ? 1.5 : 1);
    }
  });

  return (
    <group ref={root}>
      <mesh
        ref={marker}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.04, 0]}
      >
        <ringGeometry args={[0.65, 0.85, 32]} />
        <meshBasicMaterial
          color={hazard.kind === "ghost" ? "#b48cff" : "#ff5a2a"}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={body}>
        <group>
          {hazard.kind === "ghost" ? (
            <Ghost variant={hazard.id} height={2.3} material={ghost} />
          ) : (
            <Obstacle
              kind={LOOK[hazard.kind][0]}
              width={LOOK[hazard.kind][1]}
            />
          )}
        </group>
      </group>
    </group>
  );
}
