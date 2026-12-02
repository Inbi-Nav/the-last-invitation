import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export default function DoorWalk({
  door,
  yaw,
  onDone,
}: {
  door: [number, number, number];
  yaw: number;
  onDone: () => void;
}) {
  const camera = useThree((s) => s.camera);
  const start = useRef<{ eye: THREE.Vector3; turn: THREE.Quaternion } | null>(null);
  const time = useRef(0);
  const done = useRef(false);

  useFrame((_, delta) => {
    start.current ??= { eye: camera.position.clone(), turn: camera.quaternion.clone() };
    time.current += Math.min(delta, 0.05);
    const front = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const base = new THREE.Vector3(...door);
    const eyeY = door[1] + 1.6;
    const before = base.clone().addScaledVector(front, 1.5).setY(eyeY);
    const beyond = base.clone().addScaledVector(front, 0.1).setY(eyeY);
    const smooth = (a: number, b: number) =>
      THREE.MathUtils.smoothstep(time.current, a, b);
    camera.position.lerpVectors(start.current.eye, before, smooth(0, 1));
    camera.position.lerp(beyond, smooth(0.9, 2));
    const facing = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().lookAt(
        before,
        base.clone().addScaledVector(front, -2).setY(eyeY - 0.15),
        new THREE.Vector3(0, 1, 0),
      ),
    );
    camera.quaternion.slerpQuaternions(start.current.turn, facing, smooth(0, 0.8));
    if (time.current >= 1.7 && !done.current) {
      done.current = true;
      onDone();
    }
  });
  return null;
}
