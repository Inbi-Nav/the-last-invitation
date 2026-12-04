import { memo, useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WINDUP, type Sim } from "../../../game/room3/sim";
import {
  GHOST_HEIGHT,
  eyeSpots,
  loadGhost,
  type GhostAsset,
} from "./loadGhost";

function GhostClown({ sim }: { sim: Sim }) {
  const [asset, setAsset] = useState<GhostAsset | null>(null);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const last = useRef("");
  const struck = useRef(-9);

  useEffect(() => {
    let alive = true;
    void loadGhost().then((a) => alive && setAsset(a));
    return () => {
      alive = false;
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const g = sim.ghost;
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    if (!root.current || !body.current) return;
    if (last.current === "windup" && g.state === "recover") struck.current = t;
    last.current = g.state;

    root.current.position.set(g.x, 0, g.z);
    if (light.current) light.current.position.set(g.x, 1.5, g.z);
    root.current.rotation.y = g.yaw;
    const stunned = g.state === "stunned";
    const defeated = g.state === "defeated";
    const asleep = g.state === "dormant" || defeated;
    const sink = asleep ? -GHOST_HEIGHT - 0.2 : 0;
    root.current.visible = !asleep || body.current.position.y > -GHOST_HEIGHT;
    const bob = Math.sin(t * 2.6) * 0.07 + 0.09;
    body.current.position.y = THREE.MathUtils.damp(
      body.current.position.y,
      sink + (stunned ? -0.25 : bob),
      defeated ? 1.2 : 5,
      dt,
    );
    body.current.rotation.x = THREE.MathUtils.damp(
      body.current.rotation.x,
      stunned
        ? -0.3
        : g.state === "hunt"
          ? 0.2
          : g.state === "windup"
            ? 0.32
            : 0,
      7,
      dt,
    );
    const twitch = Math.sin(t * 1.9) > 0.9 ? Math.sin(t * 41) * 0.07 : 0;
    body.current.rotation.z = stunned ? Math.sin(t * 22) * 0.06 : twitch;

    if (asset) {
      let left = Math.sin(t * 7) * 0.35,
        right = -left;
      if (g.state === "windup")
        left = right = -2.3 * (1 - g.timer / WINDUP) - 0.3;
      if (g.state === "aim") {
        right = -2.7;
        left = -0.4;
      }
      const since = t - struck.current;
      if (since < 0.45) left = right = -0.15 + since * 0.4;
      if (stunned) left = right = 0.35;
      asset.pose.left.value = THREE.MathUtils.damp(
        asset.pose.left.value,
        left,
        since < 0.45 ? 22 : 9,
        dt,
      );
      asset.pose.right.value = THREE.MathUtils.damp(
        asset.pose.right.value,
        right,
        since < 0.45 ? 22 : 9,
        dt,
      );
    }
    if (light.current) {
      light.current.intensity = asleep
        ? 0
        : 9 + (Math.sin(t * 23) > 0.7 ? -6 : 0);
    }
  });

  return (
    <>
      <group ref={root}>
        <group ref={body} position={[0, -GHOST_HEIGHT - 0.2, 0]}>
          {asset?.geometry && (
            <mesh
              geometry={asset.geometry}
              material={asset.material}
              frustumCulled={false}
            />
          )}
          {asset && !asset.geometry && (
            <group>
              <mesh position={[0, 1.1, 0]} material={asset.material}>
                <capsuleGeometry args={[0.35, 1.2, 6, 14]} />
              </mesh>
              <mesh position={[0, 2.05, 0]} material={asset.material}>
                <sphereGeometry args={[0.24, 18, 14]} />
              </mesh>
            </group>
          )}
          {eyeSpots.map((spot) => (
            <mesh key={spot[0]} position={[...spot]}>
              <sphereGeometry args={[0.017, 8, 8]} />
              <meshBasicMaterial color="#ff2418" toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
      <pointLight ref={light} color="#d9c7b0" distance={5} intensity={0} />
    </>
  );
}

export default memo(GhostClown);
